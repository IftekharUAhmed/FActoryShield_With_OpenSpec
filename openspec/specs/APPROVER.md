# APPROVER Persona Blueprint

**Persona:** Approver — factory user who validates submitted incidents and
moves them toward resolution. Level 1 is commonly Supervisor; higher levels
include Safety, Compliance, Plant Manager, or other configured roles
(PRD §5.2).

**Primary objective:** Review routed incidents, claim ownership to prevent
duplicate work, and issue decisions (approve, reject, request info,
reassign, escalate).

---

## 1. Persona Goals (PRD §5.2, A-US-01 … A-US-05)

| Goal | Backend touchpoint |
| --- | --- |
| See only incidents routed to me, sorted by SLA criticality | `GET /api/v1/approvals/pending` |
| Claim before deciding (duplicate-action guard) | `POST /api/v1/approvals/{ref}/claim` |
| Approve and assign a Resolver with a handoff note | `POST /api/v1/approvals/{ref}/approve` |
| Reject with reason (reporter-visible) | `POST /api/v1/approvals/{ref}/reject` |
| Reassign / escalate / request info | Same controller; future endpoints per PRD §8.2 APR-07..09 |
| Audit every decision immutably | Server writes timeline event on every transition |

---

## 2. Routes & Screens

| Route | File | Notes |
| --- | --- | --- |
| `/` (Approver persona) | `features/shell/pages/HomePage.tsx` → `ApproverHome` | Greeting, queue summary, SLA strip |
| `/approvals` | `features/approvals/pages/ApproverQueuePage.tsx` | Routed pending queue (the workspace) |
| `/decisions` | `features/approvals/pages/ApproverDecisionsPage.tsx` | History of approve / reject decisions made by me |
| `/incidents/:ref/overview` | `features/incidents/tabs/TabOverview.tsx` | Detail view used before deciding |
| `/incidents/:ref/timeline` | `features/incidents/tabs/TabTimeline.tsx` | Decision audit |
| `/incidents/:ref/comments` | `features/incidents/tabs/TabComments.tsx` | Internal thread for the approver chain |

`RoleGuard roles={['Approver', 'Administrator']}` protects `/approvals` and
`/decisions`.

---

## 3. Approver Home — Visual Structure

```
┌────────────────────────────────────────────────────────────────────┐
│ Greeting:  "Good afternoon, [Name]"                                │
│ Persona:   Approver (Level badge)                                  │
├────────────────────────────────────────────────────────────────────┤
│ ROW 1 — KPI strip (3-up)                                           │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                 │
│  │ Awaiting     │ │ Claimed by   │ │ SLA breached │                 │
│  │ you: 12      │ │ me: 3        │ │ today: 1     │                 │
│  └──────────────┘ └──────────────┘ └──────────────┘                 │
├────────────────────────────────────────────────────────────────────┤
│ ROW 2 — "Pending my decision"                                      │
│  Compact table — top 8 rows from /approvals/pending                │
│  Columns: Ref · Severity · Category · Location · SLA · [Claim] [Open]│
├────────────────────────────────────────────────────────────────────┤
│ ROW 3 — "Where I left off"                                         │
│  Already-claimed incidents requiring action                        │
├────────────────────────────────────────────────────────────────────┤
│ ROW 4 — "Recent decisions"                                         │
│  Last 5 approve / reject outcomes, with link to `/decisions`       │
└────────────────────────────────────────────────────────────────────┘
```

State sources:

- `GET /api/v1/approvals/pending` → queue summary and pending table
- `GET /api/v1/approvals/decisions?take=5` → recent decisions (or derived
  client-side from incident list until endpoint ships)
- `/api/v1/governance/counters` (filtered) for KPIs in future iterations
- Active persona from `useAppStore.persona.active`

---

## 4. Pending Approvals Queue — `ApproverQueuePage`

Route: `/approvals`. Server-driven list; client renders a dense, sortable
table.

