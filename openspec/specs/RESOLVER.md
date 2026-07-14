# RESOLVER Persona Blueprint

**Persona:** Resolver — factory user responsible for investigation, root
cause, corrective actions, evidence, resolution, or escalation. Can include
maintenance, quality, safety, compliance, production, HR, or engineering
users (PRD §5.3).

**Primary objective:** Investigate assigned incidents, identify root cause,
manage CAPA, upload evidence, and resolve or escalate within SLA.

---

## 1. Persona Goals (PRD §5.3, V-US-01 … V-US-04)

| Goal | Backend touchpoint |
| --- | --- |
| See assigned incidents with severity, status, location, SLA, due date | `GET /api/v1/resolver/assignments` |
| Review full context: original submission, evidence, comments, prior decisions | `GET /api/v1/resolver/assignments/{ref}` |
| Save investigation (notes, findings, risk level, root cause, lessons learned, checklist) | `PUT /api/v1/resolver/assignments/{ref}/investigation` |
| Create corrective actions with owner, due date, priority, verification method | `POST /api/v1/resolver/assignments/{ref}/corrective-actions` |
| Resolve | `POST /api/v1/resolver/assignments/{ref}/resolve` |
| Escalate blocked work | `POST /api/v1/resolver/assignments/{ref}/escalate` |
| Run an RCA method (5-Why, Fishbone, Structured) | `POST /api/v1/resolver/assignments/{ref}/rca` (per-method payload) |
| Track the resolution progress (research → containment → root cause → CAPA → verification → closed) | `POST /api/v1/resolver/assignments/{ref}/progress` |

---

## 2. Routes & Screens

| Route | File | Notes |
| --- | --- | --- |
| `/` (Resolver persona) | `features/shell/pages/HomePage.tsx` → `ResolverHome` | Greeting, KPI strip, assignments summary |
| `/resolver` | `features/resolver/pages/ResolverWorkspacePage.tsx` | Assignment queue |
| `/incidents/:ref/investigation` | `features/incidents/tabs/TabInvestigation.tsx` | Investigation workspace (3 sub-steps) |
| `/incidents/:ref/rca` | `features/incidents/tabs/TabRca.tsx` | Root Cause picker (5-Why / Fishbone / Structured) |
| `/incidents/:ref/capa` | `features/incidents/tabs/TabCapa.tsx` | CAPA Kanban |
| `/incidents/:ref/attachments` | `features/incidents/tabs/TabAttachments.tsx` | Resolution evidence |
| `/incidents/:ref/timeline` | `features/incidents/tabs/TabTimeline.tsx` | Audit timeline |
| `/incidents/:ref/resolution-progress` | `features/incidents/tabs/TabResolutionProgress.tsx` | Resolution stage tracker |
| `/incidents/:ref/escalation` | `features/incidents/tabs/TabEscalation.tsx` | Manage escalation chain |

`RoleGuard roles={['Resolver', 'Administrator']}` protects `/resolver` and
the Resolver-only incident tabs (`Investigation`, `RCA`, `CAPA`,
`Attachments`, `Resolution Progress`, `Escalation`).

---

## 3. Resolver Home — Visual Structure

```
┌────────────────────────────────────────────────────────────────────┐
│ Greeting:  "Good afternoon, [Name]"                                │
│ Persona:   Resolver                                                 │
├────────────────────────────────────────────────────────────────────┤
│ ROW 1 — KPI strip (4-up)                                           │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │ Active: 8    │ │ Due ≤ 24h: 2 │ │ SLA breach: 1│ │ CAPA overdue:││
│  │              │ │              │ │              │ │ 3            ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
├────────────────────────────────────────────────────────────────────┤
│ ROW 2 — "My assignments"                                           │
│  Compact table from /resolver/assignments (top 8)                  │
│  Columns: Ref · Severity · Category · Location · SLA due · [Open]   │
├────────────────────────────────────────────────────────────────────┤
│ ROW 3 — "Resolution pipeline"                                      │
│  Stage counts derived from current assignments:                    │
│  [Triage] [Investigation] [Root Cause] [CAPA Active] [Verification]│
├────────────────────────────────────────────────────────────────────┤
│ ROW 4 — "Action tracking"                                          │
│  Open CAPA counts by status:                                       │
│  [Open: 4] [InProgress: 6] [Done: 2] [Verified: 12]                │
└────────────────────────────────────────────────────────────────────┘
```

State sources:

- `GET /api/v1/resolver/assignments` → assignments summary
- KPI derivation client-side from list until dedicated endpoint ships.

---

## 4. Assignment Queue — `ResolverWorkspacePage`

Route: `/resolver`. Table of incidents assigned to the current resolver.

| Column | Source | Tone |
| --- | --- | --- |
| Reference | `reference` | monospace |
| Severity | `severity` | severity tone |
| Category | `category` | label |
| Location | factory / dept / line | label |
| Status | `status` | status tone |
| SLA Due | `slaDueAtUtc` | red if past due, amber if ≤ 24 h |
| Resolution stage | `progressStage` | info / warning / success |
| Actions | `[Open]` button → `/incidents/{ref}/investigation` | primary |

