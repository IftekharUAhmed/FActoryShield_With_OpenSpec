# Test Cases: Epic 1 — Identity, Access Control & Confidentiality

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 1, Stories 1.1, 1.1b, 1.2, 1.3, 1.3b)
**Priority scheme:** reused from `_bmad-output/test-artifacts/test-design-qa.md`'s existing P0–P3 concept, with the phase-specific rubric given for this exercise: P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 1 has no frontend stories (blocked pending Figma access per `epics.md`) — all test cases below are backend/API-level, written in workflow-action language per instruction, not raw HTTP calls. No field, endpoint, status code, or entity name below is invented — each is either quoted/closely paraphrased from `epics.md` or marked "representative valid value."

---

## Story 1.1: Standard users cannot see protected reporter identity

**User Story:** As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, So that confidentiality is enforced by default, not by relying on every caller behaving correctly.

### TC-1.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-001 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given a confidential incident exists, When any authenticated caller ... calls GET /api/v1/incidents/{reference} ..., Then the response contains no submitter/reporter identity field of any kind, And the response does include an isConfidential (or equivalent) indicator." |
| Test Case Title | Standard authenticated user views confidential incident detail — no identity field, isConfidential indicator present |
| Preconditions | A confidential incident exists. Caller is authenticated with a standard, non-elevated role (e.g. Approver). |
| Test Steps | 1. Approver requests the detail view of the confidential incident (Incidents detail).<br>2. Inspect the returned response. |
| Test Data | Incident: confidential = true. Caller role: Approver. |
| Expected Result | Response contains no submitter/reporter identity field of any kind. Response includes an `isConfidential` (or equivalent) indicator set to true. |
| Priority | P0 — confidentiality leak risk if this fails |
| Automation Candidate | Yes |

### TC-1.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-002 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given a confidential incident exists, When any authenticated caller — including MonitoringGovernance/Administrator — calls GET /api/v1/incidents/{reference} ..., Then the response contains no submitter/reporter identity field of any kind." |
| Test Case Title | Elevated-role user (MonitoringGovernance or Administrator) views confidential incident detail — identity still absent (no exceptions) |
| Preconditions | A confidential incident exists. Caller is authenticated with an elevated role (MonitoringGovernance or Administrator). |
| Test Steps | 1. MonitoringGovernance (or Administrator) requests the detail view of the confidential incident (Incidents detail), without using the identity-reveal action.<br>2. Inspect the returned response. |
| Test Data | Incident: confidential = true. Caller role: MonitoringGovernance (or Administrator). |
| Expected Result | Response contains no submitter/reporter identity field of any kind, even though the caller holds an elevated role — `isConfidential` indicator is present and true. This is the core "no exceptions" assertion of Story 1.1. |
| Priority | P0 — this is the crux assertion of the story; failure means elevated roles bypass confidentiality without going through the audited reveal path |
| Automation Candidate | Yes |

### TC-1.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-003 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "When any authenticated caller ... calls ... GET /api/v1/incidents [list], Then the response contains no submitter/reporter identity field of any kind." |
| Test Case Title | Standard authenticated user lists incidents including a confidential one — no identity field on any list item |
| Preconditions | A confidential incident exists among other incidents. Caller is authenticated with a standard, non-elevated role. |
| Test Steps | 1. Approver requests the incident list (GET /api/v1/incidents).<br>2. Locate the confidential incident's entry in the response.<br>3. Inspect that entry. |
| Test Data | Incident list containing at least one incident with confidential = true. Caller role: Approver. |
| Expected Result | The confidential incident's list entry contains no submitter/reporter identity field of any kind. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.1-004

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-004 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "When any authenticated caller — including MonitoringGovernance/Administrator — calls GET /api/v1/incidents [list], Then the response contains no submitter/reporter identity field of any kind." |
| Test Case Title | Elevated-role user lists incidents including a confidential one — identity still absent |
| Preconditions | A confidential incident exists among other incidents. Caller is authenticated with an elevated role (MonitoringGovernance or Administrator). |
| Test Steps | 1. MonitoringGovernance (or Administrator) requests the incident list (GET /api/v1/incidents).<br>2. Locate the confidential incident's entry in the response.<br>3. Inspect that entry. |
| Test Data | Incident list containing at least one incident with confidential = true. Caller role: MonitoringGovernance (or Administrator). |
| Expected Result | The confidential incident's list entry contains no submitter/reporter identity field of any kind, regardless of caller's elevated role. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.1-005

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-005 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given a non-confidential incident exists, When any authenticated caller calls the same endpoints, Then the response still contains no submitter/reporter identity field — the DTO shape does not vary by confidentiality flag." |
| Test Case Title | Authenticated user views non-confidential incident detail — identity field still absent (DTO shape is invariant) |
| Preconditions | A non-confidential incident exists. Caller is authenticated. |
| Test Steps | 1. Caller requests the detail view of the non-confidential incident (Incidents detail).<br>2. Inspect the returned response. |
| Test Data | Incident: confidential = false. Caller role: representative valid value (any authenticated role). |
| Expected Result | Response contains no submitter/reporter identity field. `isConfidential` indicator is present and false. |
| Priority | P1 — regression/DTO-shape correctness check; no active confidentiality decision point since the incident isn't confidential |
| Automation Candidate | Yes |

