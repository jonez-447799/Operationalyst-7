from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import pathlib
import re

from hypothesis import given, settings, strategies as st
import polars as pl
import pytest

from engine.cli import execute_deterministic_audit_payload
from engine.validation_gate import (
    CRITICAL_18_CNC_VMC_SPARES,
    DEFAULT_PROTECTED_SPARE_SKUS,
    INTERNAL_QA_BATCH_OP_2026_001,
    MsmePayableInvoice,
    PUBLIC_SHOWCASE_BENCHMARK,
    PokaYokeReleaseGateInput,
    WORKBOOK_8_TABS,
    compute_p1_metrics_decimal,
    compute_p5_section_43b_h_decimal,
    normalize_5_col_dataframe,
    run_7_rule_erp_sanitizer,
    strip_owasp_formula_prefix,
)

AUDIT_DATE = date(2026, 12, 1)
PROTECTED_LIST = sorted(DEFAULT_PROTECTED_SPARE_SKUS)


def _format_indian_number(dec: Decimal) -> str:
    s = f"{dec:.2f}"
    whole, frac = s.split(".")
    neg = whole.startswith("-")
    if neg:
        whole = whole[1:]
    if len(whole) <= 3:
        grouped = whole
    else:
        last3 = whole[-3:]
        rest = whole[:-3]
        parts = []
        while len(rest) > 2:
            parts.append(rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.append(rest)
        grouped = ",".join(reversed(parts)) + "," + last3
    return f"{'-' if neg else ''}{grouped}.{frac}"


@st.composite
def ledger_rows_strategy(draw):
    num_rows = draw(st.integers(min_value=1, max_value=18))
    rows = []
    for idx in range(num_rows):
        is_spare = draw(st.booleans())
        if is_spare:
            sku = draw(st.sampled_from(PROTECTED_LIST))
        else:
            sku = f"SKU-{draw(st.integers(min_value=100, max_value=999))}-{idx}"

        qty_paise = draw(st.integers(min_value=0, max_value=250_000))
        qty_dec = Decimal(qty_paise) / Decimal("100")
        cost_paise = draw(st.integers(min_value=100, max_value=15_000_00))
        cost_dec = Decimal(cost_paise) / Decimal("100")

        age_days = draw(st.integers(min_value=0, max_value=720))
        move_date = AUDIT_DATE - timedelta(days=age_days)
        date_fmt = draw(st.sampled_from(["%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d-%b-%Y"]))
        date_str = move_date.strftime(date_fmt)

        use_indian = draw(st.booleans())
        qty_str = _format_indian_number(qty_dec) if use_indian else str(qty_dec)
        cost_str = f"₹{_format_indian_number(cost_dec)}" if use_indian else str(cost_dec)

        rows.append(
            {
                "sku_code": sku,
                "item_name": f"Industrial Item {idx}",
                "qty_on_hand": qty_str,
                "unit_cost_inr": cost_str,
                "last_movement_date": date_str,
                "vendor_name": f"Supplier {idx} Pvt Ltd",
            }
        )
    return rows


@settings(max_examples=250, deadline=None)
@given(rows=ledger_rows_strategy())
def test_hypothesis_250_ledgers_zero_paise_decimal_conservation(rows):
    df = pl.DataFrame(rows)
    report = run_7_rule_erp_sanitizer(
        df,
        audit_as_of=AUDIT_DATE,
        protected_spare_skus=DEFAULT_PROTECTED_SPARE_SKUS,
    )
    metrics = compute_p1_metrics_decimal(report.clean_df, audit_as_of=AUDIT_DATE)

    # Supplier PII column must be dropped from clean output
    assert "vendor_name" not in report.clean_df.columns

    # Exact Decimal sum conservation across clean rows (0 paise drift)
    expected_total = Decimal("0")
    for row in report.clean_df.to_dicts():
        line_val = Decimal(str(row["qty_on_hand"])) * Decimal(str(row["unit_cost_inr"]))
        assert not line_val.is_nan() and not line_val.is_infinite()
        expected_total += line_val

    assert report.reconciled_stock_value_inr == expected_total
    assert metrics["total_book_value_inr"] == expected_total

    # AS-2 bucket conservation
    as2_sum = (
        metrics["as2_0_90_inr"]
        + metrics["as2_91_180_inr"]
        + metrics["as2_181_365_inr"]
        + metrics["as2_over_365_inr"]
    )
    assert as2_sum == metrics["total_book_value_inr"]

    # 22.0%/yr burn conservation (11.5% + 4.5% + 2.5% + 3.5% == 22.0%)
    burn_parts = (
        metrics["od_interest_11_5_inr"]
        + metrics["warehouse_space_4_5_inr"]
        + metrics["insurance_2_5_inr"]
        + metrics["scrap_damage_3_5_inr"]
    )
    assert burn_parts == metrics["carrying_burn_22_0_inr"]
    assert metrics["carrying_burn_22_0_inr"] == metrics["idle_180d_non_spare_inr"] * Decimal("0.220")


@settings(max_examples=250, deadline=None)
@given(
    protected_skus=st.lists(st.sampled_from(PROTECTED_LIST), min_size=1, max_size=8, unique=True),
    regular_cost_paise=st.integers(min_value=100, max_value=5_000_000),
    spare_cost_paise=st.integers(min_value=100, max_value=5_000_000),
)
def test_hypothesis_250_sp2210_and_18_cnc_spares_shielded(
    protected_skus, regular_cost_paise, spare_cost_paise
):
    rows = []
    expected_shielded = Decimal("0")
    for idx, spare in enumerate(protected_skus):
        cost = Decimal(spare_cost_paise + idx) / Decimal("100")
        expected_shielded += cost
        rows.append(
            {
                "sku_code": spare,
                "item_name": f"Critical Breakdown Spare {spare}",
                "qty_on_hand": "1",
                "unit_cost_inr": str(cost),
                "last_movement_date": "2024-01-15",  # > 365 days idle
            }
        )

    reg_cost = Decimal(regular_cost_paise) / Decimal("100")
    rows.append(
        {
            "sku_code": "REG-STAGNANT-900",
            "item_name": "Standard Stagnant Raw Material",
            "qty_on_hand": "2",
            "unit_cost_inr": str(reg_cost),
            "last_movement_date": "2024-02-10",  # > 365 days idle
        }
    )

    report = run_7_rule_erp_sanitizer(pl.DataFrame(rows), audit_as_of=AUDIT_DATE)
    assert report.shielded_spares_value_inr == expected_shielded
    assert report.idle_180d_value_inr == reg_cost * Decimal("2")


@settings(max_examples=250, deadline=None)
@given(
    prefixes=st.lists(st.sampled_from(["=", "+", "-", "@", "\t", "\r", "|", " "]), min_size=1, max_size=6),
    body=st.from_regex(r"[A-Z]{2,5}-[0-9]{2,4}", fullmatch=True),
)
def test_hypothesis_250_owasp_formula_stripping(prefixes, body):
    malicious = "".join(prefixes) + body
    cleaned = strip_owasp_formula_prefix(malicious)
    assert cleaned == body
    assert not re.match(r"^[\s\x00-\x1f]*[=+\-@\t\r|]", cleaned)


@settings(max_examples=250, deadline=None)
@given(
    invoices_spec=st.lists(
        st.tuples(
            st.booleans(),  # is_micro_or_small
            st.booleans(),  # written_agreement
            st.integers(min_value=1, max_value=120),  # age_at_fy_end
            st.booleans(),  # paid_before_fy_end
            st.integers(min_value=100, max_value=10_000_000),  # amount_paise
        ),
        min_size=1,
        max_size=15,
    )
)
def test_hypothesis_250_p5_section_43b_h_ageing(invoices_spec):
    fy_end = date(2026, 3, 31)
    invoices = []
    for idx, (is_msme, has_written, age_days, paid_before, amt_paise) in enumerate(invoices_spec):
        acc_date = fy_end - timedelta(days=age_days)
        pay_date = (fy_end - timedelta(days=1)) if paid_before else None
        invoices.append(
            MsmePayableInvoice(
                invoice_id=f"INV-MSME-{idx}",
                vendor_hash=f"VND_{idx:016X}",
                is_micro_or_small=is_msme,
                written_agreement=has_written,
                acceptance_date=acc_date,
                payment_date=pay_date,
                amount_inr=Decimal(amt_paise) / Decimal("100"),
            )
        )

    res = compute_p5_section_43b_h_decimal(invoices, fiscal_year_end=fy_end)
    assert res["disallowed_43b_h_inr"] + res["compliant_msme_payables_inr"] == res["total_msme_payables_inr"]


def test_g1_to_g8_poka_yoke_gates_complete():
    assert len(WORKBOOK_8_TABS) == 8
    assert len(CRITICAL_18_CNC_VMC_SPARES) == 18
    assert "SP-2210" in DEFAULT_PROTECTED_SPARE_SKUS

    valid_hash = "a" * 64
    now_utc = datetime(2026, 12, 1, 10, 0, 0, tzinfo=timezone.utc)
    base_kwargs = {
        "raw_input_sha256": valid_hash,
        "clean_output_sha256": valid_hash,
        "workbook_sheet_count": 8,
        "cfo_brief_present": True,
        "sp_2210_shield_verified": True,
        "reconciled_stock_value_inr": Decimal("68500000.00"),
        "reported_total_value_inr": Decimal("68500000.00"),
        "delcert_purge_scheduled_utc": now_utc + timedelta(days=14),
        "audit_completed_utc": now_utc,
    }
    assert PokaYokeReleaseGateInput(**base_kwargs).workbook_sheet_count == 8

    cases = [
        ({"raw_input_sha256": "bad"}, "G1_PROVENANCE_HASH_INVALID"),
        ({"workbook_sheet_count": 6}, "G2_WORKBOOK_SHEET_COUNT_NOT_8"),
        ({"cfo_brief_present": False}, "G3_CFO_BRIEF_MISSING"),
        ({"sp_2210_shield_verified": False}, "G4_SP2210_SHIELD_UNVERIFIED"),
        ({"reported_total_value_inr": Decimal("68500000.01")}, "G5_MATH_MISMATCH"),
        (
            {
                "reconciled_stock_value_inr": Decimal("-1.00"),
                "reported_total_value_inr": Decimal("-1.00"),
            },
            "G6_NEGATIVE_TOTAL_VALUE",
        ),
        ({"delcert_purge_scheduled_utc": now_utc}, "G7_DELCERT_PURGE_NOT_AFTER_AUDIT"),
        ({"delcert_purge_scheduled_utc": now_utc + timedelta(days=15)}, "G8_DELCERT_WINDOW_EXCEEDS_14_DAYS"),
    ]
    for override, expected_err in cases:
        with pytest.raises(ValueError, match=expected_err):
            PokaYokeReleaseGateInput(**{**base_kwargs, **override})


def test_data_separation_public_vs_internal_qa_op_2026_001():
    assert PUBLIC_SHOWCASE_BENCHMARK["sku_count"] == 1420
    assert PUBLIC_SHOWCASE_BENCHMARK["book_stock_inr"] == Decimal("68500000.00")
    assert INTERNAL_QA_BATCH_OP_2026_001["batch_id"] == "OP-2026-001"
    assert INTERNAL_QA_BATCH_OP_2026_001["sku_count"] == 420
    assert INTERNAL_QA_BATCH_OP_2026_001["book_stock_inr"] == Decimal("98700000.00")

    src_root = pathlib.Path("src")
    for p in src_root.rglob("*"):
        if p.is_file() and p.suffix in {".ts", ".tsx", ".js", ".jsx"} and "src/tests/" not in str(p):
            content = p.read_text(encoding="utf-8", errors="ignore")
            assert "OP-2026-001" not in content, f"QA batch leaked into UI file {p}"
            assert "9.87 Cr" not in content, f"QA figure leaked into UI file {p}"


def test_cli_stdin_bridge_roundtrip():
    out = execute_deterministic_audit_payload(
        {
            "plantCode": "AMBATTUR-01",
            "auditAsOf": "2026-12-01",
            "clientSalt": "op-unit-test",
            "rows": [
                {
                    "Part_ID": "=CMD|SKU-100",
                    "Part_Description": "SS316 Forged Flange",
                    "Closing_Stock_Qty": "1,000",
                    "Unit_Cost_INR": "₹1,450.50",
                    "Last_Movement_Date": "15/01/2026",
                    "vendor_name": "Sri Murugan Steels",
                },
                {
                    "Part_ID": "MRO-SIEM-PLC-840D",
                    "Part_Description": "Siemens Sinumerik 840D Board",
                    "Closing_Stock_Qty": "1",
                    "Unit_Cost_INR": "₹5,40,000.00",
                    "Last_Movement_Date": "10/01/2025",
                    "vendor_name": "Siemens Industrial Spares",
                },
            ],
            "msmeInvoices": [
                {
                    "invoice_id": "INV-1",
                    "vendor_hash": "VND_1234567890ABCDEF",
                    "is_micro_or_small": True,
                    "written_agreement": False,
                    "acceptance_date": "2026-11-01",
                    "amount_inr": "125000.00",
                }
            ],
        }
    )
    assert out["ok"] is True
    assert out["workbookTabCount"] == 8
    assert out["strippedPiiColumns"] == ["vendor_name"]
    assert Decimal(out["metricsInr"]["total_book_value_inr"]) == Decimal("1990500.00")
    assert Decimal(out["metricsInr"]["idle_180d_non_spare_inr"]) == Decimal("1450500.00")
    assert Decimal(out["metricsInr"]["shielded_spares_inr"]) == Decimal("540000.00")
    assert Decimal(out["p5Section43bh"]["disallowed_43b_h_inr"]) == Decimal("125000.00")
