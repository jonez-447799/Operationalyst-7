---
name: conductor
description: Orchestrates end-to-end Operationalyst-7 engineering changes using a strict spec -> plan -> implement -> verify lifecycle. Use when building features, refactoring engines, or fixing multi-layer bugs across Python and TypeScript. Don't use for simple one-line Q&A or read-only repository lookups.
---

# Conductor — Spec -> Plan -> Implement -> Verify

Structured delivery workflow for `Operationalyst-7` ensuring constitutional invariants before any diff is written or merged.

## Phase 1: Spec & Constitutional Check
1. Read `AGENTS.md` and `docs/ARCHITECTURE_STANDARDS.md` to anchor requirements against:
   - **Zero LLM Math**: All authoritative financial arithmetic runs in Python `Decimal` (`engine/`), never IEEE-754 `float`.
   - **P1–P5 Coverage**: P1 (Dead Stock >180d + 22% carrying burn), P2 (OTIF vs DIO drag), P3 (Freight rate-card/detention), P4 (CARO 2020 Clause 3(ii)(b) 75% Bank DP + bin variance), P5 (Section 43B(h) MSME payables `15d`/`45d` ageing).
   - **Critical Spares Shield**: Always protect `SP-2210` and the 18 CNC/VMC breakdown spares.
   - **Data Separation Law**: Never mix Internal QA batch `OP-2026-001` (`420 SKUs`, `₹9.87 Cr`) into `src/` public UI (`1,420 SKUs`, `₹6.85 Cr`).
   - **70-22-8 Industrial Palette**: `#000000` / Obsidian Navy, Slate White, Signal Amber (`#F59E0B`), **zero bright green** (`emerald-*`, `#10b981`, `#34d399`).
   - **Database Boundary**: Keep `agent-prisma` on **STANDBY** until Phase 2.
   - **Invoicing Boundary**: `UDYAM-TN-02-0444630` — **0% GST Bill of Supply** (C.JONES SNOWIN, no GSTIN).

## Phase 2: Plan
1. Map every touched file across `engine/`, `tests/`, `cloud/`, `server.ts`, `src/`, and `.github/workflows/`.
2. Identify security boundaries (OP-11 Python Decimal bridge, OP-13 OWASP CSV formula stripping, OP-14 fail-closed auth, plant-scoped RBAC, and API rate limiting).
3. Define exact acceptance commands before writing code.

## Phase 3: Implement
1. Make minimal, surgical edits aligned with the plan.
2. Never introduce fallback dev admin keys (`operationalyst-local-dev-key`), bright green CSS tokens, or unescaped spreadsheet cells.

## Phase 4: Verify
1. Run `ralph-loop` verification commands (`pytest -v tests/`, `node scripts/supervision-gate.mjs`, `npm run lint`, `npm run build`, `npx tsx --test firestore.rules.test.ts src/tests/domain_logic.test.ts`).
2. Run `coderabbit-review` checklist prior to opening or updating a PR.
