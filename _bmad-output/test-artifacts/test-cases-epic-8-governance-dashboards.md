# Test Cases: Epic 8 — Monitoring Governance Dashboards, Analytics & Reporting

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 8, Stories 8.1–8.7)
**Priority scheme:** same as Epics 1–7 — P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 8 has no frontend stories (blocked pending Figma access). All cases are backend/API-level, workflow-action language, sourced only from names/fields/behaviors stated verbatim in epics.md.
**Tiering note carried from epics.md:** Epic 8 is not a full-targeted-check tier; GOV-01 reuses Epic 1's fix (Story 8.1), GOV-02/GOV-09 (Stories 8.2/8.4) got the audit-logging exception check, GOV-03/GOV-06 (Stories 8.3/8.5) were verified before scoping, GOV-07 (Story 8.6) states its confidentiality constraint proactively, and GOV-10 (Story 8.7) got one cheap confirmation check. This shapes how much is new-behavior testing versus verification/regression below.

---

## Story 8.1: Lifecycle audit timeline (GOV-01) — Governance consumption — pure regression consumption of Epic 1's Story 1.1b fix, no new confidentiality logic

**User Story:** As Monitoring Governance, I want to view the chronological audit timeline for any incident, So that every lifecycle action is inspectable.

**Note:** already resolved — the endpoint (`GET /api/v1/governance/incidents/{reference}/timeline`) and its masking fix already exist per Epic 1's Story 1.1b. This story is Governance's own consumption of that already-correct endpoint. Per instruction, the cases below are pure regression/consumption checks, not a re-derivation of new confidentiality logic — see `test-cases-epic-1-identity-access-confidentiality.md` (TC-1.1b-001/002/003) for the original masking-mechanism test cases this story consumes.

### TC-8.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-8.1-001 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.1 |
| User Story | As Monitoring Governance, I want to view the chronological audit timeline for any incident, so that every lifecycle action is inspectable. |
| Acceptance Criteria Reference | "Given Governance requests an incident's timeline, When the response returns, Then all events show correctly (masked where Story 1.1b's rule applies) — already true today, this AC is a regression test, not new enforcement." |
| Test Case Title | Governance's timeline view for a confidential incident shows the IncidentCreated event's ActorId masked, consistent with Story 1.1b's already-fixed rule |
| Preconditions | A confidential incident exists whose IncidentCreated timeline event's ActorId equals the incident's SubmitterId. |
| Test Steps | 1. Governance requests the incident's timeline.<br>2. Inspect the IncidentCreated event's ActorId in the response. |
| Test Data | Incident: confidential = true. Timeline event: EventType = IncidentCreated, ActorId = SubmitterId. |
| Expected Result | The IncidentCreated event's ActorId is masked in Governance's view, consistent with Story 1.1b's already-established rule — this is Governance's own consumption of that fix, not new masking logic. |
| Priority | P0 — confidentiality-touching consumption path; a regression here at Governance's own view is a real leak even though the underlying masking mechanism is already proven elsewhere |
| Automation Candidate | Yes |

### TC-8.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-8.1-002 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.1 |
| User Story | As Monitoring Governance, I want to view the chronological audit timeline for any incident, so that every lifecycle action is inspectable. |
| Acceptance Criteria Reference | "Given Governance requests an incident's timeline, When the response returns, Then all events show correctly (masked where Story 1.1b's rule applies) — already true today, this AC is a regression test, not new enforcement." |
| Test Case Title | Governance's timeline view for a confidential incident shows non-reporter-authored events (e.g. ApprovalClaimed) unmasked |
| Preconditions | A confidential incident exists with a timeline event authored by a non-reporter actor (e.g. ApprovalClaimed by an Approver). |
| Test Steps | 1. Governance requests the incident's timeline.<br>2. Inspect the ApprovalClaimed event's ActorId in the response. |
| Test Data | Incident: confidential = true. Timeline event: EventType = ApprovalClaimed, ActorId = an Approver's id. |
| Expected Result | The ApprovalClaimed event's ActorId is shown unmasked — confirms Governance's view correctly reflects Story 1.1b's precise scoping (masking only the reporter, not the whole timeline), not an over-broad redaction. |
| Priority | P1 — over-redaction here is a usability/inspectability defect ("every lifecycle action is inspectable" per the user story), not a confidentiality leak |
| Automation Candidate | Yes |

### TC-8.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-8.1-003 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.1 |
| User Story | As Monitoring Governance, I want to view the chronological audit timeline for any incident, so that every lifecycle action is inspectable. |
| Acceptance Criteria Reference | "Given Governance requests an incident's timeline, When the response returns, Then all events show correctly (masked where Story 1.1b's rule applies) — already true today, this AC is a regression test." |
| Test Case Title | Governance's timeline view for a non-confidential incident shows all events unmasked |
| Preconditions | A non-confidential incident exists with multiple timeline events. |
| Test Steps | 1. Governance requests the incident's timeline.<br>2. Inspect all events' ActorId values in the response. |
| Test Data | Incident: confidential = false, with multiple timeline events. |
| Expected Result | All events show ActorId unmasked — no confidentiality risk since the incident isn't confidential. |
| Priority | P1 — regression, consistent with Story 1.1b's own non-confidential-incident case |
| Automation Candidate | Yes |

