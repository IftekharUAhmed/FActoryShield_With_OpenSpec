# FactoryShield Production PRD

**Product:** FactoryShield Incident Management Platform  
**Version:** Production PRD v1.0  
**Date:** 2026-07-07  
**Prepared for:** Production-ready FactoryShield delivery  
**Source inputs:** Reporter, Approver, Resolver, and Monitoring Governance role specifications; project Roadmap and Requirements; Phase 1, Phase 2, and Phase 3 implementation artifacts; current .NET 10 Web API, React 19, and PostgreSQL codebase.

## 1. Executive Summary

FactoryShield is an API-first incident management platform for factory environments. It enables a traceable incident lifecycle from factory-floor reporting through approval, resolver investigation, corrective action, closure, and monitoring governance. The production product must support four primary personas:

- Reporter: submits incidents quickly from login, guest, QR.
- Approver: reviews routed incidents, claims work, approves, rejects, requests information, reassigns, escalates.
- Resolver: investigates approved incidents, records root cause, creates corrective actions, uploads resolution evidence, resolves, or escalates.
- Monitoring Governance: monitors lifecycle auditability, SLA performance, trends, escalation health, reporting quality, and compliance evidence.

The project has already implemented a Phase 1-3 MVP covering local stack foundation, incident submission, approver workflow, resolver workflow, and governance counters/timeline. Production readiness requires hardening identity, RBAC, offline sync, object storage, SLA automation, notification delivery, confidentiality controls, CAPA governance, reporting exports, audit immutability, and deployment operations.

## 2. Product Vision

FactoryShield must make factory incidents visible, actionable, and auditable from the moment they are reported until final closure. The system should reduce reporting friction for low-digital-literacy users while preserving enterprise-grade audit, privacy, workflow control, and governance visibility.

## 3. Goals

- Let any authorized Reporter submit a valid incident with minimal typing and clear confirmation.
- Preserve a complete audit trail for every lifecycle transition.
- Prevent duplicate same-level approval actions and accidental workflow overwrites.
- Route incidents to the correct Approver and Resolver based on severity, category, factory, department, SLA stage, and escalation policy.
- Give Resolvers enough context to investigate and close incidents with root cause, CAPA, and evidence.
- Give Monitoring Governance real-time and historical visibility into status, severity, SLA, RCA, CAPA, reporting funnel, and audit health.
- Support production security, privacy, evidence retention, and compliance review.

## 4. Non-Goals For Initial Production Release

- Replacing the factory HRIS, ERP, or identity master.
- Building a complete generic workflow engine unrelated to incidents.
- Providing unrestricted free-form AI decisioning without human validation.
- Storing anonymous reporter identity in a way that can be reverse-linked by standard users.
- Allowing mutable audit history.

## 5. Personas

### 5.1 Reporter

Factory user who reports an issue. This may include workers, line users, supervisors, quality inspectors, maintenance users, safety/compliance users, visitors, contractors, or other authorized users based on factory policy.

Needs:

- Simple multilingual reporting with icon-friendly choices.
- Minimal typing from login, guest, or QR entry point.
- Photo, voice note, document, and supporting evidence upload.
- Offline draft and sync visibility.
- Login, guest, or QR reporting where enabled.
- Confirmation with reference ID and simplified status visibility.
- Ability to add follow-up evidence or clarification where policy allows.

### 5.2 Approver

Factory user who validates submitted incidents and moves them toward resolution. Level 1 is commonly Supervisor; higher levels include Safety, Compliance, Plant Manager, or other configured roles.

Needs:

- Routed review queue showing only incidents assigned to their role/level.
- Claim ownership to prevent duplicate work.
- Full incident detail with confidentiality rules preserved.
- Clear decisions: approve, reject, reassign, escalate.
- SLA warning and breach context.
- Immutable decision audit trail.

### 5.3 Resolver

Factory user responsible for investigation, root cause, corrective actions, evidence, resolution, or escalation. This can include maintenance, quality, safety, compliance, production, HR, or engineering users.

Needs:

- Assigned incident queue with severity, status, location, SLA, and due date context.
- Complete incident history, evidence, comments, and timeline.
- Investigation notes, root cause selection, findings summary, and immediate actions.
- CAPA creation, ownership, due dates, progress, and verification evidence.
- Escalation path for blocked or overdue work.
- Audit timeline for assigned incidents.

### 5.4 Monitoring Governance

Governance, compliance, management, and operational oversight users who inspect lifecycle health, SLA discipline, reporting quality, auditability, and systemic patterns.

Needs:

