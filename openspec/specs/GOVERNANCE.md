# GOVERNANCE Persona Blueprint

**Persona:** Governance — also called *Monitoring Governance* — compliance,
audit, and analytics owner. Independent from *System Admin* (IT-operations
cockpit). The Governance persona is concerned with **audit integrity,
SLA discipline, identity access discipline, configuration change history,
dispute resolution, and organization-wide analytical reporting**
(PRD §5.5).

**Primary objective:** Own the audit + analytics posture of the platform:
SLA breach registers, dispute management, identity access audit,
configuration audit log, multi-factory analytics, and notification
oversight.

---

## 1. Persona Goals

| Goal | Backend touchpoint |
| --- | --- |
| Monitor active SLA breaches (per-tier queue) | `GET /api/v1/governance/sla/breaches` |
| Inspect and update SLA policies (per-tier thresholds) | `GET/PUT /api/v1/governance/sla/policies` |
| View / resolve disputes raised against Resolver/Approver decisions | `GET /api/v1/governance/disputes`, `POST /api/v1/governance/disputes/{id}/decision` |
| Audit who revealed a reporter's protected identity | `GET /api/v1/governance/identity-audit` |
| Audit who changed a configuration value | `GET /api/v1/governance/audit-log` |
| Run org-wide analytics (12 sub-tabs) | `GET /api/v1/governance/analytics/{reportKey}` |
| Send / review org-wide notifications | `GET/POST /api/v1/governance/notifications` |
| Drill into any incident's investigation / RCA / CAPA (read-only) | `/api/v1/resolver/assignments/{ref}` (read-scope) |

---

## 2. Routes & Screens

| Route | File | Notes |
| --- | --- | --- |
| `/` (Governance persona) | `features/shell/pages/HomePage.tsx` → `GovernanceHome` | Org-level cockpit |
| `/governance` | `features/governance/pages/GovernanceDashboardPage.tsx` | KPI strip + 12 analytics tabs entrypoint |
| `/governance/sla` | `features/governance/pages/GovernanceSlaPage.tsx` | SLA Monitor + Policies + Breach Register |
| `/governance/disputes` | `features/governance/pages/GovernanceDisputesPage.tsx` | Dispute management |
| `/governance/identity-audit` | `features/governance/pages/GovernanceIdentityAuditPage.tsx` | Identity access audit log |
| `/governance/audit-log` | `features/governance/pages/GovernanceAuditLogPage.tsx` | Configuration audit log |
| `/governance/analytics` | `features/governance/pages/GovernanceAnalyticsPage.tsx` | 12 sub-tab analytics & reports |
| `/governance/notifications` | `features/governance/pages/GovernanceNotificationsPage.tsx` | Org-wide notifications |
| `/incidents/:ref/*` | `features/incidents/tabs/*` (read-mostly) | Read access to Investigation / RCA / CAPA tabs |
| `/incidents/:ref/dispute` | `features/incidents/tabs/TabDispute.tsx` | Open a dispute against this incident's resolution |

`RoleGuard roles={['Governance', 'Administrator']}` protects `/governance/*`.

> **Read-scope note.** Governance is one of the two roles authorized to
> *view* the Investigation / Root Cause / CAPA tabs (the other being
> Resolver). Governance cannot *write* to those tabs; only Resolver can.
> This is the deliberate inverse of the Approver block (see
> `APPROVER.md` §6) — the Figma defect does not apply to Governance.

---

## 3. Governance Home — Visual Structure

```
┌────────────────────────────────────────────────────────────────────┐
│ Greeting:  "Good morning, [Name]" · Persona: Governance            │
│ Subtext: "[A] SLA breaches · [B] open disputes · [C] identity      │
│          access events (24h) · [D] config changes (24h)"           │
├────────────────────────────────────────────────────────────────────┤
│ ROW 1 — KPI strip (6-up)                                           │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌──────────┐│
│  │ Open      │ │ SLA       │ │ Disputes  │ │ Identity  │ │ Config   ││
│  │ Incidents │ │ breaches  │ │ open      │ │ reveals   │ │ changes  ││
│  │ 142       │ │ 9         │ │ 6         │ │ 3         │ │ 5 (24h)  ││
│  └───────────┘ └───────────┘ └───────────┘ └───────────┘ └──────────┘│
│  + Notifications sent today: 12                                    │
├────────────────────────────────────────────────────────────────────┤
│ ROW 2 — Two-up:                                                    │
│  [SLA breach trend — 30d]      | [Disputes by outcome — 30d]       │
├────────────────────────────────────────────────────────────────────┤
│ ROW 3 — Two-up:                                                    │
│  [Recent identity reveals]     | [Recent configuration changes]    │
├────────────────────────────────────────────────────────────────────┤
│ ROW 4 — Quick links to /governance sub-pages                        │
└────────────────────────────────────────────────────────────────────┘
```

