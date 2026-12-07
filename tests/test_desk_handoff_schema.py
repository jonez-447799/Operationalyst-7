import copy
import json
from pathlib import Path
from jsonschema import Draft202012Validator


SCHEMA_PATH = Path(__file__).resolve().parent.parent / "schemas" / "op_desk_handoff_v5.json"

EXPECTED_DESKS = [f"OP-0{i}" for i in range(10)]
EXPECTED_WORKBOOK_TABS = [
    "01_Exec_Health",
    "02_Idle_180d_Hitlist",
    "03_CARO_Bank_DP",
    "04_AS2_NRV_Ageing",
    "05_Freight_Audit",
    "06_Spares_Guard",
    "07_Reorder_Cap",
    "08_Audit_Trail",
]
EXPECTED_GATES = [f"G{i}" for i in range(1, 9)]


def _load_schema() -> dict:
    return json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))


def _valid_payload(from_desk: str = "OP-00", to_desk: str = "OP-09") -> dict:
    return {
        "schema_version": "5.0.0",
        "handoff_id": "HO-20261206-0001",
        "from_desk": from_desk,
        "to_desk": to_desk,
        "brand_firewall": "OPERATIONALYST_ONLY",
        "founder": "C.JONES SNOWIN",
        "math_mode": "PYTHON_DECIMAL_EXACT",
        "created_utc": "2026-12-06T09:00:00Z",
        "notes": "Deterministic audit handoff validated with zero vendor PII.",
        "audit": {
            "audit_id": "AUDIT-PLANT01-0001",
            "audit_completed_utc": "2026-12-06T09:00:00Z",
            "raw_input_sha256": "a" * 64,
            "clean_output_sha256": "b" * 64,
            "sku_count": 1420,
            "workbook_tabs": list(EXPECTED_WORKBOOK_TABS),
        },
        "financials_inr": {
            "reported_total_value_inr": "68500000.000000",
            "reconciled_stock_value_inr": "68500000.000000",
            "net_cash_trap_inr": "11800000.000000",
            "carrying_burn_annual_inr": "2596000.000000",
            "bank_dp_risk_inr": "8850000.000000",
            "freight_leak_annual_inr": "940000.000000",
            "shielded_spares_value_inr": "2450000.000000",
            "msme_43bh_disallowance_risk_inr": "0.000000",
        },
        "spares_shield": {
            "anchor_sku": "SP-2210",
            "critical_spares_count": 18,
            "status": "SHIELDED",
        },
        "poka_yoke_gates": {
            gate: {"status": "PASS", "detail": "Verified deterministic invariant"}
            for gate in EXPECTED_GATES
        },
        "invoicing": {
            "invoice_type": "BILL_OF_SUPPLY",
            "gst_rate_percent": "0",
            "gstin_present": False,
            "udyam_registration": "UDYAM-TN-02-0444630",
            "founder_signoff": "C.JONES SNOWIN",
            "business": "Snowin Ventures",
        },
        "purge": {
            "purge_standard": "NIST_SP_800_88_REV2",
            "purge_window_days": 14,
            "audit_completed_utc": "2026-12-06T09:00:00Z",
            "delcert_purge_scheduled_utc": "2026-12-20T09:00:00Z",
            "delcert_id": "DELCERT-20261220-001",
            "delcert_sha256": "c" * 64,
            "purge_method": "CRYPTO_ERASE_KMS_KEY_DESTROY",
        },
    }


def test_op_desk_handoff_v5_draft202012_metaschema_and_constants():
    schema = _load_schema()
    assert schema["$schema"] == "https://json-schema.org/draft/2020-12/schema"
    Draft202012Validator.check_schema(schema)

    props = schema["properties"]
    defs = schema["$defs"]

    assert props["schema_version"]["const"] == "5.0.0"
    assert defs["desk_id"]["enum"] == EXPECTED_DESKS
    assert props["brand_firewall"]["const"] == "OPERATIONALYST_ONLY"
    assert props["founder"]["const"] == "C.JONES SNOWIN"
    assert props["math_mode"]["const"] == "PYTHON_DECIMAL_EXACT"
    assert defs["inr_decimal"]["type"] == "string"
    assert props["poka_yoke_gates"]["required"] == EXPECTED_GATES

    inv_props = props["invoicing"]["properties"]
    assert inv_props["invoice_type"]["const"] == "BILL_OF_SUPPLY"
    assert inv_props["gst_rate_percent"]["const"] == "0"
    assert inv_props["gstin_present"]["const"] is False
    assert inv_props["udyam_registration"]["const"] == "UDYAM-TN-02-0444630"
    assert inv_props["founder_signoff"]["const"] == "C.JONES SNOWIN"

    purge_props = props["purge"]["properties"]
    assert purge_props["purge_standard"]["const"] == "NIST_SP_800_88_REV2"
    assert purge_props["purge_window_days"]["const"] == 14

    spares_props = props["spares_shield"]["properties"]
    assert spares_props["anchor_sku"]["const"] == "SP-2210"
    assert spares_props["critical_spares_count"]["const"] == 18
    assert spares_props["status"]["const"] == "SHIELDED"

    tabs_prefix = props["audit"]["properties"]["workbook_tabs"]["prefixItems"]
    assert [item["const"] for item in tabs_prefix] == EXPECTED_WORKBOOK_TABS