- Dashboard counters by status, severity, SLA stage, department, and category.
- Audit timeline for each incident.
- SLA breach register and escalation visibility.
- Trend, RCA, CAPA, recurrence, and closure reporting.
- Exportable governance reports.
- Evidence that audit logs and identity access are controlled.
- Funnel monitoring for reporting completion without surveilling individual drop-offs.

## 6. Core Lifecycle

1. Reporter opens reporting flow from login, guest, or QR.
2. Reporter submits incident with category/type, severity, location, description, observed time, and optional evidence.
3. System creates a unique incident reference, stores original submission, writes timeline event, and routes to review queue.
4. Approver views queue sorted by SLA stage, severity, and age.
5. Approver claims the incident. Same-level duplicate claims or decisions are blocked.
6. Approver reviews details and evidence.
7. Approver approves with Resolver assignment and handoff note, or rejects/request revision/request information/reassigns/escalates.
8. Resolver receives assignment, opens full context, records investigation, root cause, and findings.
9. Resolver creates corrective actions, assigns owners, tracks progress, and uploads resolution evidence.
10. Resolver resolves or escalates. If closure approval is configured, final approval is required before closure.
11. Monitoring Governance can inspect every lifecycle event, SLA stage, decision, assignment, investigation, CAPA, and closure state.

## 7. Current MVP Implementation Baseline

The current codebase implements the following Phase 1-3 scope:

- .NET 10 Web API REST API with Flyway migrations and PostgreSQL schema.
- React 19 frontend with Figma-aligned shell and role screens.
- DB-backed demo login credentials.
- Incident create/list/detail/dashboard summary APIs.
- Evidence metadata persistence.
- Approver pending queue, claim, approve, and reject APIs.
- Resolver assignment list/detail, investigation save, corrective action stub, resolve, and escalate APIs.
- Governance counters and per-incident timeline APIs.
- Timeline events for creation, claim, approval, assignment, rejection, investigation, action, resolve, escalation, and close.

Current implemented endpoints:

| Area | Endpoint | Purpose |
| --- | --- | --- |
| Auth | `POST /api/auth/demo-login` | Demo credential validation and active persona response |
| Incident | `POST /api/incidents` | Create incident |
| Incident | `GET /api/incidents` | List incidents |
| Incident | `GET /api/incidents/dashboard-summary` | Dashboard and analytics summary |
| Incident | `GET /api/incidents/{reference}` | Incident detail |
| Incident | `POST /api/incidents/{reference}/close` | Close incident |
| Approval | `GET /api/approvals/pending` | Pending approval queue |
| Approval | `POST /api/approvals/{reference}/claim` | Claim incident |
| Approval | `POST /api/approvals/{reference}/approve` | Approve and assign Resolver |
| Approval | `POST /api/approvals/{reference}/reject` | Reject with reason |
| Resolver | `GET /api/resolver/assignments` | Resolver assignment queue |
| Resolver | `GET /api/resolver/assignments/{reference}` | Resolver detail |
| Resolver | `PUT /api/resolver/assignments/{reference}/investigation` | Save investigation/checklist |
| Resolver | `POST /api/resolver/assignments/{reference}/corrective-actions` | Create CAPA stub |
| Resolver | `POST /api/resolver/assignments/{reference}/resolve` | Resolve incident |
| Resolver | `POST /api/resolver/assignments/{reference}/escalate` | Escalate incident |
| Governance | `GET /api/governance/counters` | Governance counters |
| Governance | `GET /api/governance/incidents/{reference}/timeline` | Incident timeline |

## 8. Functional Requirements

### 8.1 Reporter Requirements

| ID | Requirement | Production Acceptance Criteria |
| --- | --- | --- |
| REP-01 | Login, guest, and QR entry | Allowed entry modes are configurable by factory/category; invalid or disabled modes are blocked with a clear message. |
| REP-02 | Quick incident submission | Required fields validate before submit; successful online submission creates exactly one incident with reference, source, status, timestamp, reporter context, and timeline event. |
| REP-03 | Evidence capture | Supported photos, videos, voice notes, documents, and sensor logs can be uploaded or queued; unsupported or unsafe files are rejected with clear errors. |
| REP-04 | Offline reporting | Offline reports save locally with `Not Synced` status, retry safely, and prevent duplicate server incidents using payload hash/idempotency keys. |
| REP-05 | Anonymous/confidential reporting | Reporter identity is hidden from standard users; authorized identity access is logged with actor, reason, timestamp, and incident ID. |
| REP-06 | QR and location prefill | Active QR codes prefill factory, department, line, area, or machine; invalid QR codes show errors and allow manual fallback where policy permits. |
| REP-07 | Confirmation and simple status | Reporter sees confirmation ID and a simplified status view; rejected reports show reason and permitted clarification/dispute actions. |
| REP-08 | Report on behalf | Authorized users can file on behalf of another worker while storing creator and affected/reported-by person separately. |
| REP-09 | Multilingual UX | Reporter flow supports configured factory languages, including Bangla-first deployment where required. |