State sources:

- `GET /api/v1/governance/counters` → KPI strip
- `GET /api/v1/governance/sla/breaches?take=10` → breach panel
- `GET /api/v1/governance/identity-audit?take=5` → reveals panel
- `GET /api/v1/governance/audit-log?take=5` → config changes panel

---

## 4. SLA Management — `/governance/sla`

The SLA page is split into **three** vertical sections:

### 4.1 SLA Monitor (live)

| Column | Source | Tone |
| --- | --- | --- |
| Ref | `reference` | monospace |
| Tier | current escalation tier | chip |
| Stage | `slaStage` | healthy / warning / critical / breached |
| Due | `slaDueAtUtc` | tone based on remaining time |
| Owner | assigned Resolver / Approver | label + avatar |
| Actions | `[Open]` `[Acknowledge]` | primary / ghost |

Pagination: server-driven. Real-time updates via SignalR
(`sla:stage_changed`).

### 4.2 SLA Policies

A policy is a per-category × per-tier rule:

```ts
interface SlaPolicy {
  id: string;                  // GUID
  category: IncidentCategory;
  tier: 'L1' | 'L2' | 'L3';
  acknowledgeMinutes: number;
  resolveHours: number;
  warningThresholdPercent: number;  // e.g. 75
  criticalThresholdPercent: number; // e.g. 90
}
```

Editing writes a `CONFIG_CHANGED` audit log entry
(`sla_policy.category=X.tier=L2`).

### 4.3 SLA Breach Register

A **read-only** register of historical breaches; an admin-governance user
can mark a breach as `closed` after review (with a free-text reason).

| Column | Source | Tone |
| --- | --- | --- |
| Ref | `incidentReference` | monospace |
| Tier | breached tier | chip |
| Stage | `breachStage` | danger |
| Breached at | `breachedAtUtc` | label |
| Closed at | `closedAtUtc?` | label |
| Closed by | `closedByDisplayName?` | label |
| Reason | `closureReason?` | multiline |
| Actions | `[Open]` `[Close]` | primary / ghost |

Closing a breach writes `BREACH_CLOSED` audit event.

---

## 5. Dispute Management — `/governance/disputes`

A dispute is opened by anyone with a stake in an incident (Reporter,
Approver, Resolver, System Admin) against the *resolution outcome*.
Governance owns the lifecycle to either confirm, reject, or reopen the
incident.

### 5.1 Dispute Lifecycle

```
[Opened] → [UnderReview] → [Upheld | Rejected | Reopened]
```

| Column | Source | Tone |
| --- | --- | --- |
| Ref | `disputeId` | monospace |
| Incident | `incidentReference` | monospace |
| Raised by | `raisedByDisplayName` | label + avatar |
| Against outcome | `against` (approval | rejection | resolution | escalation) | chip |
| Reason | `reason` | multiline |
| Status | current `status` | info / warning / success / danger |
| Actions | `[Open]` `[Decide]` | primary / primary |

### 5.2 Decision Modal

Two outcomes:

- **Upheld** — reopens the incident (`status = Escalated` → re-enters
  Resolver chain). Writes `DISPUTE_UPHELD` and `INCIDENT_REOPENED`.
- **Rejected** — closes the dispute with a reason; incident stays in
  its current status. Writes `DISPUTE_REJECTED`.

Both outcomes require a `decisionNote` (textarea, required, min 20 chars).

---

## 6. Identity Access Audit — `/governance/identity-audit`

PRD §15.3 specifies that protected reporter identity may only be revealed
with a captured reason, by an authorized role, and must be audit-logged.
Governance is the only persona able to review those audit records and to
configure the protection rules.

### 6.1 Reveal Log