### TC-1.1-006

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-006 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given a non-confidential incident exists, When any authenticated caller calls the same endpoints, Then the response still contains no submitter/reporter identity field." |
| Test Case Title | Authenticated user lists incidents including a non-confidential one — identity field still absent |
| Preconditions | A non-confidential incident exists among other incidents. Caller is authenticated. |
| Test Steps | 1. Caller requests the incident list (GET /api/v1/incidents).<br>2. Locate the non-confidential incident's entry.<br>3. Inspect that entry. |
| Test Data | Incident list containing at least one incident with confidential = false. Caller role: representative valid value. |
| Expected Result | The non-confidential incident's list entry contains no submitter/reporter identity field. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-1.1-007

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-007 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given ApprovalQueueItem (Approver GET /api/v1/approvals/pending) ..., When their response DTOs are inspected, Then the same JSON-level assertion applies — no submitterId/reporterIdentity-shaped key present." |
| Test Case Title | Approver pending-queue response never includes a submitterId/reporterIdentity-shaped key |
| Preconditions | A confidential incident exists in the Approver pending queue. |
| Test Steps | 1. Approver requests the pending-approvals queue (GET /api/v1/approvals/pending).<br>2. Inspect the serialized JSON of the queue entry (ApprovalQueueItem) for the confidential incident. |
| Test Data | Incident: confidential = true, present in the Approver pending queue. |
| Expected Result | The serialized JSON response contains no `submitterId`/`reporterIdentity`-shaped key. This regression check exists to keep an already-safe endpoint safe, not because it is currently broken. |
| Priority | P0 — endpoint legitimately could carry identity data; regression here would be a leak |
| Automation Candidate | Yes |

### TC-1.1-008

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-008 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given ... AssignmentSummary/AssignmentDetail (both Resolver assignment endpoints), When their response DTOs are inspected, Then the same JSON-level assertion applies." |
| Test Case Title | Resolver assignment list response (AssignmentSummary) never includes a submitterId/reporterIdentity-shaped key |
| Preconditions | A confidential incident exists in the Resolver's assignment list. |
| Test Steps | 1. Resolver requests their assignment list.<br>2. Inspect the serialized JSON of the AssignmentSummary entry for the confidential incident. |
| Test Data | Incident: confidential = true, assigned to the Resolver. |
| Expected Result | The serialized JSON response contains no `submitterId`/`reporterIdentity`-shaped key. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.1-009

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-009 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given ... AssignmentSummary/AssignmentDetail (both Resolver assignment endpoints), When their response DTOs are inspected, Then the same JSON-level assertion applies." |
| Test Case Title | Resolver assignment detail response (AssignmentDetail) never includes a submitterId/reporterIdentity-shaped key |
| Preconditions | A confidential incident is assigned to the Resolver. |
| Test Steps | 1. Resolver requests the detail view of the confidential assigned incident.<br>2. Inspect the serialized JSON of the AssignmentDetail response. |
| Test Data | Incident: confidential = true, assigned to the Resolver. |
| Expected Result | The serialized JSON response contains no `submitterId`/`reporterIdentity`-shaped key. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.1-010

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-010 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given IncidentTrendReport/ExportReportResult (Reports incident-trend/export) ... confirmed safe by DTO shape — IncludeConfidential gates aggregate row inclusion only, never surfaces identity. Lighter-touch: one assertion confirming no identity-shaped field exists." |
| Test Case Title | Incident-trend report never includes an identity-shaped field, even with confidential incidents included in aggregates |
| Preconditions | Confidential incidents exist within the reporting window. |
| Test Steps | 1. Governance requests the incident-trend report with IncludeConfidential set to include confidential rows in aggregates.<br>2. Inspect the returned IncidentTrendReport. |
| Test Data | IncludeConfidential = true (aggregate inclusion, not identity exposure). |
| Expected Result | The response contains no identity-shaped field anywhere; confidential incidents are represented only as aggregate counts. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.1-011

| Field | Value |
|---|---|
| Test Case ID | TC-1.1-011 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1 |
| User Story | As any authenticated user without an explicit identity-reveal action, I want the system to never include a confidential incident's reporter identity in normal read responses, so that confidentiality is enforced by default. |
| Acceptance Criteria Reference | "Given IncidentTrendReport/ExportReportResult (Reports incident-trend/export) ... confirmed safe by DTO shape." |
| Test Case Title | Report export result never includes an identity-shaped field, even with confidential incidents included in aggregates |
| Preconditions | Confidential incidents exist within the export scope. |
| Test Steps | 1. Governance requests a report export with IncludeConfidential set to include confidential rows in aggregates.<br>2. Inspect the returned ExportReportResult. |
| Test Data | IncludeConfidential = true. |
| Expected Result | The export result contains no identity-shaped field anywhere. |
| Priority | P0 |
| Automation Candidate | Yes |

---

## Story 1.1b: Timeline confidentiality leak fix (GOV-01)

**User Story:** As a Governance/Administrator user or auditor of this system, I want the incident timeline endpoint to never expose the confidential reporter's real identity outside Story 1.2's audited reveal path, So that the timeline can't be used as a silent, unaudited bypass of confidentiality controls.

### TC-1.1b-001