### 8.2 Approver Requirements

| ID | Requirement | Production Acceptance Criteria |
| --- | --- | --- |
| APR-01 | Routed review queue | Approver sees only incidents routed to their role/level, sorted by SLA criticality, severity, and age. |
| APR-02 | Filters and device support | Queue filters by severity, category, location, age, status, claim state, factory, and SLA stage; mobile/tablet/desktop show equivalent actions. |
| APR-03 | Claim locking | Approver must claim before deciding; duplicate same-level claim/decision actions return conflict and are audited. |
| APR-04 | Detail review | Detail page shows reporter-submitted fields, evidence, location, SLA, prior timeline, and protected identity handling. |
| APR-05 | Approve and assign | Approval requires Resolver assignment or configured auto-route plus handoff note; status and reporter-visible state update atomically. |
| APR-06 | Reject | Reject requires a reason, updates reporter-visible status, and opens the configured clarification or dispute path. |
| APR-07 | Request more information | Approver can request clarification; SLA pause/resume policy is configurable and visible in timeline. |
| APR-08 | Reassign | Approver can reassign routed work to the correct role, level, or resolver queue with reason and timeline record. |
| APR-09 | Escalate | Manual and SLA-based escalations carry full context to the next level with clear stage and timeline record. |
| APR-10 | Notification discipline | Notifications use trigger matrix, digesting, mute rules, and non-mutable critical escalations to avoid fatigue. |
| APR-11 | Decision audit | Every action records actor, time, before/after state, rationale, and related entity in immutable audit timeline. |

### 8.3 Resolver Requirements

| ID | Requirement | Production Acceptance Criteria |
| --- | --- | --- |
| RES-01 | Assignment queue | Resolver sees assigned approved incidents with severity, status, SLA, location, reporter context, and reference. |
| RES-02 | Incident context | Resolver detail includes original submission, evidence, comments, previous decisions, assignments, and timeline. |
| RES-03 | Investigation | Resolver can save investigation owner, dates, notes, risk level, findings, immediate action, lessons learned, and checklist state. |
| RES-04 | Root cause | Root cause must be selected from controlled vocabulary before final resolution where configured. |
| RES-05 | CAPA | Resolver can create multiple corrective actions with owner, due date, priority, verification method, progress, cost, and status. |
| RES-06 | Evidence | Resolver can upload resolution evidence with validation, retry, malware scan, and timeline linkage. |
| RES-07 | Resolve | Incident can resolve only when configured criteria pass, such as required CAPA status and evidence validation. |
| RES-08 | Escalate blocked work | Resolver can escalate with mandatory reason; SLA breaches can auto-escalate after grace window. |
| RES-09 | CAPA verification | Completed and verified corrective actions lock from further edits and are preserved for audit. |
| RES-10 | Assigned action tracking | Resolver can monitor all open, in-progress, completed, overdue, and verified actions. |

### 8.4 Monitoring Governance Requirements

| ID | Requirement | Production Acceptance Criteria |
| --- | --- | --- |
| GOV-01 | Lifecycle audit timeline | Governance can view chronological timeline for each incident with event type, actor, timestamp, before/after state, and related entity. |
| GOV-02 | Immutable audit write path | Incident-critical writes fail or degrade safely if audit write fails; audit rows are insert-only for application roles. |
| GOV-03 | Dashboard counters | Governance can view counters by status, severity, SLA stage, category, department, factory, and owner. |
| GOV-04 | SLA governance | SLA clocks track submitted, claimed, assigned, investigation, CAPA, dispute, warning, breach, paused, and resumed states. |
| GOV-05 | Escalation management | Governance can view active escalations, rules, levels, SLA remaining, notification history, and acknowledgement state. |
| GOV-06 | Analytics and reports | Governance can view and export trend, department performance, RCA distribution, closure rate, resolution time, severity distribution, and recurring issues. |
| GOV-07 | Reporter funnel monitoring | Anonymous-by-construction funnel events track where reporting sessions drop off without linking to users, devices, IP addresses, or reporter identity. |
| GOV-08 | Confidentiality audit | Protected identity views are logged and reviewed; standard users cannot see restricted reporter identity fields. |
| GOV-09 | Configuration audit | Workflow, SLA, routing, role, notification, and AI configuration changes are logged with actor, timestamp, old/new value, and approval context. |
| GOV-10 | AI governance | AI suggestions are advisory only unless human-validated; AI-assisted decisions without validation are tracked as a KPI. |