---

## 5. Investigation Workspace — `TabInvestigation`

The Investigation tab is split into **3 sub-steps** that mirror how an
incident is worked from assignment to a solvable RCA.

### 5.1 Step 1 — Details (context)

- Reporter-submitted fields, evidence thumbnails, timeline (read-only).
- Internal notes textarea (free-form, multi-author append-only log).
- Acknowledgement checkbox "I have started the investigation".

### 5.2 Step 2 — Findings (working hypothesis)

- `findings` textarea (summary of what was found).
- `immediateAction` textarea (quick containment already taken).
- `riskLevel` enum (Severity) — residual risk after containment.
- `lessonsLearned` textarea (for CAPA / knowledge base).
- `checklistCompleted` boolean.

### 5.3 Step 3 — Evidence (working evidence)

- Multipart upload using the same `UploadEvidenceForm` shape used by
  Reporters (50 MiB ceiling, SHA-256 required, visibility tier,
  idempotency key).
- Endpoint: `POST /api/v1/incidents/{ref}/evidence`.
- Each row shows existing evidence (Reporter + Resolver streams merged)
  with a "Working evidence" tag for Resolver uploads.

### 5.4 Save Behaviour

- `PUT /api/v1/resolver/assignments/{ref}/investigation` accepts the
  combined payload `{ startedAtUtc, targetCompletionAtUtc, notes,
  findings, immediateAction, lessonsLearned, riskLevel, rootCause,
  checklistCompleted }`.
- On success → toast "Investigation saved" and a timeline event
  `INVESTIGATION_UPDATED` is recorded.
- Top of the tab carries a sticky header with reference, severity, SLA
  chip, status pill, and an `Escalate` / `Resolve` CTA pair (§9).

---

## 6. Root Cause Analysis — `TabRca`

The Resolver may pick **one** of three RCA methods. The decision is
captured on `incident.rcaMethod` and an `rca_packets` row is written per
method.

### 6.1 Method 1 — 5-Why Analysis

Five sequential `why` text inputs:

```
Why 1: ________________________________   ⤵
Why 2: ________________________________   ⤵
Why 3: ________________________________   ⤵
Why 4: ________________________________   ⤵
Why 5: ________________________________   ⤵
Identified root cause: _____________________
```

A "Lock in root cause" CTA freezes the chain (becomes read-only) and
unlocks the Resolve button.

### 6.2 Method 2 — Fishbone (Ishikawa) Diagram

SVG-based diagram with 6 standard cause categories rendered as branches
off the effect (the incident). Each branch allows N nodes:

| Branch | Default children |
| --- | --- |
| People | Training, fatigue, supervision |
| Process | SOP, deviation, change-management |
| Equipment | Maintenance, design, life cycle |
| Material | Spec, supplier, storage |
| Environment | Weather, lighting, ergonomics |
| Management | Communication, planning, decision-making |

