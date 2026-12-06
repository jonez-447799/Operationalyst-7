#!/usr/bin/env python3
import argparse
import json
import pathlib
import re
import sys

REQUIRED_6_SHEETS = {
    "01_Health",
    "02_Idle_180d",
    "03_Pareto_Top25",
    "04_AS2_Ageing",
    "05_Burn_Cost",
    "06_Spares_Guard",
}

REQUIRED_8_SHEETS = {
    "01_Exec_Health",
    "02_Idle_180d_Hitlist",
    "03_CARO_Bank_DP",
    "04_AS2_NRV_Ageing",
    "05_Freight_Audit",
    "06_Spares_Guard",
    "07_Reorder_Cap",
    "08_Audit_Trail",
}


def respond(decision="allow", reason=None):
    out = {"decision": decision}
    if reason:
        out["reason"] = reason
    sys.stdout.write(json.dumps(out))
    sys.exit(0)


def check_code(path: str, code: str) -> str | None:
    if path.endswith((".py", ".ts", ".tsx", ".js", ".mjs")):
        if re.search(
            r"float\s*\(\s*.*?(Unit_Cost_INR|Closing_Stock_Qty|book_value|unit_cost_inr|qty_on_hand)",
            code,
        ):
            return (
                "Use Decimal or integer paise for Unit_Cost_INR, Closing_Stock_Qty,"
                " and book_value — never float()."
            )
        if re.search(
            r"['\"](vendor_name|supplier_name|party_gstin|vendor_phone)['\"]",
            code,
            re.IGNORECASE,
        ):
            lower = code.lower()
            if (
                "drop" not in lower
                and "redact" not in lower
                and "reject" not in lower
                and "strip_vendor_identifier" not in lower
                and "sha256" not in lower
                and "sha-256" not in lower
            ):
                return (
                    "Privacy violation: strip, reject, or SHA-256 hash supplier PII"
                    " columns before processing."
                )
        if "01_Exec_Health" in code:
            missing = [s for s in REQUIRED_8_SHEETS if s not in code]
            if missing:
                return (
                    "8-Sheet statutory workbook incomplete — missing:"
                    f" {', '.join(sorted(missing))}"
                )
        elif "01_Health" in code:
            missing = [s for s in REQUIRED_6_SHEETS if s not in code]
            if missing:
                return (
                    "6-Sheet workbook incomplete — missing:"
                    f" {', '.join(sorted(missing))}"
                )
    return None


def check_text(text: str) -> str | None:
    if re.search(r"\b(TODO|TBD|PLACEHOLDER|DUMMY_VALUE)\b", text):
        return (
            "Replace all TODO/TBD placeholders with exact reconciled figures"
            " before finishing."
        )
    return None


def run_cli(args: argparse.Namespace) -> int:
    if args.check_file:
        target = pathlib.Path(args.check_file)
        if not target.is_file():
            sys.stderr.write(f"[operationalyst_gate] File not found: {target}\n")
            return 2
        content = target.read_text(encoding="utf-8", errors="replace")
        err = check_code(str(target), content)
        if err:
            sys.stdout.write(json.dumps({"decision": "deny", "reason": err}) + "\n")
            return 1
        err_text = check_text(content)
        if err_text:
            sys.stdout.write(
                json.dumps({"decision": "deny", "reason": err_text}) + "\n"
            )
            return 1
        sys.stdout.write(json.dumps({"decision": "allow"}) + "\n")
        return 0

    if args.check_text is not None:
        candidate = pathlib.Path(args.check_text)
        text = (
            candidate.read_text(encoding="utf-8", errors="replace")
            if candidate.is_file()
            else args.check_text
        )
        err = check_text(text)
        if err:
            sys.stdout.write(json.dumps({"decision": "deny", "reason": err}) + "\n")
            return 1
        sys.stdout.write(json.dumps({"decision": "allow"}) + "\n")
        return 0

    return -1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description=(
            "Operationalyst audit guardrail checker (supports both Gemini CLI"
            " hook stdin JSON and CLI --check-file / --check-text)."
        )
    )
    parser.add_argument(
        "--check-file",
        help="Validate a source file for Decimal math, PII stripping, 6/8-sheet completeness, and placeholders.",
    )
    parser.add_argument(
        "--check-text",
        help="Validate a text file path or inline string for unresolved TODO/TBD/PLACEHOLDER/DUMMY_VALUE markers.",
    )
    parsed = parser.parse_args()

    cli_rc = run_cli(parsed)
    if cli_rc >= 0:
        sys.exit(cli_rc)

    try:
        data = json.load(sys.stdin)
        event = data.get("hook_event_name", "")

        if event == "BeforeTool":
            inp = data.get("tool_input", {})
            path = str(inp.get("file_path", inp.get("path", "")))
            code = str(inp.get("content", inp.get("new_string", "")))
            err = check_code(path, code)
            if err:
                respond("deny", err)

        elif event == "AfterAgent" and not data.get("stop_hook_active", False):
            text = data.get("prompt_response", "")
            err = check_text(text)
            if err:
                respond("deny", err)

        respond("allow")
    except Exception as exc:
        sys.stderr.write(f"[operationalyst_gate] Warning: {exc}\n")
        respond("allow")