### 8.5 Role User Stories And Acceptance Criteria

#### Reporter User Stories

| ID | User Story | Acceptance Criteria |
| --- | --- | --- |
| R-US-01 | As a Reporter, I want to access reporting from login, guest, or QR so that I can report an incident from the fastest allowed entry point. | Given login, guest, or QR access is enabled, when I open the reporting flow, then the system displays only the allowed entry options; given QR context is valid, then factory/location context is prefilled. |
| R-US-02 | As a Reporter, I want to submit an incident with required details so that the responsible team can review it. | Given required fields are complete, when I submit, then one incident reference is created, the incident is stored, and a timeline event is recorded; given fields are missing, then submission is blocked with validation feedback. |
| R-US-03 | As a Reporter, I want to attach evidence so that the incident is understandable without repeated explanation. | Given I upload supported evidence, then metadata is linked to the incident and visible to authorized users; given upload fails, then the incident record remains safe and evidence retry is available. |
| R-US-04 | As a Reporter, I want to see confirmation and status so that I know whether my report is being handled. | Given submission succeeds, then I see the incident reference and current status; given the report is rejected, then I see the rejection reason allowed by policy. |

#### Approver User Stories

| ID | User Story | Acceptance Criteria |
| --- | --- | --- |
| A-US-01 | As an Approver, I want to view routed incidents so that I can focus on the incidents assigned to my review level. | Given incidents are routed to my role, when I open Pending Approvals, then I see severity, status, SLA context, reporter summary, and action buttons. |
| A-US-02 | As an Approver, I want to claim an incident before deciding so that duplicate decisions are prevented. | Given an incident is unclaimed, when I claim it, then ownership is recorded; given another same-level user tries to decide afterward, then the system blocks the duplicate action. |
| A-US-03 | As an Approver, I want to approve an incident and assign a Resolver so that investigation can begin. | Given I provide a Resolver and handoff note, when I approve, then incident status, assignment, reporter-visible status, and timeline are updated atomically. |
| A-US-04 | As an Approver, I want to reject an incident with a reason so that the Reporter understands the outcome. | Given I enter a rejection reason, when I reject, then the incident status becomes Rejected, the reason is stored, and the Reporter-visible status is updated. |
| A-US-05 | As an Approver, I want to request information, reassign, or escalate so that incorrectly routed or urgent work can move to the right place. | Given I choose request information, reassign, or escalate, when I submit the action with required reason/context, then the workflow state and timeline reflect the action. |

#### Resolver User Stories

| ID | User Story | Acceptance Criteria |
| --- | --- | --- |
| V-US-01 | As a Resolver, I want to see assigned approved incidents so that I can start investigation promptly. | Given an incident is assigned to me, when I open my workspace, then the incident appears with severity, status, location, due date, and reference. |
| V-US-02 | As a Resolver, I want to save investigation notes and findings so that the incident record captures what happened. | Given I enter investigation details, when I save progress, then notes, findings, checklist state, and timeline event persist after reload. |
| V-US-03 | As a Resolver, I want to record root cause and corrective actions so that the issue is resolved permanently. | Given root cause and CAPA details are entered, when I save, then corrective actions are linked to the incident with owner, priority, due date, and progress. |
| V-US-04 | As a Resolver, I want to resolve or escalate an incident so that blocked or completed work follows the right path. | Given resolution criteria are met, when I resolve, then status and timeline update; given work is blocked, when I escalate with reason, then escalation state and timeline update. |

#### Monitoring Governance User Stories

| ID | User Story | Acceptance Criteria |
| --- | --- | --- |
| G-US-01 | As Monitoring Governance, I want dashboard counters so that I can understand incident volume, severity, status, and SLA health. | Given incident data exists, when I open the dashboard, then counters and charts are generated from backend data. |
| G-US-02 | As Monitoring Governance, I want to inspect an incident timeline so that every lifecycle action is auditable. | Given I open an incident timeline, then I can see chronological events with event type, actor, timestamp, summary, and related metadata. |
| G-US-03 | As Monitoring Governance, I want analytics and reports so that recurring issues and department trends can be reviewed. | Given I open Analytics and Reports, then trend, department, severity, RCA, closure, resolution, and recurring issue datasets are shown and can be exported. |
| G-US-04 | As Monitoring Governance, I want escalation and audit visibility so that overdue or compliance-sensitive work is not hidden. | Given an incident is escalated or audit-relevant, when I open governance views, then escalation status, SLA context, and audit events are visible according to my permissions. |

