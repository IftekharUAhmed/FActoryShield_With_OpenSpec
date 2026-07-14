# REPORTER Persona Blueprint

**Persona:** Reporter — factory-floor user (worker, line operator, supervisor,
quality inspector, maintenance, safety, contractor, visitor) who submits
incidents in under 60 seconds with minimal typing. May enter through login,
guest mode, or QR scan (PRD §5.1, R-US-01 … R-US-04).

**Primary objective:** Maximize reporting speed while preserving enterprise
audit, privacy, SLA, and offline resilience.

---

## 1. Persona Goals (PRD §5.1, R-US-01 … R-US-04)

| Goal | Backend touchpoint |
| --- | --- |
| Submit an incident in under 60 seconds with minimal typing | `POST /api/v1/incidents` |
| Pick the fastest allowed entry mode (login / guest / QR scan) | `GET /r/{shortCode}` (anonymous resolve) |
| See report status end-to-end with simple, non-internal language | `GET /api/v1/incidents/{ref}` |
| Attach photos, voice notes, documents | `POST /api/v1/incidents/{ref}/evidence` (multipart, 50 MiB, SHA-256) |
| Resume / sync drafts if offline | IndexedDB + `IdempotencyKey` resubmit |

---

## 2. Routes & Screens

| Route | File | Notes |
| --- | --- | --- |
| `/login` | `features/auth/pages/AuthPage.tsx` | Demo-login, guest, QR scan entry modes |
| `/` (Reporter persona) | `features/shell/pages/HomePage.tsx` → `ReporterPortalHome` | Greeting strip + "What happened?" + "Scan machine QR" CTA + recent reports + status strip |
| `/new` | `features/incidents/pages/ReporterWizardPage.tsx` | 8-step wizard |
| `/reports` | `features/incidents/pages/MyReportsPage.tsx` | Filterable list of own reports |
| `/drafts` | `features/incidents/pages/OfflineDraftsPage.tsx` | IndexedDB queue, sync status |
| `/reports/:ref/:tab` | `features/incidents/pages/ReporterIncidentDetailPage.tsx` | Reporter-scoped incident view (limited tab set) |
| `/r/:shortCode` | `features/qr/pages/QrResolvePage.tsx` | Anonymous QR resolve → redirect into `/new` with Step 2 pre-filled |

---

## 3. Reporter Portal Home — Visual Structure

```
┌──────────────────────────────────────────────────────────────────────┐
│ Header (AppShell): Logo · Persona: REPORTER · Bell · User Menu       │
├──────────────────────────────────────────────────────────────────────┤
│ GREETING STRIP                                                       │
│  "Good afternoon, [Name]"  ·  Persona pill: Reporter                 │
│  Subtext: "[N] reports submitted this week · [M] awaiting review"    │
├──────────────────────────────────────────────────────────────────────┤
│ ACTION CARDS (2-up on lg, stacked on sm)                             │
│  ┌─────────────────────────────┐  ┌─────────────────────────────┐    │
│  │ ➕  What happened?            │  │ 📷  Scan machine QR           │   │
│  │     Start a report            │  │     Open camera → resolves   │   │
│  │ [Begin →]                     │  │ [Scan →]                      │   │
│  └─────────────────────────────┘  └─────────────────────────────┘    │
├──────────────────────────────────────────────────────────────────────┤
│ RECENT REPORTS — table (Ref · Severity · Category · Status ·         │
│  Submitted · Preview).  Right-aligned "View all →"                  │
├──────────────────────────────────────────────────────────────────────┤
│ STATUS STRIP — "Where my reports stand"                              │
│  Pill row: [Submitted] [Approved] [In Investigation] [Resolved]      │
│  [Rejected] [Escalated] — each tile shows count + tone               │
├──────────────────────────────────────────────────────────────────────┤
│ OfflineDraftsBanner — sticky alert if IndexedDB queue > 0            │
└──────────────────────────────────────────────────────────────────────┘
```

State sources:

- `GET /api/v1/incidents?take=5` → recent reports
- `GET /api/v1/incidents/dashboard-summary?trendDays=30` → status-strip counts (until a dedicated `/reporter/summary` ships)
- `useAppStore.auth.user.displayName` → greeting name
- `useAppStore.offline.pendingSyncCount` → banner copy

---

## 4. 8-Step Wizard — `ReporterWizardPage`

Route: `/new`. Wrapped in `<OfflineAwareForm>` per FRONTEND_ARCHITECTURE §3.2.

