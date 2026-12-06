---
name: ralph-loop
description: Runs an atomic edit -> test -> verify feedback loop until all Python Decimal, TypeScript, security, and supervision invariants pass with zero drift. Use when iterating on engine fixes, test suites, or build/CI failures. Don't use for initial requirements gathering or non-coding chat.
---

# Ralph Loop — Atomic Test-Verify Loop

Iterative verification protocol for `Operationalyst-7`. Never declare a fix complete until every gate passes consecutively on the unmodified working tree.

## Loop Protocol
1. **Pick One Atomic Change**: Limit each edit cycle to one cohesive module or invariant (e.g., `engine/validation_gate.py`, `src/engines/operationalystCanonicalEngines.ts`, `server.ts`, or UI styling).
2. **Run Targeted Unit & Property Tests**:
   - Python deterministic math + 250-ledger Hypothesis suite:
     ```bash
     PYTHONPATH=. pytest -v tests/
     ```
   - TypeScript & Firestore security tests:
     ```bash
     npx tsx --test firestore.rules.test.ts src/tests/domain_logic.test.ts
     ```
3. **Run Repository-Wide Invariant Gates**:
   - Supervision & constitutional compliance gate:
     ```bash
     node scripts/supervision-gate.mjs
     ```
   - Type check and production build:
     ```bash
     npm run lint && npm run build
     ```
   - Palette check (must return zero matches):
     ```bash
     git grep 'emerald-' src/
     ```
4. **Diagnose & Repeat**:
   - If any test or gate fails, inspect the exact traceback, fix the root cause (never weaken assertions or wrap CI checks in `|| true`), and re-run steps 2–3 from scratch.
   - Run `python3 .agents/skills/audit-reconcile/scripts/operationalyst_gate.py --check-file <modified_file>` for any modified engine, sanitizer, or workbook code.
5. **Exit Criteria**: All checks exit `0`, zero `TODO`/`TBD` placeholders remain, and `git status` contains no accidental build artifacts (`dist/`, `__pycache__/`, `node_modules/`).