## 9. Workflow States

### 9.1 Incident Status

Production incident statuses:

- DRAFT
- OFFLINE_QUEUED
- SUBMITTED
- CLAIMED
- PENDING_REPORTER_INPUT
- APPROVED
- REJECTED
- ASSIGNED
- IN_INVESTIGATION
- ROOT_CAUSE_IDENTIFIED
- CAPA_OPEN
- CAPA_IN_PROGRESS
- PENDING_CLOSE_APPROVAL
- RESOLVED
- CLOSED
- ESCALATED
- REOPENED

MVP currently supports:

- SUBMITTED
- CLAIMED
- APPROVED
- REJECTED
- ASSIGNED
- IN_INVESTIGATION
- RESOLVED
- ESCALATED

### 9.2 SLA Stage

Production SLA stages:

- HEALTHY
- WARNING
- CRITICAL
- BREACHED
- PAUSED
- EXEMPT

MVP currently uses:

- ON_TRACK

### 9.3 Timeline Event Types

Minimum production event types:

- INCIDENT_CREATED
- EVIDENCE_UPLOADED
- OFFLINE_SYNCED
- APPROVAL_CLAIMED
- APPROVAL_APPROVED
- APPROVAL_REJECTED
- REQUEST_INFO_SENT
- REPORTER_CLARIFIED
- INCIDENT_RECLASSIFIED
- INCIDENT_ESCALATED
- RESOLVER_ASSIGNED
- INVESTIGATION_SAVED
- ROOT_CAUSE_SET
- CORRECTIVE_ACTION_CREATED
- CORRECTIVE_ACTION_STATUS_CHANGED
- EVIDENCE_VALIDATED
- INCIDENT_RESOLVED
- CLOSE_APPROVAL_REQUESTED
- INCIDENT_CLOSED
- INCIDENT_REOPENED
- COMMENT_ADDED
- CONFIG_CHANGED
- IDENTITY_VIEWED

## 10. Data Architecture

### 10.1 Current MVP Tables

Current Flyway migrations define:

- `roles`
- `app_users`
- `user_roles`
- `incidents`
- `evidence_metadata`
- `approvals`
- `assignments`
- `investigations`
- `corrective_action_stubs`
- `timeline_events`

Current follow-up migrations add:

- `app_users.email`
- `app_users.password_hash`
- investigation date, target completion, risk assessment, findings, immediate action, lessons learned
- corrective action priority, verification method, completion percentage, estimated cost
- investigation checklist completion state

### 10.2 Production Database Schema Design

The production data model should extend the MVP schema instead of replacing it. The diagram below combines the current implemented schema with required production entities from the role specifications.

```mermaid
erDiagram
    ROLES ||--o{ USER_ROLES : grants
    APP_USERS ||--o{ USER_ROLES : has
    APP_USERS ||--o{ INCIDENTS : reports
    APP_USERS ||--o{ APPROVALS : decides
    APP_USERS ||--o{ ASSIGNMENTS : assigned_to
    APP_USERS ||--o{ INVESTIGATIONS : investigates
    APP_USERS ||--o{ CORRECTIVE_ACTIONS : owns

    INCIDENTS ||--o{ EVIDENCE_FILES : has
    INCIDENTS ||--o{ APPROVALS : reviewed_by
    INCIDENTS ||--o{ ASSIGNMENTS : routed_to
    INCIDENTS ||--o| INVESTIGATIONS : investigated_by
    INCIDENTS ||--o{ CORRECTIVE_ACTIONS : mitigated_by
    INCIDENTS ||--o{ TIMELINE_EVENTS : audited_by
    INCIDENTS ||--o{ SLA_CLOCKS : measured_by
    INCIDENTS ||--o{ ESCALATIONS : escalates_to
    INCIDENTS ||--o{ COMMENTS : discussed_in
    INCIDENTS ||--o{ DISPUTES : disputed_by
    INCIDENTS ||--o{ INCIDENT_LINKS : linked_to

    INVESTIGATIONS ||--o{ ROOT_CAUSE_RECORDS : identifies
    INVESTIGATIONS ||--o{ INVESTIGATION_CHECKLIST_ITEMS : tracks
    CORRECTIVE_ACTIONS ||--o{ CAPA_EVIDENCE : verified_by
    CORRECTIVE_ACTIONS ||--o{ SLA_CLOCKS : measured_by

    FACTORIES ||--o{ DEPARTMENTS : contains
    DEPARTMENTS ||--o{ LINES : contains
    LINES ||--o{ MACHINES : contains
    MACHINES ||--o{ QR_CODES : identifies
    QR_CODES ||--o{ QR_HEALTH_EVENTS : monitored_by

    INCIDENTS ||--o{ NOTIFICATIONS : triggers
    INCIDENTS ||--o{ IDENTITY_ACCESS_AUDIT : protects
    APP_USERS ||--o{ IDENTITY_ACCESS_AUDIT : views
    APP_USERS ||--o{ CONFIG_AUDIT_LOG : changes
    REPORTING_SESSIONS ||--o{ FUNNEL_EVENTS : produces
```