| Step | Title | Form fields | Validation | Endpoint |
| --- | --- | --- | --- | --- |
| 1 | **General Info** | `incidentCategory` (enum 0–6, 99), `incidentType` (subtype), `shortTitle` | Required | — |
| 2 | **Reporter** | `reporterName` (pre-filled), `reporterRole` (pre-filled), `onBehalfOf` toggle → picker for "Report on behalf of" (REP-08), `contactPreference` (call / message / email) | Required | — |
| 3 | **Details** | `description` (text, voice-to-text supported), `observedAtUtc` (datetime, defaults to now), `affectedPersonReference?` | `description` non-empty, `observedAtUtc` ≤ now | — |
| 4 | **Location** | `factoryId` (GUID), `departmentId?`, `lineId?`, `areaId?`, `machineId?`, `qrCodeId?`, `locationText?` | `factoryId` required (or location text fallback); QR prefill auto-fills hierarchy | `GET /r/{shortCode}` |
| 5 | **Severity** | `severity` (enum 0–3) + visual chips + "Justification" sub-text + `confidential` toggle (REP-05) | Required | — |
| 6 | **Attachments** | `evidence[]` files (drag-and-drop or camera), per-file `visibility` + SHA-256 captured client-side | each file ≤ 50 MiB, SHA-256 hex 64 chars | `POST /api/v1/incidents/{ref}/evidence` per file (multipart, SHA-256) |
| 7 | **AI Summary** | Read-only AI-generated draft summary (when feature enabled, admin-toggled, human-validated per PRD §15.4). User can `Regenerate` (≤3×), `Accept`, or `Edit` | Acceptance required | (Server-side endpoint `POST /api/v1/ai/incident-summary` future) |
| 8 | **Review & Submit** | Read-only summary of all fields + Acknowledge checkbox ("I confirm this is a true report") | Acknowledge required | `POST /api/v1/incidents` with `IdempotencyKey` (client `crypto.randomUUID()`) |

Step indicator (top of wizard):

- 8 segment chips; active step highlighted in brand color, completed steps
  show a green check icon. The wizard allows back-navigation at any time;
  forward navigation disabled until each step's required validation passes.

Step transitions:

- Step 1 → 2 disabled until category + title.
- Step 2 → 3 disabled until reporter identity confirmed.
- Step 3 → 4 disabled until description + observed time set.
- Step 4 → 5 disabled until factory / location text set.
- Step 5 → 6 disabled until severity picked.
- Step 6 → 7 disabled until at least one attachment or "no evidence" toggle.
- Step 7 → 8 disabled until AI summary accepted or skipped.
- Step 8: Submit calls `useCreateIncident`. On success → navigate to
  `/reports/{ref}/confirmation` with a success toast containing the
  reference. If `navigator.onLine === false`, the `OfflineAwareForm`
  persists payload to IndexedDB and redirects to `/drafts`.

---

## 5. Wizard Step Layout (visual contracts)

### 5.1 Step 1 — General Info

```
┌──────────────────────────────────────────────────┐
│ Step 1 of 8 · General Info                       │
├──────────────────────────────────────────────────┤
│ Category *   [ Safety ▼ ]                        │
│ Incident Type [ Near-miss ▼ ]                    │
│ Short Title * [____________________________]     │
│                                                  │
│ < Back                       [ Next → ] disabled │
└──────────────────────────────────────────────────┘
```

### 5.2 Step 2 — Reporter

- Pre-filled `displayName` from JWT; `role` from claims.
- "Report on behalf of" picker (REP-08) opens combobox of
  `people` (department-scoped). When set, places the chosen person in the
  Reporter field and tags the submission `reported_on_behalf`.

### 5.3 Step 3 — Details

- Description textarea (or voice-to-text button next to label).
- `observedAtUtc` defaults to `new Date().toISOString()`; user can edit but
  the validator refuses future timestamps.
- `affectedPersonReference` (REP-08) appears only when toggled.

### 5.4 Step 4 — Location

- Cascading factory → department → line → area → machine dropdowns
  populated lazily.
- "Scan QR" button opens the device camera via the QR scanner component
  (`qr-scanner` API). Successful decode →
  `useQrResolveMutation('shortCode')` which fills hierarchy from
  `GET /r/{shortCode}`.
- "Use text location" fallback for facilities not yet in the catalog.

### 5.5 Step 5 — Severity

- 4 large visual chips (Low / Medium / High / Critical) with a description
  tooltip explaining SLA impact.
- `confidential` toggle (REP-05) hides reporter identity in
  `TabOverview` until revealed by an authorized role.

### 5.6 Step 6 — Attachments

- Drag-and-drop zone + camera capture button.
- Each uploaded row shows filename, size, computed SHA-256 first 12 chars,
  upload progress, and the `visibility` per file.
- Hash is computed client-side using `crypto.subtle.digest('SHA-256', file)`
  before the multipart POST.

### 5.7 Step 7 — AI Summary (gated, MVP-extension)

- Server returns a deterministic summary draft from the Step 1–6 fields.
- User can `Edit` to modify inline; `Regenerate` up to 3 times per session
  (rate-limited server-side).
- `Accept` puts the (edited) text into the final review.
- "Skip" option allowed when admin has disabled AI features.

### 5.8 Step 8 — Review & Submit

- Read-only summary cards for each step (clicking jumps back to that step).
- Acknowledge checkbox.
- Final submit posts the combined payload with `IdempotencyKey`.

