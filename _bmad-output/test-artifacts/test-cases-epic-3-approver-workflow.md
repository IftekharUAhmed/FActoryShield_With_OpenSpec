# Test Cases: Epic 3 — Approver Decision Workflow

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 3, Stories 3.1–3.7)
**Priority scheme:** same as Epics 1–2 — P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 3 has no frontend stories (blocked pending Figma access). All cases are backend/API-level, workflow-action language, sourced only from names/fields/behaviors stated verbatim in epics.md.
**APR-11 note:** per epics.md, decision-audit (APR-11) is explicitly not a standalone story — "it's the acceptance bar every decision-writing story in this epic (3.2, 3.4, 3.5, 3.6, 3.7) already commits to individually (actor, time, before/after state, rationale, related entity, on every action)." No separate story/test set is produced for it here; that audit-completeness bar is instead embedded directly into the Expected Result of each affected action's own test case below.
**Shared 409-conflict-handling fix note:** Stories 3.2, 3.4, and 3.5 all currently return 500 instead of 409 on their respective conflict path, due to one shared root cause (`ExceptionHandlingMiddleware` never mapping `InvalidOperationException → 409` globally). Per instruction, the 409 assertion is written out fully and independently in each of the three affected stories' own test cases below, since each is a distinct AC in a distinct story context — not consolidated into a single shared case.

---

## Story 3.1: Routed review queue with filters (APR-01, APR-02) — new role/level routing + genuinely new filter parameters

**User Story:** As an Approver, I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state, So that I focus on what's actually mine to review.

**Note:** confirmed gap — `GetPendingApprovalsQueryHandler` today filters only by status and hides other approvers' claimed items; there is no role/level-based routing at all, and any authenticated Approver currently sees every Submitted/Claimed incident platform-wide. Level/role routing is a distinct, currently-nonexistent third dimension (separate from Story 1.3b's factory-scope filtering, which is inherited baseline, not this story's job). No filter query parameters exist today beyond `ApproverId`/`Skip`/`Take` — the severity/category/status/claim-state filters are genuinely new.

### TC-3.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-3.1-001 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.1 |
| User Story | As an Approver, I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state, so that I focus on what's actually mine to review. |
| Acceptance Criteria Reference | "Given incidents exist at multiple approval levels (e.g., Level 1 Supervisor, Level 2 Safety), When a Level 1 Approver queries their queue, Then only incidents routed to Level 1 are returned — new routing logic, does not exist today." |
| Test Case Title | Level 1 Approver's queue returns only Level 1-routed incidents when both Level 1 and Level 2 incidents exist |
| Preconditions | Incidents exist routed to both Level 1 Supervisor and Level 2 Safety. Caller is an authenticated Level 1 Approver. |
| Test Steps | 1. Level 1 Approver queries their pending-approvals queue.<br>2. Inspect the full set of returned incidents. |
| Test Data | Incidents: at least one routed to Level 1 Supervisor, at least one routed to Level 2 Safety. Caller role: Level 1 Approver. |
| Expected Result | Only the Level 1-routed incident(s) are returned. The Level 2-routed incident is absent — confirms the confirmed today-gap (platform-wide visibility) is closed. |
| Priority | P0 — this is a visibility/authorization-scoping fix; today any approver sees every incident platform-wide, an over-broad-access gap this story exists to close |
| Automation Candidate | Yes |

### TC-3.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-3.1-002 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.1 |
| User Story | As an Approver, I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state, so that I focus on what's actually mine to review. |
| Acceptance Criteria Reference | "Given incidents exist at multiple approval levels ..., When a Level 1 Approver queries their queue, Then only incidents routed to Level 1 are returned ..." (routing logic must apply symmetrically to other levels). |
| Test Case Title | Level 2 Approver's queue returns only Level 2-routed incidents when both Level 1 and Level 2 incidents exist |
| Preconditions | Incidents exist routed to both Level 1 Supervisor and Level 2 Safety. Caller is an authenticated Level 2 Approver. |
| Test Steps | 1. Level 2 Approver queries their pending-approvals queue.<br>2. Inspect the full set of returned incidents. |
| Test Data | Incidents: at least one routed to Level 1 Supervisor, at least one routed to Level 2 Safety. Caller role: Level 2 Approver. |
| Expected Result | Only the Level 2-routed incident(s) are returned. The Level 1-routed incident is absent — confirms the routing logic is not one-directional/hardcoded to Level 1 only. |
| Priority | P0 |
| Automation Candidate | Yes |

### TC-3.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-3.1-003 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.1 |
| User Story | As an Approver, I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state, so that I focus on what's actually mine to review. |
| Acceptance Criteria Reference | "Given the queue endpoint is called with severity/category/status/claim-state filter parameters, When the query executes, Then results are filtered server-side accordingly — new query parameters." |
| Test Case Title | Queue endpoint called with a severity filter parameter returns only matching-severity incidents |
| Preconditions | Approver's routed queue contains incidents of multiple severities. |
| Test Steps | 1. Approver queries their queue with a severity filter parameter set to one specific severity value.<br>2. Inspect the full set of returned incidents. |
| Test Data | Queue: incidents of at least two different severities. Filter: severity = representative valid value (e.g. "High"). |
| Expected Result | Only incidents matching the specified severity are returned, filtered server-side. |
| Priority | P2 — secondary/filtering refinement within an already-authorized result set, not a visibility/authorization boundary |
| Automation Candidate | Yes |

### TC-3.1-004

