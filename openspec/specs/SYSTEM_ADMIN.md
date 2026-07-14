# SYSTEM_ADMIN Persona Blueprint

**Persona:** System Administrator — IT/operations user responsible for
platform configuration, incident oversight (cross-factory), decision
review, AI feature toggles, and operational KPIs. Distinct from
*Governance* (which focuses on SLA breaches, compliance, identity audits,
and analytical reporting). The System Admin is a working IT lead; the
Governance user is an audit/compliance owner (PRD §5.4).

**Primary objective:** Provide an IT-operations cockpit: incident overview
(factory-level KPIs, trend, severity mix, by-department), top
approver/resolver decisions reviewed for hygiene, AI insights surfaced as
operational recommendations, and the queue of incidents awaiting IT-side
attention.

---

## 1. Persona Goals

| Goal | Backend touchpoint |
| --- | --- |
| Cross-factory incident cockpit (KPIs, trend, severity mix, by-department) | `GET /api/v1/governance/counters`, `GET /api/v1/reports/incident-trend`, `GET /api/v1/admin/departments/summary` |
| Review top Approver/Resolver decisions | `GET /api/v1/admin/decisions?role=&take=` |
| Surface AI insights (cluster detection, predicted hotspots, anomalous patterns) | `GET /api/v1/admin/insights` (gated by admin AI toggle) |
| See a queue of incidents flagged for IT review | `GET /api/v1/admin/incidents?flagFor=IT` |
| Toggle feature flags (AI, real-time SLA, export enabled) | `PUT /api/v1/admin/feature-flags` |
| Manage users / roles / factories / lines / QR labels | `/api/v1/admin/*` |

---

## 2. Routes & Screens

| Route | File | Notes |
| --- | --- | --- |
| `/` (System Admin persona) | `features/shell/pages/HomePage.tsx` → `SystemAdminHome` | Cross-factory cockpit + decisions + insights |
| `/admin` | `features/admin/pages/AdminDashboardPage.tsx` | IT-operations dashboard (KPIs, trend, severity mix, by-department) |
| `/admin/decisions` | `features/admin/pages/AdminDecisionsPage.tsx` | Top approver / resolver decisions across the org |
| `/admin/insights` | `features/admin/pages/AdminInsightsPage.tsx` | AI insights & recommendations (toggle-gated) |
| `/admin/incidents` | `features/admin/pages/AdminIncidentsPage.tsx` | Incidents flagged for IT review (recent 24 h, abnormal patterns) |
| `/admin/users` | `features/admin/pages/AdminUsersPage.tsx` | Users + roles |
| `/admin/factories` | `features/admin/pages/AdminFactoriesPage.tsx` | Factories / departments / lines / areas / machines |
| `/admin/qr` | `features/admin/pages/AdminQrLabelsPage.tsx` | Generate / print QR labels for machines |
| `/admin/feature-flags` | `features/admin/pages/AdminFeatureFlagsPage.tsx` | Platform toggles |
| `/admin/audit` | `features/admin/pages/AdminAuditLogPage.tsx` | Lightweight audit log of admin actions (deeper audit lives under Governance) |

`RoleGuard roles={['Administrator']}` (or scoped
`['IT_ADMIN','Administrator']`) protects `/admin/*`.

---

## 3. System Admin Home — Visual Structure

```
┌────────────────────────────────────────────────────────────────────┐
│ Greeting:  "Good morning, [Name]" · Persona: System Admin         │
│ Subtext:  "[N] open · [M] overdue · [K] awaiting your review"     │
├────────────────────────────────────────────────────────────────────┤
│ ROW 1 — Operational KPI strip (4-up)                               │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │ Open: 142    │ │ Due ≤ 24h: 18│ │ SLA breach: 9│ │ Awaiting your││
│  │              │ │              │ │              │ │ review: 4    ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
├────────────────────────────────────────────────────────────────────┤
│ ROW 2 — Incident trend (line chart, 30-day window)                 │
│  Filter: All factories · All categories · Toggle "Today" indicator│
├────────────────────────────────────────────────────────────────────┤
│ ROW 3 — Two-up: Severity mix (donut) | By department (bar)         │
├────────────────────────────────────────────────────────────────────┤
│ ROW 4 — "Review decisions" (top approver / resolver actions, 24 h) │
│  Table: Ref · Decided by · Role · Outcome · At · [Open]            │
├────────────────────────────────────────────────────────────────────┤
│ ROW 5 — "AI insights" — cards w/ title, severity, "Accept / Dismiss"│
│  Examples: "Cluster of 6 slip incidents on Line B (24 h)",         │
│  "Anomalous 4× increase in 'Equipment' category at Plant 3",       │
│  "Two duplicate captions on INC-2026-000123"                       │
├────────────────────────────────────────────────────────────────────┤
│ ROW 6 — "Recent incidents" — compact table of incidents flagged    │
│  for IT review (unusual categories, repeated reporters, anomalies) │
└────────────────────────────────────────────────────────────────────┘
```

