# Operationalyst — Deterministic Manufacturing Audit Engine

## 1. Strict 5-Column Input CSV Contract
Accept and validate only these 5 supplier-stripped columns (with deterministic Tally Prime / SAP / Busy header alias normalization):
- `Part_ID` (`sku_code`): Alphanumeric SKU identifier (string)
- `Part_Description` (`item_name`): Item description (string)
- `Closing_Stock_Qty` (`qty_on_hand`): Physical closing stock balance (`Decimal(38, 6)`)
- `Unit_Cost_INR` (`unit_cost_inr`): Unit cost in INR (`Decimal(38, 6)` or integer paise — NEVER binary float)
- `Last_Movement_Date` (`last_movement_date`): Parse `YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, `DD/MM/YY`, and `DD-MMM-YYYY`

Immediately reject, strip, or client-side SHA-256 hash (`VND_<16-HEX>`) any column containing `vendor_name`, `supplier_name`, `party_gstin`, or `vendor_phone`, and strip recursive OWASP formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`, `|`).

## 2. Mandatory 8-Tab Statutory .XLSX Workbook Output (G2 Gate)
1. `01_Exec_Health`: Executive GL reconciliation (`Closing_Stock_Qty * Unit_Cost_INR`, 0 paise variance), net cash trap, carrying burn, and DP exposure.
2. `02_Idle_180d_Hitlist`: Isolate non-spare stagnant inventory where `(Audit_Date - Last_Movement_Date) > 180` days, excluding protected `Retain` spares.
3. `03_CARO_Bank_DP`: CARO 2020 Clause 3(ii)(a) variance (<10% check) and Clause 3(ii)(b) 75% Bank Drawing Power haircut exposure.
4. `04_AS2_NRV_Ageing`: Classify into AS-2 / Ind AS 2 brackets (`0-90d` Active, `91-180d` Slow-Moving, `181-365d` Non-Moving, `>365d` Obsolete, plus quarantined spares) and compute 22.0%/yr burn (`11.5%` OD + `4.5%` space + `2.5%` insurance + `3.5%` scrap).
5. `05_Freight_Audit`: P3 corridor rate-card overbilling, LR duplicates, and detention audit.
6. `06_Spares_Guard`: Lock `SP-2210` and all 18 critical CNC/VMC breakdown spares as `Retain` (`SHIELDED`), shielding them from disposal hitlists.
7. `07_Reorder_Cap`: Freeze open auto-replenishment POs / Min-Max / EOQ triggers on stagnant >120d items.
8. `08_Audit_Trail`: SHA-256 provenance digest (`raw_input_sha256` / `clean_output_sha256`), duplicate merges, Day-14 `DELCERT` purge SLA, and Founder `UDYAM-TN-02-0444630` `0% GST Bill of Supply` sign-off (`C.JONES SNOWIN`).