def test_op_desk_handoff_v5_accepts_all_desks_op00_to_op09():
    validator = Draft202012Validator(_load_schema())
    for idx, desk in enumerate(EXPECTED_DESKS):
        next_desk = EXPECTED_DESKS[(idx + 1) % len(EXPECTED_DESKS)]
        payload = _valid_payload(from_desk=desk, to_desk=next_desk)
        errors = list(validator.iter_errors(payload))
        assert errors == [], f"Unexpected errors for {desk}->{next_desk}: {errors}"


def test_op_desk_handoff_v5_rejects_invalid_desks_brand_founder_and_math():
    validator = Draft202012Validator(_load_schema())
    base = _valid_payload()

    bad_from = copy.deepcopy(base)
    bad_from["from_desk"] = "OP-10"
    assert list(validator.iter_errors(bad_from))

    bad_to = copy.deepcopy(base)
    bad_to["to_desk"] = "INVALID"
    assert list(validator.iter_errors(bad_to))

    bad_brand = copy.deepcopy(base)
    bad_brand["brand_firewall"] = "UNRESTRICTED"
    assert list(validator.iter_errors(bad_brand))

    bad_founder = copy.deepcopy(base)
    bad_founder["founder"] = "UNKNOWN"
    assert list(validator.iter_errors(bad_founder))

    bad_math = copy.deepcopy(base)
    bad_math["math_mode"] = "LLM_FLOAT"
    assert list(validator.iter_errors(bad_math))

    bad_float_inr = copy.deepcopy(base)
    bad_float_inr["financials_inr"]["net_cash_trap_inr"] = 11800000.0
    assert list(validator.iter_errors(bad_float_inr))

    bad_formatted_inr = copy.deepcopy(base)
    bad_formatted_inr["financials_inr"]["net_cash_trap_inr"] = "₹1,18,00,000.00"
    assert list(validator.iter_errors(bad_formatted_inr))

    bad_extra_key = copy.deepcopy(base)
    bad_extra_key["vendor_name"] = "SYNTHETIC_REJECT"
    assert list(validator.iter_errors(bad_extra_key))


def test_op_desk_handoff_v5_rejects_gate_invoicing_workbook_and_purge_violations():
    validator = Draft202012Validator(_load_schema())
    base = _valid_payload()

    missing_g8 = copy.deepcopy(base)
    del missing_g8["poka_yoke_gates"]["G8"]
    assert list(validator.iter_errors(missing_g8))

    invalid_gate_status = copy.deepcopy(base)
    invalid_gate_status["poka_yoke_gates"]["G1"]["status"] = "SKIP"
    assert list(validator.iter_errors(invalid_gate_status))

    bad_gst_rate = copy.deepcopy(base)
    bad_gst_rate["invoicing"]["gst_rate_percent"] = "18"
    assert list(validator.iter_errors(bad_gst_rate))

    bad_gstin_flag = copy.deepcopy(base)
    bad_gstin_flag["invoicing"]["gstin_present"] = True
    assert list(validator.iter_errors(bad_gstin_flag))

    bad_udyam = copy.deepcopy(base)
    bad_udyam["invoicing"]["udyam_registration"] = "UDYAM-XX-00-0000000"
    assert list(validator.iter_errors(bad_udyam))

    bad_invoice_type = copy.deepcopy(base)
    bad_invoice_type["invoicing"]["invoice_type"] = "TAX_INVOICE"
    assert list(validator.iter_errors(bad_invoice_type))

    bad_purge_std = copy.deepcopy(base)
    bad_purge_std["purge"]["purge_standard"] = "AD_HOC"
    assert list(validator.iter_errors(bad_purge_std))

    bad_purge_days = copy.deepcopy(base)
    bad_purge_days["purge"]["purge_window_days"] = 30
    assert list(validator.iter_errors(bad_purge_days))

    short_tabs = copy.deepcopy(base)
    short_tabs["audit"]["workbook_tabs"].pop()
    assert list(validator.iter_errors(short_tabs))

    bad_spare_sku = copy.deepcopy(base)
    bad_spare_sku["spares_shield"]["anchor_sku"] = "OTHER-SKU"
    assert list(validator.iter_errors(bad_spare_sku))