### 10.3 Core Production Entities

| Entity | Purpose | Notes |
| --- | --- | --- |
| `app_users` | Authenticated users and identity profile | Production should integrate with IdP and keep local profile cache. |
| `roles`, `permissions`, `user_roles` | RBAC | Expand MVP roles into permission-based access. |
| `factories`, `departments`, `lines`, `areas`, `machines` | Factory hierarchy | Required for routing, analytics, QR prefill, and SLA policy. |
| `incidents` | Canonical incident record | Must retain original submission and current workflow state. |
| `incident_original_payloads` | Immutable original report payload | Prevents later edits from overwriting submitted facts. |
| `evidence_files` | Production evidence storage metadata | Object storage key, hash, scan status, retry state, visibility. |
| `offline_drafts` | Local/offline sync tracking | Server may store synced draft IDs and idempotency hashes. |
| `approvals` | Approval claims and decisions | Must support levels, claim ownership, decision type, duplicate guard. |
| `assignments` | Resolver assignment history | Supports reassignment history and handoff notes. |
| `investigations` | Investigation notes and findings | Current MVP table should be extended with status and completion fields. |
| `root_cause_library` | Controlled root cause vocabulary | Required before resolution where configured. |
| `root_cause_records` | RCA selection and narrative | Links investigation to controlled root cause. |
| `corrective_actions` | Full CAPA actions | Replaces/extends MVP `corrective_action_stubs`. |
| `capa_evidence` | CAPA verification evidence | Links files to CAPA verification. |
| `timeline_events` | Immutable lifecycle audit | Insert-only write path for incident lifecycle. |
| `sla_clocks` | SLA measurement by entity/stage | Incident, approval, investigation, CAPA, dispute clocks. |
| `escalations` | Manual and automated escalation | Level, source, owner, acknowledgement, resolution. |
| `notifications` | Notification delivery log | Channel, recipient, trigger, status, retry. |
| `comments` | Incident comments and discussion | Visibility scoped: public, internal, restricted. |
| `disputes` | Reporter rejection dispute flow | Rejection follow-up and compliance review. |
| `identity_access_audit` | Protected identity access log | Actor, reason, incident, timestamp. |
| `config_audit_log` | Configuration change audit | SLA/routing/RBAC/notification/AI config changes. |
| `qr_codes`, `qr_health_events` | QR prefill and health monitoring | Tracks invalid/expired/disabled QR events. |
| `guest_sessions` | Guest mode controls | No identity link for anonymous guest flows. |
| `funnel_events` | Anonymous reporter funnel analytics | Must not FK to users, devices, IPs, or reporter identities. |
| `report_exports` | Export request history | PDF/Excel/report generation audit and retry. |

### 10.4 Production Data Rules

- All incident lifecycle-changing operations must be atomic with timeline event creation.
- Timeline and configuration audit tables must be insert-only for application roles.
- Identity access audit must be insert-only and mandatory for protected identity views.
- Offline sync must use idempotency keys/payload hashes to prevent duplicate incidents.
- Evidence files must store content hash, malware scan status, storage key, upload status, retry count, and visibility scope.
- Funnel analytics must be anonymous by construction. No user FK, device ID, IP address, or reporter identifier is allowed.
- SLA clocks must store policy version to prevent historical recalculation drift.
- Enum values must be centrally defined and not duplicated as free strings across services.

## 11. API Architecture

Production API style remains JSON REST, versioned under `/api/v1`.

Primary API groups:

- `/api/v1/auth`
- `/api/v1/me`
- `/api/v1/incidents`
- `/api/v1/incidents/{reference}/evidence`
- `/api/v1/approvals`
- `/api/v1/resolver`
- `/api/v1/corrective-actions`
- `/api/v1/escalations`
- `/api/v1/governance`
- `/api/v1/reports`
- `/api/v1/notifications`
- `/api/v1/admin/config`
- `/api/v1/qr`
- `/api/v1/funnel-events`

API requirements:

