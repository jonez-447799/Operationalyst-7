# Operationalyst — Security & Hardening Specification (`security_spec.md`)

## 1. Firestore Data Invariants

1. **Global Default-Deny Safety Net**: Every unmatched path under `/databases/{database}/documents/{document=**}` is unconditionally denied (`allow read, write: if false;`).
2. **Verified Identity Mandate**: Every write operation (`create`, `update`, `delete`) across all collections requires an authenticated user with a verified email (`request.auth != null && request.auth.token.email_verified == true`).
3. **Bootstrapped Founder Admin & Trusted Lookup**: Administrative access (`isAdmin()`) is granted only when `request.auth != null && request.auth.token.email_verified == true` and either `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or `request.auth.token.email == 'joneszz2004@gmail.com'`. Clients can never self-assign admin privileges or write to `/admins/{adminUid}`.
4. **PII Split-Collection Isolation**: User profiles are split into `/users/{userId}` (`UserPublicProfile` — non-PII) and `/users/{userId}/private/{docId}` (`UserPrivateInfo` — email, phone/WhatsApp, plant location). Only the document owner (`request.auth.uid == userId`) or `isAdmin()` may read or write `/users/{userId}/private/{docId}`.
5. **Master Gate (Relational Sync)**: Sub-collection documents in `/plant_workspaces/{workspaceId}/audit_notes/{noteId}` cannot be read, created, updated, or deleted unless the parent document `/plant_workspaces/{workspaceId}` exists and `get(/databases/$(database)/documents/plant_workspaces/$(workspaceId)).data.ownerId == request.auth.uid` (or `isAdmin()`).
6. **Terminal State Locking**:
   - Once a `PilotRequestDoc` reaches `status == 'CLOSED'`, non-admin updates are permanently blocked.
   - Once a `PlantWorkspaceCloudSnapshot` reaches `status == 'LOCKED_FINAL'`, non-admin updates are permanently blocked.
   - Once a `WorkspaceAuditNote` reaches `actionStatus == 'RESOLVED'`, non-admin updates are permanently blocked.
7. **Temporal & Immortal Field Integrity**:
   - `createdAt` must equal `request.time` on `create` and is strictly immutable (`incoming().createdAt == existing().createdAt`) on `update`.
   - `updatedAt` must equal `request.time` on both `create` and `update`.
   - Ownership and primary identifiers (`uid`, `leadId`, `workspaceId`, `noteId`, `ownerId`, `authorId`) are immutable after creation.
8. **Secure List Queries (Query Enforcer)**: Every `allow list` rule enforces ownership directly on `resource.data` (e.g., `resource.data.ownerId == request.auth.uid || isAdmin()`) without performing per-document `get()` calls inside list rules.

---

## 2. OP-11, OP-13 & OP-14 Backend & Pipeline Security Controls

- **OP-11 — Authoritative Python `Decimal` Backend Bridge**:
  - `server.ts` routes authoritative audit verification (`POST /api/engine/deterministic-audit`, `POST /api/pilot-upload/:leadId/ingest`, `POST /api/public/instant-self-serve-audit`, `GET /api/admin/production-readiness`) through [`src/utils/pythonDecimalBridge.ts`](src/utils/pythonDecimalBridge.ts) invoking `engine/cli.py --stdin` via `execFile` (no shell interpolation, 10s timeout), guaranteeing `Decimal(38, 6)` fixed-point precision and G1–G8 Poka-Yoke gate enforcement.
  - Non-root Cloud Run deployment (`cloud/Dockerfile`, `cloud/deploy_asia_south1.sh`) pins data residency to Mumbai (`asia-south1`) with Day-14 Cloud KMS `DELCERT` purge scheduling.
- **OP-13 — Recursive OWASP CSV/Excel Formula Stripping & Client-Side SHA-256 PII Guard**:
  - Both Python (`strip_owasp_formula_prefix` in `engine/validation_gate.py`) and TypeScript (`stripOwaspFormulaPrefixes` & `sanitizeSpreadsheetCell` in `src/utils/importValidation.ts` and `src/engines/operationalystCanonicalEngines.ts`) recursively strip/neutralize `=`, `+`, `-`, `@`, `\t`, `\r`, and `|` formula/DDE prefixes including multi-line and control-character-padded payloads.
  - `CanonicalCsvSandboxPanel.tsx` performs RFC-4180 CSV parsing and browser Web Crypto (`crypto.subtle.digest('SHA-256')`) stripping of `vendor_name`, `supplier_name`, `party_gstin`, and `vendor_phone` into non-reversible `VND_<16-HEX>` digests before leaving the browser.
- **OP-14 — Fail-Closed Auth, Plant-Level RBAC & Universal Rate Limiting**:
  - **Zero Hardcoded Dev Keys**: `verifyAdminKey` (`src/utils/adminAuthGuard.ts`) fails closed (`authenticated: false`) whenever `ADMIN_ACCESS_KEY` is unset. No fallback dev keys remain in `server.ts` or `src/`.
  - **Plant-Level RBAC**: `/api/plant-workspaces`, `/api/plant-workspaces/:plantId`, `/api/plant-workspaces/:plantId/reset`, `/api/audit-events`, and `/api/engine/deterministic-audit` enforce `verifyPlantRbacAccess` (`Founder Admin` or plant-scoped `PLANT_RBAC_TOKENS_JSON` roles: `owner`, `ops_head`, `auditor`, `viewer` with `read`/`write`/`reset` separation).
  - **Universal API Rate Limiting**: `checkRateLimit` uses bounded in-memory sliding windows (`MAX_RATE_BUCKETS = 10_000`) with proxy-header trust gated behind `TRUST_PROXY=true`, enforcing global `/api` throttling plus strict per-route limits on public intake, instant audit, upload ingest, analytics, plant mutations, and all `/api/admin/*` endpoints.

---

## 3. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Malicious Payload / Context | Expected Outcome |
|---|---------------|-------------|-----------------------------|------------------|
| 1 | **Unauthenticated Write** | `/pilot_requests/PILOT-001` | `auth = null`, valid payload | `PERMISSION_DENIED` |
| 2 | **Email Spoofing (Unverified Admin Email)** | `/pilot_requests/PILOT-001` | `auth = { uid: 'attacker', email: 'joneszz2004@gmail.com', email_verified: false }` | `PERMISSION_DENIED` |
| 3 | **Shadow Field Injection (Anti-Update-Gap)** | `/users/user_1` | Valid `UserPublicProfile` + `"isAdmin": true` ghost field | `PERMISSION_DENIED` |
| 4 | **Privilege Escalation Role Assignment** | `/users/user_1` | `role: "super_admin"` (not in `['owner', 'ops_head', 'auditor', 'viewer']`) | `PERMISSION_DENIED` |
| 5 | **PII Cross-User Read (Split Collection Leak)** | `/users/victim_uid/private/info` | `GET` by `auth.uid = 'other_user'` | `PERMISSION_DENIED` |
| 6 | **Identity Spoofing on Create** | `/plant_workspaces/ws_1` | `auth.uid = 'user_a'`, payload `ownerId: 'user_b'` | `PERMISSION_DENIED` |
| 7 | **Immortal Field Mutation (`ownerId` / `createdAt`)** | `/plant_workspaces/ws_1` | `UPDATE` changing `ownerId` or `createdAt` | `PERMISSION_DENIED` |
| 8 | **Terminal State Bypass** | `/plant_workspaces/ws_1` | `UPDATE` on workspace where `existing().status == 'LOCKED_FINAL'` by non-admin | `PERMISSION_DENIED` |
| 9 | **Client Timestamp Forgery** | `/pilot_requests/PILOT-001` | `CREATE` where `createdAt != request.time` | `PERMISSION_DENIED` |
| 10 | **Master Gate Orphan Subcollection Write** | `/plant_workspaces/ws_orphan/audit_notes/note_1` | `CREATE` note when `/plant_workspaces/ws_orphan` does not exist or belongs to another owner | `PERMISSION_DENIED` |
| 11 | **Path Variable / ID Poisoning (>128 chars or illegal chars)** | `/plant_workspaces/bad$id!@#` | `CREATE` with non-matching ID regex | `PERMISSION_DENIED` |
| 12 | **Value Poisoning on Whitelisted Update Key** | `/plant_workspaces/ws_1` | `UPDATE` modifying allowed key `otifPercent` to `999` (>100 boundary) or string `"100%"` | `PERMISSION_DENIED` |

---

## 4. Phase 5: Red Team Conflict Report

- **Collection `/users/{userId}`**:
  - *Identity Spoofing*: Blocked (`incoming().uid == userId && userId == request.auth.uid`).
  - *Shadow Update*: Blocked (`hasOnly(['uid', 'displayName', 'companyName', 'role', 'createdAt', 'updatedAt'])` + `affectedKeys().hasOnly(['displayName', 'companyName', 'role', 'updatedAt'])`).
  - *Value Poisoning*: Blocked (`isValidUserPublicProfile(incoming())` wraps the entire `allow update` statement).
- **Collection `/users/{userId}/private/{docId}`**:
  - *PII Blanket Test*: Passed (`allow get, list: if isSignedIn() && (request.auth.uid == userId || isAdmin());`). Non-owners are strictly rejected.
- **Collection `/pilot_requests/{leadId}`**:
  - *Terminal State Shortcut*: Blocked (`existing().status != 'CLOSED' || isAdmin()`).
  - *Query Trust Test*: Passed (`allow list: if isSignedIn() && (resource.data.ownerId == request.auth.uid || isAdmin());`).
- **Collection `/plant_workspaces/{workspaceId}`**:
  - *Terminal State Shortcut*: Blocked (`existing().status != 'LOCKED_FINAL' || isAdmin()`).
  - *Value Poisoning*: Blocked (`isValidPlantWorkspace(incoming(), workspaceId)` validates numeric bounds and string sizes on both `create` and `update`).
- **Subcollection `/plant_workspaces/{workspaceId}/audit_notes/{noteId}`**:
  - *Master Gate Invariant*: Enforced via `isWorkspaceOwner(workspaceId)` which checks `exists(...)` and `get(...).data.ownerId == request.auth.uid`.