| Column | Source | Tone |
| --- | --- | --- |
| When | `revealedAtUtc` | label |
| Reporter (masked) | last 4 chars of protected id | mono |
| Revealed by | `actorDisplayName` | label + avatar |
| Role | `actorRole` | chip |
| Reason | `reason` | multiline (required) |
| Incident | `reference` | mono link |
| Actions | `[Open incident]` | ghost |

### 6.2 Unauthorized Attempts

Distinct section in the same page. Each row captures a **denied** reveal
attempt — typically an Approver trying to view an Investigation tab, a
Reporter trying to mutate a CAPA, or anyone reaching for a denied role.

A spike (>3 attempts / 10 min from the same actor) raises an "Unauthorized
attempts" alert on the home dashboard and triggers a SignalR
`identity:unauthorized_attempt` event to Governance.

| Column | Source | Tone |
| --- | --- | --- |
| When | `attemptedAtUtc` | label |
| Actor | `actorDisplayName` | label + avatar |
| Role | `actorRole` | chip |
| Attempted action | `action` (e.g. `view:Investigation`) | label |
| Outcome | `denied` | danger chip |
| IP / device | `ip`, `userAgent` (truncated) | mono |
| Actions | `[Investigate]` (opens drawer) | primary |

The `[Investigate]` drawer adds the event to a "watchlist" and writes
`IDENTITY_AUDIT_REVIEWED`.

### 6.3 Identity Protection Settings

- Toggle: "Hide reporter identity by default" (per-factory override).
- Reveal role allowlist (defaults: `Resolvers`, `Governance`,
  `Administrator`).
- Required reason min length (default 20 chars).

Editing any setting writes `CONFIG_CHANGED`.

---

## 7. Configuration Audit Log — `/governance/audit-log`

The Configuration Audit Log is the **immutable change record** for
platform configuration: SLA policies, identity rules, escalation
chains, role assignments, factories/lines CRUD, severity catalog,
feature flags, AI thresholds.

### 7.1 Change List

| Column | Source | Tone |
| --- | --- | --- |
| When | `changedAtUtc` | label |
| Actor | `actorDisplayName` | label + avatar |
| Object | `objectType.objectKey` (e.g. `sla_policy.Safety.L2`) | mono |
| Action | `action` (Created / Updated / Deleted) | chip |
| Diff | inline diff (prior → new) | mono |
| Source | `source` (UI / API / System) | label |
| Actions | `[Expand]` | ghost |

### 7.2 Change Detail Drawer

```
┌──────────────────────────────────────────────────────────┐
│ sła_policy.Safety.L2 — Updated                            │
│                                                          │
│ resolveHours:    24 → 12         [warning: reduction]     │
│ warningThresholdPercent: 80 → 75                        │
│                                                          │
│ Actor:    Jane Doe (Administrator)                       │
│ When:     2026-07-12 09:14 UTC                           │
│ Source:   UI (/governance/sla)                            │
│ Reason:   "Updated SLA based on Q2 incident review"      │
│                                                          │
│ [Print] [Copy JSON]                                      │
└──────────────────────────────────────────────────────────┘
```

Each entry surfaces the prior → new diff inline, the actor, the source
screen, and an optional reason field captured at edit time.

---

## 8. Analytics & Reports — `/governance/analytics`

The Analytics page is a **single page with 12 sub-tabs**. Each sub-tab
shares the same chart scaffolding but renders its own data and
visualization. Filters (date range, factory, category) live at the top of
the page and apply globally to all 12 tabs.

| # | Sub-tab | Source endpoint | Visualization |
| --- | --- | --- | --- |
| 1 | **Incident Trend** | `GET /api/v1/reports/incident-trend` | 30/60/90-day line chart with severity overlay |
| 2 | **Department Performance** | `GET /api/v1/governance/analytics/department-performance` | sortable table (open / resolved / breach % per dept) |
| 3 | **Root Cause Analysis** | `GET /api/v1/governance/analytics/root-cause` | Pareto chart of top causes + drill-down table |
| 4 | **Repeat Incidents** | `GET /api/v1/governance/analytics/repeat-incidents` | list of duplicate / near-duplicate clusters |
| 5 | **CAPA Report** | `GET /api/v1/governance/analytics/capa` | coverage %, verification % by department |
| 6 | **Resolution Time** | `GET /api/v1/governance/analytics/resolution-time` | distribution histogram + median / p90 lines |
| 7 | **SLA Compliance** | `GET /api/v1/governance/analytics/sla-compliance` | % breaches by tier / category |
| 8 | **Factory Comparison** | `GET /api/v1/governance/analytics/factory-comparison` | multi-axis radar (volume, severity, breach %, CAPA %) |
| 9 | **Submission Funnel** | `GET /api/v1/governance/analytics/submission-funnel` | anonymous step funnel (started → submitted → approved → resolved) |
| 10 | **Escalation Register** | `GET /api/v1/governance/analytics/escalation-register` | table of escalated incidents by tier + reason |
| 11 | **Audit Exceptions** | `GET /api/v1/governance/analytics/audit-exceptions` | list of incomplete / inconsistent / overdue audit rows |
| 12 | **CAPA Effectiveness** | `GET /api/v1/governance/analytics/capa-effectiveness` | % repeat incidents within 30/60/90 days after CAPA verified |