---

## 6. Form Data Contract

Mirrors `CreateIncidentRequest` from `IncidentsController.cs`:

```ts
interface CreateIncidentRequest {
  factoryId: string;             // GUID, required
  category: IncidentCategory;    // 0..6, 99
  severity: Severity;            // 0..3
  observedAtUtc: string;         // ISO-8601
  description: string;           // required
  shortTitle?: string;           // wizard step 1
  departmentId?: string;
  lineId?: string;
  areaId?: string;
  machineId?: string;
  qrCodeId?: string;
  locationText?: string;
  isConfidential?: boolean;      // REP-05
  idempotencyKey?: string;       // REP-04
  affectedPersonReference?: string; // REP-08
  reportedOnBehalfOfId?: string; // REP-08
  contactPreference?: 'call' | 'message' | 'email';
  aiSummaryAccepted?: boolean;   // step 7 ack
}
```

Evidence upload form mirrors `UploadEvidenceForm`:

```ts
interface UploadEvidenceForm {
  File: File;                    // multipart
  Sha256: string;                // 64 hex chars, client-computed
  Visibility: EvidenceVisibility; // Standard | Confidential
  IdempotencyKey?: string;
}
```

---

## 7. Reporter-Facing Status View

Visible statuses on Reporter incident detail:

- `Submitted` — awaiting approver claim
- `Approved` — handed to Resolver
- `Rejected` — reason visible (REP-07)
- `In Investigation` — Resolver actively working
- `Resolved` — final
- `Escalated` — moved to higher tier

Hidden from Reporter (internal staff state):

`RootCauseIdentified`, `CapaOpen`, `CapaInProgress`, `PendingCloseApproval`,
`Claimed`, `Assigned`.

Tabs visible to Reporter on `/reports/:ref`:

- `Overview`, `Timeline`, `Attachments`, `Comments (public only)`,
  `History`. The `Investigation`, `Root Cause`, `CAPA`, `Audit`,
  `Dispute`, `Resolution Progress` tabs are **not rendered** in the
  Reporter route table.

---

## 8. Confirmation Screen

On successful submit (route: `/reports/{ref}/confirmation`):

- Full-screen card with reference in monospace 28px.
- Subtext: "Track progress from My Reports."
- Secondary CTA: "Submit another" → `/new`.
- Primary CTA: "Open report" → `/reports/{ref}/overview`.

---

## 9. Offline / Sync

- IndexedDB store `factoryshield_drafts` keyed by `payloadHash`.
- `<OfflineDraftsBanner/>` shows count + "Sync now" action when
  `navigator.onLine` flips true.
- Worker `draftsSync.worker.ts` drains queue; on success, draft marked
  synced and removed.
- `/drafts` page lists queue items with: step progress, last attempt,
  retry / discard actions.
- Each draft carries its own `IdempotencyKey` (cryptographically random
  UUIDv4 generated client-side) so resubmit is safe (REP-04).

---

## 10. Entry-Mode Picker (`/login`)

Reporter persona may arrive via:

- **Login** — email + password (or dev demo-login).
- **Guest** — single-form name + role; creates an `AnonymousPersonRef` and
  issues a 24 h limited token.
- **QR Scan** — opens camera, decodes shortcode, navigates to
  `/r/{shortCode}` then into `/new` with location hierarchy pre-filled.

---

## 11. Endpoint Contract Summary

| Action | Method & Path | Body |
| --- | --- | --- |
| Create incident | `POST /api/v1/incidents` | `CreateIncidentRequest` + `IdempotencyKey` header |
| Upload evidence | `POST /api/v1/incidents/{ref}/evidence` | multipart + `Sha256`, `Visibility`, `IdempotencyKey` |
| Get incident | `GET /api/v1/incidents/{ref}` | — |
| List own reports | `GET /api/v1/incidents?status=&skip=&take=` | — |
| QR resolve | `GET /r/{shortCode}` (anonymous) | — |
| AI summary draft | `POST /api/v1/ai/incident-summary` (future) | partial request |

---

## 12. Acceptance Criteria Mapping (PRD §8.1)

| PRD ID | UI element |
| --- | --- |
| REP-01 | Entry-mode picker on `/login` |
| REP-02 | 8-step wizard with required validation |
| REP-03 | Step 6 multi-file uploader with SHA-256 + retry |
| REP-04 | OfflineDraftsBanner + IndexedDB queue + IdempotencyKey |
| REP-05 | `isConfidential` toggle on Step 5; identity hidden in Reporter overview |
| REP-06 | QR scanner → `GET /r/{shortCode}` → pre-fills Step 4 |
| REP-07 | Confirmation screen + simplified status on Reporter overview |
| REP-08 | "Report on behalf of" picker on Step 2 + `affectedPersonReference` Step 3 |
| REP-09 | Language toggle (post-MVP) — UI strings in `enums.ts` ready for i18n |
| REP-10 | Step 7 AI Summary (admin-gated, human-validated) |
