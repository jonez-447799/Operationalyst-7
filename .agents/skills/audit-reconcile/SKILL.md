---
name: audit-reconcile
description: Validates a 5-column ERP stock CSV export against Operationalyst's strict input contract and runs or generates the deterministic P1–P5 8-tab (or legacy 6-sheet) audit reconciliation using exact Decimal INR math. Use when auditing stock CSVs, checking reconciliation totals, or generating audit workbooks. Don't use for frontend UI restyling or unrelated web browsing.
---

# Operationalyst Audit Reconcile

Deterministic P1–P5 stock CSV validation and 8-tab statutory (plus legacy 6-sheet) audit reconciliation workflow (converted from `.gemini/commands/audit/reconcile.toml` with `.gemini/hooks/operationalyst_gate.py` and `.gemini/policies/audit.toml` guardrails folded in).

## 1. Execution & Sandbox Policy (from `audit.toml`)
- **Zero Data Exfiltration (Deny)**: Never invoke web search or web fetch tools (`google_search`, `google:browse`) or outbound network shell commands (`curl`, `wget`, `scp`, `rsync`, `nc`, `ssh`, `Invoke-WebRequest`) while auditing stock CSVs.
- **Destructive Command Block (Deny)**: Never execute recursive force-delete commands (`rm -rf`, `rm -fr`).
- **Approved Local Tooling (Allow)**: Use local `python3`, `pytest`, and read-only `git status`, `git diff`, `git log`.
- **Explicit User Approval Gate (Ask User)**: Ask the user for explicit approval before running `git push`, `git reset`, `git clean`, or `git checkout`.

## 2. CSV Intake Inspection Workflow (from `reconcile.toml`)
1. Inspect the first 20 lines and row count of the target CSV export:
   ```bash
   head -n 20 <csv_path> && wc -l <csv_path>
   ```
2. Validate the strict 5-column supplier-stripped contract (supporting Tally Prime, SAP, Busy aliases):
   - `Part_ID` (`sku_code`)
   - `Part_Description` (`item_name`)
   - `Closing_Stock_Qty` (`qty_on_hand`)
   - `Unit_Cost_INR` (`unit_cost_inr`)
   - `Last_Movement_Date` (`last_movement_date`)
3. Flag any missing required columns, date format issues (`YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, `DD/MM/YY`, `DD-MMM-YYYY`), or forbidden supplier PII columns (`vendor_name`, `supplier_name`, `party_gstin`, `vendor_phone`) and reject or SHA-256-hash PII (`VND_<16-HEX>`) before processing.
4. Strip OWASP CSV formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`, `|`) recursively on all string cells before export.
5. Execute or generate the deterministic Python `Decimal` reconciliation (`python3 -m engine.cli --stdin` or `engine/validation_gate.py`) covering the 8-tab statutory workbook (`01_Exec_Health`, `02_Idle_180d_Hitlist`, `03_CARO_Bank_DP`, `04_AS2_NRV_Ageing`, `05_Freight_Audit`, `06_Spares_Guard`, `07_Reorder_Cap`, `08_Audit_Trail`) — or legacy 6-sheet hitlist (`01_Health`..`06_Spares_Guard`) — with 0-paise GL reconciliation, AS-2/CARO 2020 Clause 3(ii) brackets (`0-90d`, `91-180d`, `181-365d`, `>365d`), 22.0%/yr carrying burn (`11.5%` OD + `4.5%` space + `2.5%` insurance + `3.5%` scrap), P5 Section 43B(h) MSME payables ageing, and critical CNC/VMC spares `Retain` shielding (`SP-2210` + 18 CNC/VMC breakdown spares).

## 3. Code & Output Guardrails (from `operationalyst_gate.py`)
- **Zero Float Math**: Never use `float(...)` on `Unit_Cost_INR`, `Closing_Stock_Qty`, or `book_value`; use `Decimal` or integer paise only.
- **PII Exclusion**: Reject, drop, redact, or SHA-256-hash (`strip_vendor_identifier`) any `vendor_name`, `supplier_name`, `party_gstin`, or `vendor_phone` column before ingestion.
- **Workbook Completeness**: Verify all 8 statutory tabs (`01_Exec_Health`..`08_Audit_Trail`) or all 6 legacy tabs (`01_Health`..`06_Spares_Guard`) are present and pass G1–G8 Poka-Yoke release gates.
- **No Unresolved Placeholders**: Never leave `TODO`, `TBD`, `PLACEHOLDER`, or `DUMMY_VALUE` in reconciliation outputs.
- **Pre-Finish Gate Check**: Run the bundled gate script before finishing any code or workbook generator edit:
  ```bash
  python3 .agents/skills/audit-reconcile/scripts/operationalyst_gate.py --check-file <target_file>
  ```
  And verify any generated output text via `--check-text <output_file_or_text>`.