Each sub-tab supports:

- Date-range filter (default last 30 days)
- Factory filter (multi)
- Category filter (multi)
- Export to CSV / PDF (calls `/api/v1/reports/export`)
- Print stylesheet (`Ctrl+P`)

The **Submission Funnel** is anonymized by construction (PRD GOV-07); it
never links to user/device/IP.

### 8.1 Drill-Down Conventions

Clicking a chart element navigates to the underlying incident list with
the same filters applied (e.g. clicking a department row opens
`/admin/incidents?factory=&department=&from=&to=` rendered in
"analytics view" mode).

---

## 9. Notifications — `/governance/notifications`

Governance can broadcast org-wide announcements (planned outages,
critical reminders, compliance refresh reminders). Standard notification
rules per persona still apply.

| Column | Source | Tone |
| --- | --- | --- |
| Subject | `subject` | label |
| Body | `body` | multiline |
| Audience | `audienceRoles` | chips |
| Severity | `severity` | info / warning / danger |
| Sent at | `sentAtUtc` | label |
| Sent by | `actorDisplayName` | label |
| Actions | `[Resend] [Retract]` | ghost / danger |

Sending a notification writes a `NOTIFICATION_BROADCAST` event; retract
writes `NOTIFICATION_RETRACTED`. Both appear in the audit log.

---

## 10. Endpoint Contract Summary

| Action | Method & Path | Body |
| --- | --- | --- |
| KPI / counters | `GET /api/v1/governance/counters` | — |
| SLA breaches | `GET /api/v1/governance/sla/breaches?take=&skip=` | — |
| SLA policies | `GET /api/v1/governance/sla/policies` / `PUT` | policy map |
| Close breach | `POST /api/v1/governance/sla/breaches/{id}/close` | `{ reason }` |
| Disputes | `GET /api/v1/governance/disputes` | — |
| Dispute decision | `POST /api/v1/governance/disputes/{id}/decision` | `{ outcome: 'upheld' \| 'rejected', decisionNote }` |
| Identity audit | `GET /api/v1/governance/identity-audit?take=&skip=` | — |
| Identity protection settings | `GET/PUT /api/v1/governance/identity-settings` | settings payload |
| Audit log | `GET /api/v1/governance/audit-log?take=&skip=` | — |
| Analytics per tab | `GET /api/v1/governance/analytics/{reportKey}?from=&to=&factory=&category=` | — |
| Notifications | `GET/POST /api/v1/governance/notifications` | — |
| Resend / retract | `POST /api/v1/governance/notifications/{id}/resend` \| `POST /api/v1/governance/notifications/{id}/retract` | — |

---

## 11. Acceptance Criteria Mapping (PRD §8.5)

| PRD ID | UI element |
| --- | --- |
| GOV-01 | Governance dashboard with KPIs + 6 quick-link panels |
| GOV-02 | SLA Monitor / Policies / Breach Register |
| GOV-03 | SLA policies with audit-logged edits |
| GOV-04 | Dispute management — Upheld / Rejected / Reopened |
| GOV-05 | Identity access audit with reveal reason capture |
| GOV-06 | Unauthorized-attempt alerts (spike detection on >3 / 10 min) |
| GOV-07 | Submission funnel anonymized by construction |
| GOV-08 | Configuration audit log (immutable diffs) |
| GOV-09 | 12 analytics sub-tabs with global filters |
| GOV-10 | Drill-down to filtered incident list |
| GOV-11 | Notification broadcasting with Resend / Retract |
| GOV-12 | Read access to Investigation / RCA / CAPA (governance may view, not edit) |