| Field | Value |
|---|---|
| Test Case ID | TC-1.1b-001 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1b |
| User Story | As a Governance/Administrator user or auditor of this system, I want the incident timeline endpoint to never expose the confidential reporter's real identity outside Story 1.2's audited reveal path. |
| Acceptance Criteria Reference | "Given a confidential incident with an IncidentCreated timeline event whose ActorId equals the incident's SubmitterId, When a GovernanceOrAdmin caller calls GET /api/v1/governance/incidents/{reference}/timeline, Then the returned ActorId for that event is masked ..., And the underlying TimelineEvent row in the database is unchanged — still carries the real submitterId." |
| Test Case Title | Timeline endpoint masks the confidential reporter's ActorId in the response while leaving the stored TimelineEvent untouched |
| Preconditions | A confidential incident exists whose `IncidentCreated` timeline event's `ActorId` equals the incident's `SubmitterId` (i.e., the reporter authored the creation event, as is always the case). |
| Test Steps | 1. GovernanceOrAdmin caller requests GET /api/v1/governance/incidents/{reference}/timeline for the confidential incident.<br>2. Inspect the returned `ActorId` for the `IncidentCreated` entry in the response.<br>3. Independently read the underlying `TimelineEvent` row directly from storage for the same event. |
| Test Data | Incident: confidential = true. Timeline event: EventType = IncidentCreated, ActorId = incident's SubmitterId. Caller role: GovernanceOrAdmin (MonitoringGovernance or Administrator). |
| Expected Result | (1) The response's `ActorId` for the `IncidentCreated` event is masked — returned as `null`, or a fixed placeholder value if one is defined by the implementation (source does not specify which). (2) The underlying `TimelineEvent` row in the database is unchanged and still carries the real `submitterId` — both assertions must be checked in the same test, per source: "These two assertions are a pair and must both be present." **Known bug being fixed:** current behavior returns the real, unmasked `ActorId` in the response. **Note:** "null or a stable placeholder" is not further specified in the source — the exact placeholder value, if used instead of null, is an implementation detail not named in epics.md. |
| Priority | P0 — the confirmed confidentiality-bypass bug this story exists to fix |
| Automation Candidate | Yes |

### TC-1.1b-002

| Field | Value |
|---|---|
| Test Case ID | TC-1.1b-002 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1b |
| User Story | As a Governance/Administrator user or auditor of this system, I want the incident timeline endpoint to never expose the confidential reporter's real identity outside Story 1.2's audited reveal path. |
| Acceptance Criteria Reference | "Given a non-confidential incident's timeline ... When any authorized caller calls the timeline endpoint, Then ActorId is returned unmasked — this fix must not over-redact actors who aren't the protected reporter." |
| Test Case Title | Timeline for a non-confidential incident returns ActorId unmasked (no over-redaction) |
| Preconditions | A non-confidential incident exists with at least one timeline event. |
| Test Steps | 1. Authorized caller requests the timeline for the non-confidential incident.<br>2. Inspect the returned `ActorId` values for its events. |
| Test Data | Incident: confidential = false. |
| Expected Result | `ActorId` is returned unmasked for all events — the masking rule does not apply to non-confidential incidents. |
| Priority | P1 — an over-redaction failure here breaks legitimate audit visibility rather than causing a confidentiality leak |
| Automation Candidate | Yes |

### TC-1.1b-003

| Field | Value |
|---|---|
| Test Case ID | TC-1.1b-003 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.1b |
| User Story | As a Governance/Administrator user or auditor of this system, I want the incident timeline endpoint to never expose the confidential reporter's real identity outside Story 1.2's audited reveal path. |
| Acceptance Criteria Reference | "Given ... any timeline event whose ActorId does not equal the incident's SubmitterId (e.g. ApprovalClaimed authored by an Approver), When any authorized caller calls the timeline endpoint, Then ActorId is returned unmasked." |
| Test Case Title | A confidential incident's non-reporter timeline event (e.g. ApprovalClaimed) returns ActorId unmasked |
| Preconditions | A confidential incident exists with a timeline event whose `ActorId` is an Approver (e.g. `ApprovalClaimed`), not the reporter/`SubmitterId`. |
| Test Steps | 1. GovernanceOrAdmin caller requests the timeline for the confidential incident.<br>2. Inspect the returned `ActorId` for the `ApprovalClaimed` entry (or equivalent non-reporter-authored event). |
| Test Data | Incident: confidential = true. Timeline event: EventType = ApprovalClaimed, ActorId = an Approver's id (not the SubmitterId). |
| Expected Result | `ActorId` for this event is returned unmasked, since it does not equal the incident's protected `SubmitterId` — masking is scoped precisely to the reporter's identity, not applied blanket-wide to a confidential incident's whole timeline. |
| Priority | P1 — over-redaction of legitimate, non-reporter actor data would break audit usability, not cause a leak |
| Automation Candidate | Yes |

---

## Story 1.2: Authorized reveal of protected identity, audited

**User Story:** As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, So that I can investigate or review the incident while the access is fully attributable.

### TC-1.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-001 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given a confidential incident exists and the caller holds MonitoringGovernance or Administrator, When the caller calls the reveal endpoint with a non-empty reason, Then the response returns the incident's submitter identity (id, username, display name), And exactly one identity_access_audit row is written with actor id, reason, incident id, and a timestamp, before the response is returned, And the write is insert-only." |
| Test Case Title | MonitoringGovernance user reveals identity with a valid reason — identity returned, exactly one audit row written |
| Preconditions | A confidential incident exists. Caller is authenticated and holds the MonitoringGovernance role. |
| Test Steps | 1. MonitoringGovernance user calls the reveal-identity action for the confidential incident, providing a non-empty reason.<br>2. Inspect the response.<br>3. Query the `identity_access_audit` table for rows related to this incident/actor. |
| Test Data | Incident: confidential = true. Caller role: MonitoringGovernance. Reason: representative valid value (non-empty string). |
| Expected Result | Response returns the submitter identity (id, username, display name). Exactly one `identity_access_audit` row exists, containing actor id, reason, incident id, and a timestamp, written before the response was returned. The write path is insert-only — no update/delete method exists for this row. |
| Priority | P0 — core authorized-reveal-and-audit mechanism |
| Automation Candidate | Yes |