### 4.1 Toolbar (top of queue)

- **Search input** — debounced 250 ms; matches reference / description text.
- **Filter chips** — severity, category, factory, SLA stage, claim state
  (matches PRD APR-02).
- **Sort dropdown** — `SLA criticality ▸ Severity ▸ Age` (PRD APR-01).

### 4.2 Queue Table

| Column | Source | Tone |
| --- | --- | --- |
| Reference | `reference` (e.g. `INC-2026-000123`) | monospace |
| Severity | `severity` | `success` / `info` / `warning` / `danger` |
| Category | `category` | label only |
| Location | factory/dept/line from detail join | label only |
| SLA | `slaStage` + `slaDueAtUtc` | healthy / warning / critical / breached |
| Status | `status` | `info` / `success` / `danger` |
| Actions | `[Claim]` `[Open]` | primary / ghost |

### 4.3 Row Visual Treatment (PRD guidance)

- `SLA BREACHED` → `bg-red-50 ring-1 ring-red-300` (left border).
- `SLA WARNING` → `bg-amber-50`.
- `CLAIMED` rows display the claim owner's avatar + "Claimed by you" or
  "Claimed by N" badge; rows already claimed by another user render the
  `[Open]` button as disabled with tooltip "Claimed by another approver".

### 4.4 Decision Modal

`<ApprovalDecisionModal>` covers **Approve** and **Reject**.

**Approve form fields:**

- `resolverId` (GUID) — combobox of resolvers filtered by category/department.
- `handoffNote` (textarea, optional).
- Submit → `POST /api/v1/approvals/{ref}/approve` with `{ resolverId, handoffNote }`.

**Reject form fields:**

- `reason` (textarea, required, min 20 chars).
- Submit → `POST /api/v1/approvals/{ref}/reject` with `{ reason }`.

Confirmation step:

- A confirm dialog ("Approve INC-…?") disables the submit button until the
  user clicks **Confirm**. Audit-critical mutations are explicit per PRD §9.

---

## 5. Detail Review — `TabOverview` before deciding

- Reporter-submitted fields, evidence thumbnails, location map, SLA chip,
  prior timeline (server-rendered `TimelineEntry[]`).
- Protected identity is hidden by default per PRD §15.3. The reveal action
  requires a reason capture and writes to `identity_access_audit` (future
  endpoint `POST /api/v1/identity-reveals`).

---

## 6. CRITICAL — Approver Tab Access Restrictions

> **Logic Override.** The Figma prototype rendered the Approver persona
> with access to the *Investigation* and *Root Cause* tabs. This is a
> design defect: Approvers must not be able to read, edit, or infer the
> contents of an active investigation. The frontend enforces the rule
> below; the backend independently enforces it via claims-based
> authorization on `ResolversController` and `Investigation*` endpoints.

### 6.1 Allowed Tabs (Approver)

The Approver route table renders only:

- `/incidents/:ref/overview`
- `/incidents/:ref/timeline`
- `/incidents/:ref/comments`

### 6.2 Blocked Tabs

The following tabs are **not present** in the Approver route table:

- `Investigation`
- `Root Cause`
- `CAPA`
- `Attachments` (read access denied while incident is *Submitted*;
  read-only once *Approved*; upload disabled — Resolver owns new evidence)
- `Audit`
- `Dispute`
- `Resolution Progress`
- `History` (replaced by *Timeline* tab for Approver)
- `Linked`

### 6.3 Fallback Content

If an Approver lands on a blocked deep-link (URL typed, page refreshed on
a stale tab, etc.) the page renders the following block-quoted error in
the `<IncidentDetailLayout>` content area. The error is **exact copy**,
displayed inside a `bg-red-50 border-l-4 border-red-500` card with a
"Return to queue" CTA back to `/approvals`:

> **You do not have permission to view the Investigation tab. This
> section is reserved for Resolvers and Monitoring Governance.**