State sources:

- `GET /api/v1/governance/counters` → KPI strip + severity mix + by-dept
- `GET /api/v1/reports/incident-trend?days=30` → line chart
- `GET /api/v1/admin/decisions?take=10` → Review decisions
- `GET /api/v1/admin/insights` → AI insights cards (returns empty list
  when admin toggle is off)
- `GET /api/v1/admin/incidents?flagFor=IT&take=10` → recent incidents

---

## 4. Incident Dashboard — `/admin`

### 4.1 KPI Strip Tiles

| Tile | Source | Tone |
| --- | --- | --- |
| Open Incidents | `open` counter | info |
| Due ≤ 24 h | `due24h` counter | warning when > 0 |
| SLA Breach | `slaBreached` counter | danger |
| Awaiting your review | `awaitingMe` (admin queue) | primary |

### 4.2 Trend Chart

- 30-day rolling line chart, with overlay markers for severity bands.
- Filter chips: factory, category, severity. Server drives data; client
  only renders.

### 4.3 Severity Mix (donut)

- 4 segments: Low / Medium / High / Critical.
- Center label: total incidents in window.

### 4.4 By Department (bar)

- Horizontal bar chart, top-10 departments by incident count.
- Click bar → drill-down into `/reports?factory=&department=`.

### 4.5 "Review Decisions" Table