### TC-1.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-002 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given a confidential incident exists and the caller holds MonitoringGovernance or Administrator, When the caller calls the reveal endpoint with a non-empty reason, Then the response returns the incident's submitter identity ..., And exactly one identity_access_audit row is written ..." |
| Test Case Title | Administrator user reveals identity with a valid reason — identity returned, exactly one audit row written |
| Preconditions | A confidential incident exists. Caller is authenticated and holds the Administrator role. |
| Test Steps | 1. Administrator user calls the reveal-identity action for the confidential incident, providing a non-empty reason.<br>2. Inspect the response.<br>3. Query the `identity_access_audit` table for rows related to this incident/actor. |
| Test Data | Incident: confidential = true. Caller role: Administrator. Reason: representative valid value (non-empty string). |
| Expected Result | Response returns the submitter identity (id, username, display name). Exactly one `identity_access_audit` row exists, containing actor id, reason, incident id, and a timestamp. Write is insert-only. |
| Priority | P0 — verifies both named authorized roles independently, per instruction not to collapse permission-boundary cases |
| Automation Candidate | Yes |

### TC-1.2-003

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-003 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given a confidential incident exists and the caller holds MonitoringGovernance or Administrator, When the caller calls the reveal endpoint with an empty or missing reason, Then the request is rejected with 400 and no identity is returned, And no identity_access_audit row is written." |
| Test Case Title | Reveal attempt with an empty-string reason is rejected with 400, nothing revealed, nothing audited |
| Preconditions | A confidential incident exists. Caller holds MonitoringGovernance or Administrator. |
| Test Steps | 1. Authorized caller calls the reveal-identity action for the confidential incident, supplying an empty string ("") as the reason.<br>2. Inspect the response.<br>3. Query the `identity_access_audit` table for rows related to this incident/actor. |
| Test Data | Incident: confidential = true. Caller role: MonitoringGovernance. Reason: "" (empty string). |
| Expected Result | Request rejected with 400. No identity is returned. No `identity_access_audit` row is written. |
| Priority | P0 — a broken reason-required guard would allow ungoverned identity reveal |
| Automation Candidate | Yes |

### TC-1.2-004

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-004 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given a confidential incident exists and the caller holds MonitoringGovernance or Administrator, When the caller calls the reveal endpoint with an empty or missing reason, Then the request is rejected with 400 ..." |
| Test Case Title | Reveal attempt with the reason field entirely omitted is rejected with 400, nothing revealed, nothing audited |
| Preconditions | A confidential incident exists. Caller holds MonitoringGovernance or Administrator. |
| Test Steps | 1. Authorized caller calls the reveal-identity action for the confidential incident, omitting the reason field from the request entirely.<br>2. Inspect the response.<br>3. Query the `identity_access_audit` table for rows related to this incident/actor. |
| Test Data | Incident: confidential = true. Caller role: MonitoringGovernance. Reason: field not present in request. |
| Expected Result | Request rejected with 400. No identity is returned. No `identity_access_audit` row is written. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.2-005

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-005 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given an authenticated caller who does NOT hold MonitoringGovernance or Administrator (e.g. Approver, Resolver, Reporter), When they call the reveal endpoint, regardless of reason, Then the request is rejected with 403, And no identity is returned and no audit row is written." |
| Test Case Title | Approver (non-authorized role) is rejected with 403 when attempting reveal, even with a valid reason |
| Preconditions | A confidential incident exists. Caller is authenticated with the Approver role. |
| Test Steps | 1. Approver calls the reveal-identity action for the confidential incident, supplying a valid non-empty reason.<br>2. Inspect the response.<br>3. Query the `identity_access_audit` table for rows related to this incident/actor. |
| Test Data | Incident: confidential = true. Caller role: Approver. Reason: representative valid value. |
| Expected Result | Request rejected with 403. No identity is returned. No `identity_access_audit` row is written. |
| Priority | P0 — RBAC boundary on the reveal path; failure here is a direct confidentiality bypass |
| Automation Candidate | Yes |