The same exact string is shown for `Root Cause`, `CAPA`, `Attachments`,
`Audit`, `Dispute`, `Resolution Progress`, `History`, and `Linked`
attempts. A code constant (`APPROVER_BLOCK_MESSAGE`) centralizes the
string so translations stay aligned.

### 6.4 Enforcement Layers

| Layer | Mechanism |
| --- | --- |
| Route table | `IncidentDetailLayout` filters `<TabBar>` by persona; blocked tabs not rendered |
| `RoleGuard` | If a deep-link is opened, `<RoleGuard roles={['Resolver','Governance','Administrator']}>` redirects with the block message above |
| Query hooks | `useInvestigation`, `useRca`, `useCapa`, `useAttachments` throw a synthetic 403 → UI swaps to block card |
| Backend | `ResolversController` returns `403` if `User.IsInRole("Approver") && !User.IsInRole("Administrator,Resolver,Governance")` |

The Approver does **not** see Resolver names, CAPA boards, root-cause
text, or any internal investigation artifact. Approval hands the
incident off via `POST /approvals/{ref}/approve` — that is the last
touchpoint the Approver has on the incident.

---

## 7. Decisions Page — `/decisions`

| Column | Source | Tone |
| --- | --- | --- |
| Reference | `reference` | monospace |
| Decision | `decision` (Approve / Reject) | success / danger |
| Hand-off / Reason | `handoffNote` or `rejectReason` | label / multiline |
| Decided at | `decidedAtUtc` | label |
| Incident status | current `status` | info |
| Actions | `[Open]` | ghost (view-only — read-only access; same block card as §6.3 for any investigation tab) |

Pagination: server-side `skip` / `take`. Filter chips mirror the queue
toolbar.

---

## 8. Endpoint Contract Summary

| Action | Method & Path | Body |
| --- | --- | --- |
| List routed pending | `GET /api/v1/approvals/pending?skip=&take=` | — |
| Claim | `POST /api/v1/approvals/{ref}/claim` | — |
| Approve | `POST /api/v1/approvals/{ref}/approve` | `{ resolverId: GUID, handoffNote?: string }` |
| Reject | `POST /api/v1/approvals/{ref}/reject` | `{ reason: string }` |
| List own decisions | `GET /api/v1/approvals/decisions?skip=&take=` | — |

All return 409 if another approver has claimed or decided at the same
level (APR-03). All audit events written server-side; client invalidates
`['approvals', 'pending']`, `['approvals', 'decisions']`, and
`['incident', ref]`.

> **Note on Attempted Access.** Per §6.3, any Approver attempt to call
> `GET /api/v1/resolver/assignments/{ref}` (or write endpoints in the
> Resolver scope) returns `403 Forbidden`. The frontend surfaces the
> block message; the backend logs the failed authorization to
> `identity_access_audit` with `reason: 'role_insufficient'`.

---

## 9. Acceptance Criteria Mapping (PRD §8.2)

| PRD ID | UI element |
| --- | --- |
| APR-01 | Queue sorted by SLA ▸ severity ▸ age |
| APR-02 | Toolbar filters + responsive layout |
| APR-03 | Claim modal; conflict toast on 409 |
| APR-04 | Detail review tab before deciding |
| APR-05 | ApprovalDecisionModal — resolver picker + handoff note |
| APR-06 | RejectModal — required reason textarea |
| APR-07 | "Request more info" button (post-MVP; placeholder) |
| APR-08 | "Reassign" button (post-MVP; placeholder) |
| APR-09 | "Escalate" button (post-MVP; placeholder) |
| APR-10 | Notification discipline — server-driven; toast on incoming SignalR |
| APR-11 | Every action shows in Timeline tab; immutable by construction |
| APR-12 | **Approver cannot see Investigation / Root Cause / CAPA / Audit / Attachments-new — falls back to the exact block message (§6.3)** |