| Column | Source | Tone |
| --- | --- | --- |
| Ref | `incidentReference` | monospace |
| Decided by | `actorDisplayName` + `actorAvatar` | label |
| Role | `actorRole` (Approver / Resolver) | chip |
| Outcome | `outcome` (approve / reject / resolve / escalate) | success / danger / info |
| At | `decidedAtUtc` | label |
| Actions | `[Open]` | ghost (lands on `/incidents/{ref}/overview` in Admin's read-only subset) |

An "Auto-flag" rule sets a row apart when decision was created in <2 s
(potential rubber-stamp); the admin reviews these first.

### 4.6 AI Insights Cards

Each card carries:

- Title (e.g. "Cluster: 6 slip incidents on Line B (24 h)")
- Severity chip
- 1-line description ("Pattern detected in `category=Slip` at
  `line=B`, peak at 14:00–15:00").
- Sample incident references (max 5)
- Actions: `[Open]` (jumps to first incident), `[Dismiss]` (with reason),
  `[Acknowledge]` (records admin acknowledgment + writes audit log).

When the admin AI toggle is OFF, the section is replaced by a
"Disabled — enable in Feature Flags" placeholder card.

---

## 5. Decisions Review — `/admin/decisions`

| Column | Source | Tone |
| --- | --- | --- |
| Reference | `reference` | monospace |
| Decided by | `actorDisplayName` | label + avatar |
| Role | Approver / Resolver | chip |
| Outcome | approve / reject / resolve / escalate | tone |
| Hand-off / Reason / Note | `handoffNote`, `rejectReason`, `resolutionNote`, or `escalationReason` | multiline |
| Decided at | `decidedAtUtc` | label |
| Auto-flag | rubber-stamp / late-decision | warning chip |
| Actions | `[Open]` | ghost |

Pagination: server-side `skip` / `take`. Filters: role, outcome, actor,
date range, auto-flag.

---

## 6. Admin Insights Page — `/admin/insights`

Single column list of insight cards (the same component as on the home
page), grouped by:

- **Pattern** (clusters, spikes)
- **Anomaly** (deviation from baseline)
- **Data quality** (duplicate captions, identical SHA-256 on disjoint
  incidents)
- **Operational recommendation** ("Plant 3 has 3 unverified CAPAs older
  than 14 days — assign verification owner")

Each card opens into a modal listing sample references (max 20) and the
recommended next action.

---

## 7. Admin Incidents Page — `/admin/incidents`

Server-driven list of incidents flagged for IT review. Flag sources:

- Reporter submitted to non-existent factory / machine
- Same hash uploaded across distinct incidents within ≤ 1 h
- Reporter account flagged by multiple "abandoned draft" events
- 5+ incidents opened by the same reporter within 10 minutes
- Screenshot / attachment failed MIME validation
- Hard backend validation rule rejected on resubmit

| Column | Source | Tone |
| --- | --- | --- |
| Ref | `reference` | monospace |
| Submitted by | reporter display name + avatar | label |
| Flag | `flagReason` | chip |
| Submitted at | `submittedAtUtc` | label |
| Factory | factory name | label |
| Status | current `status` | info |
| Actions | `[Inspect]` `[Dismiss flag]` | primary / ghost |

`Inspect` opens a side drawer with the full incident payload and the flag
explanation; the admin can record an IT note that becomes a timeline
event (`ADMIN_FLAG_REVIEWED`).

---

## 8. Users / Factories / Lines / QR

### 8.1 Users — `/admin/users`

Server-driven table with inline actions:

- Search, role filter, status filter, factory filter.
- `[Deactivate]` (dual-control: requires a typed confirmation of the
  target user's name and a second-admin password; per PRD §15.2).
- `[Reset MFA]` (single-confirm modal).
- `[Edit roles]` (multi-select with `chip` UI).

### 8.2 Factories / Lines — `/admin/factories`

Two-tab layout: `Factories` (factory/department cascade) and `Lines`
(factory/department/line/area/machine cascade). Create / update modals.

### 8.3 QR Labels — `/admin/qr`

- Generate QR for a machine (`POST /api/v1/admin/assets/{id}/qr`).
- The page renders printable A4 label sheets (4×6 layout) with the QR
  image, machine name, and an operator-friendly string
  (`factoryscan://m/{machineId}`).
- Print stylesheet hides chrome; the page is `Ctrl+P`-friendly.

### 8.4 Feature Flags — `/admin/feature-flags`

| Flag | Scope | Default |
| --- | --- | --- |
| `ai.incidentSummary` | platform | off (admin-controlled) |
| `ai.capaSuggestions` | platform | off |
| `notifications.realtime` | platform | on |
| `reports.export.pdf` | platform | on |
| `multilanguage.bangla` | platform | off |
| `sla.hardBreachBanners` | platform | on |

Each row toggle writes a `FEATURE_FLAG_CHANGED` audit event with the
prior and new state, by whom, when.

---

## 9. Audit & Notifications

- `AdminAuditLogPage` shows the admin's own actions over the last 90 days;
  the governance-scoped audit log lives under
  `/governance/audit-log` and is not editable by Sys Admin.
- `<NotificationBell/>` continues to surface platform notifications and
  SignalR-driven events.

---

## 10. Endpoint Contract Summary

| Action | Method & Path | Body |
| --- | --- | --- |
| Operational counters | `GET /api/v1/governance/counters` | — |
| Trend | `GET /api/v1/reports/incident-trend?days=30` | — |
| By-department | `GET /api/v1/admin/departments/summary` | — |
| Decisions review | `GET /api/v1/admin/decisions?skip=&take=` | — |
| AI insights | `GET /api/v1/admin/insights` | — |
| Insight decision | `POST /api/v1/admin/insights/{id}/decision` | `{ action: 'acknowledge' \| 'dismiss', reason?: string }` |
| Flagged incidents | `GET /api/v1/admin/incidents?flagFor=IT&take=` | — |
| Flag review | `POST /api/v1/admin/incidents/{ref}/flag-review` | `{ action: 'clear' \| 'note', note?: string }` |
| Users | `GET /api/v1/admin/users` | — |
| Deactivate | `POST /api/v1/admin/users/{userId}/deactivate` | `{ confirmUserName, dualControlPassword }` |
| Factories | `GET/POST/PUT /api/v1/admin/factories(/{id})` | factory payload |
| Lines | `GET/POST/PUT /api/v1/admin/lines(/{id})` | line payload |
| QR generate | `POST /api/v1/admin/assets/{id}/qr` | — |
| Feature flags | `GET/PUT /api/v1/admin/feature-flags` | flag map |

All write endpoints write audit events (`ADMIN_ACTION`, dual-control
where applicable).

---

## 11. Acceptance Criteria Mapping

| PRD ID | UI element |
| --- | --- |
| ADM-01 | Operational cockpit (KPIs + trend + severity mix + by-dept) |
| ADM-02 | Review decisions page with rubber-stamp auto-flag |
| ADM-03 | AI insights cards with Acknowledge / Dismiss |
| ADM-04 | Admin incidents page (IT-flag queue) |
| ADM-05 | Users deactivate (dual-control) |
| ADM-06 | Factories / Lines CRUD |
| ADM-07 | QR label sheet generator + print stylesheet |
| ADM-08 | Feature flags page with audit logging |
| ADM-09 | Notification bell consumes SignalR /hubs/notifications |