| Field | Value |
|---|---|
| Test Case ID | TC-3.1-004 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.1 |
| User Story | As an Approver, I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state, so that I focus on what's actually mine to review. |
| Acceptance Criteria Reference | "Given the queue endpoint is called with severity/category/status/claim-state filter parameters, When the query executes, Then results are filtered server-side accordingly — new query parameters." |
| Test Case Title | Queue endpoint called with a category filter parameter returns only matching-category incidents |
| Preconditions | Approver's routed queue contains incidents of multiple categories. |
| Test Steps | 1. Approver queries their queue with a category filter parameter set to one specific category value.<br>2. Inspect the full set of returned incidents. |
| Test Data | Queue: incidents of at least two different categories. Filter: category = representative valid value. |
| Expected Result | Only incidents matching the specified category are returned, filtered server-side. |
| Priority | P2 |
| Automation Candidate | Yes |

### TC-3.1-005

| Field | Value |
|---|---|
| Test Case ID | TC-3.1-005 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.1 |
| User Story | As an Approver, I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state, so that I focus on what's actually mine to review. |
| Acceptance Criteria Reference | "Given the queue endpoint is called with severity/category/status/claim-state filter parameters, When the query executes, Then results are filtered server-side accordingly — new query parameters." |
| Test Case Title | Queue endpoint called with a status filter parameter returns only matching-status incidents |
| Preconditions | Approver's routed queue contains incidents of multiple statuses (e.g. Submitted and Claimed). |
| Test Steps | 1. Approver queries their queue with a status filter parameter set to one specific status value.<br>2. Inspect the full set of returned incidents. |
| Test Data | Queue: incidents with at least two different statuses. Filter: status = representative valid value (e.g. "Submitted"). |
| Expected Result | Only incidents matching the specified status are returned, filtered server-side. |
| Priority | P2 |
| Automation Candidate | Yes |

### TC-3.1-006

| Field | Value |
|---|---|
| Test Case ID | TC-3.1-006 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.1 |
| User Story | As an Approver, I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state, so that I focus on what's actually mine to review. |
| Acceptance Criteria Reference | "Given the queue endpoint is called with severity/category/status/claim-state filter parameters, When the query executes, Then results are filtered server-side accordingly — new query parameters." |
| Test Case Title | Queue endpoint called with a claim-state filter parameter returns only matching-claim-state incidents |
| Preconditions | Approver's routed queue contains both claimed and unclaimed incidents. |
| Test Steps | 1. Approver queries their queue with a claim-state filter parameter set to one specific value (e.g. unclaimed).<br>2. Inspect the full set of returned incidents. |
| Test Data | Queue: at least one claimed and one unclaimed incident. Filter: claim-state = "unclaimed". |
| Expected Result | Only incidents matching the specified claim-state are returned, filtered server-side. |
| Priority | P2 |
| Automation Candidate | Yes |

### TC-3.1-007

| Field | Value |
|---|---|
| Test Case ID | TC-3.1-007 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.1 |
| User Story | As an Approver, I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state, so that I focus on what's actually mine to review. |
| Acceptance Criteria Reference | "Given the queue endpoint is called with severity/category/status/claim-state filter parameters, When the query executes, Then results are filtered server-side accordingly — new query parameters." (implies filters are additive/optional, not required). |
| Test Case Title | Queue endpoint called with no filter parameters returns all incidents within the Approver's routed level/role, unfiltered |
| Preconditions | Approver's routed queue contains multiple incidents varying in severity/category/status/claim-state. |
| Test Steps | 1. Approver queries their queue with no filter parameters supplied.<br>2. Inspect the full set of returned incidents. |
| Test Data | Queue: multiple incidents varying across all filterable dimensions, all routed to the Approver's level. |
| Expected Result | All incidents routed to the Approver's level are returned — filters are optional/additive, not required for the base query to function. |
| Priority | P1 — baseline default-path correctness; confirms the new filter parameters don't break the unfiltered case |
| Automation Candidate | Yes |

---

## Story 3.2: Claim locking with correct conflict handling (APR-03) — production fix for the confirmed ATDD-proven 409-mapping and audit-write gap

**User Story:** As an Approver, I want a duplicate claim attempt to be rejected with a proper conflict response and audited, So that same-level collisions are handled safely, not as server errors.

