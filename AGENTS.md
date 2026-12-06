# Operationalyst-7 Autonomous Engineering & Audit Constitution (`AGENTS.md`)

**Owner**: C.JONES SNOWIN | Snowin Ventures (Chennai, Tamil Nadu)  
**MSME Registration**: `UDYAM-TN-02-0444630` | **Invoicing**: `0% GST Bill of Supply` (No GSTIN)  
**Live Site**: `https://operationalyst.com` | **Active Repository**: `Operationalyst-7` | **Branch**: `main`

---

## 1. Non-Negotiable Math & Audit Laws (Zero LLM Math)
- **ZERO LLM MATH**: AI models never calculate totals, ageing, carrying burn, DP risk, freight leaks, or statutory tax disallowances.
- **Python Decimal Only**: All authoritative financial arithmetic executes in fixed-point Python `Decimal` (`Decimal(38, 6)` via `Polars`, `Pydantic`, `openpyxl`) inside [`engine/`](engine/validation_gate.py). Raw IEEE-754 `float` inputs and casts are strictly rejected (`0` paise drift).
- **P1–P5 Deterministic Formulas**:
  - **P1 — Inventory Stagnation & Carrying Burn**: Isolate `>180`-day idle stock and compute `22.0%/yr` carrying cost drain (`11.5%` OD interest + `4.5%` warehouse space + `2.5%` insurance + `3.5%` scrap/damage).
  - **P2 — Dual-Gate OTIF & DIO Drag**: Measure Gate 1 (factory dispatch vs. promised date) and Gate 2 (customer delivery vs. promised date) alongside Days Inventory Outstanding working-capital drag.
  - **P3 — Freight Rate-Card & Detention Audit**: Audit LR duplicates, contracted slab overbilling, and detention free-window overcharges + logistics/HT-I variance.
  - **P4 — CARO 2020 Clause 3(ii)(a)/(b) & Bin Variance**: Physical vs. book inventory variance (`<10%` statutory threshold) and `75%` Bank Drawing Power (DP) haircut exposure.
  - **P5 — Section 43B(h) MSME Payables Ageing**: Track Income Tax Act Section 43B(h) Micro & Small Enterprise supplier credit windows (`15` days without written agreement / `45` days maximum with written agreement) to flag statutory expense disallowance risk before March 31.
- **CRITICAL SPARES SHIELD**: Always lock `SP-2210` and all **18 critical CNC/VMC breakdown spares** (`₹24.50L` in `06_Spares_Guard`) out of scrap, disposal, or liquidation hitlists.

