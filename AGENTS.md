# AGENTS.md — Operationalyst-7

Owner: C.JONES SNOWIN | Snowin Ventures (Chennai, Tamil Nadu)
MSME: UDYAM-TN-02-0444630 | 0% GST Bill of Supply (No GSTIN)
Live Site: https://operationalyst.com | Active Repo: Operationalyst-7 | Branch: main

## 1. Non-Negotiable Math & Audit Laws
- ZERO LLM MATH: AI models never calculate totals, ageing, carrying burn, DP risk, or freight leaks.
- All financial math runs in fixed-point Python `Decimal` (Polars, Pydantic, openpyxl). Zero floats.
- P1–P5 Formulas:
  - P1: 180+ day dead/slow stock and 22% annual CC/OD + storage carrying burn.
  - P2: OTIF vs. DIO working-capital drag.
  - P3: Freight rate-card leakage and HT-I power/logistics variance.
  - P4: CARO 2020 Clause 3(ii)(b) Bank DP haircut risk and bin drift.
  - P5: Section 43B(h) MSME payables ageing.
- CRITICAL SPARES SHIELD: Always lock `SP-2210` and all 18 critical CNC/VMC breakdown spares out of scrap/liquidation lists.

## 2. 7-Rule Indian ERP Sanitizer (Tally Prime, SAP, Busy)
1. Strip Indian comma formatting (`1,25,000.00`) and currency symbols safely.
2. Normalize `DD-MM-YYYY` and `DD/MM/YY` dates cleanly.
3. Reject or quarantine blank or malformed SKU keys.
4. Handle negative stock and credit notes without breaking totals.
5. Deduplicate repeated voucher/item rows deterministically.
6. Enforce the 6-column minimal intake schema with zero ERP login.
7. Strip OWASP CSV formula prefixes (`=`, `+`, `-`, `@`, tab, CR) on every text cell before Excel export.

## 3. Data Separation Law (Never Cross-Mix)
- Public Web Showcase (UI & Sample Benchmark):
  1,420 SKUs | ₹6.85 Cr book stock | ₹1.18 Cr cash trap | ₹25.96L/yr burn | ₹88.50L DP risk | ₹9.40L/yr freight leak | ₹24.50L shielded spares.
- Internal QA Batch (`OP-2026-001` — Tests Only):
  420 SKUs | ₹9.87 Cr book stock | ₹2.03 Cr dead stock | ₹44.62L/yr burn | ₹27.40L bin shortage.

## 4. 8-Point Poka-Yoke Release Gates (G1–G8)
No workbook or brief ships unless all 8 pass:
G1 paise reconciliation | G2 zero NaN/Inf | G3 spares shield intact | G4 formula-injection clean | G5 vendor names SHA-256 hashed | G6 schema valid | G7 all 8 tabs complete | G8 audit trail logged.

## 5. Active Repository Map
- `src/components/CanonicalCsvSandboxPanel.tsx` (in-browser CSV sanitizer + SHA-256 vendor strip)
- `scripts/generate-assets.js` and `.stitch`
- `engine/`, `tests/`, `cloud/` (v2.1 Python Decimal audit engine, 250-ledger Hypothesis/pytest suite, Cloud Run deploy)
- `.github/workflows/operationalyst-supervision.yml`

## 6. Assigned Skills & Boundaries
- Code Review & Math Audit: `elephant-goldfish-agent`
- Frontend UI: `agent-frontend` (70-22-8 palette: `#000000`/Obsidian Navy, Slate White, Signal Amber `#F59E0B`, zero bright green)
- PR Planning: `agent-planner-software`
- Database: `agent-prisma` is STANDBY ONLY until Phase 2.

## 7. Verification Commands
- Frontend: `npm ci && npm run build`
- Python tests: `pytest -q`

## 8. Never Do
- Never add GST or a GSTIN to bills or pricing.
- Never commit API keys, raw client CSVs, or unhashed vendor names.
- Never force-push `main` or ship failing G1–G8 gates.
