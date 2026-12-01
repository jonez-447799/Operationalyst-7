from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
import hashlib
import json
from zoneinfo import ZoneInfo

import polars as pl
from pydantic import BaseModel, ConfigDict, Field, StrictBool, StrictStr, model_validator

IST = ZoneInfo("Asia/Kolkata")


def parse_strict_decimal(val: object) -> Decimal:
    """Parse numeric values into exact Decimal with zero IEEE-754 float drift."""
    if isinstance(val, bool):
        raise ValueError("Boolean is not a valid numeric amount")
    if isinstance(val, Decimal):
        if val.is_nan() or val.is_infinite():
            raise ValueError("Non-finite Decimal is forbidden")
        return val
    if isinstance(val, float):
        raise ValueError("Raw float rejected; pass Decimal or string from ERP export")
    if isinstance(val, int):
        return Decimal(val)
    if isinstance(val, str):
        cleaned = val.strip().replace(",", "")
        if not cleaned or cleaned.lower() in {"nan", "inf", "-inf", "null", "none"}:
            raise ValueError(f"Invalid numeric string: {val!r}")
        try:
            dec = Decimal(cleaned)
        except InvalidOperation as exc:
            raise ValueError(f"Unparseable decimal string: {val!r}") from exc
        if dec.is_nan() or dec.is_infinite():
            raise ValueError(f"Non-finite decimal value: {val!r}")
        return dec
    raise ValueError(f"Unsupported payload value type: {type(val)}")


def format_polars_decimal(val: Decimal) -> str:
    """Format Decimal into standard string representation."""
    return f"{val:.4f}"


class InventoryRecord(BaseModel):
    model_config = ConfigDict(extra="forbid", freeze=True)

    sku: StrictStr
    location_id: StrictStr
    quantity: Decimal
    unit_cost: Decimal
    last_movement_date: StrictStr
    is_active: StrictBool = True

    @model_validator(mode="before")
    @classmethod
    def validate_raw_fields(cls, data: object) -> object:
        if not isinstance(data, dict):
            raise ValueError("Payload item must be a dictionary")
        qty = parse_strict_decimal(data.get("quantity"))
        cost = parse_strict_decimal(data.get("unit_cost"))
        raw_sku = data.get("sku")
        if not isinstance(raw_sku, str) or not raw_sku.strip():
            raise ValueError("SKU cannot be empty")
        raw_loc = data.get("location_id")
        if not isinstance(raw_loc, str) or not raw_loc.strip():
            raise ValueError("Location ID cannot be empty")
        raw_date = data.get("last_movement_date")
        if not isinstance(raw_date, str):
            raise ValueError("last_movement_date must be a valid ISO date string")
        try:
            datetime.strptime(raw_date, "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError(f"Invalid ISO date '{raw_date}'") from exc

        mutable_data = dict(data)
        mutable_data["quantity"] = qty
        mutable_data["unit_cost"] = cost
        mutable_data["sku"] = raw_sku.strip().upper()
        mutable_data["location_id"] = raw_loc.strip().upper()
        return mutable_data


@dataclass(frozen=True)
class ValidationResult:
    is_valid: bool
    record_count: int
    clean_df: pl.DataFrame
    errors: list[str]
    checksum: str


class ValidationGate:
    """Hardened validation gate for inventory payloads and ERP sanitizer shield."""

    def __init__(self, sp2210_shield: bool = True) -> None:
        self.sp2210_shield = sp2210_shield

    def process(self, records: list[dict[str, object]]) -> ValidationResult:
        errors: list[str] = []
        validated_records: list[dict[str, object]] = []

        for idx, item in enumerate(records):
            try:
                rec = InventoryRecord.model_validate(item)
                if self.sp2210_shield and rec.sku == "SP-2210":
                    if rec.quantity < Decimal("0"):
                        raise ValueError("SP-2210 shield active: negative quantity rejected")
                validated_records.append(
                    {
                        "sku": rec.sku,
                        "location_id": rec.location_id,
                        "quantity": format_polars_decimal(rec.quantity),
                        "unit_cost": format_polars_decimal(rec.unit_cost),
                        "last_movement_date": rec.last_movement_date,
                        "is_active": rec.is_active,
                    }
                )
            except Exception as exc:
                errors.append(f"Record {idx}: {exc}")

        if errors or not validated_records:
            empty_schema = {
                "sku": pl.Utf8,
                "location_id": pl.Utf8,
                "quantity": pl.Utf8,
                "unit_cost": pl.Utf8,
                "last_movement_date": pl.Date,
                "is_active": pl.Boolean,
            }
            clean_df = pl.DataFrame([], schema=empty_schema)
            checksum = hashlib.sha256(b"").hexdigest()
            return ValidationResult(
                is_valid=False,
                record_count=0,
                clean_df=clean_df,
                errors=errors if errors else ["No valid records"],
                checksum=checksum,
            )

        df = pl.DataFrame(validated_records)
        df = df.with_columns(
            pl.col("last_movement_date").str.to_date()
        )

        canonical_bytes = json.dumps(validated_records, sort_keys=True).encode("utf-8")
        checksum = hashlib.sha256(canonical_bytes).hexdigest()

        return ValidationResult(
            is_valid=True,
            record_count=len(validated_records),
            clean_df=df,
            errors=[],
            checksum=checksum,
        )
