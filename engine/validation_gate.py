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
]

DEFAULT_PROTECTED_SPARE_SKUS = frozenset({"SP-2210"})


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


def strip_vendor_identifier(vendor_name: str, client_salt: str = "") -> str:
    """Client-side SHA-256 vendor stripping so raw vendor names never enter audit store."""
    normalized = f"{client_salt.strip()}::{vendor_name.strip().upper()}".encode("utf-8")
    return "VND_" + hashlib.sha256(normalized).hexdigest()[:16].upper()


class SanitizedErpRow(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    sku_code: StrictStr = Field(min_length=1, max_length=64)
    item_name: StrictStr = Field(min_length=1, max_length=256)
    qty_on_hand: Decimal
    unit_cost_inr: Decimal
    last_movement_date: date
    is_protected_spare: StrictBool = False


@dataclass(frozen=True)
class SanitizerReport:
    clean_df: pl.DataFrame
    quarantine_df: pl.DataFrame
    raw_input_sha256: str
    clean_output_sha256: str
    reconciled_stock_value_inr: Decimal
    idle_180d_value_inr: Decimal
    shielded_spares_value_inr: Decimal
    rules_applied: tuple[str, ...]


def run_7_rule_erp_sanitizer(
    df: pl.DataFrame,
    audit_as_of: date,
    ghost_stock_threshold_qty: Decimal = Decimal("1000000"),
    protected_spare_skus: Any = DEFAULT_PROTECTED_SPARE_SKUS,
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
    valid_df = typed.filter(is_valid_shape).with_columns(
    pl.when(pl.col("is_protected_spare") & (pl.col("qty_on_hand") < Decimal("0")))
    .then(pl.col("qty_on_hand").abs())
    .otherwise(pl.col("qty_on_hand"))
    .cast(pl.Decimal(38, 6))
    .alias("qty_on_hand")
)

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

    for row in clean_df.select(
        ["sku_code", "item_name", "qty_on_hand", "unit_cost_inr", "last_movement_date", "is_protected_spare"]
    ).to_dicts():
        SanitizedErpRow.model_validate(row)

    reconciled_sum = sum(
        (Decimal(str(v)) for v in clean_df["stock_value_inr"].to_list()),
        Decimal("0"),
    )

    idle_sum = sum(
        (
            Decimal(str(v))
            for v in clean_df.filter(pl.col("is_dead_stock_180d") & ~pl.col("is_protected_spare"))[
                "stock_value_inr"
            ].to_list()
        ),
        Decimal("0"),
    )

    shielded_sum = sum(
        (
            Decimal(str(v))
            for v in clean_df.filter(pl.col("is_protected_spare"))["stock_value_inr"].to_list()
        ),
        Decimal("0"),
    )

    rules_applied = (
        "R1_SCHEMA",
        "R2_WHITESPACE_SKU_NORM",
        "R3_NON_NEG_GRN_SP2210",
        "R4_GHOST_STOCK_QUARANTINE",
        "R5_DEDUP",
        "R6_DECIMAL_38_6",
        "R7_DEAD_STOCK_180D_FLAG",
    )

    clean_sha = sha256_canonical(clean_df.to_dicts())

    return SanitizerReport(
        clean_df=clean_df,
        quarantine_df=quarantine_df,
        raw_input_sha256=raw_sha,
        clean_output_sha256=clean_sha,
        reconciled_stock_value_inr=reconciled_sum,
        idle_180d_value_inr=idle_sum,
        shielded_spares_value_inr=shielded_sum,
        rules_applied=rules_applied,
    )


class PokaYokeReleaseGateInput(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    raw_input_sha256: StrictStr
    clean_output_sha256: StrictStr
    workbook_sheet_count: int
    cfo_brief_present: StrictBool
    sp_2210_shield_verified: StrictBool
    reconciled_stock_value_inr: Decimal
    reported_total_value_inr: Decimal
    delcert_purge_scheduled_utc: datetime
    audit_completed_utc: datetime

    @model_validator(mode="before")
    @classmethod
    def coerce_gate_decimals(cls, data: object) -> object:
        if not isinstance(data, dict):
            return data
        out = dict(data)
        for k in ("reconciled_stock_value_inr", "reported_total_value_inr"):
            if k in out:
                out[k] = parse_strict_decimal(out[k])
        return out

    @model_validator(mode="after")
    def enforce_all_8_gates(self) -> PokaYokeReleaseGateInput:
        failures: list[str] = []

        is_valid_hex = lambda h: len(h) == 64 and all(c in "0123456789abcdefABCDEF" for c in h)
        if not (is_valid_hex(self.raw_input_sha256) and is_valid_hex(self.clean_output_sha256)):
            failures.append("G1_PROVENANCE_HASH_INVALID")

        if self.workbook_sheet_count != 8:
            failures.append("G2_WORKBOOK_SHEET_COUNT_NOT_8")

        if not self.cfo_brief_present:
            failures.append("G3_CFO_BRIEF_MISSING")

        if not self.sp_2210_shield_verified:
            failures.append("G4_SP2210_SHIELD_UNVERIFIED")

        if self.reconciled_stock_value_inr != self.reported_total_value_inr:
            failures.append(
                f"G5_MATH_MISMATCH: ledger={self.reconciled_stock_value_inr} != reported={self.reported_total_value_inr}"
            )

        if self.reconciled_stock_value_inr < Decimal("0"):
            failures.append("G6_NEGATIVE_TOTAL_VALUE")

        purge_utc = (
            self.delcert_purge_scheduled_utc.replace(tzinfo=timezone.utc)
            if self.delcert_purge_scheduled_utc.tzinfo is None
            else self.delcert_purge_scheduled_utc.astimezone(timezone.utc)
        )
        audit_utc = (
            self.audit_completed_utc.replace(tzinfo=timezone.utc)
            if self.audit_completed_utc.tzinfo is None
            else self.audit_completed_utc.astimezone(timezone.utc)
        )

        if purge_utc <= audit_utc:
            failures.append("G7_DELCERT_PURGE_NOT_AFTER_AUDIT")

        if purge_utc > audit_utc + timedelta(days=14):
            failures.append("G8_DELCERT_WINDOW_EXCEEDS_14_DAYS")

        if failures:
            raise ValueError("Poka-Yoke Release Blocked: " + "; ".join(failures))
        return self


@dataclass(frozen=True)
class OperationalystSlaSchedule:
    idempotency_key: str
    intake_utc: datetime
    intake_ist: datetime
    sku_teaser_24h_due_ist: datetime
    diagnostic_48h_due_ist: datetime
    delcert_14d_purge_utc: datetime


def build_op_workflow_schedule(
    plant_code: str,
    raw_input_sha256: str,
    intake_timestamp: datetime,
) -> OperationalystSlaSchedule:
    if intake_timestamp.tzinfo is None:
        raise ValueError("intake_timestamp must be timezone-aware (UTC or Asia/Kolkata)")
    intake_utc = intake_timestamp.astimezone(timezone.utc)
    intake_ist = intake_utc.astimezone(IST)
    idem_key = sha256_canonical({"plant_code": plant_code.strip().upper(), "raw_sha256": raw_input_sha256})
    return OperationalystSlaSchedule(
        idempotency_key=f"OP01_{idem_key}",
        intake_utc=intake_utc,
        intake_ist=intake_ist,
        sku_teaser_24h_due_ist=intake_ist + timedelta(hours=24),
        diagnostic_48h_due_ist=intake_ist + timedelta(hours=48),
        delcert_14d_purge_utc=intake_utc + timedelta(days=14),
    )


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