## 2. 7-Rule Indian ERP Sanitizer (Tally Prime, SAP, Busy)
1. **R1 Schema**: Enforce canonical column contract (with deterministic Tally/SAP/Busy header alias mapping) and reject missing columns.
2. **R2 Whitespace & SKU Normalization**: Trim whitespace, strip control characters, and uppercase `sku_code` / `Part_ID`.
3. **R3 Currency & Indian Comma Normalization**: Parse Indian comma notation (`1,23,456.78`) and `₹`/`INR`/`Rs.` prefixes cleanly into `Decimal(38, 6)` while preserving negative signs for quarantine/credit notes.
4. **R4 Date & Anomaly Quarantine**: Normalize `YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, `DD/MM/YY`, and `DD-MMM-YYYY`; quarantine blank SKUs, negative non-protected stock, negative unit costs, and ghost stock (`>1,000,000` qty).
5. **R5 Deterministic Deduplication**: Deduplicate repeated voucher/item rows deterministically (`maintain_order=True`, `keep="first"`).
6. **R6 Client-Side SHA-256 Vendor PII Stripping**: Immediately reject, drop, or SHA-256-hash (`VND_<16-HEX>`) `vendor_name`, `supplier_name`, `party_gstin`, and `vendor_phone` in-browser via Web Crypto before transmission.
7. **R7 Recursive OWASP CSV Formula Stripping**: Strip/neutralize recursive leading `=`, `+`, `-`, `@`, `\t`, `\r`, and `|` formula/DDE prefixes on every text cell prior to XLSX/CSV export.

## 3. Strict Data Separation Law (Never Cross-Mix)
- **Public Web Showcase (`src/` UI & Sample Benchmark)**:
  `1,420 SKUs` | `₹6.85 Cr` book stock | `₹1.18 Cr` net cash trap | `₹25.96L/yr` burn | `₹88.50L` DP risk | `₹9.40L/yr` freight leak | `₹24.50L` shielded spares (18 critical CNC/VMC spares).
- **Internal QA Batch (`OP-2026-001` — Tests Only)**:
  `420 SKUs` | `₹9.87 Cr` book stock | `₹2.03 Cr` dead stock | `₹44.62L/yr` burn | `₹27.40L` bin shortage.
  *Never reference `OP-2026-001` or `₹9.87 Cr` / `44.62L` / `27.40L` anywhere inside `src/` UI components.*

## 4. 8-Point Poka-Yoke Release Gates (`G1`–`G8`) & 8-Tab Statutory Workbook
No workbook or executive brief ships unless all 8 Poka-Yoke gates pass:
- **G1**: Valid 64-hex SHA-256 `raw_input_sha256` & `clean_output_sha256` provenance digests
- **G2**: Exact `8`-tab statutory workbook completeness (`01_Exec_Health`, `02_Idle_180d_Hitlist`, `03_CARO_Bank_DP`, `04_AS2_NRV_Ageing`, `05_Freight_Audit`, `06_Spares_Guard`, `07_Reorder_Cap`, `08_Audit_Trail`)
- **G3**: 2-Page A4 CFO/MD Brief present
- **G4**: `SP-2210` + 18 Critical CNC/VMC Spares Shield verified
- **G5**: Zero-paise ledger reconciliation (`reconciled_stock_value_inr == reported_total_value_inr`)
- **G6**: Non-negative reconciled total book value (`>= Decimal("0")`) & zero `NaN`/`Inf`
- **G7**: `delcert_purge_scheduled_utc > audit_completed_utc`
- **G8**: `delcert_purge_scheduled_utc <= audit_completed_utc + 14 days` (Cloud KMS Day-14 `DELCERT` purge window)

## 5. Active Repository Map & Cloud Architecture
- `src/components/CanonicalCsvSandboxPanel.tsx` & `src/engines/operationalystCanonicalEngines.ts` (RFC-4180 CSV intake + browser Web Crypto `SHA-256` vendor stripping + OWASP formula sanitization)
- `engine/` (`validation_gate.py`, `cli.py`) — Authoritative Python `Decimal` engine wired via `server.ts` (`OP-11`)
- `tests/` (`test_validation_gate.py`, `test_hypothesis_250_ledgers.py`) — Unit + 250-ledger Hypothesis property suite
- `cloud/` (`Dockerfile`, `deploy_asia_south1.sh`) — Mumbai (`asia-south1`) Cloud Run worker + Day-14 Cloud KMS `DELCERT` purge
- `scripts/supervision-gate.mjs` & `.github/workflows/operationalyst-supervision.yml`

## 6. Assigned Skills, Palette & Database Boundaries
- **Workflow Skills** (`.agents/skills/`): `audit-reconcile`, `conductor`, `ralph-loop`, `coderabbit-review`
- **70-22-8 Industrial Palette**: `70%` `#000000` / Obsidian Navy (`#0B1320`, `#0F172A`), `22%` Slate White (`#F8FAFC`, `#CBD5E1`), `8%` Signal Amber (`#F59E0B`). **Zero bright green (`emerald-*`, `#10b981`, `#34d399`)** permitted in `src/`.
- **Database Boundary**: `agent-prisma` is **STANDBY ONLY** until Phase 2.
- **Commercial Tiers & 14-Team Matrix**: Tier 0 (Free Diagnostic Sandbox), Tier 1 (48-Hour Executive Diagnostic), Tier 2 (Monthly Watchdog Retainer), Tier 3 (CA & Advisory Partner Network); 14-Team Institutional Operating System across Working Capital, OTIF, Freight, Bin Variance, PPV, Scrap, Debit Notes, Customer Deductions, MRO, GST/E-Way, Labour, Energy, Packaging, and CA Governance.

## 7. Security & Verification Mandates (`OP-11`, `OP-13`, `OP-14`)
- **OP-11**: Authoritative financial math routes through Python `engine/` (`Decimal`), never JS floats alone.
- **OP-13**: Recursive OWASP CSV/Excel formula prefix neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`, `|`) in both Python and TypeScript.
- **OP-14**: Fail-closed `ADMIN_ACCESS_KEY` (zero hardcoded dev fallback keys), plant-scoped RBAC on `/api/plant-workspaces*` & `/api/audit-events*`, and universal API rate limiting.
- **Verification**: `PYTHONPATH=. pytest -v tests/`, `node scripts/supervision-gate.mjs`, `npm run lint`, `npm run build`, `npx tsx --test firestore.rules.test.ts src/tests/domain_logic.test.ts`.
- **Never Do**: Never add GST or a GSTIN to bills (`0% GST Bill of Supply` only); never commit API keys, raw client CSVs, or unhashed vendor names; never force-push `main` or merge failing gates.