### TC-1.2-006

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-006 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given an authenticated caller who does NOT hold MonitoringGovernance or Administrator (e.g. Approver, Resolver, Reporter), When they call the reveal endpoint ..., Then the request is rejected with 403 ..." |
| Test Case Title | Resolver (non-authorized role) is rejected with 403 when attempting reveal, even with a valid reason |
| Preconditions | A confidential incident exists. Caller is authenticated with the Resolver role. |
| Test Steps | 1. Resolver calls the reveal-identity action for the confidential incident, supplying a valid non-empty reason.<br>2. Inspect the response.<br>3. Query the `identity_access_audit` table for rows related to this incident/actor. |
| Test Data | Incident: confidential = true. Caller role: Resolver. Reason: representative valid value. |
| Expected Result | Request rejected with 403. No identity is returned. No `identity_access_audit` row is written. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.2-007

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-007 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given an authenticated caller who does NOT hold MonitoringGovernance or Administrator (e.g. Approver, Resolver, Reporter), When they call the reveal endpoint ..., Then the request is rejected with 403 ..." |
| Test Case Title | Reporter (non-authorized role) is rejected with 403 when attempting reveal, even with a valid reason |
| Preconditions | A confidential incident exists. Caller is authenticated with the Reporter role. |
| Test Steps | 1. Reporter calls the reveal-identity action for the confidential incident, supplying a valid non-empty reason.<br>2. Inspect the response.<br>3. Query the `identity_access_audit` table for rows related to this incident/actor. |
| Test Data | Incident: confidential = true. Caller role: Reporter. Reason: representative valid value. |
| Expected Result | Request rejected with 403. No identity is returned. No `identity_access_audit` row is written. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.2-008

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-008 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given an unauthenticated caller, When they call the reveal endpoint, Then the request is rejected with 401." |
| Test Case Title | Unauthenticated caller is rejected with 401 when attempting reveal |
| Preconditions | A confidential incident exists. Caller presents no authentication. |
| Test Steps | 1. Unauthenticated caller calls the reveal-identity action for the confidential incident.<br>2. Inspect the response. |
| Test Data | Incident: confidential = true. No auth credentials presented. |
| Expected Result | Request rejected with 401. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.2-009

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-009 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "Given the incident reference does not exist, When an authorized caller calls the reveal endpoint with a valid reason, Then the request is rejected with 404, And no audit row is written." |
| Test Case Title | Reveal attempt against a nonexistent incident reference is rejected with 404, nothing audited |
| Preconditions | No incident exists at the reference to be used. Caller holds MonitoringGovernance or Administrator. |
| Test Steps | 1. Authorized caller calls the reveal-identity action using a reference that does not correspond to any incident, supplying a valid reason.<br>2. Inspect the response.<br>3. Query the `identity_access_audit` table for any row referencing that reference/incident. |
| Test Data | Incident reference: representative valid value that does not exist. Caller role: MonitoringGovernance. Reason: representative valid value. |
| Expected Result | Request rejected with 404. No `identity_access_audit` row is written. |
| Priority | P0 — an audit row referencing a nonexistent incident would itself be an audit-integrity defect |
| Automation Candidate | Yes |

### TC-1.2-010

| Field | Value |
|---|---|
| Test Case ID | TC-1.2-010 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.2 |
| User Story | As a Governance or Administrator user, I want to reveal a confidential incident's reporter identity by providing a reason, so that I can investigate or review the incident while the access is fully attributable. |
| Acceptance Criteria Reference | "This story ships ... as a global, unscoped check — any user holding MonitoringGovernance or Administrator can reveal identity for a confidential incident in any factory, not just ones they're otherwise scoped to. ... this story does not implement factory/department-level scoping of the GovernanceOrAdmin check — that is explicitly out of scope here per the decision above, not a missed requirement." |
| Test Case Title | Authorized caller successfully reveals identity for a confidential incident in a factory outside any factory-scoped grant they separately hold (global/unscoped design decision) |
| Preconditions | A confidential incident exists in Factory B. Caller holds MonitoringGovernance or Administrator, and separately holds a factory-scoped role grant limited to Factory A (not Factory B). |
| Test Steps | 1. Caller calls the reveal-identity action for the confidential incident in Factory B, supplying a valid reason.<br>2. Inspect the response. |
| Test Data | Incident: confidential = true, Factory B. Caller role: MonitoringGovernance or Administrator (global check, unscoped by design). Reason: representative valid value. |
| Expected Result | Request succeeds — identity is returned and audited, despite the incident being outside any factory-scoped grant the caller separately holds. This confirms the explicitly stated, deliberate design decision that the `GovernanceOrAdmin` reveal check is global/unscoped, not factory-restricted. |
| Priority | P0 — confirms the actual implemented authorization boundary matches the documented, deliberate security decision |
| Automation Candidate | Yes |

---

## Story 1.3: Factory-scoped authorization enforcement

**User Story:** As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, So that I can't act on or view incidents outside the factory my role was actually granted for.

### TC-1.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-001 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given a user holds a role grant with ScopeFactoryId set to Factory A, When they call an incident-scoped endpoint (Approver claim/approve/reject, ...) for an incident whose FactoryId is Factory A, Then the request proceeds as normal (role check + factory-scope check both pass)." |
| Test Case Title | Approver with ScopeFactoryId = Factory A successfully claims an incident in Factory A |
| Preconditions | User holds an Approver role grant with `ScopeFactoryId` = Factory A. An unclaimed incident exists with `FactoryId` = Factory A. |
| Test Steps | 1. Approver claims the incident in Factory A.<br>2. Inspect the response. |
| Test Data | Caller role: Approver, ScopeFactoryId = Factory A. Incident: FactoryId = Factory A. |
| Expected Result | Request proceeds normally — role check and factory-scope check both pass. |
| Priority | P1 — confirms a legitimately scoped user is not wrongly blocked (workflow correctness) |
| Automation Candidate | Yes |

### TC-1.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-002 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given the same user, When they call the same class of endpoint for an incident whose FactoryId is Factory B (not their granted scope), Then the request is rejected with 403, even though their role name alone would otherwise pass." |
| Test Case Title | Approver with ScopeFactoryId = Factory A is rejected with 403 attempting to claim an incident in Factory B |
| Preconditions | User holds an Approver role grant with `ScopeFactoryId` = Factory A. An unclaimed incident exists with `FactoryId` = Factory B. |
| Test Steps | 1. Approver attempts to claim the incident in Factory B.<br>2. Inspect the response. |
| Test Data | Caller role: Approver, ScopeFactoryId = Factory A. Incident: FactoryId = Factory B. |
| Expected Result | Request rejected with 403, even though the caller's role name alone (Approver) would otherwise be permitted — the factory-scope check is a separate, additional gate. |
| Priority | P0 — cross-factory action/data leak risk if this fails |
| Automation Candidate | Yes |