**Note:** confirmed today — `ApproverController.Claim` has no mapping from `InvalidOperationException` to 409, so a losing claim currently returns 500, and the losing attempt writes no audit record. Root cause is `ExceptionHandlingMiddleware` never mapping this exception globally (also affects `ResolverController`, and by extension Stories 3.4/3.5's approve/reject conflict paths). The fix is one middleware-level change; each affected story's own conflict-path test cases (3.2, 3.4, 3.5) independently verify the resulting 409 behavior in its own context.

### TC-3.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-3.2-001 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.2 |
| User Story | As an Approver, I want a duplicate claim attempt to be rejected with a proper conflict response and audited, so that same-level collisions are handled safely, not as server errors. |
| Acceptance Criteria Reference | "Given an incident is already claimed by another approver, When a second approver attempts to claim it, Then the response is 409 (not 500) ... — both currently failing, per the ATDD scaffold's [Skip]-marked tests." |
| Test Case Title | Second approver's claim attempt on an already-claimed incident returns 409, not 500 |
| Preconditions | An incident is already claimed by Approver A. |
| Test Steps | 1. Approver B (a different approver) attempts to claim the same incident.<br>2. Inspect the response status code. |
| Test Data | Incident: already claimed by Approver A. Second claimant: Approver B. |
| Expected Result | Response is 409 Conflict, not 500 Internal Server Error — the confirmed root-cause bug (missing `InvalidOperationException → 409` mapping) is fixed. |
| Priority | P0 — the core defect this story fixes; a 500 leaking through here is a broken conflict-handling contract, confirmed by the ATDD scaffold |
| Automation Candidate | Yes |

### TC-3.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-3.2-002 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.2 |
| User Story | As an Approver, I want a duplicate claim attempt to be rejected with a proper conflict response and audited, so that same-level collisions are handled safely, not as server errors. |
| Acceptance Criteria Reference | "Given an incident is already claimed by another approver, When a second approver attempts to claim it, Then ... a TimelineEvent is written recording the losing attempt (actor, incident, timestamp) — both currently failing ..." |
| Test Case Title | Losing claim attempt writes a TimelineEvent recording actor, incident, and timestamp |
| Preconditions | An incident is already claimed by Approver A. |
| Test Steps | 1. Approver B attempts to claim the same incident and receives the 409 response.<br>2. Query the incident's timeline events directly. |
| Test Data | Incident: already claimed by Approver A. Second (losing) claimant: Approver B. |
| Expected Result | A TimelineEvent exists recording the losing attempt, with actor = Approver B, related entity = the incident, and a timestamp — the previously-missing audit write is now present. |
| Priority | P0 — audit-integrity: today the losing attempt writes no audit record at all, per the confirmed gap; this is the APR-11 audit-completeness bar for this action |
| Automation Candidate | Yes |

### TC-3.2-003

| Field | Value |
|---|---|
| Test Case ID | TC-3.2-003 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.2 |
| User Story | As an Approver, I want a duplicate claim attempt to be rejected with a proper conflict response and audited, so that same-level collisions are handled safely, not as server errors. |
| Acceptance Criteria Reference | "Given N simultaneous claim attempts on the same incident, When they resolve, Then exactly one succeeds (200), all others 409 — verified by N_simultaneous_claims_on_the_same_incident_yield_exactly_one_winner, currently [Skip]ped." |
| Test Case Title | N simultaneous claim attempts on the same incident resolve to exactly one 200 winner, all others 409 |
| Preconditions | An unclaimed incident exists. |
| Test Steps | 1. N approvers (N ≥ 3) issue simultaneous claim requests against the same unclaimed incident.<br>2. Inspect the response status code of each request. |
| Test Data | Incident: unclaimed. Concurrent claimants: N approvers, N ≥ 3, representative value. |
| Expected Result | Exactly one request receives 200 (the winner, incident now claimed by that approver). All other N-1 requests receive 409, none receive 500 and none silently succeed. |
| Priority | P0 — concurrency-safety guarantee; more than one winner is a data-integrity failure (double-claim), and any 500 leaking through under concurrency is the same core defect as TC-3.2-001 |
| Automation Candidate | Yes |

---

## Story 3.3: Detail review with confidentiality-aware layout (APR-04) — consumption of Epic 1's already-built confidentiality contract

**User Story:** As an Approver, I want the incident detail view to show full context while respecting confidentiality rules, So that I can review effectively without seeing protected identity I'm not authorized for.

**Note:** Story 1.1 already confirmed `IncidentSummary`/`GetByReference` exposes no identity field to any caller, with an `isConfidential` indicator present. This story is the Approver-facing consumption of that already-built contract, not new confidentiality logic — but per the "exception with no exceptions" rule, confidentiality-touching stories still get full targeted verification regardless of tier.

### TC-3.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-3.3-001 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.3 |
| User Story | As an Approver, I want the incident detail view to show full context while respecting confidentiality rules, so that I can review effectively without seeing protected identity I'm not authorized for. |
| Acceptance Criteria Reference | "Given an Approver opens a confidential incident's detail view, When the response is returned, Then it includes reporter-submitted fields, evidence, location, SLA, and prior timeline, with the isConfidential indicator present and no identity field — already guaranteed by Story 1.1, this AC is a consumption-level regression test, not new enforcement." |
| Test Case Title | Approver's detail view of a confidential incident includes isConfidential = true and no identity field |
| Preconditions | A confidential incident exists. Caller is an authenticated Approver. |
| Test Steps | 1. Approver requests the detail view of the confidential incident.<br>2. Inspect the response for an identity field and the isConfidential indicator. |
| Test Data | Incident: confidential = true. Caller role: Approver. |
| Expected Result | Response contains no submitter/reporter identity field of any kind. The isConfidential indicator is present and true. |
| Priority | P0 — confidentiality-touching consumption path; a regression at this layer is a real leak even though the underlying contract is already guaranteed elsewhere |
| Automation Candidate | Yes |

### TC-3.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-3.3-002 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.3 |
| User Story | As an Approver, I want the incident detail view to show full context while respecting confidentiality rules, so that I can review effectively without seeing protected identity I'm not authorized for. |
| Acceptance Criteria Reference | "Given an Approver opens a confidential incident's detail view, When the response is returned, Then it includes reporter-submitted fields, evidence, location, SLA, and prior timeline, with the isConfidential indicator present and no identity field ..." |
| Test Case Title | Approver's detail view of a confidential incident includes all non-identity context fields: reporter-submitted fields, evidence, location, SLA, and prior timeline |
| Preconditions | A confidential incident exists with reporter-submitted fields, evidence, location, SLA data, and prior timeline events. Caller is an authenticated Approver. |
| Test Steps | 1. Approver requests the detail view of the confidential incident.<br>2. Inspect the response for the presence and population of reporter-submitted fields, evidence, location, SLA, and prior timeline. |
| Test Data | Incident: confidential = true, with populated reporter-submitted fields, evidence, location, SLA data, and prior timeline events. Caller role: Approver. |
| Expected Result | All of reporter-submitted fields, evidence, location, SLA, and prior timeline are present and populated — this is the positive completeness half, distinct from the non-leak assertion in TC-3.3-001. |
| Priority | P1 — a missing legitimate field is a workflow/usability defect (the Approver can't review effectively), not a confidentiality leak |
| Automation Candidate | Yes |

### TC-3.3-003

| Field | Value |
|---|---|
| Test Case ID | TC-3.3-003 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.3 |
| User Story | As an Approver, I want the incident detail view to show full context while respecting confidentiality rules, so that I can review effectively without seeing protected identity I'm not authorized for. |
| Acceptance Criteria Reference | "Given a non-confidential incident, When the same view is requested, Then the same fields are present, isConfidential is false." |
| Test Case Title | Approver's detail view of a non-confidential incident shows the same fields with isConfidential = false |
| Preconditions | A non-confidential incident exists with reporter-submitted fields, evidence, location, SLA data, and prior timeline events. Caller is an authenticated Approver. |
| Test Steps | 1. Approver requests the detail view of the non-confidential incident.<br>2. Inspect the response. |
| Test Data | Incident: confidential = false, with populated reporter-submitted fields, evidence, location, SLA data, and prior timeline events. Caller role: Approver. |
| Expected Result | The same set of fields (reporter-submitted fields, evidence, location, SLA, prior timeline) is present. isConfidential is false. |
| Priority | P1 — regression, no confidentiality risk since the incident isn't confidential |
| Automation Candidate | Yes |

---

## Story 3.4: Approve and assign resolver (APR-05) — substantially implemented, shares Story 3.2's conflict-handling fix

**User Story:** As an Approver, I want to approve an incident and assign a Resolver with a handoff note, So that investigation can begin with the right context.

**Note:** `ApproveApprovalCommandHandler` already implements status transition, atomic Resolver assignment, and both `ApprovalApproved`/`ResolverAssigned` timeline events. The second-approve-attempt conflict path shares Story 3.2's root-cause fix; its own 409 behavior is verified independently here, in this story's own context, per instruction.

### TC-3.4-001

| Field | Value |
|---|---|
| Test Case ID | TC-3.4-001 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.4 |
| User Story | As an Approver, I want to approve an incident and assign a Resolver with a handoff note, so that investigation can begin with the right context. |
| Acceptance Criteria Reference | "Given the claiming Approver provides a Resolver id and optional handoff note, When they approve, Then status, Resolver assignment, and both timeline events update atomically — already true today, this AC is a regression test." |
| Test Case Title | Claiming Approver approves with a Resolver id and handoff note — status, Resolver assignment, and both timeline events update atomically |
| Preconditions | An incident is claimed by the Approver performing the approval. A valid Resolver id is available. |
| Test Steps | 1. Claiming Approver approves the incident, supplying a Resolver id and a handoff note.<br>2. Inspect the response.<br>3. Query the incident's status, Resolver assignment, and timeline events directly. |
| Test Data | Resolver id: representative valid value. Handoff note: "Please prioritize — safety-critical area." |
| Expected Result | Incident status updates, the Resolver assignment is recorded, and both an `ApprovalApproved` timeline event (actor = approving Approver, timestamp, before/after status, related incident) and a `ResolverAssigned` timeline event (actor, timestamp, before/after resolver assignment, related incident) are written — all committed atomically, no partial state possible. |
| Priority | P0 — atomicity and the APR-11 audit-completeness bar (actor/time/before-after/related-entity on both events) apply here; a partial commit or missing event is a data-integrity/audit-integrity failure |
| Automation Candidate | Yes |

### TC-3.4-002

| Field | Value |
|---|---|
| Test Case ID | TC-3.4-002 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.4 |
| User Story | As an Approver, I want to approve an incident and assign a Resolver with a handoff note, so that investigation can begin with the right context. |
| Acceptance Criteria Reference | "Given the claiming Approver provides a Resolver id and optional handoff note, When they approve, Then status, Resolver assignment, and both timeline events update atomically ..." (handoff note is explicitly optional). |
| Test Case Title | Claiming Approver approves with a Resolver id but no handoff note — approval still succeeds |
| Preconditions | An incident is claimed by the Approver performing the approval. A valid Resolver id is available. |
| Test Steps | 1. Claiming Approver approves the incident, supplying a Resolver id and omitting the handoff note.<br>2. Inspect the response. |
| Test Data | Resolver id: representative valid value. Handoff note: omitted. |
| Expected Result | Approval succeeds identically to the with-note case; the handoff note is absent/empty on the resulting `ResolverAssigned` event, with no error caused by its absence. |
| Priority | P1 — confirms an optional field's absence doesn't break the happy path; workflow correctness, no security stake |
| Automation Candidate | Yes |

### TC-3.4-003

| Field | Value |
|---|---|
| Test Case ID | TC-3.4-003 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.4 |
| User Story | As an Approver, I want to approve an incident and assign a Resolver with a handoff note, so that investigation can begin with the right context. |
| Acceptance Criteria Reference | "Given a second approve attempt on an already-approved incident, When it's called, Then 409 is returned (currently 500 — same shared gap as Story 3.2, fixed once there)." |
| Test Case Title | Second approve attempt on an already-approved incident returns 409, not 500 |
| Preconditions | An incident has already been approved once. |
| Test Steps | 1. A second approve attempt is made on the same, already-approved incident.<br>2. Inspect the response status code. |
| Test Data | Incident: status already Approved (approval already completed once). |
| Expected Result | Response is 409 Conflict, not 500 Internal Server Error — the shared root-cause fix from Story 3.2 correctly applies to this action's own conflict path. |
| Priority | P0 — the shared conflict-handling defect, verified independently and fully in this story's own context, per instruction |
| Automation Candidate | Yes |

---

## Story 3.5: Reject with reason (APR-06) — substantially implemented, shares Story 3.2's conflict-handling fix

**User Story:** As an Approver, I want to reject an incident with a mandatory reason, So that the Reporter understands the outcome and the correct follow-up path opens.

**Note:** `RejectApprovalCommandHandler` already implements mandatory-reason validation, status transition to `Rejected`, and reason capture in the timeline event. The non-claiming-approver conflict path shares Story 3.2's root-cause fix; verified independently here in this story's own context, per instruction.

### TC-3.5-001

| Field | Value |
|---|---|
| Test Case ID | TC-3.5-001 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.5 |
| User Story | As an Approver, I want to reject an incident with a mandatory reason, so that the Reporter understands the outcome and the correct follow-up path opens. |
| Acceptance Criteria Reference | "Given the claiming Approver provides a rejection reason, When they reject, Then status becomes Rejected, the reason is stored in the timeline event, and Story 2.6's reporter-facing status projection can read it — already true today except the 2.6 consumption path." |
| Test Case Title | Claiming Approver rejects with a reason — status becomes Rejected, reason stored in the timeline event |
| Preconditions | An incident is claimed by the Approver performing the rejection. |
| Test Steps | 1. Claiming Approver rejects the incident, supplying a rejection reason.<br>2. Inspect the response.<br>3. Query the incident's status and timeline events directly. |
| Test Data | Rejection reason: "Duplicate of an already-open incident." |
| Expected Result | Incident status becomes Rejected. A timeline event is written with the reason (rationale), actor = rejecting Approver, timestamp, before/after status (Claimed → Rejected), and related entity = the incident — stored in a form Story 2.6's reporter-facing projection can read. |
| Priority | P0 — audit-integrity (the reason must be durably captured, per the APR-11 bar) and this data is a direct upstream dependency for Story 2.6's reporter-facing projection; loss here breaks both |
| Automation Candidate | Yes |

### TC-3.5-002

| Field | Value |
|---|---|
| Test Case ID | TC-3.5-002 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.5 |
| User Story | As an Approver, I want to reject an incident with a mandatory reason, so that the Reporter understands the outcome and the correct follow-up path opens. |
| Acceptance Criteria Reference | "Already substantially implemented (RejectApprovalCommandHandler ...) — reason is mandatory-validated, status transitions to Rejected, timeline event captures the reason." |
| Test Case Title | Reject attempted with no reason provided is rejected (mandatory-reason validation) |
| Preconditions | An incident is claimed by the Approver attempting the rejection. |
| Test Steps | 1. Claiming Approver attempts to reject the incident, omitting the rejection reason.<br>2. Inspect the response.<br>3. Confirm the incident's status did not change. |
| Test Data | Rejection reason: omitted/empty. |
| Expected Result | Request is rejected (mandatory-reason validation fails). The incident's status remains unchanged, not Rejected. |
| Priority | P1 — regression on already-validated behavior; input-validation correctness, not a security gate (unlike Story 1.2's reason-mandatory reveal gate, which itself IS the authorization boundary) |
| Automation Candidate | Yes |

### TC-3.5-003

| Field | Value |
|---|---|
| Test Case ID | TC-3.5-003 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.5 |
| User Story | As an Approver, I want to reject an incident with a mandatory reason, so that the Reporter understands the outcome and the correct follow-up path opens. |
| Acceptance Criteria Reference | "Given a non-claiming approver attempts to reject, When called, Then 409 is returned (currently 500 — same shared gap as Story 3.2)." |
| Test Case Title | Non-claiming approver's reject attempt returns 409, not 500 |
| Preconditions | An incident is claimed by Approver A. |
| Test Steps | 1. Approver B (not the claiming approver) attempts to reject the incident.<br>2. Inspect the response status code. |
| Test Data | Incident: claimed by Approver A. Rejecting caller: Approver B (non-claiming). |
| Expected Result | Response is 409 Conflict, not 500 Internal Server Error — the shared root-cause fix from Story 3.2 correctly applies to this action's own conflict path. |
| Priority | P0 — the shared conflict-handling defect, verified independently and fully in this story's own context, per instruction |
| Automation Candidate | Yes |

---

## Story 3.6: Request more information (APR-07, workflow-transition half) — new status transitions + corrected PauseSla/ResumeSla domain logic

**User Story:** As an Approver, I want to request clarification from the Reporter without losing SLA fairness, So that waiting on the Reporter doesn't count against my own response time.

**Note:** this story adds the `PendingReporterInput`/`ReporterClarified` status transitions and timeline events (new), and calls the now-corrected `Incident.PauseSla`/`ResumeSla` on entering/leaving that state. `ResumeSla` was previously fixed to correctly account for its timestamp parameters instead of its original hardcoded-`Healthy`-regardless-of-actual-state behavior — this is shared domain logic Epic 5 depends on and inherits. The configurable per-factory/category pause-policy half remains explicitly out of scope (Epic 5's job).

### TC-3.6-001

| Field | Value |
|---|---|
| Test Case ID | TC-3.6-001 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.6 |
| User Story | As an Approver, I want to request clarification from the Reporter without losing SLA fairness, so that waiting on the Reporter doesn't count against my own response time. |
| Acceptance Criteria Reference | "Given an Approver requests information on a claimed incident, When the request is submitted, Then status becomes PendingReporterInput, a RequestInfoSent timeline event is written, and Incident.PauseSla is called — all new." |
| Test Case Title | Approver requests information on a claimed incident — status becomes PendingReporterInput, RequestInfoSent timeline event written with full audit detail |
| Preconditions | An incident is claimed by the Approver requesting information. |
| Test Steps | 1. Claiming Approver requests information on the incident.<br>2. Inspect the response.<br>3. Query the incident's status and timeline events directly. |
| Test Data | Incident: claimed, status = Claimed prior to this action. |
| Expected Result | Incident status becomes PendingReporterInput. A `RequestInfoSent` timeline event is written with actor = requesting Approver, timestamp, before/after status (Claimed → PendingReporterInput), and related entity = the incident. |
| Priority | P0 — new workflow transition plus the APR-11 audit-completeness bar (actor/time/before-after/related-entity) embedded here per instruction |
| Automation Candidate | Yes |

### TC-3.6-002

| Field | Value |
|---|---|
| Test Case ID | TC-3.6-002 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.6 |
| User Story | As an Approver, I want to request clarification from the Reporter without losing SLA fairness, so that waiting on the Reporter doesn't count against my own response time. |
| Acceptance Criteria Reference | "Given an Approver requests information on a claimed incident, When the request is submitted, Then ... Incident.PauseSla is called — all new." |
| Test Case Title | Approver requests information — Incident.PauseSla is called, pausing the SLA clock |
| Preconditions | An incident is claimed by the Approver requesting information, with an active SLA clock running. |
| Test Steps | 1. Claiming Approver requests information on the incident.<br>2. Inspect the incident's SLA-pause state directly. |
| Test Data | Incident: claimed, SLA clock actively running (not yet paused). |
| Expected Result | `Incident.PauseSla` is called, and the incident's SLA clock reflects a paused state. |
| Priority | P1 — new logic; failure here is an SLA-fairness/workflow bug (waiting on the Reporter unfairly counts against the Approver), not a security/data-loss/audit issue by itself |
| Automation Candidate | Yes |

### TC-3.6-003

| Field | Value |
|---|---|
| Test Case ID | TC-3.6-003 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.6 |
| User Story | As an Approver, I want to request clarification from the Reporter without losing SLA fairness, so that waiting on the Reporter doesn't count against my own response time. |
| Acceptance Criteria Reference | "Given the Reporter clarifies, When clarification is submitted, Then status returns to its prior state, a ReporterClarified timeline event is written ..." |
| Test Case Title | Reporter clarifies on a PendingReporterInput incident — status returns to its prior state, ReporterClarified timeline event written with full audit detail |
| Preconditions | An incident is in PendingReporterInput status, having transitioned there from a known prior state (e.g. Claimed). |
| Test Steps | 1. Reporter submits clarification on the incident.<br>2. Inspect the response.<br>3. Query the incident's status and timeline events directly. |
| Test Data | Incident: status = PendingReporterInput, prior state = Claimed. |
| Expected Result | Incident status returns to its prior state (Claimed). A `ReporterClarified` timeline event is written with actor = the Reporter, timestamp, before/after status (PendingReporterInput → Claimed), and related entity = the incident. |
| Priority | P0 — new workflow transition plus the APR-11 audit-completeness bar, symmetric to TC-3.6-001 |
| Automation Candidate | Yes |

### TC-3.6-004

| Field | Value |
|---|---|
| Test Case ID | TC-3.6-004 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.6 |
| User Story | As an Approver, I want to request clarification from the Reporter without losing SLA fairness, so that waiting on the Reporter doesn't count against my own response time. |
| Acceptance Criteria Reference | "Given the Reporter clarifies, When clarification is submitted, Then ... Incident.ResumeSla is called with the corrected due-date-shift/stage-recalculation logic (not the original hardcoded-Healthy behavior)." |
| Test Case Title | Reporter clarifies — Incident.ResumeSla correctly shifts the due date forward by the actual paused duration (not a fixed/hardcoded shift) |
| Preconditions | An incident is in PendingReporterInput status, with SLA paused for a known, specific duration (e.g. paused for 6 hours). |
| Test Steps | 1. Reporter submits clarification on the incident after the known pause duration has elapsed.<br>2. Inspect the incident's SLA due date before and after the clarification. |
| Test Data | Incident: SLA paused for a known duration (representative value, e.g. 6 hours). |
| Expected Result | The incident's SLA due date shifts forward by the actual elapsed pause duration — not a fixed/hardcoded amount, and not left unchanged. This confirms the fix to the confirmed prior bug where `ResumeSla` ignored its own timestamp parameters. |
| Priority | P0 — confirmed prior defect (ignored timestamp parameters); a regression here silently corrupts stored SLA due-date data with real downstream escalation consequences in Epic 5 |
| Automation Candidate | Yes |

### TC-3.6-005

| Field | Value |
|---|---|
| Test Case ID | TC-3.6-005 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.6 |
| User Story | As an Approver, I want to request clarification from the Reporter without losing SLA fairness, so that waiting on the Reporter doesn't count against my own response time. |
| Acceptance Criteria Reference | "Given the Reporter clarifies, When clarification is submitted, Then ... Incident.ResumeSla is called with the corrected due-date-shift/stage-recalculation logic (not the original hardcoded-Healthy behavior)." |
| Test Case Title | Reporter clarifies — Incident.ResumeSla correctly recalculates the SLA stage/status based on actual elapsed time, not hardcoded to Healthy |
| Preconditions | An incident is in PendingReporterInput status; the underlying (unpaused) SLA timeline would place the incident at-risk or breached once resumed, given the true elapsed time. |
| Test Steps | 1. Reporter submits clarification on the incident.<br>2. Inspect the incident's recalculated SLA stage/status after resume. |
| Test Data | Incident: SLA state such that, once correctly resumed and recalculated, the true stage is AtRisk or Breached (not Healthy). |
| Expected Result | The recalculated SLA stage/status correctly reflects the incident's true state (e.g. AtRisk or Breached) — not hardcoded to Healthy regardless of actual elapsed time, which was the original confirmed bug. |
| Priority | P0 — same confirmed prior defect, second half; a regression here silently misrepresents SLA breach state, undermining Epic 5's escalation logic which inherits this behavior |
| Automation Candidate | Yes |

### TC-3.6-006

| Field | Value |
|---|---|
| Test Case ID | TC-3.6-006 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.6 |
| User Story | As an Approver, I want to request clarification from the Reporter without losing SLA fairness, so that waiting on the Reporter doesn't count against my own response time. |
| Acceptance Criteria Reference | "And the configurable-policy half (per-factory/category pause rules) remains explicitly out of scope here — Epic 5's job, per the existing cross-epic note." |
| Test Case Title | Request-info pause/resume behavior applies uniformly regardless of factory/category — no per-factory/category policy branching exists in this story |
| Preconditions | Two incidents in different factories/categories, neither with any special pause-policy configuration (none exists yet). |
| Test Steps | 1. Trigger a request-info action on an incident in Factory A.<br>2. Trigger a request-info action on an incident in Factory B (different category).<br>3. Compare the pause/resume behavior applied in each case. |
| Test Data | Incident 1: Factory A, representative category. Incident 2: Factory B, different representative category. |
| Expected Result | The same default pause/resume behavior applies uniformly to both incidents — confirms no per-factory/category policy variability exists in this story's implementation, consistent with that being explicitly Epic 5's scope. |
| Priority | P2 — scope-boundary confirmation, secondary to this story's own delivery |
| Automation Candidate | Yes |

---

## Story 3.7: Reassign (APR-08) — fully greenfield, mandatory-reason validation matching Story 3.5's pattern

**User Story:** As an Approver, I want to reassign misrouted work to the correct role/level/resolver queue with a reason, So that incorrectly routed incidents move to where they can actually be handled.

**Note:** confirmed greenfield — no existing `Reassign` command/handler exists anywhere; this is a fully new command, handler, and endpoint, writing a new audit trail (targeted check performed for this reason).

### TC-3.7-001

| Field | Value |
|---|---|
| Test Case ID | TC-3.7-001 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.7 |
| User Story | As an Approver, I want to reassign misrouted work to the correct role/level/resolver queue with a reason, so that incorrectly routed incidents move to where they can actually be handled. |
| Acceptance Criteria Reference | "Given a claimed incident is routed to the wrong role/level, When the claiming Approver reassigns it with a reason, Then the incident's routing updates ..." |
| Test Case Title | Claiming Approver reassigns a misrouted incident with a reason — the incident's routing updates to the new role/level/resolver queue |
| Preconditions | An incident is claimed by the Approver and is currently routed to an incorrect role/level. |
| Test Steps | 1. Claiming Approver reassigns the incident to the correct role/level/resolver queue, supplying a reason.<br>2. Inspect the incident's routing state directly. |
| Test Data | Original routing: Level 1 Supervisor (incorrect). New routing: Level 2 Safety (correct target). Reason: "Misrouted — this is a safety-category incident, not operations." |
| Expected Result | The incident's routing updates to the new role/level/resolver queue — this directly affects which approvers can subsequently see the incident (per Story 3.1's routing/visibility mechanism), so an incorrect update here is a visibility-scoping defect, not just a labeling error. |
| Priority | P0 — ties directly into Story 3.1's routing-based visibility scoping; an incorrect or failed routing update leaves an incident wrongly visible/invisible at the wrong approval level |
| Automation Candidate | Yes |

### TC-3.7-002

| Field | Value |
|---|---|
| Test Case ID | TC-3.7-002 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.7 |
| User Story | As an Approver, I want to reassign misrouted work to the correct role/level/resolver queue with a reason, so that incorrectly routed incidents move to where they can actually be handled. |
| Acceptance Criteria Reference | "Given a claimed incident is routed to the wrong role/level, When the claiming Approver reassigns it with a reason, Then ... a timeline event records actor/reason/before-after routing state ..." |
| Test Case Title | Reassignment writes a timeline event recording actor, reason, and before-after routing state |
| Preconditions | An incident is claimed by the Approver and is currently routed to an incorrect role/level. |
| Test Steps | 1. Claiming Approver reassigns the incident with a reason.<br>2. Query the incident's timeline events directly. |
| Test Data | Original routing: Level 1 Supervisor. New routing: Level 2 Safety. Reason: "Misrouted — this is a safety-category incident, not operations." |
| Expected Result | A timeline event is written with actor = the reassigning Approver, reason (rationale) = the supplied text, before/after routing state (Level 1 Supervisor → Level 2 Safety), and related entity = the incident. |
| Priority | P0 — the explicit APR-11 audit-completeness bar (actor/reason/before-after/related-entity) embedded directly in this story's own AC text |
| Automation Candidate | Yes |

### TC-3.7-003

| Field | Value |
|---|---|
| Test Case ID | TC-3.7-003 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.7 |
| User Story | As an Approver, I want to reassign misrouted work to the correct role/level/resolver queue with a reason, so that incorrectly routed incidents move to where they can actually be handled. |
| Acceptance Criteria Reference | "Given a claimed incident is routed to the wrong role/level, When the claiming Approver reassigns it with a reason, Then ... the original claim is released so the new target can claim it." |
| Test Case Title | Reassignment releases the original claim so the new target can claim the incident |
| Preconditions | An incident is claimed by the reassigning Approver and is currently routed to an incorrect role/level. |
| Test Steps | 1. Claiming Approver reassigns the incident with a reason.<br>2. Inspect the incident's claim state.<br>3. A different approver at the new target role/level attempts to claim the incident. |
| Test Data | Original routing: Level 1 Supervisor, claimed by Approver A. New routing: Level 2 Safety. Reason: representative valid value. |
| Expected Result | The original claim (by Approver A) is released. A Level 2 Safety approver's subsequent claim attempt succeeds (200), confirming the incident is genuinely claimable by the new target. |
| Priority | P1 — a stuck/unreleased claim is a workflow dead-end (recoverable via intervention), not a security/data-loss failure |
| Automation Candidate | Yes |

### TC-3.7-004

| Field | Value |
|---|---|
| Test Case ID | TC-3.7-004 |
| Epic | Epic 3: Approver Decision Workflow |
| User Story ID | Story 3.7 |
| User Story | As an Approver, I want to reassign misrouted work to the correct role/level/resolver queue with a reason, so that incorrectly routed incidents move to where they can actually be handled. |
| Acceptance Criteria Reference | "Given reassignment is attempted without a reason, When submitted, Then it's rejected with 400 — reason is mandatory, matching the pattern already established by reject (Story 3.5)." |
| Test Case Title | Reassignment attempted without a reason is rejected with 400 |
| Preconditions | An incident is claimed by the Approver and is currently routed to an incorrect role/level. |
| Test Steps | 1. Claiming Approver attempts to reassign the incident, omitting the reason.<br>2. Inspect the response.<br>3. Confirm the incident's routing did not change. |
| Test Data | Reason: omitted/empty. |
| Expected Result | Request is rejected with 400. The incident's routing remains unchanged. |
| Priority | P1 — input-validation correctness matching Story 3.5's established, consistent pattern; the reason requirement is a rationale/documentation gate, not itself a security boundary |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 3.1 | 7 | 2 | 1 | 4 | 0 |
| Story 3.2 | 3 | 3 | 0 | 0 | 0 |
| Story 3.3 | 3 | 1 | 2 | 0 | 0 |
| Story 3.4 | 3 | 2 | 1 | 0 | 0 |
| Story 3.5 | 3 | 2 | 1 | 0 | 0 |
| Story 3.6 | 6 | 4 | 1 | 1 | 0 |
| Story 3.7 | 4 | 2 | 2 | 0 | 0 |
| **Epic 3 Total** | **29** | **16** | **8** | **5** | **0** |

**Priority reasoning, in short:** P0 concentrates in three places: (1) the shared 409-conflict-handling fix, verified fully and independently in each of Stories 3.2/3.4/3.5's own context per instruction — a confirmed defect in error-handling and concurrency-safety; (2) the APR-11 audit-completeness bar (actor/time/before-after/related-entity), embedded directly into the Expected Result of every decision-writing action's core test case across 3.2/3.4/3.5/3.6/3.7, since a missing or incomplete audit record is itself an audit-integrity failure; and (3) Story 3.6's corrected `PauseSla`/`ResumeSla` logic, where a regression back to the original hardcoded-`Healthy`/ignored-timestamp behavior would silently corrupt stored SLA data with real downstream consequences for Epic 5's escalation logic. Story 3.1 is the one story in this epic with genuine P2 usage — its new severity/category/status/claim-state filter parameters are secondary refinements within an already-authorized result set (matching the scheme's own P2 definition), while its new role/level routing logic is P0 since it's the actual visibility-scoping fix closing a confirmed today-gap (any approver currently sees every incident platform-wide). P1 is reserved for validation-guard correctness (missing-reason checks in 3.5/3.7, distinguished from Story 1.2's reason-mandatory reveal gate — there the reason-check itself IS the security boundary; here it's a rationale/documentation requirement layered on top of separately-enforced claim/role authorization) and for workflow-completeness/fairness checks whose failure mode stalls or inconveniences rather than leaks, loses, or corrupts data.

No separate story or test set exists for APR-11 (decision audit) — consistent with epics.md's explicit note that it is not a standalone story. Its acceptance bar is embedded as Expected Result assertions inside the relevant test cases of Stories 3.2, 3.4, 3.5, 3.6, and 3.7 above (TC-3.2-002, TC-3.4-001, TC-3.5-001, TC-3.6-001, TC-3.6-003, TC-3.7-002), each explicitly asserting actor, timestamp, before/after state, rationale (where applicable), and related entity.

All 29 cases are marked Automation Candidate: Yes — Epic 3 has no frontend stories (blocked pending Figma access), and every case, including the concurrency case (TC-3.2-003) and the SLA-recalculation cases (TC-3.6-004/005), is deterministic and API/domain-layer verifiable.
