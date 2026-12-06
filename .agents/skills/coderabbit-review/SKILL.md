---
name: coderabbit-review
description: Performs a strict pre-merge security, mathematical invariant, and constitutional review of Operationalyst-7 diffs before PR creation or merge. Use when reviewing pull requests, staged changes, or release readiness. Don't use for initial UI prototyping or general documentation edits.
---

# CodeRabbit Review — Strict Pre-Merge Security & Math Gate

Pre-merge review checklist for `Operationalyst-7` diffs. Reject any diff that fails any item below.

## 1. Financial & Mathematical Invariants (OP-11 / G1–G8)
- Confirm authoritative P1–P5 totals use Python `Decimal` (`engine/validation_gate.py`) with zero IEEE-754 `float()` casts on quantities, unit costs, or INR book values.
- Confirm `SP-2210` and all 18 critical CNC/VMC breakdown spares remain shielded from scrap/liquidation lists.
- Confirm G1–G8 Poka-Yoke release gates enforce SHA-256 provenance digests, 8-tab workbook completeness (`01_Exec_Health`..`08_Audit_Trail`), 0-paise reconciliation, and Day-14 `DELCERT` purge windows.

## 2. Injection & Privacy Hygiene (OP-13)
- Confirm recursive OWASP CSV/Excel formula prefix stripping neutralizes leading `=`, `+`, `-`, `@`, `\t`, `\r`, and `|` (including nested prefixes and leading whitespace/control characters) in both Python (`strip_owasp_formula_prefix`) and TypeScript (`sanitizeSpreadsheetCell` / `stripOwaspFormulaPrefixes`).
- Confirm raw supplier PII columns (`vendor_name`, `supplier_name`, `party_gstin`, `vendor_phone`) are stripped or client-side `SHA-256` hashed (`VND_<16-HEX>`) before leaving the browser or entering audit stores.
- Confirm RFC-4180 CSV parsing handles quoted Indian numbers (`"₹1,450.00"`) and negative numbers without sign stripping.

## 3. Auth, Plant RBAC & Rate Limits (OP-14)
- Confirm zero hardcoded default dev admin keys (`operationalyst-local-dev-key`) remain in `server.ts` or `src/`; `verifyAdminKey` must fail closed when `ADMIN_ACCESS_KEY` is unset.
- Confirm plant workspace and audit endpoints (`/api/plant-workspaces*`, `/api/audit-events*`, `/api/engine/*`) enforce authentication + plant-scoped RBAC (`owner` / `ops_head` / `auditor` / `viewer`).
- Confirm `checkRateLimit` enforces bounded memory buckets and protects public/intake/admin endpoints without blindly trusting spoofed `x-forwarded-for`.

## 4. Constitutional & UI Compliance
- Confirm `AGENTS.md` enforces P1–P5 (including Section 43B(h)), Data Separation (Public `1,420 SKUs` / `₹6.85 Cr` vs Internal QA `OP-2026-001` `420 SKUs` / `₹9.87 Cr` restricted to `tests/`), `UDYAM-TN-02-0444630` `0% GST Bill of Supply`, and `agent-prisma` STANDBY.
- Confirm zero `emerald-` classes or bright-green hex colors (`#10b981`, `#34d399`) remain in `src/` (70-22-8 Obsidian Navy + Slate White + Signal Amber `#F59E0B`).
- Confirm zero merge conflict markers, zero leaked secrets, and zero trailing `Operationalyst-` references in metadata.