### TC-1.3-003

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-003 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given a user holds a role grant with ScopeFactoryId set to Factory A, When they call an incident-scoped endpoint (... Resolver assignment detail/investigation/resolve/escalate ...) for an incident whose FactoryId is Factory A, Then the request proceeds as normal." |
| Test Case Title | Resolver with ScopeFactoryId = Factory A successfully saves investigation notes on an incident in Factory A |
| Preconditions | User holds a Resolver role grant with `ScopeFactoryId` = Factory A. An incident assigned to the Resolver exists with `FactoryId` = Factory A. |
| Test Steps | 1. Resolver saves investigation notes on the assigned incident in Factory A.<br>2. Inspect the response. |
| Test Data | Caller role: Resolver, ScopeFactoryId = Factory A. Incident: FactoryId = Factory A. |
| Expected Result | Request proceeds normally — role check and factory-scope check both pass. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-1.3-004

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-004 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given the same user, When they call the same class of endpoint for an incident whose FactoryId is Factory B (not their granted scope), Then the request is rejected with 403 ..." |
| Test Case Title | Resolver with ScopeFactoryId = Factory A is rejected with 403 attempting to save investigation notes on an incident in Factory B |
| Preconditions | User holds a Resolver role grant with `ScopeFactoryId` = Factory A. An incident exists with `FactoryId` = Factory B. |
| Test Steps | 1. Resolver attempts to save investigation notes on the incident in Factory B.<br>2. Inspect the response. |
| Test Data | Caller role: Resolver, ScopeFactoryId = Factory A. Incident: FactoryId = Factory B. |
| Expected Result | Request rejected with 403. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.3-005

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-005 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given a user holds a role grant with ScopeFactoryId set to Factory A, When they call an incident-scoped endpoint (... Incidents detail) for an incident whose FactoryId is Factory A, Then the request proceeds as normal." |
| Test Case Title | Factory-scoped user (ScopeFactoryId = Factory A) successfully views incident detail for an incident in Factory A |
| Preconditions | User holds a role grant with `ScopeFactoryId` = Factory A. An incident exists with `FactoryId` = Factory A. |
| Test Steps | 1. User requests the detail view (Incidents detail) of the incident in Factory A.<br>2. Inspect the response. |
| Test Data | Caller: ScopeFactoryId = Factory A. Incident: FactoryId = Factory A. |
| Expected Result | Request proceeds normally. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-1.3-006

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-006 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given the same user, When they call the same class of endpoint for an incident whose FactoryId is Factory B (not their granted scope), Then the request is rejected with 403 ..." |
| Test Case Title | Factory-scoped user (ScopeFactoryId = Factory A) is rejected with 403 attempting to view incident detail for an incident in Factory B |
| Preconditions | User holds a role grant with `ScopeFactoryId` = Factory A. An incident exists with `FactoryId` = Factory B. |
| Test Steps | 1. User requests the detail view (Incidents detail) of the incident in Factory B.<br>2. Inspect the response. |
| Test Data | Caller: ScopeFactoryId = Factory A. Incident: FactoryId = Factory B. |
| Expected Result | Request rejected with 403. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.3-007

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-007 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given a user holds a role grant with ScopeFactoryId = null (unscoped/global grant — e.g., Administrator, and MonitoringGovernance per Story 1.2's stated decision), When they call the same endpoints for an incident in any factory, Then the request proceeds — null scope means platform-wide." |
| Test Case Title | User with an unscoped (ScopeFactoryId = null) grant successfully accesses an incident-scoped endpoint for an incident in Factory A |
| Preconditions | User holds a role grant with `ScopeFactoryId` = null (e.g. Administrator). An incident exists with `FactoryId` = Factory A. |
| Test Steps | 1. Administrator accesses an incident-scoped endpoint (e.g. Incidents detail) for the incident in Factory A.<br>2. Inspect the response. |
| Test Data | Caller role: Administrator, ScopeFactoryId = null. Incident: FactoryId = Factory A. |
| Expected Result | Request proceeds — `null` scope is treated as platform-wide access. |
| Priority | P1 — confirms unscoped grants are not wrongly restricted (workflow correctness) |
| Automation Candidate | Yes |

### TC-1.3-008

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-008 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given a user holds a role grant with ScopeFactoryId = null ..., When they call the same endpoints for an incident in any factory, Then the request proceeds — null scope means platform-wide, consistent with Administrator's existing global behavior." |
| Test Case Title | User with an unscoped (ScopeFactoryId = null) grant successfully accesses the same endpoint for an incident in a different factory (Factory B), confirming platform-wide reach |
| Preconditions | User holds a role grant with `ScopeFactoryId` = null. An incident exists with `FactoryId` = Factory B. |
| Test Steps | 1. Administrator accesses an incident-scoped endpoint (e.g. Incidents detail) for the incident in Factory B.<br>2. Inspect the response. |
| Test Data | Caller role: Administrator, ScopeFactoryId = null. Incident: FactoryId = Factory B. |
| Expected Result | Request proceeds — confirms the unscoped grant is genuinely platform-wide, not accidentally limited to a single factory. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-1.3-009

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-009 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given a user holds multiple role grants with different ScopeFactoryId values (e.g., Approver scoped to Factory A, and a separate grant scoped to Factory B), When they call an endpoint for an incident in either factory, Then access is permitted if any of their grants covers that factory — scopes are additive across multiple UserRole rows." |
| Test Case Title | User holding two role grants (ScopeFactoryId = Factory A and ScopeFactoryId = Factory B) successfully accesses an incident in Factory A |
| Preconditions | User holds two role grants: one with `ScopeFactoryId` = Factory A, one with `ScopeFactoryId` = Factory B. An incident exists with `FactoryId` = Factory A. |
| Test Steps | 1. User accesses an incident-scoped endpoint for the incident in Factory A.<br>2. Inspect the response. |
| Test Data | Caller: two grants, ScopeFactoryId = Factory A and ScopeFactoryId = Factory B. Incident: FactoryId = Factory A. |
| Expected Result | Request proceeds — access permitted since at least one grant (Factory A) covers the incident's factory. |
| Priority | P1 — confirms additive multi-grant users are not wrongly blocked (workflow correctness) |
| Automation Candidate | Yes |

### TC-1.3-010

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-010 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given a user holds multiple role grants with different ScopeFactoryId values ..., When they call an endpoint for an incident in either factory, Then access is permitted if any of their grants covers that factory ..." (implies: access is NOT permitted for a factory covered by none of the grants). |
| Test Case Title | User holding two role grants (Factory A, Factory B) is rejected with 403 for an incident in a third, ungranted factory (Factory C) |
| Preconditions | User holds two role grants: `ScopeFactoryId` = Factory A and `ScopeFactoryId` = Factory B. An incident exists with `FactoryId` = Factory C (covered by neither grant). |
| Test Steps | 1. User attempts to access an incident-scoped endpoint for the incident in Factory C.<br>2. Inspect the response. |
| Test Data | Caller: two grants, ScopeFactoryId = Factory A and ScopeFactoryId = Factory B. Incident: FactoryId = Factory C. |
| Expected Result | Request rejected with 403 — the additive-scope rule is bounded to the union of granted factories, not unlimited access once any scoped grant exists. |
| Priority | P0 — a failure here means multi-grant users could access factories entirely outside their granted set, a real over-broad-access leak |
| Automation Candidate | Yes |

### TC-1.3-011

| Field | Value |
|---|---|
| Test Case ID | TC-1.3-011 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3 |
| User Story | As a factory-scoped Approver, Resolver, or Governance user, I want the API to enforce my role grant's factory scope against the incidents I try to access, so that I can't act on or view incidents outside my granted factory. |
| Acceptance Criteria Reference | "Given GET /api/v1/incidents (Epic 1/IncidentsController's own list endpoint), When a factory-scoped user calls it, Then results are filtered server-side to only incidents within their granted factory scope(s) — not returned-then-hidden client-side." |
| Test Case Title | Factory-scoped user listing incidents receives only incidents within their granted factory scope, filtered server-side |
| Preconditions | User holds a role grant with `ScopeFactoryId` = Factory A. Incidents exist in both Factory A and Factory B. |
| Test Steps | 1. User requests the incident list (GET /api/v1/incidents).<br>2. Inspect the full set of returned incidents. |
| Test Data | Caller: ScopeFactoryId = Factory A. Incidents present in both Factory A and Factory B. |
| Expected Result | Only Factory A incidents are present in the response; Factory B incidents are absent — filtering happens server-side, not merely hidden by a client that could be bypassed. |
| Priority | P0 — a scoped user seeing incidents from an ungranted factory in a list is a direct confidentiality/data-scoping leak |
| Automation Candidate | Yes |

---

## Story 1.3b: Factory-scoped list filtering for Approver and Resolver queues

**User Story:** As a factory-scoped Approver or Resolver, I want my pending/assignment queue to only ever show incidents in the factory my role was granted for, So that I never see (or have to notice and ignore) incidents outside my scope, and there's no client-side reliance on hiding them.

### TC-1.3b-001

| Field | Value |
|---|---|
| Test Case ID | TC-1.3b-001 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3b |
| User Story | As a factory-scoped Approver or Resolver, I want my pending/assignment queue to only ever show incidents in the factory my role was granted for. |
| Acceptance Criteria Reference | "Given an Approver with ScopeFactoryId set to Factory A, and pending incidents exist in both Factory A and Factory B, When they call the Approver pending-queue endpoint (GetPendingApprovalsQuery), Then only Factory A incidents are returned — Factory B incidents are filtered server-side." |
| Test Case Title | Approver's pending queue shows only Factory A incidents when pending incidents exist in both Factory A and Factory B |
| Preconditions | Approver holds a role grant with `ScopeFactoryId` = Factory A. Pending incidents exist in both Factory A and Factory B. |
| Test Steps | 1. Approver requests their pending-approvals queue.<br>2. Inspect the full set of returned incidents. |
| Test Data | Caller role: Approver, ScopeFactoryId = Factory A. Pending incidents present in both Factory A and Factory B. |
| Expected Result | Only Factory A incidents appear in the queue; Factory B incidents are absent, filtered server-side (not returned-then-hidden client-side). |
| Priority | P0 — cross-factory incident visibility in the queue is a confidentiality/data-scoping leak if this fails |
| Automation Candidate | Yes |

### TC-1.3b-002

| Field | Value |
|---|---|
| Test Case ID | TC-1.3b-002 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3b |
| User Story | As a factory-scoped Approver or Resolver, I want my pending/assignment queue to only ever show incidents in the factory my role was granted for. |
| Acceptance Criteria Reference | "Given a Resolver with ScopeFactoryId set to Factory A, and assigned incidents exist in both Factory A and Factory B, When they call either Resolver assignment endpoint (list or detail-bearing list), Then only Factory A incidents are returned, same server-side filtering discipline as the Approver queue." |
| Test Case Title | Resolver's assignment list shows only Factory A incidents when assigned incidents exist in both Factory A and Factory B |
| Preconditions | Resolver holds a role grant with `ScopeFactoryId` = Factory A. Assigned incidents exist in both Factory A and Factory B. |
| Test Steps | 1. Resolver requests their assignment list.<br>2. Inspect the full set of returned incidents. |
| Test Data | Caller role: Resolver, ScopeFactoryId = Factory A. Assigned incidents present in both Factory A and Factory B. |
| Expected Result | Only Factory A incidents appear in the list; Factory B incidents are absent, filtered server-side. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.3b-003

| Field | Value |
|---|---|
| Test Case ID | TC-1.3b-003 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3b |
| User Story | As a factory-scoped Approver or Resolver, I want my pending/assignment queue to only ever show incidents in the factory my role was granted for. |
| Acceptance Criteria Reference | "Given a Resolver with ScopeFactoryId set to Factory A ..., When they call either Resolver assignment endpoint (list or detail-bearing list), Then only Factory A incidents are returned ..." |
| Test Case Title | Resolver's detail-bearing assignment list shows only Factory A incidents when assigned incidents exist in both Factory A and Factory B |
| Preconditions | Resolver holds a role grant with `ScopeFactoryId` = Factory A. Assigned incidents exist in both Factory A and Factory B. |
| Test Steps | 1. Resolver requests their detail-bearing assignment list (the second named endpoint variant, distinct from the summary list).<br>2. Inspect the full set of returned incidents. |
| Test Data | Caller role: Resolver, ScopeFactoryId = Factory A. Assigned incidents present in both Factory A and Factory B. |
| Expected Result | Only Factory A incidents appear; Factory B incidents are absent, filtered server-side — same discipline verified independently on this second, distinct endpoint. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-1.3b-004

| Field | Value |
|---|---|
| Test Case ID | TC-1.3b-004 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3b |
| User Story | As a factory-scoped Approver or Resolver, I want my pending/assignment queue to only ever show incidents in the factory my role was granted for. |
| Acceptance Criteria Reference | "Given an Approver or Resolver with an unscoped (ScopeFactoryId = null) grant, When they call their respective queue endpoint, Then all incidents across all factories are returned, consistent with Story 1.3's global-grant behavior." |
| Test Case Title | Approver with an unscoped (ScopeFactoryId = null) grant sees all incidents across all factories in their pending queue |
| Preconditions | Approver holds a role grant with `ScopeFactoryId` = null. Pending incidents exist across multiple factories. |
| Test Steps | 1. Approver requests their pending-approvals queue.<br>2. Inspect the full set of returned incidents. |
| Test Data | Caller role: Approver, ScopeFactoryId = null. Pending incidents present across multiple factories. |
| Expected Result | All incidents across all factories are returned — unscoped grant is not restricted by factory. |
| Priority | P1 — confirms an unscoped grant is not wrongly under-restricted (workflow correctness) |
| Automation Candidate | Yes |

### TC-1.3b-005

| Field | Value |
|---|---|
| Test Case ID | TC-1.3b-005 |
| Epic | Epic 1: Identity, Access Control & Confidentiality |
| User Story ID | Story 1.3b |
| User Story | As a factory-scoped Approver or Resolver, I want my pending/assignment queue to only ever show incidents in the factory my role was granted for. |
| Acceptance Criteria Reference | "Given an Approver or Resolver with an unscoped (ScopeFactoryId = null) grant, When they call their respective queue endpoint, Then all incidents across all factories are returned ..." |
| Test Case Title | Resolver with an unscoped (ScopeFactoryId = null) grant sees all assigned incidents across all factories |
| Preconditions | Resolver holds a role grant with `ScopeFactoryId` = null. Assigned incidents exist across multiple factories. |
| Test Steps | 1. Resolver requests their assignment queue.<br>2. Inspect the full set of returned incidents. |
| Test Data | Caller role: Resolver, ScopeFactoryId = null. Assigned incidents present across multiple factories. |
| Expected Result | All incidents across all factories are returned. |
| Priority | P1 |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 1.1 | 11 | 9 | 2 | 0 | 0 |
| Story 1.1b | 3 | 1 | 2 | 0 | 0 |
| Story 1.2 | 10 | 10 | 0 | 0 | 0 |
| Story 1.3 | 11 | 5 | 6 | 0 | 0 |
| Story 1.3b | 5 | 3 | 2 | 0 | 0 |
| **Epic 1 Total** | **40** | **28** | **12** | **0** | **0** |

**Priority reasoning, in short:** cases where a failure would leak protected identity, permit cross-factory access, or corrupt/omit an audit record are P0. Cases confirming that a *legitimately authorized* user is not wrongly blocked (positive-path "succeeds" checks for already-scoped or already-unscoped grants) are P1 — their failure mode is a workflow/usability break, not a security leak. No P2 or P3 cases arose in this epic; every story here is definitionally security/confidentiality/authorization/audit-integrity scoped, consistent with it being flagged as P0-heavy going in.

All 40 cases are marked Automation Candidate: Yes — Epic 1 has no frontend stories (blocked pending Figma access) and no story flags manual/exploratory-only behavior; every case is deterministic and API-verifiable.