- Request validation with stable error response format.
- Idempotency key support for incident submission and offline sync.
- Role/permission guard at controller/service boundary.
- Consistent pagination, sorting, and filters on list APIs.
- Optimistic concurrency or workflow transition guards for claims/decisions.
- Server-side timestamps for authoritative timeline and SLA events.
- Structured metadata JSON only where schema flexibility is required; core workflow fields must be first-class columns.

## 12. Frontend Product Requirements

The React 19 frontend must align to the Figma visual system while preserving production workflow behavior.

Required screens:

- Login and persona-aware session entry.
- Reporter portal and Report Incident wizard.
- Reporter status/detail view.
- All Incidents list with filters, selection actions, export, and row navigation.
- Incident Detail with overview, timeline, investigation, RCA, CAPA, attachments, comments, history, and audit tabs.
- Approver Pending Approvals queue.
- Approval decision modal/workflow with claim, approve, reject, request revision, request information, reassign, and escalate.
- Resolver Investigation Workspace.
- Root Cause Analysis.
- Corrective Actions/CAPA board.
- Escalation Management.
- Analytics and Reports.
- Governance audit/timeline and counters.
- Admin configuration for workflow, SLA, routing, roles, notifications, QR, and report settings.

UX requirements:

- Mobile/tablet/desktop responsive behavior for factory-floor use.
- Touch-friendly controls for Reporter login, guest, and QR entry.
- Compact operational typography and layout matching Figma density.
- Clear status badges and severity colors.
- Toasts and inline validation for submission/decision failures.
- No silent failure for save/submit actions.
- Offline state banners where sync is unavailable or pending.
- Protected/confidential data must be hidden by default and deliberately revealed only with permission and reason capture.

## 13. Reporting and Analytics

Production reports:

- Incident Trend vs Closures.
- Department Performance.
- Root Cause Distribution.
- Monthly Closure Rate.
- Average Resolution Time.
- Severity Distribution.
- Top Recurring Issues.
- SLA Compliance.
- CAPA Report.
- Factory Comparison.
- Submission Funnel.
- Escalation Register.
- Audit Exceptions.

Export requirements:

- PDF export for visible report pack.
- Excel/CSV export for source datasets.
- Export requests logged with actor, filters, timestamp, and generated file reference.
- Export respects RBAC, confidentiality, and row-level visibility.

## 14. Notifications

Production notification channels:

- In-app.
- Email.
- Push.
- SMS where configured.

Notification triggers:

- Incident submitted.
- High/critical incident submitted.
- Approver claim timeout.
- Approval decision.
- Request information.
- Resolver assignment.
- Investigation saved.
- CAPA created/overdue/completed/verified.
- Evidence uploaded/failed validation.
- SLA warning.
- SLA breach.
- Escalation created/acknowledged/resolved.
- Incident resolved/closed/reopened.
- Dispute raised/under review/resolved.

Rules:

- Critical SLA and compliance notifications cannot be user-muted.
- Digests should reduce noise for non-critical updates.
- Delivery status and retries must be persisted.

## 15. Security, Privacy, and Compliance

### 15.1 Authentication

- Production must integrate with enterprise identity provider using OIDC/SAML or approved local auth strategy.
- Demo login must be disabled outside demo/local environments.
- Password hashes must use production-grade password storage if local auth remains enabled.

### 15.2 Authorization

- Permission model must support role, factory, department, incident ownership, assignment, confidentiality role, and workflow state.
- APIs must reject unauthorized actions server-side even if frontend hides them.
- Role switching in MVP must be replaced by authenticated role/permission context.

### 15.3 Confidentiality

- Standard users cannot see protected reporter identity for anonymous/confidential incidents.
- Authorized identity access must require reason capture and write to `identity_access_audit`.
- Reporter-facing status must hide internal RCA, CAPA, private supervisor comments, and restricted evidence unless policy allows.

### 15.4 Audit

- Timeline events, identity access audit, and config audit are compliance-critical.
- Audit write failure must block or explicitly mark the source operation as failed, not silently continue.
- Audit rows must include actor, event, timestamp, source IP/device metadata where allowed, previous value, new value, related entity, visibility, and policy version where relevant.

## 16. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| Availability | Production API and frontend target 99.9 percent uptime, excluding planned maintenance. |
| Performance | Operational screens should load initial data within 2 seconds on normal factory network; dashboard refresh within 5 seconds. |
| Durability | Incident, evidence metadata, workflow decisions, and audit events must be durable before success response. |
| Audit durability | Audit write path must be highly durable and monitored separately from normal app logs. |
| Scalability | Support multiple factories, departments, lines, and thousands of incidents per month. |
| Offline | Reporter and Resolver draft/update queues must survive app reload and device restart where platform allows. |
| Accessibility | UI must support keyboard navigation, readable contrast, and screen-reader labels for core actions. |
| Localization | Production must support configurable languages and factory-specific terminology. |
| Observability | API, frontend, jobs, database, file storage, notification delivery, and audit writer metrics must be monitored. |
| Backup/Recovery | Database and evidence storage must have tested backup and restore procedures. |
| Data retention | Retention policies must be configurable by incident category, evidence type, and regulatory requirement. |