---

## Story 8.2: Immutable audit write path (GOV-02) — verification story: atomic SaveChangesAsync already guarantees no-silent-audit-failure

**User Story:** As Monitoring Governance, I want incident-critical writes to fail (not silently succeed) if their accompanying audit write fails, So that audit completeness is never silently broken.

**Note:** every handler read this session bundles the domain-entity write and its TimelineEvent write into a single `SaveChangesAsync` call — already atomic by construction (EF Core's implicit transaction). Per instruction, the cases below are framed as regression/verification that this pattern holds, not as tests of new failure-handling behavior that had to be built.

### TC-8.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-8.2-001 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.2 |
| User Story | As Monitoring Governance, I want incident-critical writes to fail (not silently succeed) if their accompanying audit write fails, so that audit completeness is never silently broken. |
| Acceptance Criteria Reference | "Given a domain write and its TimelineEvent are both part of one SaveChangesAsync call (the established pattern across all handlers), When the timeline-event portion would fail to persist (e.g., a constraint violation), Then the entire operation rolls back — already true today by EF Core transaction semantics, this AC is a regression test confirming the pattern." |
| Test Case Title | A constraint violation on the TimelineEvent write rolls back the entire operation, including the domain-entity write, via EF Core's atomic SaveChangesAsync |
| Preconditions | A handler (e.g. `CreateIncidentCommandHandler`) is set up to perform a domain-entity write and a TimelineEvent write in one `SaveChangesAsync` call. A constraint violation is engineered on the TimelineEvent write (e.g. a required field forced to violate a database constraint). |
| Test Steps | 1. Trigger the handler's operation with the engineered constraint violation on the TimelineEvent write.<br>2. Inspect the response/exception.<br>3. Query the database to confirm neither the domain entity nor the TimelineEvent was persisted. |
| Test Data | Handler: CreateIncidentCommandHandler. Engineered failure: a constraint violation on the TimelineEvent insert. |
| Expected Result | The entire operation rolls back — neither the domain-entity write nor the TimelineEvent write is persisted. No partial state (an incident existing with no corresponding audit event) is possible. |
| Priority | P0 — this is the core audit-integrity guarantee; a partial commit here would mean a real incident/action exists with no corresponding audit trail, silently defeating GOV-02's entire purpose |
| Automation Candidate | Yes |

### TC-8.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-8.2-002 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.2 |
| User Story | As Monitoring Governance, I want incident-critical writes to fail (not silently succeed) if their accompanying audit write fails, so that audit completeness is never silently broken. |
| Acceptance Criteria Reference | "... already true today by EF Core transaction semantics, this AC is a regression test confirming the pattern, auditing that no handler bypasses it." |
| Test Case Title | Every handler that writes a domain entity alongside its TimelineEvent bundles both into a single SaveChangesAsync call, with no handler bypassing the pattern |
| Preconditions | None — this is a coverage-verification case across multiple handlers. |
| Test Steps | 1. Inspect `ClaimApprovalCommandHandler`'s write path — confirm the claim write and its TimelineEvent write occur within one `SaveChangesAsync` call.<br>2. Inspect `ApproveApprovalCommandHandler`'s write path — confirm the same.<br>3. Repeat for every other handler this session identified as writing both a domain entity and a TimelineEvent (e.g. reject, request-info, reassign, resolve, CAPA verify/update-progress handlers from Epics 3/4). |
| Test Data | Handlers audited: `ClaimApprovalCommandHandler`, `ApproveApprovalCommandHandler`, and every other domain-write-plus-TimelineEvent handler identified across Epics 2–5. |
| Expected Result | Every audited handler bundles its domain-entity write and TimelineEvent write into a single `SaveChangesAsync` call — none split them across separate calls or separate transactions. Any handler found doing otherwise is the real gap this story closes, not evidence the pattern itself is broken. |
| Priority | P0 — this is the "auditing that no handler bypasses it" coverage-verification work explicitly named as this story's real job; a single handler splitting the writes reintroduces the exact silent-audit-failure risk this story exists to rule out |
| Automation Candidate | Yes |

---

## Story 8.3: Dashboard counters — full dimension coverage (GOV-03) — four new breakdowns, three existing ones must remain unaffected

**User Story:** As Monitoring Governance, I want counters broken down by category, department, factory, and owner — not just status/severity/SLA-stage, So that I can see volume patterns across every dimension the PRD requires.

**Note:** `ByStatus`, `BySeverity`, `BySlaStage`, and `TotalIncidents` already exist and work. `ByCategory`, `ByDepartment`, `ByFactory`, and `ByOwner` breakdowns are missing — PRD GOV-03 requires all seven dimensions, only three (plus the total) exist today. The four new breakdowns below are tested as new work; one explicit regression case confirms the three existing breakdowns remain unaffected by the extension, per instruction.

### TC-8.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-8.3-001 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.3 |
| User Story | As Monitoring Governance, I want counters broken down by category, department, factory, and owner — not just status/severity/SLA-stage, so that I can see volume patterns across every dimension the PRD requires. |
| Acceptance Criteria Reference | "Given incidents exist across multiple categories, departments, factories, and owners, When Governance queries dashboard counters, Then the response includes ByCategory, ByDepartment, ByFactory, and ByOwner breakdowns alongside the three that already exist — new work, extending the existing DTO/handler, not replacing them." |
| Test Case Title | Dashboard counters response includes a ByCategory breakdown, correctly counting incidents per category |
| Preconditions | Incidents exist across multiple categories. |
| Test Steps | 1. Governance queries dashboard counters.<br>2. Inspect the response's ByCategory breakdown. |
| Test Data | Incidents: at least two distinct categories, with a known count of incidents in each. |
| Expected Result | The response includes a ByCategory breakdown, with counts matching the known incident distribution per category. |
| Priority | P1 — new analytics-correctness work; an inaccurate breakdown is a data-quality/usability issue for Governance's own dashboard, not a leak or loss |
| Automation Candidate | Yes |

### TC-8.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-8.3-002 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.3 |
| User Story | As Monitoring Governance, I want counters broken down by category, department, factory, and owner — not just status/severity/SLA-stage, so that I can see volume patterns across every dimension the PRD requires. |
| Acceptance Criteria Reference | "Given incidents exist across multiple categories, departments, factories, and owners, When Governance queries dashboard counters, Then the response includes ByCategory, ByDepartment, ByFactory, and ByOwner breakdowns ..." |
| Test Case Title | Dashboard counters response includes a ByDepartment breakdown, correctly counting incidents per department |
| Preconditions | Incidents exist across multiple departments. |
| Test Steps | 1. Governance queries dashboard counters.<br>2. Inspect the response's ByDepartment breakdown. |
| Test Data | Incidents: at least two distinct departments, with a known count of incidents in each. |
| Expected Result | The response includes a ByDepartment breakdown, with counts matching the known incident distribution per department. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-8.3-003

| Field | Value |
|---|---|
| Test Case ID | TC-8.3-003 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.3 |
| User Story | As Monitoring Governance, I want counters broken down by category, department, factory, and owner — not just status/severity/SLA-stage, so that I can see volume patterns across every dimension the PRD requires. |
| Acceptance Criteria Reference | "Given incidents exist across multiple categories, departments, factories, and owners, When Governance queries dashboard counters, Then the response includes ByCategory, ByDepartment, ByFactory, and ByOwner breakdowns ..." |
| Test Case Title | Dashboard counters response includes a ByFactory breakdown, correctly counting incidents per factory |
| Preconditions | Incidents exist across multiple factories. |
| Test Steps | 1. Governance queries dashboard counters.<br>2. Inspect the response's ByFactory breakdown. |
| Test Data | Incidents: at least two distinct factories, with a known count of incidents in each. |
| Expected Result | The response includes a ByFactory breakdown, with counts matching the known incident distribution per factory. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-8.3-004

| Field | Value |
|---|---|
| Test Case ID | TC-8.3-004 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.3 |
| User Story | As Monitoring Governance, I want counters broken down by category, department, factory, and owner — not just status/severity/SLA-stage, so that I can see volume patterns across every dimension the PRD requires. |
| Acceptance Criteria Reference | "Given incidents exist across multiple categories, departments, factories, and owners, When Governance queries dashboard counters, Then the response includes ByCategory, ByDepartment, ByFactory, and ByOwner breakdowns ..." |
| Test Case Title | Dashboard counters response includes a ByOwner breakdown, correctly counting incidents per owner |
| Preconditions | Incidents exist across multiple owners. |
| Test Steps | 1. Governance queries dashboard counters.<br>2. Inspect the response's ByOwner breakdown. |
| Test Data | Incidents: at least two distinct owners, with a known count of incidents assigned to each. |
| Expected Result | The response includes a ByOwner breakdown, with counts matching the known incident distribution per owner. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-8.3-005

| Field | Value |
|---|---|
| Test Case ID | TC-8.3-005 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.3 |
| User Story | As Monitoring Governance, I want counters broken down by category, department, factory, and owner — not just status/severity/SLA-stage, so that I can see volume patterns across every dimension the PRD requires. |
| Acceptance Criteria Reference | "... the response includes ByCategory, ByDepartment, ByFactory, and ByOwner breakdowns alongside the three that already exist — new work, extending the existing DTO/handler, not replacing them." |
| Test Case Title | Dashboard counters response still includes the three already-existing breakdowns (ByStatus, BySeverity, BySlaStage) and TotalIncidents, unaffected by the new dimension extension |
| Preconditions | Incidents exist with varying status, severity, and SLA-stage values, in addition to the categories/departments/factories/owners used above. |
| Test Steps | 1. Governance queries dashboard counters.<br>2. Inspect the response's ByStatus, BySeverity, BySlaStage breakdowns and TotalIncidents. |
| Test Data | Incidents: varying status, severity, and SLA-stage values. |
| Expected Result | ByStatus, BySeverity, BySlaStage, and TotalIncidents are all still present and correctly computed — the DTO/handler extension for the four new breakdowns did not remove, break, or alter the three already-existing breakdowns. |
| Priority | P1 — explicit regression case; a regression here is a workflow/analytics-completeness defect on an already-working feature, not a leak or loss |
| Automation Candidate | Yes |

---

## Story 8.4: Configuration audit — coverage verification (GOV-09) — the pipeline already works; the real test is confirming every admin config-write handler actually routes through it

**User Story:** As Monitoring Governance, I want every configuration-changing admin action to be logged with actor, timestamp, old/new value, and dual-control approval, So that no config change happens outside the audit trail.

**Note:** `ConfigAuditLog`/`AuditedConfigWritePipeline` already implements dual-control (differing co-signer), before/after JSON snapshots, and atomic writes — GOV-09's AC shape is already satisfied by this pipeline. Per instruction, this story's dual-control/snapshot mechanics are not re-tested here (already proven); the one open question — and the one thing tested below, table-driven across the named handler categories — is whether every admin config-write handler actually routes through the pipeline, or whether some bypass it.

### TC-8.4-001

| Field | Value |
|---|---|
| Test Case ID | TC-8.4-001 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.4 |
| User Story | As Monitoring Governance, I want every configuration-changing admin action to be logged with actor, timestamp, old/new value, and dual-control approval, so that no config change happens outside the audit trail. |
| Acceptance Criteria Reference | "Given every admin config-changing command (factory/line/role/user changes, etc.), When each handler is audited for this story, Then every one of them routes through AuditedConfigWritePipeline — any that don't are the real gap this story closes, not a new pipeline." |
| Test Case Title | Every named admin config-write handler category routes through AuditedConfigWritePipeline, verified table-driven across factory/line/role/user changes |
| Preconditions | An admin caller is authorized to perform each named config-changing command category. |
| Test Steps | For each row in the table below: (1) trigger the representative admin config-write command; (2) query for a resulting `ConfigAuditLog` entry; (3) confirm it bears the pipeline's full shape (actor, timestamp, old/new value JSON snapshots, dual-control approval context) — confirming the handler routed through `AuditedConfigWritePipeline` rather than writing config state some other way. |
| Test Data | **Handler-category coverage table:**<br>\| Handler Category \| Representative Admin Command \| Routes Through AuditedConfigWritePipeline? \|<br>\|---\|---\|---\|<br>\| Factory config \| Factory create/update \| Expected: Yes \|<br>\| Line config \| Line create/update \| Expected: Yes \|<br>\| Role config \| Role/permission-grant create/update \| Expected: Yes \|<br>\| User config \| User account create/update \| Expected: Yes \|<br>Additional admin config-write handler categories discovered during test design should be appended as further rows in this same table, not tested as separate ad hoc cases. |
| Expected Result | For every row, a `ConfigAuditLog` entry with the pipeline's full shape is produced — confirming that handler category routes through `AuditedConfigWritePipeline`. Any row where no such entry is produced (or an entry lacking dual-control/before-after data appears instead) identifies a real handler-bypass gap — the actual defect this story exists to find and close, not evidence the pipeline itself is broken. |
| Priority | P0 — a config-write handler bypassing the centralized audit pipeline means factory/line/role/user configuration changes — several of them security-sensitive (role grants, user accounts) — could happen with no audit trail and no dual-control enforcement at all, a direct compliance/governance gap |
| Automation Candidate | Yes |

---

## Story 8.5: Analytics and reports expansion (GOV-06) — this pass covers only the one already-implemented IncidentTrendReport pattern

**User Story:** As Monitoring Governance, I want the reports PRD §13 lists (trend, department performance, RCA distribution, closure rate, resolution time, severity distribution, recurring issues, SLA compliance, CAPA, factory comparison, funnel, escalation register, audit exceptions) available and exportable, So that recurring issues and department trends can actually be reviewed, not just incident trend.

**IMPORTANT SCOPE NOTE, per instruction:** of PRD §13's thirteen named report types, only **one** (`IncidentTrendReport`, with CSV/JSON export) exists today. epics.md explicitly flags that cramming all twelve missing report types into this single story's AC would violate story-sizing discipline, and states this story "will very likely need to be split into several stories at the story-authoring/sprint-planning stage." Accordingly, **the test cases below cover only the one already-implemented `IncidentTrendReport` pattern** — trend data, CSV/JSON export, and `IncludeConfidential` aggregate-only gating. **No test coverage is generated here for the remaining eleven missing report types** (department performance, RCA distribution, closure rate, resolution time, severity distribution, recurring issues, SLA compliance, CAPA, factory comparison, funnel, escalation register, audit exceptions) — fabricating coverage for reports that don't exist yet would misrepresent this document's completeness. Test cases for those eleven should be generated once each is split into its own story with its own concrete ACs.

### TC-8.5-001

| Field | Value |
|---|---|
| Test Case ID | TC-8.5-001 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.5 |
| User Story | As Monitoring Governance, I want the reports PRD §13 lists ... available and exportable, so that recurring issues and department trends can actually be reviewed, not just incident trend. |
| Acceptance Criteria Reference | "... it follows the existing IncidentTrendReport pattern (query handler + CSV/JSON export, IncludeConfidential gating aggregate rows only — already proven safe, not new confidentiality logic) rather than inventing a new reporting pattern per report." |
| Test Case Title | Governance queries the IncidentTrendReport and receives correct trend data |
| Preconditions | Incidents exist within the reporting window, with known counts over time. |
| Test Steps | 1. Governance queries the IncidentTrendReport.<br>2. Inspect the returned trend data. |
| Test Data | Incidents: known distribution across the reporting window. |
| Expected Result | The report returns trend data (e.g. incident counts over time) matching the known incident distribution. |
| Priority | P1 — core reporting correctness; the underlying report content itself is not confidentiality-sensitive (identity is never included regardless), so a data-quality defect here is a usability issue, not a leak |
| Automation Candidate | Yes |

### TC-8.5-002

| Field | Value |
|---|---|
| Test Case ID | TC-8.5-002 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.5 |
| User Story | As Monitoring Governance, I want the reports PRD §13 lists ... available and exportable, so that recurring issues and department trends can actually be reviewed, not just incident trend. |
| Acceptance Criteria Reference | "... it follows the existing IncidentTrendReport pattern (query handler + CSV/JSON export ...)." |
| Test Case Title | Governance exports the IncidentTrendReport as CSV with correctly formatted content |
| Preconditions | Incidents exist within the reporting window. |
| Test Steps | 1. Governance exports the IncidentTrendReport in CSV format.<br>2. Inspect the exported file's structure and content. |
| Test Data | Export format: CSV. |
| Expected Result | The export is correctly formatted as CSV, containing the same underlying trend data as the query response. |
| Priority | P1 — export-format correctness, workflow feature |
| Automation Candidate | Yes |

### TC-8.5-003

| Field | Value |
|---|---|
| Test Case ID | TC-8.5-003 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.5 |
| User Story | As Monitoring Governance, I want the reports PRD §13 lists ... available and exportable, so that recurring issues and department trends can actually be reviewed, not just incident trend. |
| Acceptance Criteria Reference | "... it follows the existing IncidentTrendReport pattern (query handler + CSV/JSON export ...)." |
| Test Case Title | Governance exports the IncidentTrendReport as JSON with correctly formatted content |
| Preconditions | Incidents exist within the reporting window. |
| Test Steps | 1. Governance exports the IncidentTrendReport in JSON format.<br>2. Inspect the exported file's structure and content. |
| Test Data | Export format: JSON. |
| Expected Result | The export is correctly formatted as JSON, containing the same underlying trend data as the query response. |
| Priority | P1 — export-format correctness, workflow feature |
| Automation Candidate | Yes |

### TC-8.5-004

| Field | Value |
|---|---|
| Test Case ID | TC-8.5-004 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.5 |
| User Story | As Monitoring Governance, I want the reports PRD §13 lists ... available and exportable, so that recurring issues and department trends can actually be reviewed, not just incident trend. |
| Acceptance Criteria Reference | "... IncludeConfidential gating aggregate rows only — already proven safe, not new confidentiality logic ..." (cross-referenced against Epic 1's TC-1.1-010/011, re-verified here specifically at the CSV/JSON export layer). |
| Test Case Title | IncludeConfidential aggregate-only gating holds in both the CSV and JSON export formats of the IncidentTrendReport |
| Preconditions | Confidential incidents exist within the reporting window. |
| Test Steps | 1. Governance requests the IncidentTrendReport with IncludeConfidential set to include confidential incidents in aggregates, exported as CSV.<br>2. Inspect the CSV export for any identity-shaped field.<br>3. Repeat the same request exported as JSON.<br>4. Inspect the JSON export for any identity-shaped field. |
| Test Data | IncludeConfidential = true. Export formats: CSV and JSON, tested independently. |
| Expected Result | In both export formats, confidential incidents contribute only to aggregate counts — no identity-shaped field appears anywhere in either export. This re-verifies, at the export-format layer specifically, the confidentiality guarantee already proven at the general response-shape layer in Epic 1 (TC-1.1-010/011) — export serialization is a distinct code path worth confirming independently, not assumed identical. |
| Priority | P0 — confidentiality-touching regression at a layer (file export serialization) not previously exercised by Epic 1's own cases, so the "exception with no exceptions" rule applies here directly |
| Automation Candidate | Yes |

---

## Story 8.6: Reporter funnel monitoring (GOV-07) — schema-level, not just application-level, anonymity constraint

**User Story:** As Monitoring Governance, I want anonymous funnel analytics showing where reporting sessions drop off, So that reporting friction can be diagnosed without surveilling individual reporters.

**Note:** confirmed greenfield — no `funnel_events`/`reporting_sessions` entities exist today. PRD GOV-07/§10.4 require funnel events to have no FK to users, devices, IPs, or reporter identities, as a schema-level constraint from the first migration, not a policy enforced only in application code. Per instruction, TC-8.6-001 below is explicitly phrased as verified by inspecting the migration/schema, not just API-level behavior.

### TC-8.6-001

| Field | Value |
|---|---|
| Test Case ID | TC-8.6-001 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.6 |
| User Story | As Monitoring Governance, I want anonymous funnel analytics showing where reporting sessions drop off, so that reporting friction can be diagnosed without surveilling individual reporters. |
| Acceptance Criteria Reference | "Given reporting sessions occur across the submission flow, When funnel events are recorded (session started, step reached, abandoned, completed), Then they carry no FK to app_users or any device/IP identifier — enforced at the schema level, verified by inspecting the migration, not just application-layer intent." |
| Test Case Title | The funnel_events table's migration/schema definition contains no foreign key to app_users or any device/IP-identifying column — verified by inspecting the migration/schema, not application-level behavior |
| Preconditions | The `funnel_events` (or equivalently-named) table's EF Core migration has been generated. |
| Test Steps | 1. Open the generated migration file (or inspect the schema directly, e.g. via `\d funnel_events` or equivalent) for the funnel-events table.<br>2. Inspect every column and foreign-key constraint defined on the table. |
| Test Data | Migration/schema definition for the funnel-events table. |
| Expected Result | No foreign-key constraint referencing `app_users` exists on this table. No column stores a device identifier or IP address. This is confirmed by inspecting the migration/schema directly — not by testing application-layer API behavior, which could pass even if the underlying schema still permitted such a reference. |
| Priority | P0 — this is a schema-level anonymity guarantee; if enforced only in application code, anyone with direct database access (or a future handler that forgets the rule) could trivially reintroduce a surveillance capability GOV-07 explicitly exists to prevent |
| Automation Candidate | Yes |

### TC-8.6-002

| Field | Value |
|---|---|
| Test Case ID | TC-8.6-002 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.6 |
| User Story | As Monitoring Governance, I want anonymous funnel analytics showing where reporting sessions drop off, so that reporting friction can be diagnosed without surveilling individual reporters. |
| Acceptance Criteria Reference | "Given reporting sessions occur across the submission flow, When funnel events are recorded (session started, step reached, abandoned, completed), Then they carry no FK to app_users or any device/IP identifier ..." |
| Test Case Title | Recorded funnel events of each named type (session started, step reached, abandoned, completed) contain no user/device/IP-identifying data in their actual stored row content |
| Preconditions | A reporting session progresses through session-started, step-reached, abandoned, and completed events. |
| Test Steps | 1. Trigger a reporting session that generates a session-started event, then a step-reached event, then an abandoned event; separately, trigger a session that reaches a completed event.<br>2. Query each recorded row directly from the database.<br>3. Inspect every populated column's actual value. |
| Test Data | Funnel events: one of each named type — session started, step reached, abandoned, completed. |
| Expected Result | No recorded row's populated column values contain a user id, device identifier, or IP address, in any field — confirms the anonymity guarantee holds at the actual data-content level too, not merely at the column-definition level (e.g. no free-text field improperly repurposed to smuggle identifying data). |
| Priority | P0 — defense-in-depth for the same anonymity guarantee as TC-8.6-001; a schema without an FK could still be defeated by application code writing identifying data into an unconstrained free-text or metadata column |
| Automation Candidate | Yes |

### TC-8.6-003

| Field | Value |
|---|---|
| Test Case ID | TC-8.6-003 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.6 |
| User Story | As Monitoring Governance, I want anonymous funnel analytics showing where reporting sessions drop off, so that reporting friction can be diagnosed without surveilling individual reporters. |
| Acceptance Criteria Reference | "Given funnel data is queried, When Governance views drop-off by step, Then it's aggregate-only (counts per step), never resolvable back to an individual session or user." |
| Test Case Title | Governance's funnel drop-off-by-step view is aggregate-only, with no way to resolve any entry back to an individual session or user |
| Preconditions | Multiple funnel events exist across multiple reporting sessions. |
| Test Steps | 1. Governance queries the funnel drop-off-by-step view.<br>2. Inspect the response structure and content for any per-session or per-user identifying information. |
| Test Data | Funnel events: multiple sessions, various steps reached/abandoned. |
| Expected Result | The response contains only aggregate counts per step — no field, identifier, or combination of fields in the response allows resolving any entry back to an individual session or user. |
| Priority | P0 — a query-level leak here would let Governance effectively surveil individual reporters despite the schema-level protection, defeating this story's entire purpose |
| Automation Candidate | Yes |

### TC-8.6-004

| Field | Value |
|---|---|
| Test Case ID | TC-8.6-004 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.6 |
| User Story | As Monitoring Governance, I want anonymous funnel analytics showing where reporting sessions drop off, so that reporting friction can be diagnosed without surveilling individual reporters. |
| Acceptance Criteria Reference | "Given funnel data is queried, When Governance views drop-off by step, Then it's aggregate-only (counts per step) ..." |
| Test Case Title | Funnel drop-off-by-step counts accurately reflect the actual recorded step-reached/abandoned/completed events |
| Preconditions | A known set of funnel events exists across multiple sessions, with a known distribution across steps (some reaching a step, some abandoning at it, some completing). |
| Test Steps | 1. Trigger a known set of funnel events with a known per-step distribution.<br>2. Governance queries the drop-off-by-step view.<br>3. Compare the returned counts to the known distribution. |
| Test Data | Funnel events: known distribution, e.g. 10 sessions reach Step 2, 6 of those abandon, 4 proceed to Step 3. |
| Expected Result | The per-step counts in the response match the known distribution exactly. |
| Priority | P1 — analytics/data-quality correctness, distinct from the anonymity guarantees above; a miscounted funnel is a usability/data-quality issue, not a leak |
| Automation Candidate | Yes |

---

## Story 8.7: AI governance tracking (GOV-10) — tracking mechanism ships ahead of any actual AI feature

**User Story:** As Monitoring Governance, I want AI-assisted decisions tracked as validated or unvalidated, with a KPI for unvalidated usage, So that AI suggestions remain advisory, never authoritative, and drift is visible.

**Note:** confirmed greenfield (cheap check) — no AI/suggestion-related code exists anywhere in this codebase today. This story defines the tracking/KPI mechanism a *future* AI feature must plug into, not a retrofit of existing AI code. Per instruction, the cases below use a hypothetical/simulated validated-or-unvalidated action to exercise the tracking mechanism itself — not a real AI suggestion, since none exists yet.

### TC-8.7-001

| Field | Value |
|---|---|
| Test Case ID | TC-8.7-001 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.7 |
| User Story | As Monitoring Governance, I want AI-assisted decisions tracked as validated or unvalidated, with a KPI for unvalidated usage, so that AI suggestions remain advisory, never authoritative, and drift is visible. |
| Acceptance Criteria Reference | "Given a future AI-assisted suggestion feature exists and a user acts on its suggestion, When the action is recorded, Then it's tagged as human-validated or not ... — new tracking mechanism; no AI feature exists yet to generate this data, so this story ships the mechanism ahead of the feature." |
| Test Case Title | A hypothetical AI-assisted action recorded as human-validated is correctly tagged validated by the tracking mechanism |
| Preconditions | The AI-governance tracking mechanism exists and is callable. No real AI feature exists yet — this test simulates the future integration point with a representative hypothetical action, per instruction. |
| Test Steps | 1. Record a hypothetical AI-assisted action via the tracking mechanism, explicitly marked as human-validated (simulating a user who reviewed and confirmed a suggestion before acting).<br>2. Query the recorded action's validation tag. |
| Test Data | Hypothetical action: representative simulated AI-assisted decision, validation flag = human-validated. |
| Expected Result | The recorded action is tagged as human-validated. |
| Priority | P1 — new tracking-mechanism correctness; a simulated/hypothetical action stands in for a real AI suggestion since none exists yet |
| Automation Candidate | Yes |

### TC-8.7-002

| Field | Value |
|---|---|
| Test Case ID | TC-8.7-002 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.7 |
| User Story | As Monitoring Governance, I want AI-assisted decisions tracked as validated or unvalidated, with a KPI for unvalidated usage, so that AI suggestions remain advisory, never authoritative, and drift is visible. |
| Acceptance Criteria Reference | "Given a future AI-assisted suggestion feature exists and a user acts on its suggestion, When the action is recorded, Then it's tagged as human-validated or not ..." |
| Test Case Title | A hypothetical AI-assisted action recorded as NOT human-validated is correctly tagged unvalidated by the tracking mechanism |
| Preconditions | The AI-governance tracking mechanism exists and is callable. |
| Test Steps | 1. Record a hypothetical AI-assisted action via the tracking mechanism, explicitly marked as not human-validated (simulating a user who acted on a suggestion without review).<br>2. Query the recorded action's validation tag. |
| Test Data | Hypothetical action: representative simulated AI-assisted decision, validation flag = not human-validated. |
| Expected Result | The recorded action is tagged as unvalidated. |
| Priority | P1 — mirrors TC-8.7-001 for the other tag state |
| Automation Candidate | Yes |

### TC-8.7-003

| Field | Value |
|---|---|
| Test Case ID | TC-8.7-003 |
| Epic | Epic 8: Monitoring Governance Dashboards, Analytics & Reporting |
| User Story ID | Story 8.7 |
| User Story | As Monitoring Governance, I want AI-assisted decisions tracked as validated or unvalidated, with a KPI for unvalidated usage, so that AI suggestions remain advisory, never authoritative, and drift is visible. |
| Acceptance Criteria Reference | "... and a KPI counter for unvalidated AI-assisted decisions is queryable — new tracking mechanism ..." |
| Test Case Title | The KPI counter for unvalidated AI-assisted decisions returns the correct count, distinct from validated ones, across a mix of hypothetical recorded actions |
| Preconditions | The AI-governance tracking mechanism exists and is callable. |
| Test Steps | 1. Record a known mix of hypothetical AI-assisted actions: some validated, some unvalidated.<br>2. Query the KPI counter for unvalidated AI-assisted decisions.<br>3. Compare the returned count to the known number of unvalidated actions recorded. |
| Test Data | Hypothetical actions: e.g. 5 validated, 3 unvalidated, recorded via the tracking mechanism. |
| Expected Result | The KPI counter returns exactly 3 — the count of unvalidated actions only, not conflated with the validated ones. |
| Priority | P0 — this KPI is explicitly the drift-visibility/oversight signal this story exists to provide ("so that ... drift is visible"); an inaccurate count silently undermines governance's ability to detect over-reliance on unvalidated AI suggestions, a real risk-management gap even though it's a tracking mechanism rather than a data-loss or leak scenario in the usual sense |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 8.1 | 3 | 1 | 2 | 0 | 0 |
| Story 8.2 | 2 | 2 | 0 | 0 | 0 |
| Story 8.3 | 5 | 0 | 5 | 0 | 0 |
| Story 8.4 | 1 | 1 | 0 | 0 | 0 |
| Story 8.5 | 4 | 1 | 3 | 0 | 0 |
| Story 8.6 | 4 | 3 | 1 | 0 | 0 |
| Story 8.7 | 3 | 1 | 2 | 0 | 0 |
| **Epic 8 Total** | **22** | **9** | **13** | **0** | **0** |

**Priority reasoning, in short:** the two verification-only stories (8.1, 8.2) and the two schema/pipeline-integrity stories (8.4, 8.6) carry this epic's P0 weight, consistent with their subject matter being confidentiality, audit-integrity, and anonymity guarantees rather than new analytics features. Story 8.2's coverage-verification case (TC-8.2-002) and Story 8.4's single table-driven case (TC-8.4-001) are both P0 despite being "verification, not new build" — the severity classification tracks what a *regression* would mean (silent audit-write bypass, config-change audit bypass), not whether the underlying mechanism is new or already proven. Story 8.6 is the most heavily P0-weighted story in this epic because GOV-07's anonymity guarantee is explicitly required at the schema level, not just application behavior — TC-8.6-001 is phrased to require migration/schema inspection specifically, and TC-8.6-002 adds a data-content-level check as defense-in-depth against the schema constraint being trivially bypassed by application code. By contrast, Story 8.3 (new dashboard breakdowns) is entirely P1 — real new work, but its failure mode is Governance seeing an inaccurate or missing analytics dimension, a data-quality/usability defect with no leak, loss, or bypass consequence. Story 8.5's three P1 cases (trend content, CSV export, JSON export) are ordinary reporting-feature correctness, while its one P0 case (TC-8.5-004) exists because export serialization is a genuinely distinct code path from the general API response shape already proven safe in Epic 1 — re-verifying the confidentiality gating specifically at that layer is the "exception with no exceptions" rule applied narrowly, not a full re-derivation. Story 8.7's KPI-accuracy case (TC-8.7-003) is P0 because an inaccurate unvalidated-AI-decision count silently defeats the exact drift-visibility purpose the story exists for, even though the underlying mechanism is just a tracking counter with no AI feature yet to actually govern.

Two scope notes worth restating: Story 8.5's test cases cover **only** the one already-implemented `IncidentTrendReport` pattern — no coverage is generated here for the remaining eleven PRD §13 report types, which epics.md explicitly flags for splitting into their own stories before they can be meaningfully tested; and Story 8.7's cases exercise the tracking/KPI mechanism using **hypothetical, simulated actions**, not a real AI suggestion, since no AI feature exists anywhere in this codebase yet.

All 22 cases are marked Automation Candidate: Yes — Epic 8 has no frontend stories (blocked pending Figma access), and every case, including the schema-inspection case in Story 8.6 and the table-driven handler-coverage case in Story 8.4, is deterministic and verifiable via API, database, or migration-file inspection.
