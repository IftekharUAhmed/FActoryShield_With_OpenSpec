# Test Cases: Epic 2 — Reporter Incident Submission

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 2, Stories 2.1–2.8)
**Priority scheme:** same as Epic 1 — P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 2 has no frontend stories (blocked pending Figma access, per epics.md's repeated scoping note on this epic). All cases below are backend/API-level, in workflow-action language, sourced only from fields/entities/endpoints named verbatim in epics.md. Per-story nuance (regression vs. greenfield vs. narrowed scope) is called out in each story's heading and reflected directly in Priority/Automation-Candidate reasoning below.

---

## Story 2.1: Quick incident submission (REP-02) — regression coverage on already-implemented validation

**User Story:** As a Reporter, I want to submit an incident with required details in one call, So that the responsible team gets a traceable, timestamped record immediately.

**Note:** `CreateIncidentCommandHandler`/`CreateIncidentCommandValidator` already implement this end-to-end per epics.md — these are verification/regression cases on existing code, not new-build cases. Regression-only ACs still require test cases per standing instruction.

### TC-2.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-2.1-001 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.1 |
| User Story | As a Reporter, I want to submit an incident with required details in one call, so that the responsible team gets a traceable, timestamped record immediately. |
| Acceptance Criteria Reference | "Given all required fields are provided, When a Reporter submits an incident, Then exactly one incident is created with a unique reference, Submitted status, timestamp, reporter context, and one IncidentCreated timeline event, committed atomically." |
| Test Case Title | Reporter submits an incident with all required fields — exactly one incident created atomically with reference, Submitted status, timestamp, and one IncidentCreated timeline event |
| Preconditions | Reporter is authenticated. All required fields available with valid values. |
| Test Steps | 1. Reporter submits an incident supplying FactoryId, Category, Severity, Description, and ObservedAtUtc.<br>2. Inspect the response.<br>3. Query the incident record and its timeline events directly. |
| Test Data | FactoryId: representative valid value. Category: representative valid enum value. Severity: representative valid enum value. Description: "Forklift near-miss on loading dock." ObservedAtUtc: representative valid timestamp. |
| Expected Result | Exactly one incident is created with a unique reference, status = Submitted, a timestamp, reporter context populated, and exactly one IncidentCreated timeline event — all committed atomically (no partial state possible: incident without timeline event, or vice versa). |
| Priority | P0 — atomicity and audit-trail completeness are data-loss/audit-integrity concerns; a partial commit (incident without its creation event, or a lost incident) is the failure mode this case guards |
| Automation Candidate | Yes |

### TC-2.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-2.1-002 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.1 |
| User Story | As a Reporter, I want to submit an incident with required details in one call, so that the responsible team gets a traceable, timestamped record immediately. |
| Acceptance Criteria Reference | "Given a required field is missing or invalid (e.g. empty description, unrecognized category), When the Reporter submits, Then the submission is rejected with 400 and field-level validation errors, and no incident is created." |
| Test Case Title | Submission missing FactoryId is rejected with 400 and a field-level validation error, no incident created |
| Preconditions | Reporter is authenticated. |
| Test Steps | 1. Reporter submits an incident with FactoryId omitted, all other required fields valid.<br>2. Inspect the response.<br>3. Confirm no new incident record exists. |
| Test Data | FactoryId: omitted/empty. Other fields: representative valid values. |
| Expected Result | Request rejected with 400 and a field-level validation error identifying FactoryId. No incident is created. |
| Priority | P1 — input-validation correctness, no security/data-loss consequence (the submission is correctly refused, not silently dropped) |
| Automation Candidate | Yes |

### TC-2.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-2.1-003 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.1 |
| User Story | As a Reporter, I want to submit an incident with required details in one call, so that the responsible team gets a traceable, timestamped record immediately. |
| Acceptance Criteria Reference | "Given a required field is missing or invalid ..., When the Reporter submits, Then the submission is rejected with 400 and field-level validation errors, and no incident is created." |
| Test Case Title | Submission missing Category is rejected with 400 and a field-level validation error, no incident created |
| Preconditions | Reporter is authenticated. |
| Test Steps | 1. Reporter submits an incident with Category omitted, all other required fields valid.<br>2. Inspect the response.<br>3. Confirm no new incident record exists. |
| Test Data | Category: omitted/empty. Other fields: representative valid values. |
| Expected Result | Request rejected with 400 and a field-level validation error identifying Category. No incident is created. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-2.1-004

| Field | Value |
|---|---|
| Test Case ID | TC-2.1-004 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.1 |
| User Story | As a Reporter, I want to submit an incident with required details in one call, so that the responsible team gets a traceable, timestamped record immediately. |
| Acceptance Criteria Reference | "Given a required field is missing or invalid ..., When the Reporter submits, Then the submission is rejected with 400 and field-level validation errors, and no incident is created." |
| Test Case Title | Submission missing Severity is rejected with 400 and a field-level validation error, no incident created |
| Preconditions | Reporter is authenticated. |
| Test Steps | 1. Reporter submits an incident with Severity omitted, all other required fields valid.<br>2. Inspect the response.<br>3. Confirm no new incident record exists. |
| Test Data | Severity: omitted/empty. Other fields: representative valid values. |
| Expected Result | Request rejected with 400 and a field-level validation error identifying Severity. No incident is created. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-2.1-005

| Field | Value |
|---|---|
| Test Case ID | TC-2.1-005 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.1 |
| User Story | As a Reporter, I want to submit an incident with required details in one call, so that the responsible team gets a traceable, timestamped record immediately. |
| Acceptance Criteria Reference | "Given a required field is missing or invalid (e.g. empty description, ...), When the Reporter submits, Then the submission is rejected with 400 and field-level validation errors, and no incident is created." |
| Test Case Title | Submission with empty Description is rejected with 400 and a field-level validation error, no incident created |
| Preconditions | Reporter is authenticated. |
| Test Steps | 1. Reporter submits an incident with Description = "", all other required fields valid.<br>2. Inspect the response.<br>3. Confirm no new incident record exists. |
| Test Data | Description: "" (empty string). Other fields: representative valid values. |
| Expected Result | Request rejected with 400 and a field-level validation error identifying Description. No incident is created. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-2.1-006

| Field | Value |
|---|---|
| Test Case ID | TC-2.1-006 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.1 |
| User Story | As a Reporter, I want to submit an incident with required details in one call, so that the responsible team gets a traceable, timestamped record immediately. |
| Acceptance Criteria Reference | "Given a required field is missing or invalid ..., When the Reporter submits, Then the submission is rejected with 400 and field-level validation errors, and no incident is created." |
| Test Case Title | Submission missing ObservedAtUtc is rejected with 400 and a field-level validation error, no incident created |
| Preconditions | Reporter is authenticated. |
| Test Steps | 1. Reporter submits an incident with ObservedAtUtc omitted, all other required fields valid.<br>2. Inspect the response.<br>3. Confirm no new incident record exists. |
| Test Data | ObservedAtUtc: omitted/empty. Other fields: representative valid values. |
| Expected Result | Request rejected with 400 and a field-level validation error identifying ObservedAtUtc. No incident is created. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-2.1-007

| Field | Value |
|---|---|
| Test Case ID | TC-2.1-007 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.1 |
| User Story | As a Reporter, I want to submit an incident with required details in one call, so that the responsible team gets a traceable, timestamped record immediately. |
| Acceptance Criteria Reference | "Given a required field is missing or invalid (e.g. empty description, unrecognized category), When the Reporter submits, Then the submission is rejected with 400 and field-level validation errors, and no incident is created." |
| Test Case Title | Submission with an unrecognized Category value is rejected with 400 and a field-level validation error, no incident created |
| Preconditions | Reporter is authenticated. |
| Test Steps | 1. Reporter submits an incident with Category set to a value outside the defined enum, all other required fields valid.<br>2. Inspect the response.<br>3. Confirm no new incident record exists. |
| Test Data | Category: "NotARealCategory" (unrecognized/out-of-enum value). Other fields: representative valid values. |
| Expected Result | Request rejected with 400 and a field-level validation error identifying Category. No incident is created. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-2.1-008

| Field | Value |
|---|---|
| Test Case ID | TC-2.1-008 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.1 |
| User Story | As a Reporter, I want to submit an incident with required details in one call, so that the responsible team gets a traceable, timestamped record immediately. |
| Acceptance Criteria Reference | "Given a required field is missing or invalid (e.g. empty description, unrecognized category), When the Reporter submits, Then the submission is rejected with 400 and field-level validation errors, and no incident is created." |
| Test Case Title | Submission with an unrecognized Severity value is rejected with 400 and a field-level validation error, no incident created |
| Preconditions | Reporter is authenticated. |
| Test Steps | 1. Reporter submits an incident with Severity set to a value outside the defined enum, all other required fields valid.<br>2. Inspect the response.<br>3. Confirm no new incident record exists. |
| Test Data | Severity: "NotARealSeverity" (unrecognized/out-of-enum value). Other fields: representative valid values. |
| Expected Result | Request rejected with 400 and a field-level validation error identifying Severity. No incident is created. |
| Priority | P1 |
| Automation Candidate | Yes |

---

## Story 2.2: Entry mode configuration — login, guest, QR (REP-01) — genuinely greenfield (guest/anonymous path)

**User Story:** As a factory administrator, I want to configure which entry modes (login, guest, QR) are allowed per factory/category, So that reporting access matches each factory's policy.

**Note:** the guest/anonymous submission path is confirmed greenfield in epics.md — no anonymous-submission code exists today; `IncidentsController.Create` currently requires an authenticated role. Guest-session identity must produce a real, FK-safe `SubmitterId` per the cross-epic note (Story 1.1b's `ActorId`→`app_users` FK finding).

### TC-2.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-2.2-001 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.2 |
| User Story | As a factory administrator, I want to configure which entry modes (login, guest, QR) are allowed per factory/category, so that reporting access matches each factory's policy. |
| Acceptance Criteria Reference | "Given a factory/category has guest and QR entry enabled, login disabled, When an unauthenticated request attempts incident submission via the guest ... path, Then it succeeds, producing a real, FK-safe submitter identity per the design above." |
| Test Case Title | Unauthenticated guest submission succeeds when guest entry is enabled, producing a real FK-safe submitter identity |
| Preconditions | Factory/category configured with guest entry enabled, login entry disabled. |
| Test Steps | 1. An unauthenticated caller submits an incident via the guest entry path, supplying all otherwise-required fields.<br>2. Inspect the response.<br>3. Query the created incident's SubmitterId and confirm it resolves to a real, persisted AppUser row (FK-valid). |
| Test Data | Factory/category: guest = enabled, QR = enabled, login = disabled. No auth credentials presented. |
| Expected Result | Submission succeeds. The resulting incident's SubmitterId is a real, FK-safe identity resolving to an actual persisted AppUser row — not null, not a dangling/non-existent reference. |
| Priority | P0 — a missing or FK-unsafe submitter identity here would break the audit trail (TimelineEvent.ActorId FK integrity per Story 1.1b's finding) |
| Automation Candidate | Yes |

### TC-2.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-2.2-002 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.2 |
| User Story | As a factory administrator, I want to configure which entry modes (login, guest, QR) are allowed per factory/category, so that reporting access matches each factory's policy. |
| Acceptance Criteria Reference | "Given a factory/category has guest and QR entry enabled, login disabled, When an unauthenticated request attempts incident submission via the ... QR-originated path, Then it succeeds, producing a real, FK-safe submitter identity per the design above." |
| Test Case Title | Unauthenticated QR-originated submission succeeds when QR entry is enabled, producing a real FK-safe submitter identity |
| Preconditions | Factory/category configured with QR entry enabled, login entry disabled. |
| Test Steps | 1. An unauthenticated caller submits an incident via the QR-originated path, supplying all otherwise-required fields.<br>2. Inspect the response.<br>3. Query the created incident's SubmitterId and confirm it resolves to a real, persisted AppUser row (FK-valid). |
| Test Data | Factory/category: guest = enabled, QR = enabled, login = disabled. No auth credentials presented; submission originates from a QR-resolved context. |
| Expected Result | Submission succeeds. The resulting incident's SubmitterId is a real, FK-safe identity resolving to an actual persisted AppUser row. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-2.2-003

| Field | Value |
|---|---|
| Test Case ID | TC-2.2-003 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.2 |
| User Story | As a factory administrator, I want to configure which entry modes (login, guest, QR) are allowed per factory/category, so that reporting access matches each factory's policy. |
| Acceptance Criteria Reference | "Given a factory/category has only login entry enabled, When an unauthenticated request attempts submission, Then it is rejected with a clear error, not a generic 401." |
| Test Case Title | Unauthenticated submission is rejected with a specific, clear error (not a generic 401) when only login entry is enabled |
| Preconditions | Factory/category configured with only login entry enabled (guest and QR disabled). |
| Test Steps | 1. An unauthenticated caller attempts incident submission.<br>2. Inspect the response status code and error body. |
| Test Data | Factory/category: login = enabled, guest = disabled, QR = disabled. No auth credentials presented. |
| Expected Result | Request is rejected with a clear, specific error identifying that only login entry is permitted for this factory/category — not a generic/undifferentiated 401. |
| Priority | P0 — the AC explicitly distinguishes this from a generic 401; a wrong/generic error here obscures the actual entry-mode policy boundary being enforced |
| Automation Candidate | Yes |

### TC-2.2-004

| Field | Value |
|---|---|
| Test Case ID | TC-2.2-004 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.2 |
| User Story | As a factory administrator, I want to configure which entry modes (login, guest, QR) are allowed per factory/category, so that reporting access matches each factory's policy. |
| Acceptance Criteria Reference | "Given entry-mode configuration exists per factory/category, When an admin queries or updates it, Then changes take effect for subsequent submission attempts without a deployment." |
| Test Case Title | Admin queries the entry-mode configuration for a factory/category and receives the current stored configuration |
| Preconditions | Entry-mode configuration exists for a factory/category. Caller is an authenticated factory administrator. |
| Test Steps | 1. Admin queries the entry-mode configuration for the factory/category.<br>2. Inspect the response. |
| Test Data | Factory/category: representative valid value with a known configured state (e.g. login = enabled, guest = disabled, QR = enabled). |
| Expected Result | Response returns the current stored entry-mode configuration matching the known state. |
| Priority | P1 — read-path correctness, no security/data-loss consequence on its own |
| Automation Candidate | Yes |

### TC-2.2-005

| Field | Value |
|---|---|
| Test Case ID | TC-2.2-005 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.2 |
| User Story | As a factory administrator, I want to configure which entry modes (login, guest, QR) are allowed per factory/category, so that reporting access matches each factory's policy. |
| Acceptance Criteria Reference | "Given entry-mode configuration exists per factory/category, When an admin queries or updates it, Then changes take effect for subsequent submission attempts without a deployment." |
| Test Case Title | Admin disables a previously-enabled entry mode (guest); subsequent guest submission attempts are rejected without a deployment |
| Preconditions | Factory/category configured with guest entry enabled. Caller is an authenticated factory administrator. |
| Test Steps | 1. Admin updates the factory/category's entry-mode configuration to disable guest entry.<br>2. Without any deployment/restart, an unauthenticated caller attempts submission via the guest entry path.<br>3. Inspect the response. |
| Test Data | Factory/category: guest entry updated enabled → disabled. |
| Expected Result | The submission attempt via the now-disabled guest path is rejected — the configuration change took effect immediately, live, without requiring a deployment. |
| Priority | P0 — a config change that doesn't take effect live means a disabled entry mode remains silently exploitable, an authorization-control-bypass risk |
| Automation Candidate | Yes |

### TC-2.2-006

| Field | Value |
|---|---|
| Test Case ID | TC-2.2-006 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.2 |
| User Story | As a factory administrator, I want to configure which entry modes (login, guest, QR) are allowed per factory/category, so that reporting access matches each factory's policy. |
| Acceptance Criteria Reference | "Given entry-mode configuration exists per factory/category, When an admin queries or updates it, Then changes take effect for subsequent submission attempts without a deployment." |
| Test Case Title | Admin enables a previously-disabled entry mode (QR); subsequent QR-originated submission attempts succeed without a deployment |
| Preconditions | Factory/category configured with QR entry disabled. Caller is an authenticated factory administrator. |
| Test Steps | 1. Admin updates the factory/category's entry-mode configuration to enable QR entry.<br>2. Without any deployment/restart, an unauthenticated caller attempts submission via the QR-originated path.<br>3. Inspect the response. |
| Test Data | Factory/category: QR entry updated disabled → enabled. |
| Expected Result | The submission attempt via the now-enabled QR path succeeds — the configuration change took effect immediately, live, without requiring a deployment. |
| Priority | P1 — confirms a legitimately-enabled mode isn't wrongly blocked; failure mode is a workflow/usability break, not a leak |
| Automation Candidate | Yes |

---

## Story 2.3: Evidence capture — workflow half (REP-03) — total greenfield, explicitly excludes malware-scan rejection (Epic 7)

**User Story:** As a Reporter, I want to attach evidence (photos, videos, voice notes, documents, sensor logs) to an incident, So that the incident is understandable without repeated explanation.

**Note:** confirmed total greenfield in epics.md (no evidence entity/DTO/migration/endpoint exists today despite the PRD's claimed baseline). Scope here is the evidence entity, incident linkage, and file-type/size allow-list validation with a `Pending` storage status. Malware-scan-based "unsafe file" rejection is explicitly out of scope — Epic 7 extends this same entity with storage key/hash/scan-status fields later.

### TC-2.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-2.3-001 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.3 |
| User Story | As a Reporter, I want to attach evidence (photos, videos, voice notes, documents, sensor logs) to an incident, so that the incident is understandable without repeated explanation. |
| Acceptance Criteria Reference | "Given a Reporter submits an incident with an evidence file of a supported type and within size limits, When the request is processed, Then an evidence record is created, linked to the incident, with status Pending." |
| Test Case Title | Evidence file of supported type and within size limit creates a linked evidence record with status Pending |
| Preconditions | Reporter is authenticated. An incident submission is in progress. |
| Test Steps | 1. Reporter submits an incident with an attached evidence file of a supported type and within the size limit.<br>2. Inspect the response.<br>3. Query the created evidence record directly. |
| Test Data | Evidence file: representative valid supported type (e.g. photo, within allow-listed format), size within limit. |
| Expected Result | An evidence record is created, linked to the correct incident, with status = Pending. |
| Priority | P0 — a supported, valid file failing to produce an evidence record is silent evidence data loss |
| Automation Candidate | Yes |

### TC-2.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-2.3-002 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.3 |
| User Story | As a Reporter, I want to attach evidence (photos, videos, voice notes, documents, sensor logs) to an incident, so that the incident is understandable without repeated explanation. |
| Acceptance Criteria Reference | "Given a Reporter submits a file of an unsupported type or over the size limit, When the request is processed, Then it is rejected with a clear error naming the specific problem (type or size), and no evidence record is created." |
| Test Case Title | Evidence file of an unsupported type is rejected with an error naming "type" as the problem, no evidence record created |
| Preconditions | Reporter is authenticated. An incident submission is in progress. |
| Test Steps | 1. Reporter submits an incident with an attached evidence file of an unsupported/disallowed type, within size limit.<br>2. Inspect the response.<br>3. Confirm no evidence record was created. |
| Test Data | Evidence file: unsupported type (e.g. a format outside the allow-list), size within limit. |
| Expected Result | Request rejected with a clear error specifically naming "type" as the problem. No evidence record is created. |
| Priority | P1 — input-validation correctness, request is correctly refused rather than silently mishandled |
| Automation Candidate | Yes |

### TC-2.3-003

| Field | Value |
|---|---|
| Test Case ID | TC-2.3-003 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.3 |
| User Story | As a Reporter, I want to attach evidence (photos, videos, voice notes, documents, sensor logs) to an incident, so that the incident is understandable without repeated explanation. |
| Acceptance Criteria Reference | "Given a Reporter submits a file of an unsupported type or over the size limit, When the request is processed, Then it is rejected with a clear error naming the specific problem (type or size), and no evidence record is created." |
| Test Case Title | Evidence file over the size limit is rejected with an error naming "size" as the problem, no evidence record created |
| Preconditions | Reporter is authenticated. An incident submission is in progress. |
| Test Steps | 1. Reporter submits an incident with an attached evidence file of a supported type but exceeding the size limit.<br>2. Inspect the response.<br>3. Confirm no evidence record was created. |
| Test Data | Evidence file: supported type, size exceeding the configured limit. |
| Expected Result | Request rejected with a clear error specifically naming "size" as the problem. No evidence record is created. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-2.3-004

| Field | Value |
|---|---|
| Test Case ID | TC-2.3-004 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.3 |
| User Story | As a Reporter, I want to attach evidence (photos, videos, voice notes, documents, sensor logs) to an incident, so that the incident is understandable without repeated explanation. |
| Acceptance Criteria Reference | "Then an evidence record is created, linked to the incident, with status Pending (not durably stored/scanned yet — that's Epic 7)." |
| Test Case Title | Created evidence record's status is exactly Pending, not any storage/scan-implying status (scope boundary vs. Epic 7) |
| Preconditions | Reporter is authenticated. |
| Test Steps | 1. Reporter submits an incident with a valid evidence file (supported type, within size limit).<br>2. Inspect the created evidence record's status field. |
| Test Data | Evidence file: representative valid supported type, size within limit. |
| Expected Result | Evidence record status is exactly Pending — not a storage-confirmed or scan-confirmed status, confirming this story does not reach into Epic 7's durable-storage/scan territory. |
| Priority | P1 — scope-boundary confirmation; an incorrect status here is a correctness/labeling issue, not itself a leak |
| Automation Candidate | Yes |

### TC-2.3-005

| Field | Value |
|---|---|
| Test Case ID | TC-2.3-005 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.3 |
| User Story | As a Reporter, I want to attach evidence (photos, videos, voice notes, documents, sensor logs) to an incident, so that the incident is understandable without repeated explanation. |
| Acceptance Criteria Reference | "And this story does not implement malware-scan-based 'unsafe file' rejection — explicitly Epic 7 scope, not a missed requirement here." |
| Test Case Title | An evidence file of supported type and within size limit is accepted regardless of content safety — no malware-scan-based rejection occurs at this story's layer |
| Preconditions | Reporter is authenticated. An evidence file is of a supported type and within size limits (content-safety status is irrelevant to this story's validation). |
| Test Steps | 1. Reporter submits an incident with an attached evidence file that is of a supported type and within size limits.<br>2. Inspect the response and the created evidence record. |
| Test Data | Evidence file: supported type, size within limit (content/safety is out of scope for this story's checks). |
| Expected Result | The file is accepted and an evidence record is created with status Pending — this story's validation performs no content-safety/malware-scan check; that rejection path belongs entirely to Epic 7 and must not be present here. |
| Priority | P1 — confirms the deliberate scope boundary is correctly drawn (no over-implementation into Epic 7), not itself a security control for this story |
| Automation Candidate | Yes |

---

## Story 2.4: Offline reporting and duplicate prevention (REP-04, NFR6) — idempotency-key dedup regression + new payload-hash fallback + new batch sync

**User Story:** As a Reporter working with unreliable connectivity, I want my submission attempts — including retries — to never create duplicate incidents, So that a network hiccup doesn't produce two reports for the same event.

**Note:** built directly from `test-design-qa.md`'s P0-002/P0-003. Idempotency-key dedup is already implemented and verified (regression here). Payload-hash fallback dedup (no key supplied) is genuinely new. Backend-serviceable scope for offline sync is the `OfflineQueued` status transition plus a batch sync endpoint with the same dedup discipline; "survives reload/device restart" itself is a frontend/client-storage concern, out of scope here.

### TC-2.4-001

| Field | Value |
|---|---|
| Test Case ID | TC-2.4-001 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.4 |
| User Story | As a Reporter working with unreliable connectivity, I want my submission attempts — including retries — to never create duplicate incidents, so that a network hiccup doesn't produce two reports for the same event. |
| Acceptance Criteria Reference | "Given a submission with an idempotency key matching a previously-created incident, When the request is retried (network timeout, client retry, etc.), Then the original incident is returned, no duplicate is created — already true today, this AC is a regression test on existing behavior." |
| Test Case Title | Retried submission with an idempotency key matching a previously-created incident returns the original incident, no duplicate created |
| Preconditions | An incident was previously created using a known idempotency key. |
| Test Steps | 1. Reporter resubmits the same request payload using the same idempotency key (simulating a network-timeout retry).<br>2. Inspect the response.<br>3. Query for incidents matching that idempotency key. |
| Test Data | Idempotency key: matches an existing incident's key. Payload: identical to the original submission. |
| Expected Result | The response returns the original incident (same id/reference). Exactly one incident exists for that idempotency key — no duplicate is created. |
| Priority | P0 — a duplicate incident from a retry is a data-integrity failure with real operational consequences (double routing, double resolution work) |
| Automation Candidate | Yes |

### TC-2.4-002

| Field | Value |
|---|---|
| Test Case ID | TC-2.4-002 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.4 |
| User Story | As a Reporter working with unreliable connectivity, I want my submission attempts — including retries — to never create duplicate incidents, so that a network hiccup doesn't produce two reports for the same event. |
| Acceptance Criteria Reference | "Given a submission with no idempotency key, but a payload identical to a very recently-submitted incident (same factory, category, description, observed time within a short window), When the request is processed, Then payload-hash-based dedup catches it the same way idempotency-key dedup does — this is the actual new backend work in this story." |
| Test Case Title | Submission with no idempotency key but a payload identical to a very recent incident (same factory, category, description, observed time within a short window) is caught by payload-hash dedup |
| Preconditions | An incident was very recently submitted with a known factory, category, description, and observed time, and no idempotency key. |
| Test Steps | 1. Reporter submits a new request with no idempotency key, using the same factory, category, description, and observed time as the very recent incident (within the short dedup window).<br>2. Inspect the response.<br>3. Query for incidents matching that payload. |
| Test Data | FactoryId, Category, Description, ObservedAtUtc: identical to a very recently-submitted incident. Idempotency key: none supplied. Timing: within the short dedup window. |
| Expected Result | No duplicate incident is created — payload-hash dedup catches the repeat submission the same way idempotency-key dedup would, and the original incident is returned. |
| Priority | P0 — new dedup guarantee (NFR6); a gap here directly causes duplicate incidents for the exact caller class (keyless offline clients) this story exists to protect |
| Automation Candidate | Yes |

### TC-2.4-003

| Field | Value |
|---|---|
| Test Case ID | TC-2.4-003 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.4 |
| User Story | As a Reporter working with unreliable connectivity, I want my submission attempts — including retries — to never create duplicate incidents, so that a network hiccup doesn't produce two reports for the same event. |
| Acceptance Criteria Reference | "Given a submission with no idempotency key, but a payload identical to a very recently-submitted incident (same factory, category, description, observed time within a short window), When the request is processed, Then payload-hash-based dedup catches it ..." (implies: a genuinely different payload must not be deduped). |
| Test Case Title | Submission with no idempotency key and a materially different description from a very recent incident is NOT deduped — a new, distinct incident is created |
| Preconditions | An incident was very recently submitted with a known factory, category, and observed time, and no idempotency key. |
| Test Steps | 1. Reporter submits a new request with no idempotency key, same factory/category/observed time as the recent incident, but a materially different description.<br>2. Inspect the response.<br>3. Query for incidents matching this new payload. |
| Test Data | FactoryId, Category, ObservedAtUtc: same as the recent incident. Description: materially different (e.g. "Chemical spill in Bay 3" vs. the original "Forklift near-miss on loading dock"). Idempotency key: none supplied. |
| Expected Result | A new, distinct incident is created — payload-hash dedup does not falsely match on partial similarity. Over-aggressive dedup here would silently discard a genuinely separate incident report, a real data-loss failure mode. |
| Priority | P0 — false-positive dedup causing a real incident to be silently dropped is itself data loss |
| Automation Candidate | Yes |

### TC-2.4-004

| Field | Value |
|---|---|
| Test Case ID | TC-2.4-004 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.4 |
| User Story | As a Reporter working with unreliable connectivity, I want my submission attempts — including retries — to never create duplicate incidents, so that a network hiccup doesn't produce two reports for the same event. |
| Acceptance Criteria Reference | "Given a submission with no idempotency key, but a payload identical to a very recently-submitted incident (... within a short window), When the request is processed, Then payload-hash-based dedup catches it ..." (implies: outside the short window, dedup must not apply). |
| Test Case Title | Submission with no idempotency key and an identical payload to an incident submitted outside the short dedup window is NOT deduped — treated as a new incident |
| Preconditions | An incident was submitted with a known factory, category, description, and observed time, but outside the short dedup window (i.e., not "very recently"). |
| Test Steps | 1. Reporter submits a new request with no idempotency key, using the same factory, category, description, and observed time as the older incident, submitted well outside the short dedup window.<br>2. Inspect the response.<br>3. Query for incidents matching this payload. |
| Test Data | FactoryId, Category, Description, ObservedAtUtc: identical to the older incident. Idempotency key: none supplied. Timing: outside the short dedup window (representative value beyond the window boundary). |
| Expected Result | A new, distinct incident is created — the dedup window is time-bounded, not an indefinite payload match; a match outside the window would incorrectly discard a legitimate, separately-occurring incident (data loss). |
| Priority | P0 — same false-positive-dedup data-loss failure mode as TC-2.4-003, exercised against the time-window boundary instead of content similarity |
| Automation Candidate | Yes |

### TC-2.4-005

| Field | Value |
|---|---|
| Test Case ID | TC-2.4-005 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.4 |
| User Story | As a Reporter working with unreliable connectivity, I want my submission attempts — including retries — to never create duplicate incidents, so that a network hiccup doesn't produce two reports for the same event. |
| Acceptance Criteria Reference | "Given a batch sync request containing multiple offline-queued submissions, some with idempotency keys matching already-synced incidents, When the sync endpoint processes the batch, Then already-synced entries are matched and skipped (not duplicated) ..." |
| Test Case Title | Batch sync entry whose idempotency key matches an already-synced incident is matched and skipped, not duplicated |
| Preconditions | An incident already exists (already synced) with a known idempotency key. |
| Test Steps | 1. Reporter's client sends a batch sync request containing an offline-queued entry whose idempotency key matches the already-synced incident.<br>2. Inspect the sync response.<br>3. Query for incidents matching that idempotency key. |
| Test Data | Batch sync request: one entry with idempotency key matching an existing, already-synced incident. |
| Expected Result | The entry is matched to the existing incident and skipped — no duplicate incident is created. |
| Priority | P0 — duplication-prevention guarantee extended to the batch path; failure is the same data-integrity risk as the single-submission case |
| Automation Candidate | Yes |

### TC-2.4-006

| Field | Value |
|---|---|
| Test Case ID | TC-2.4-006 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.4 |
| User Story | As a Reporter working with unreliable connectivity, I want my submission attempts — including retries — to never create duplicate incidents, so that a network hiccup doesn't produce two reports for the same event. |
| Acceptance Criteria Reference | "... new entries are created with OfflineQueued → Submitted transition and a timeline event recording the sync." |
| Test Case Title | Batch sync entry with a genuinely new idempotency key creates a new incident via OfflineQueued → Submitted transition, with a timeline event recording the sync |
| Preconditions | No existing incident matches the batch entry's idempotency key. |
| Test Steps | 1. Reporter's client sends a batch sync request containing an offline-queued entry with a new, non-matching idempotency key.<br>2. Inspect the sync response.<br>3. Query the created incident's status and its timeline events. |
| Test Data | Batch sync request: one entry with a new idempotency key not matching any existing incident. |
| Expected Result | A new incident is created, transitioning from OfflineQueued to Submitted, and a timeline event recording the sync is written. |
| Priority | P0 — the required timeline event is an audit-integrity obligation; a sync that creates an incident without recording how/when it arrived is an audit-trail gap |
| Automation Candidate | Yes |

### TC-2.4-007

| Field | Value |
|---|---|
| Test Case ID | TC-2.4-007 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.4 |
| User Story | As a Reporter working with unreliable connectivity, I want my submission attempts — including retries — to never create duplicate incidents, so that a network hiccup doesn't produce two reports for the same event. |
| Acceptance Criteria Reference | "Given a batch sync request containing multiple offline-queued submissions, some with idempotency keys matching already-synced incidents, When the sync endpoint processes the batch, Then already-synced entries are matched and skipped (not duplicated), new entries are created ..." |
| Test Case Title | A single batch sync request containing a mix of already-synced and genuinely new entries handles each correctly within one call |
| Preconditions | At least one existing, already-synced incident with a known idempotency key. |
| Test Steps | 1. Reporter's client sends one batch sync request containing both an entry matching the already-synced incident's idempotency key and a separate entry with a new idempotency key.<br>2. Inspect the sync response.<br>3. Query incidents to confirm per-entry handling. |
| Test Data | Batch sync request: entry A (idempotency key matches existing incident), entry B (new idempotency key). |
| Expected Result | Entry A is matched and skipped (no duplicate). Entry B creates a new incident with the OfflineQueued → Submitted transition and sync timeline event. Both outcomes are correct within the same batch call. |
| Priority | P1 — this is an integration/combination check of behaviors already independently verified in TC-2.4-005 and TC-2.4-006; its own failure mode (batch-level mishandling) is a workflow-correctness break given the underlying guarantees are separately covered |
| Automation Candidate | Yes |

---

## Story 2.5: QR and location prefill (REP-06) — mostly regression, plus one new policy gate (QR-required, no manual fallback)

**User Story:** As a Reporter scanning a machine's QR code, I want the factory/location context to prefill automatically, So that I don't have to manually identify where I am.

**Note:** `QrController`/`ResolveQrQueryHandler` and `GET /r/{shortCode}` already work and are `[AllowAnonymous]`, checking `IsActive`/`ExpiresAtUtc` — regression cases below. The genuinely new work is the QR-required policy gate (no such gate exists today).

### TC-2.5-001

| Field | Value |
|---|---|
| Test Case ID | TC-2.5-001 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.5 |
| User Story | As a Reporter scanning a machine's QR code, I want the factory/location context to prefill automatically, so that I don't have to manually identify where I am. |
| Acceptance Criteria Reference | "Given a valid, active, non-expired QR short code, When it's resolved via GET /r/{shortCode}, Then the asset's factory/line/location context is returned — already true today, this AC is a regression test on existing behavior." |
| Test Case Title | Resolving a valid, active, non-expired QR short code returns the asset's factory/line/location context |
| Preconditions | A QR short code exists that is active and not expired. |
| Test Steps | 1. Caller resolves the QR short code via GET /r/{shortCode}.<br>2. Inspect the response. |
| Test Data | QR short code: valid, IsActive = true, ExpiresAtUtc in the future. |
| Expected Result | Response returns the asset's factory/line/location context. |
| Priority | P1 — already-working regression behavior, no security/data-loss implication stated in this AC |
| Automation Candidate | Yes |

### TC-2.5-002

| Field | Value |
|---|---|
| Test Case ID | TC-2.5-002 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.5 |
| User Story | As a Reporter scanning a machine's QR code, I want the factory/location context to prefill automatically, so that I don't have to manually identify where I am. |
| Acceptance Criteria Reference | "Given an invalid, expired, or disabled QR code, When it's resolved, Then a 404 is returned ..." |
| Test Case Title | Resolving an expired QR short code returns 404 |
| Preconditions | A QR short code exists whose ExpiresAtUtc is in the past. |
| Test Steps | 1. Caller resolves the QR short code via GET /r/{shortCode}.<br>2. Inspect the response. |
| Test Data | QR short code: valid entry, ExpiresAtUtc in the past. |
| Expected Result | Response is 404. |
| Priority | P1 — regression on already-working behavior |
| Automation Candidate | Yes |

### TC-2.5-003

| Field | Value |
|---|---|
| Test Case ID | TC-2.5-003 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.5 |
| User Story | As a Reporter scanning a machine's QR code, I want the factory/location context to prefill automatically, so that I don't have to manually identify where I am. |
| Acceptance Criteria Reference | "Given an invalid, expired, or disabled QR code, When it's resolved, Then a 404 is returned ..." |
| Test Case Title | Resolving a disabled (IsActive = false) QR short code returns 404 |
| Preconditions | A QR short code exists with IsActive = false. |
| Test Steps | 1. Caller resolves the QR short code via GET /r/{shortCode}.<br>2. Inspect the response. |
| Test Data | QR short code: IsActive = false, not expired. |
| Expected Result | Response is 404. |
| Priority | P1 — regression on already-working behavior |
| Automation Candidate | Yes |

### TC-2.5-004

| Field | Value |
|---|---|
| Test Case ID | TC-2.5-004 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.5 |
| User Story | As a Reporter scanning a machine's QR code, I want the factory/location context to prefill automatically, so that I don't have to manually identify where I am. |
| Acceptance Criteria Reference | "Given an invalid, expired, or disabled QR code, When it's resolved, Then a 404 is returned ..." |
| Test Case Title | Resolving a nonexistent/invalid QR short code returns 404 |
| Preconditions | No QR short code exists matching the value to be used. |
| Test Steps | 1. Caller resolves a QR short code value that does not correspond to any existing QR entry via GET /r/{shortCode}.<br>2. Inspect the response. |
| Test Data | QR short code: representative value not present in the system. |
| Expected Result | Response is 404. |
| Priority | P1 — regression on already-working behavior |
| Automation Candidate | Yes |

### TC-2.5-005

| Field | Value |
|---|---|
| Test Case ID | TC-2.5-005 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.5 |
| User Story | As a Reporter scanning a machine's QR code, I want the factory/location context to prefill automatically, so that I don't have to manually identify where I am. |
| Acceptance Criteria Reference | "... the incident-creation flow accepts manual factory/location entry instead (verify CreateIncidentCommand's optional DepartmentId/LineId/AreaId/MachineId/QrCodeId fields already support this — they do structurally; confirm no policy blocks it)." |
| Test Case Title | Incident-creation flow accepts manual factory/location entry (DepartmentId/LineId/AreaId/MachineId) when no QR-required policy is configured |
| Preconditions | Factory/category has no QR-required policy configured (manual fallback permitted). |
| Test Steps | 1. Reporter submits an incident supplying DepartmentId, LineId, AreaId, and MachineId manually, with no QrCodeId.<br>2. Inspect the response. |
| Test Data | DepartmentId, LineId, AreaId, MachineId: representative valid values. QrCodeId: omitted. |
| Expected Result | Submission succeeds using the manually-entered location context — confirms the already-structurally-supported optional fields function as a real fallback path when no QR-required policy blocks it. |
| Priority | P1 — regression/verification of already-structurally-supported behavior |
| Automation Candidate | Yes |

### TC-2.5-006

| Field | Value |
|---|---|
| Test Case ID | TC-2.5-006 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.5 |
| User Story | As a Reporter scanning a machine's QR code, I want the factory/location context to prefill automatically, so that I don't have to manually identify where I am. |
| Acceptance Criteria Reference | "Given a factory/category configured to require QR entry (no manual fallback permitted), When a submission arrives without a valid QR context, Then it is rejected — this policy gate does not exist today and is the real new work in this story." |
| Test Case Title | Submission without a valid QR context is rejected when the factory/category requires QR entry (no manual fallback) |
| Preconditions | Factory/category configured to require QR entry (manual fallback disabled). |
| Test Steps | 1. Reporter submits an incident supplying only manual location fields (DepartmentId/LineId/AreaId/MachineId), with no valid QrCodeId.<br>2. Inspect the response. |
| Test Data | Factory/category: QR-required policy = enabled (no manual fallback). QrCodeId: omitted/invalid. Manual location fields: representative valid values. |
| Expected Result | Submission is rejected — the manual-fallback path is correctly blocked because this factory/category's policy requires a valid QR context. |
| Priority | P0 — the real new policy gate in this story; a bypass here means a configured QR-required control is silently unenforced |
| Automation Candidate | Yes |

### TC-2.5-007

| Field | Value |
|---|---|
| Test Case ID | TC-2.5-007 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.5 |
| User Story | As a Reporter scanning a machine's QR code, I want the factory/location context to prefill automatically, so that I don't have to manually identify where I am. |
| Acceptance Criteria Reference | "Given a factory/category configured to require QR entry (no manual fallback permitted), When a submission arrives without a valid QR context, Then it is rejected ..." (implies: a submission WITH a valid QR context must still succeed). |
| Test Case Title | Submission with a valid QR context succeeds normally when the factory/category requires QR entry |
| Preconditions | Factory/category configured to require QR entry. A valid, active, non-expired QR short code exists for the relevant asset. |
| Test Steps | 1. Reporter submits an incident with a valid QrCodeId resolved from the QR-required factory/category.<br>2. Inspect the response. |
| Test Data | Factory/category: QR-required policy = enabled. QrCodeId: valid, active, non-expired. |
| Expected Result | Submission succeeds — the new policy gate does not wrongly block legitimate, QR-carrying submissions. |
| Priority | P1 — confirms legitimately QR-carrying submissions aren't wrongly blocked once the gate exists; failure mode is workflow correctness, not a leak |
| Automation Candidate | Yes |

---

## Story 2.6: Confirmation and simplified status (REP-07) — existing confirmation behavior + new reporter-facing rejection-status projection

**User Story:** As a Reporter, I want to see my incident's reference and a simplified status after submitting, So that I know it was received and roughly where it stands.

**Note:** `CreateIncidentResult` already returns Id, Reference, Status, SubmittedAtUtc — regression case below. The new work is a reporter-facing status projection that reads Epic 3's reject/request-info decision data (one-directional read dependency, not a blocker).

### TC-2.6-001

| Field | Value |
|---|---|
| Test Case ID | TC-2.6-001 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.6 |
| User Story | As a Reporter, I want to see my incident's reference and a simplified status after submitting, so that I know it was received and roughly where it stands. |
| Acceptance Criteria Reference | "Given a successful submission, When the Reporter views their confirmation, Then they see the reference, current status, and submission timestamp — already true today, this AC is a regression test." |
| Test Case Title | Reporter views confirmation after a successful submission and sees reference, current status, and submission timestamp |
| Preconditions | Reporter has just successfully submitted an incident. |
| Test Steps | 1. Reporter views the confirmation for their submission.<br>2. Inspect the returned content. |
| Test Data | Incident: freshly created via a successful submission. |
| Expected Result | Confirmation includes the incident's reference, current status, and submission timestamp. |
| Priority | P1 — already-working regression behavior, no security angle in this AC |
| Automation Candidate | Yes |

### TC-2.6-002

| Field | Value |
|---|---|
| Test Case ID | TC-2.6-002 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.6 |
| User Story | As a Reporter, I want to see my incident's reference and a simplified status after submitting, so that I know it was received and roughly where it stands. |
| Acceptance Criteria Reference | "Given an incident that Epic 3 has since rejected with a reason, When the Reporter checks status, Then they see a simplified, reporter-appropriate status plus the rejection reason and any permitted clarification/dispute action — this is new work: a reporter-facing status projection that reads Epic 3's decision data, does not exist today." |
| Test Case Title | Reporter checking status of a rejected incident sees a simplified, reporter-appropriate status |
| Preconditions | An incident exists that has been rejected (by Epic 3's decision workflow) with a reason. |
| Test Steps | 1. Reporter checks the status of their rejected incident.<br>2. Inspect the returned status value. |
| Test Data | Incident: status = Rejected (set via Epic 3's decision workflow), with a rejection reason recorded. |
| Expected Result | Reporter sees a simplified, reporter-appropriate status reflecting the rejection. |
| Priority | P1 — new read-projection correctness; a wrong status text is a workflow/usability defect, not a data leak |
| Automation Candidate | Yes |

### TC-2.6-003

| Field | Value |
|---|---|
| Test Case ID | TC-2.6-003 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.6 |
| User Story | As a Reporter, I want to see my incident's reference and a simplified status after submitting, so that I know it was received and roughly where it stands. |
| Acceptance Criteria Reference | "Given an incident that Epic 3 has since rejected with a reason, When the Reporter checks status, Then they see a simplified, reporter-appropriate status plus the rejection reason and any permitted clarification/dispute action ..." |
| Test Case Title | Reporter checking status of a rejected incident sees the rejection reason |
| Preconditions | An incident exists that has been rejected with a specific reason. |
| Test Steps | 1. Reporter checks the status of their rejected incident.<br>2. Inspect the response for the rejection reason. |
| Test Data | Incident: status = Rejected, rejection reason = "Insufficient detail to route to a resolver." |
| Expected Result | Response includes the rejection reason exactly as recorded by Epic 3's decision. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-2.6-004

| Field | Value |
|---|---|
| Test Case ID | TC-2.6-004 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.6 |
| User Story | As a Reporter, I want to see my incident's reference and a simplified status after submitting, so that I know it was received and roughly where it stands. |
| Acceptance Criteria Reference | "Given an incident that Epic 3 has since rejected with a reason, When the Reporter checks status, Then they see a simplified, reporter-appropriate status plus the rejection reason and any permitted clarification/dispute action ..." |
| Test Case Title | Reporter checking status of a rejected incident sees any permitted clarification/dispute action |
| Preconditions | An incident exists that has been rejected, and a permitted clarification/dispute action is recorded for it. |
| Test Steps | 1. Reporter checks the status of their rejected incident.<br>2. Inspect the response for a permitted clarification/dispute action. |
| Test Data | Incident: status = Rejected, with a permitted clarification/dispute action associated. |
| Expected Result | Response includes the permitted clarification/dispute action. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-2.6-005

| Field | Value |
|---|---|
| Test Case ID | TC-2.6-005 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.6 |
| User Story | As a Reporter, I want to see my incident's reference and a simplified status after submitting, so that I know it was received and roughly where it stands. |
| Acceptance Criteria Reference | "Given an incident that Epic 3 has since rejected with a reason, When the Reporter checks status, Then they see a simplified, reporter-appropriate status plus the rejection reason and any permitted clarification/dispute action ..." (implies: a non-rejected incident must not carry rejection-specific fields). |
| Test Case Title | Reporter checking status of a non-rejected incident sees no rejection reason or dispute action |
| Preconditions | An incident exists that has not been rejected (e.g. still Submitted or under review). |
| Test Steps | 1. Reporter checks the status of the non-rejected incident.<br>2. Inspect the response. |
| Test Data | Incident: status = Submitted (or another non-rejected in-workflow status). |
| Expected Result | Response reflects the actual current status; no rejection reason or dispute action is present — the new projection does not spuriously attach rejection-specific fields to a non-rejected incident. |
| Priority | P1 — over-inclusion correctness check; a spurious rejection field on a non-rejected incident is a display-correctness bug, not a data leak |
| Automation Candidate | Yes |

---

## Story 2.7: Report on behalf (REP-08) — creator/affected-person separation regression + new authorization gate

**User Story:** As an authorized user filing on behalf of a coworker, I want to record who submitted the report separately from who it's about, So that both identities are tracked correctly without conflating them.

**Note:** `Incident.cs`/`CreateIncidentCommand.cs` already store `SubmitterId` and `AffectedPersonReference` as separate fields — regression case below. The real new work is the authorization gate restricting which roles may file on behalf of another person; today, anyone who can create an incident can set any `AffectedPersonReference` freely.

### TC-2.7-001

| Field | Value |
|---|---|
| Test Case ID | TC-2.7-001 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.7 |
| User Story | As an authorized user filing on behalf of a coworker, I want to record who submitted the report separately from who it's about, so that both identities are tracked correctly without conflating them. |
| Acceptance Criteria Reference | "Given a submission includes AffectedPersonReference distinct from the authenticated submitter, When the incident is created, Then SubmitterId reflects the creator and AffectedPersonReference reflects who it's filed on behalf of, stored as separate fields — already true today, this AC is a regression test." |
| Test Case Title | Submission with a distinct AffectedPersonReference stores SubmitterId (creator) and AffectedPersonReference (on-behalf-of person) as separate fields |
| Preconditions | Caller is an authenticated user. |
| Test Steps | 1. Caller submits an incident with AffectedPersonReference set to a person distinct from themselves.<br>2. Inspect the created incident record. |
| Test Data | Submitter: authenticated caller. AffectedPersonReference: a different, representative person identifier. |
| Expected Result | SubmitterId reflects the authenticated caller (creator). AffectedPersonReference reflects the distinct person filed on behalf of. Both stored as separate fields. |
| Priority | P1 — data-model regression correctness, no authorization angle in this AC itself |
| Automation Candidate | Yes |

### TC-2.7-002

| Field | Value |
|---|---|
| Test Case ID | TC-2.7-002 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.7 |
| User Story | As an authorized user filing on behalf of a coworker, I want to record who submitted the report separately from who it's about, so that both identities are tracked correctly without conflating them. |
| Acceptance Criteria Reference | "Given a submission includes AffectedPersonReference distinct from the authenticated submitter, When the incident is created, Then SubmitterId reflects the creator and AffectedPersonReference reflects who it's filed on behalf of, stored as separate fields ..." (implies: self-report, without AffectedPersonReference, must remain unaffected). |
| Test Case Title | Submission with no AffectedPersonReference (self-report) sets SubmitterId only, AffectedPersonReference remains absent |
| Preconditions | Caller is an authenticated user filing a report about themselves. |
| Test Steps | 1. Caller submits an incident, omitting AffectedPersonReference.<br>2. Inspect the created incident record. |
| Test Data | Submitter: authenticated caller. AffectedPersonReference: omitted. |
| Expected Result | SubmitterId reflects the authenticated caller. AffectedPersonReference is absent/null. The separate-fields mechanism does not disrupt the common self-report path. |
| Priority | P1 — regression edge case protecting the default, most-common submission path |
| Automation Candidate | Yes |

### TC-2.7-003

| Field | Value |
|---|---|
| Test Case ID | TC-2.7-003 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.7 |
| User Story | As an authorized user filing on behalf of a coworker, I want to record who submitted the report separately from who it's about, so that both identities are tracked correctly without conflating them. |
| Acceptance Criteria Reference | "Given policy restricts which roles may file on behalf of another person, When an unauthorized role attempts it, Then the request is rejected — gap found, not assumed: no such authorization check exists today ..." (implies: an authorized role must still succeed once the gate exists). |
| Test Case Title | A role authorized by policy to file on behalf of another person successfully submits with a distinct AffectedPersonReference |
| Preconditions | Caller holds a role that policy authorizes to file on behalf of another person. |
| Test Steps | 1. Authorized caller submits an incident with AffectedPersonReference set to a different person.<br>2. Inspect the response. |
| Test Data | Caller role: authorized-to-file-on-behalf, per configured policy. AffectedPersonReference: a different, representative person identifier. |
| Expected Result | Submission succeeds — the new authorization gate does not wrongly block a legitimately-permitted role. |
| Priority | P1 — confirms a legitimately authorized role isn't wrongly blocked once the gate exists; failure mode is workflow correctness, not a bypass |
| Automation Candidate | Yes |

### TC-2.7-004

| Field | Value |
|---|---|
| Test Case ID | TC-2.7-004 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.7 |
| User Story | As an authorized user filing on behalf of a coworker, I want to record who submitted the report separately from who it's about, so that both identities are tracked correctly without conflating them. |
| Acceptance Criteria Reference | "Given policy restricts which roles may file on behalf of another person, When an unauthorized role attempts it, Then the request is rejected — gap found, not assumed: no such authorization check exists today; anyone who can create an incident can currently set any AffectedPersonReference freely. This is the real new work in this story." |
| Test Case Title | A role NOT authorized by policy to file on behalf of another person is rejected when attempting to set a distinct AffectedPersonReference |
| Preconditions | Caller holds a role that policy does NOT authorize to file on behalf of another person. |
| Test Steps | 1. Unauthorized caller attempts to submit an incident with AffectedPersonReference set to a different person.<br>2. Inspect the response.<br>3. Confirm no incident was created with that AffectedPersonReference. |
| Test Data | Caller role: not authorized to file on behalf of others, per configured policy. AffectedPersonReference: a different, representative person identifier. |
| Expected Result | Request is rejected. This is the confirmed current gap: without this gate, any caller who can create an incident can freely set any AffectedPersonReference — a genuine authorization-bypass risk this story exists to close. |
| Priority | P0 — the real new authorization gate in this story; its absence is a confirmed, exploitable gap today |
| Automation Candidate | Yes |

---

## Story 2.8: Multilingual submission support (REP-09, NFR8) — narrowly scoped to backend language config and translation-key-friendly error structuring

**User Story:** As a Reporter working in a factory's local language, I want the submission flow's backend-sourced content (validation errors, category/status labels) to be translatable, So that language isn't a barrier to reporting.

**Note:** scope is deliberately narrowed — zero localization infrastructure exists today, and actual translated UI text is frontend work, blocked pending Figma access (same blocker as the rest of this epic, not a new exception). Backend-deliverable scope: a factory-level configured list of allowed languages, and translation-key-friendly (code + English message) error structuring — not actual translation.

### TC-2.8-001

| Field | Value |
|---|---|
| Test Case ID | TC-2.8-001 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.8 |
| User Story | As a Reporter working in a factory's local language, I want the submission flow's backend-sourced content (validation errors, category/status labels) to be translatable, so that language isn't a barrier to reporting. |
| Acceptance Criteria Reference | "Given a factory has a configured list of allowed languages (e.g., Bangla-first per PRD), When that configuration is queried, Then it's returned via API — new work, no such configuration exists today." |
| Test Case Title | Querying a factory's configured list of allowed languages returns it via API |
| Preconditions | A factory has a configured list of allowed languages. |
| Test Steps | 1. Caller queries the factory's allowed-languages configuration.<br>2. Inspect the response. |
| Test Data | Factory: configured allowed languages, Bangla-first (e.g. ["bn", "en"]). |
| Expected Result | Response returns the configured list of allowed languages via the API. |
| Priority | P1 — new config-read work, no security/data-loss stakes |
| Automation Candidate | Yes |

### TC-2.8-002

| Field | Value |
|---|---|
| Test Case ID | TC-2.8-002 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.8 |
| User Story | As a Reporter working in a factory's local language, I want the submission flow's backend-sourced content (validation errors, category/status labels) to be translatable, so that language isn't a barrier to reporting. |
| Acceptance Criteria Reference | "Given a validation failure on incident submission, When the error is returned, Then it's structured with a stable error code alongside the English message, not English-text-only — so a future frontend can map codes to localized strings without backend changes." |
| Test Case Title | A validation failure on incident submission returns a stable error code alongside the English message |
| Preconditions | An incident submission will fail validation (e.g. a required field missing). |
| Test Steps | 1. Reporter submits an incident that fails validation.<br>2. Inspect the structure of the returned error. |
| Test Data | Submission: representative invalid payload (e.g. missing Description). |
| Expected Result | The error response includes a stable, machine-readable error code alongside the English-language message — not an English-text-only error. |
| Priority | P1 — contract-shape correctness for future frontend consumption, no security/confidentiality stake |
| Automation Candidate | Yes |

### TC-2.8-003

| Field | Value |
|---|---|
| Test Case ID | TC-2.8-003 |
| Epic | Epic 2: Reporter Incident Submission |
| User Story ID | Story 2.8 |
| User Story | As a Reporter working in a factory's local language, I want the submission flow's backend-sourced content (validation errors, category/status labels) to be translatable, so that language isn't a barrier to reporting. |
| Acceptance Criteria Reference | "And this story does not implement any actual translated UI text — that is frontend work, blocked pending Figma access, consistent with every other story in this epic." |
| Test Case Title | A validation failure's message text remains English-only — no actual translated text is implemented by this story |
| Preconditions | An incident submission will fail validation. |
| Test Steps | 1. Reporter submits an incident that fails validation.<br>2. Inspect the message text of the returned error. |
| Test Data | Submission: representative invalid payload. |
| Expected Result | The message text is in English only, alongside the stable error code — confirming this story does not implement any actual translated content, consistent with the deliberate, stated scope narrowing. |
| Priority | P1 — scope-boundary confirmation, consistent with the epic's frontend-blocked note |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 2.1 | 8 | 1 | 7 | 0 | 0 |
| Story 2.2 | 6 | 4 | 2 | 0 | 0 |
| Story 2.3 | 5 | 1 | 4 | 0 | 0 |
| Story 2.4 | 7 | 6 | 1 | 0 | 0 |
| Story 2.5 | 7 | 1 | 6 | 0 | 0 |
| Story 2.6 | 5 | 0 | 5 | 0 | 0 |
| Story 2.7 | 4 | 1 | 3 | 0 | 0 |
| Story 2.8 | 3 | 0 | 3 | 0 | 0 |
| **Epic 2 Total** | **45** | **14** | **31** | **0** | **0** |

**Priority reasoning, in short:** P0 is reserved for failure modes that are security/authorization bypasses, audit-integrity gaps, or genuine data loss (a real incident/evidence record silently never created, or wrongly discarded by over-aggressive dedup). This shows up concentrated in Story 2.2 (the new guest/QR authorization surface and its FK-safe-identity requirement), Story 2.4 (duplicate-prevention and dedup false-positive risk — both directions of failure count as data loss), Story 2.5's new QR-required policy gate, and Story 2.7's new on-behalf-of authorization gate. Stories 2.1, 2.3, 2.6, and 2.8 are mostly P1 because their failure modes are validation/display/read-projection correctness breaks without a security or data-loss consequence, even where the AC is genuinely new work (e.g. 2.6's rejection-status projection, 2.8's language config). No P2 or P3 cases arose — every story's ACs map to either a security/data-loss risk (P0) or a workflow-correctness guarantee worth testing directly (P1), with no secondary/cosmetic surface named in epics.md for this epic.

All 45 cases are marked Automation Candidate: Yes — Epic 2 has no frontend stories (blocked pending Figma access), and even the two most "narrowed-scope" stories (2.3's evidence workflow-half and 2.8's backend-only language config) are fully API-verifiable and deterministic.