## 17. Production Gaps From Current Phase 1-3 MVP

| Area | Current MVP | Production Requirement |
| --- | --- | --- |
| Auth | DB-backed demo login | Enterprise identity, environment-specific auth, permission model |
| RBAC | Seeded personas/session context | Server-side permission matrix with row-level visibility |
| Evidence | Metadata only | Object storage, validation, malware scan, retry, preview, retention |
| Offline | Not implemented | Offline drafts, sync queue, idempotency, conflict handling |
| Confidentiality | Partial UI/form support | Protected identity model, access audit, policy controls |
| Reporter follow-up | Limited | Clarification, dispute, supplemental evidence |
| Approval | Claim/approve/reject | Request info, reassign, escalation, multi-level chains |
| Resolver | Investigation/CAPA stub | Full CAPA workflow, verification, root cause vocabulary, evidence validation |
| SLA | Persisted basic stage | Full SLA clocks, policy versions, warnings, auto-escalation jobs |
| Notifications | Not productionized | Trigger matrix, delivery log, retry workers, digest/mute rules |
| Governance | Counters/timeline/analytics | Audit exceptions, SLA register, report exports, config audit, funnel monitoring |
| Reporting | Dashboard summary and CSV/print | Report service, export audit, scheduled reports |
| AI | UI-like assistant cards only | Human-validated AI suggestions, audit, accuracy feedback |
| Deployment | Local dev stack | Environment config, secrets, migrations, CI/CD, monitoring |

## 18. Success Metrics

- Incident submission completion rate.
- Median time from submission to claim.
- Median time from claim to approval/rejection.
- Median time from assignment to investigation start.
- Mean time to resolution.
- SLA compliance by category/severity/factory.
- Percentage of incidents with evidence.
- Percentage of resolved incidents with verified CAPA.
- Reopened incident rate.
- Rejection dispute rate.
- Reporting funnel drop-off by step.
- Audit completeness rate.
- Unauthorized action rejection count.
- AI-assisted decision without validation count, target zero.

## 19. Acceptance Criteria For Production Readiness

The product is production-ready when:

1. A Reporter can submit online and offline incidents, including evidence, with duplicate prevention and clear status.
2. Anonymous/confidential reporting hides identity from standard users and logs authorized identity views.
3. Approver queues are routed, claim-protected, SLA-aware, and support full decision set.
4. Resolver can investigate, identify root cause, manage CAPA, upload evidence, resolve, or escalate.
5. Governance can view complete lifecycle timeline, SLA counters, reports, exports, and audit exceptions.
6. Every lifecycle write creates an immutable audit event.
7. Notifications are sent and retried according to trigger matrix.
8. SLA warnings, breaches, and escalations operate automatically.
9. RBAC is enforced server-side and verified by tests.
10. Production deployment, backups, monitoring, and rollback procedures are documented and tested.

## 20. Assumptions

- The current MVP schema and codebase are the implementation baseline, not the final production boundary.
- The attached role documents are product-intent sources; this PRD consolidates them into one production target.
- No standalone architecture diagram file was available in the workspace for direct inspection, so the database schema design in this PRD is synthesized from the attached role specs and current Flyway migrations.
- Figma remains the visual design source for UI alignment.
- PostgreSQL remains the source of truth for workflow state and audit events.

## 21. Appendix: Source Traceability

| Source | Used For |
| --- | --- |
| Reporter Epic 1 document | Reporter entry modes, quick submit, offline, evidence, anonymous/confidential, QR, confirmation, report-on-behalf |
| Approver Workflow document | Review queue, claim, detail, approve, reject, reassign, escalate, request info, notifications, audit |
| Resolver Investigate/Resolve document | Assignment, investigation, RCA, CAPA, evidence, resolve/escalate, action tracking, timeline |
| Monitoring Governance specification | Dashboards, SLA, audit, privacy, funnel, KPI, traceability, governance controls |
| `.planning/ROADMAP.md` | Phase 1-4 roadmap and MVP status |
| `.planning/REQUIREMENTS.md` | MVP requirement mapping and deferred requirements |
| Phase 2 and Phase 3 summaries | Implemented approver/resolver/governance capabilities |
| Backend migrations | Current database baseline |
| Backend controllers | Current API baseline |


