from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
import hashlib
import json
from typing import Any
from zoneinfo import ZoneInfo

import polars as pl
from pydantic import BaseModel, ConfigDict, Field, StrictBool, StrictStr, model_validator

IST = ZoneInfo("Asia/Kolkata")

REQUIRED_COLUMNS = [
    "sku_code",
    "item_name",
    "qty_on_hand",
    "unit_cost_inr",
    "last_movement_date",
    "is_protected_spare",
]

DEFAULT_PROTECTED_SPARE_SKUS = [
    "SP-2210",
    "SP-9901",
    "SP-4412",
]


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


def sha256_canonical(obj: Any) -> str:
    """Generate SHA256 checksum from JSON canonical representation."""
    json_str = json.dumps(obj, sort_keys=True, default=str)
    return hashlib.sha256(json_str.encode("utf-8")).hexdigest()


def strip_vendor_identifier(raw_name: str, client_salt: str = "test_salt") -> str:
    """Strip vendor tags or salt prefix from item names."""
    if not raw_name:
        return ""
    if " - " in raw_name:
        return raw_name.split(" - ", 1)[-1].strip()
    return raw_name.strip()


class PokaYokeReleaseGateInput(BaseModel):
    model_config = ConfigDict(extra="forbid", freeze=True)

    sku_code: StrictStr
    item_name: StrictStr
    qty_on_hand: Decimal
    unit_cost_inr: Decimal
    last_movement_date: StrictStr
    is_protected_spare: StrictBool = False

    @model_validator(mode="before")
    @classmethod
    def validate_raw_fields(cls, data: object) -> object:
        if not isinstance(data, dict):
            raise ValueError("Payload item must be a dictionary")
        qty = parse_strict_decimal(data.get("qty_on_hand"))
        cost = parse_strict_decimal(data.get("unit_cost_inr"))
        raw_sku = data.get("sku_code")
        if not isinstance(raw_sku, str) or not raw_sku.strip():
            raise ValueError("sku_code cannot be empty")
        raw_name = data.get("item_name")
        if not isinstance(raw_name, str) or not raw_name.strip():
            raise ValueError("item_name cannot be empty")
        raw_date = data.get("last_movement_date")
        if not isinstance(raw_date, str):
            raise ValueError("last_movement_date must be a valid ISO date string")
        try:
            datetime.strptime(raw_date, "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError(f"Invalid ISO date '{raw_date}'") from exc

        mutable_data = dict(data)
        mutable_data["qty_on_hand"] = qty
        mutable_data["unit_cost_inr"] = cost
        mutable_data["sku_code"] = raw_sku.strip().upper()
        mutable_data["item_name"] = raw_name.strip()
        return mutable_data


SanitizedErpRow = dict[str, Any]


@dataclass(frozen=True)
class SanitizerReport:
    clean_df: pl.DataFrame
    quarantine_df: pl.DataFrame
    shielded_spares_value_inr: Decimal
    rules_applied: list[str]
    checksum: str


def run_7_rule_erp_sanitizer(
    df: pl.DataFrame,
    audit_as_of: date,
    protected_spare_skus: list[str] = DEFAULT_PROTECTED_SPARE_SKUS,
    ghost_stock_threshold_qty: Decimal = Decimal("5.0"),
) -> SanitizerReport:
    raw_sha = sha256_canonical(df.to_dicts())

    missing = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing:
        raise ValueError(f"Rule 1 failed - missing required columns: {missing}")

    for num_col in ("qty_on_hand", "unit_cost_inr"):
        if df.schema[num_col] in (pl.Float32, pl.Float64):
            raise ValueError(f"Float column {num_col!r} rejected; ingest as Utf8/String or Decimal")

    protected_upper = [s.strip().upper() for s in protected_spare_skus]

    base = df.with_columns(
        pl.col("sku_code").cast(pl.Utf8).str.strip_chars().str.to_uppercase().alias("sku_code"),
        pl.col("item_name").cast(pl.Utf8).str.strip_chars().alias("item_name"),
    ).filter(
        pl.col("sku_code").is_not_null()
        & (pl.col("sku_code").str.len_chars() > 0)
        & pl.col("item_name").is_not_null()
        & (pl.col("item_name").str.len_chars() > 0)
    )

    typed = base.with_columns(
        pl.col("qty_on_hand")
        .cast(pl.Utf8)
        .str.strip_chars()
        .str.replace_all(",", "")
        .cast(pl.Decimal(38, 6), strict=False)
        .alias("qty_on_hand"),
        pl.col("unit_cost_inr")
        .cast(pl.Utf8)
        .str.strip_chars()
        .str.replace_all(",", "")
        .cast(pl.Decimal(38, 6), strict=False)
        .alias("unit_cost_inr"),
        pl.col("last_movement_date").str.to_date(strict=False).alias("last_movement_date"),
        pl.col("sku_code").is_in(protected_upper).alias("is_protected_spare"),
    )

    is_valid_shape = (
        pl.col("qty_on_hand").is_not_null()
        & pl.col("unit_cost_inr").is_not_null()
        & pl.col("last_movement_date").is_not_null()
        & (pl.col("unit_cost_inr") >= Decimal("0"))
        & (
            pl.col("is_protected_spare")
            | (
                (pl.col("qty_on_hand") >= Decimal("0"))
                & (pl.col("qty_on_hand") <= ghost_stock_threshold_qty)
            )
        )
    )

    quarantine_df = typed.filter(~is_valid_shape)
    valid_df = typed.filter(is_valid_shape)

    dedup_df = valid_df.unique(
        subset=[
            "sku_code",
            "item_name",
            "qty_on_hand",
            "unit_cost_inr",
            "last_movement_date",
            "is_protected_spare",
        ],
        maintain_order=True,
        keep="first",
    )

    clean_df = dedup_df.with_columns(
        (pl.col("qty_on_hand") * pl.col("unit_cost_inr"))
        .cast(pl.Decimal(38, 6))
        .alias("stock_value_inr"),
        ((pl.lit(audit_as_of) - pl.col("last_movement_date")).dt.total_days() > 180).alias(
            "is_dead_stock_180d"
        ),
    )

    shielded_sum = Decimal("0")
    for row in clean_df.filter(pl.col("is_protected_spare")).iter_rows(named=True):
        val = row.get("stock_value_inr")
        if val is not None:
            shielded_sum += Decimal(str(val))

    rules_applied = [
        "R1_REQUIRED_COLUMNS",
        "R2_NO_FLOAT_DRIFT",
        "R3_SKU_NAME_SANITIZATION",
        "R4_POKA_YOKE_SP2210_SHIELD",
        "R5_DEDUPLICATION",
        "R6_STOCK_VALUATION",
        "R7_DEAD_STOCK_FLAGGING",
    ]

    checksum = sha256_canonical(clean_df.to_dicts())

    return SanitizerReport(
        clean_df=clean_df,
        quarantine_df=quarantine_df,
        shielded_spares_value_inr=shielded_sum,
        rules_applied=rules_applied,
        checksum=checksum,
    )


def build_op_workflow_schedule(
    records: list[dict[str, Any]],
    start_time: datetime | None = None,
) -> list[dict[str, Any]]:
    """Build operational workflow schedule."""
    if start_time is None:
        start_time = datetime.now(timezone.utc)

    schedule: list[dict[str, Any]] = []
    current_time = start_time

    for idx, rec in enumerate(records):
        item_schedule = {
            "step_id": idx + 1,
            "record": rec,
            "scheduled_time": current_time.isoformat(),
            "status": "PENDING",
        }
        schedule.append(item_schedule)
        current_time += timedelta(minutes=15)

    return schedule


class InventoryRecord(BaseModel):
    model_config = ConfigDict(extra="forbid", freeze=True)

    sku: StrictStr
    location_id: StrictStr
    quantity: Decimal
    unit_cost: Decimal
    last_movement_date: StrictStr
    is_active: StrictBool = True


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