Resolver can add / remove nodes, link a node to the "identified root
cause" radio, and persist with `POST /rca` `{ method: 'FISHBONE',
diagram: {...} }`.

### 6.3 Method 3 — Structured RCA (taxonomy-driven)

- Dropdown of `root_cause_library` entries (Equipment, Procedural, Human,
  Design, External, plus sub-categories).
- Free-text rationale (why this taxonomy element applies).
- Confidence slider (0–100%); persisted on the RCA packet.

### 6.4 Resolve Gate

When the Resolver hits `Resolve`, the system enforces that
`rootCause` (and/or `rcaMethod`) is non-empty. The lock-in state is
preserved immutably; editing after Resolve requires a new audit row.

---

## 7. CAPA Board — `TabCapa`

Route: `/incidents/:ref/capa`. Kanban with 4 columns: Open / InProgress /
Done / Verified. Cards drag between columns.

### 7.1 Card Layout

```
┌─────────────────────────────────────────────┐
│ [●] Title (one line)                [H]    │  <- priority chip
│ Owner avatar + display name                 │
│ Due: 2026-07-20  (red if past due)          │
│ Verification: visual-inspection             │
│ Progress: 65% ▓▓▓▓▓░░░░░░░░                 │
└─────────────────────────────────────────────┘
```

### 7.2 `CreateCorrectiveActionRequest`

```ts
interface CreateCorrectiveActionRequest {
  title: string;                // required
  description?: string;
  ownerId: string;              // GUID, required
  priority: Severity;           // Low | Medium | High | Critical
  dueAtUtc?: string;            // ISO-8601
  verificationMethod?: string;  // RES-05
  estimatedCost?: number;
  progressPercent?: number;     // 0..100, MVP extension
  aiSuggestionId?: string;      // when AI suggested, traceable
}
```

Submit → `POST /api/v1/resolver/assignments/{ref}/corrective-actions`.
Cards in the `Verified` column are read-only (PRD RES-09); the column is
visually locked with a 🔒 chip and the drag handle is hidden.

### 7.3 AI-Suggested CAPA

When admin has enabled the AI extension and the RCA has identified a
root cause, the CAPA board displays a suggestion banner with 1–N
candidate CAPA. `Accept` creates a card with `aiSuggestionId` set;
`Dismiss` logs the choice to feedback.

---

## 8. Resolution Evidence — `TabAttachments`

Multipart upload using the same `UploadEvidenceForm` shape used by
Reporters (50 MiB ceiling, SHA-256 required, visibility tier, idempotency
key).

Endpoint: `POST /api/v1/incidents/{ref}/evidence`.

The tab shows the combined Reporter + Resolver evidence timeline; new
uploads append to the bottom with a "Resolution evidence" tag and write
an `EVIDENCE_UPLOADED` timeline event server-side.

---

## 9. Resolve vs Escalate

Both are gated by TabInvestigation's saved state.

### 9.1 Resolve (PRD RES-07)

- Button visible only when:
  - at least one CAPA exists (post-MVP hardening),
  - an RCA method is locked in (§6),
  - the investigation's `checklistCompleted === true`.
- Modal asks for `resolutionNote` (textarea, optional) + confirm
  acknowledgement.
- `POST /api/v1/resolver/assignments/{ref}/resolve` with
  `{ resolutionNote }`.
- On success → status becomes `Resolved`; reporter-visible status updated
  atomically; governance counters invalidate.

### 9.2 Escalate (PRD RES-08)

- Modal requires `reason` (textarea, min 20 chars) + target tier (L1 / L2
  / L3 defaulting from `incident.escalationChain`).
- `POST /api/v1/resolver/assignments/{ref}/escalate` with `{ reason,
  targetTier }`.
- On success → status `Escalated`; timeline event `INCIDENT_ESCALATED`.

### 9.3 Resolution Progress — `TabResolutionProgress`

Visual pipeline tracker:

```
[Triage ✓] → [Investigation ✓] → [Root Cause ✓] → [CAPA Active ●] → [Verification] → [Closed]
```

Each node clickable to jump to its tab. Stage advancement writes
`progress_stage_changed` events; the home dashboard KPI strip derives
counts from these.

---

## 10. Action Tracking — `TabHistory` & Dashboard Strip

- Cross-incident CAPA view (future) uses `/api/v1/corrective-actions?...`.
- For MVP, the action strip on Home derives counts from the current
  Resolver's assignment list plus the per-incident CAPA Kanban fetched
  lazily when the user opens each `TabCapa`.

---

## 11. Endpoint Contract Summary

| Action | Method & Path | Body |
| --- | --- | --- |
| List assignments | `GET /api/v1/resolver/assignments?skip=&take=` | — |
| Detail | `GET /api/v1/resolver/assignments/{ref}` | — |
| Save investigation | `PUT /api/v1/resolver/assignments/{ref}/investigation` | `SaveInvestigationRequest` |
| Create CAPA | `POST /api/v1/resolver/assignments/{ref}/corrective-actions` | `CreateCorrectiveActionRequest` |
| Update CAPA status | `PATCH /api/v1/resolver/assignments/{ref}/corrective-actions/{actionId}` | `{ status, progressPercent? }` |
| Submit RCA | `POST /api/v1/resolver/assignments/{ref}/rca` | `FiveWhyPayload \| FishbonePayload \| StructuredRcaPayload` |
| Update progress stage | `POST /api/v1/resolver/assignments/{ref}/progress` | `{ stage }` |
| Resolve | `POST /api/v1/resolver/assignments/{ref}/resolve` | `{ resolutionNote?: string }` |
| Escalate | `POST /api/v1/resolver/assignments/{ref}/escalate` | `{ reason: string, targetTier?: 'L1'\|'L2'\|'L3' }` |

All handlers enforce ownership (Resolver must match `incident.ResolverId`).
409 returned on workflow-state conflict.

---

## 12. Acceptance Criteria Mapping (PRD §8.3)

| PRD ID | UI element |
| --- | --- |
| RES-01 | Assignment queue with severity / SLA / location columns |
| RES-02 | Tab Overview + Timeline for context |
| RES-03 | TabInvestigation 3-step form (Details / Findings / Evidence) |
| RES-04 | TabRca — 5-Why / Fishbone / Structured; locked before Resolve |
| RES-05 | TabCapa create form (owner, due, priority, verification) |
| RES-06 | TabAttachments multipart uploader with SHA-256 |
| RES-07 | Resolve button gated by RCA lock-in + checklistCompleted |
| RES-08 | Escalate modal requires reason + tier |
| RES-09 | Verified column is read-only; locked once verified |
| RES-10 | Action tracking strip on Home + per-incident Kanban |
| RES-11 | Resolution Progress pipeline tracker (6 stages) |
| RES-12 | AI-suggested CAPA banner on TabCapa (admin-gated) |
