# Test Cases: Epic 4 — Resolver Investigation & CAPA

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 4, Stories 4.1–4.7)
**Priority scheme:** same as Epics 1–3 — P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 4 has no frontend stories (blocked pending Figma access). All cases are backend/API-level, workflow-action language, sourced only from names/fields/behaviors stated verbatim in epics.md.
**Cross-epic notes carried into this epic:**
- Story 1.3b's factory-scope filtering is already inherited on the Resolver assignment-queue query — deliberate baseline behavior, not re-tested here as if it were new.
- Story 3.2's `ExceptionHandlingMiddleware` fix (`InvalidOperationException → 409`, not 500) is the same shared root cause exercised by Stories 4.2 and 4.4 below — each verifies it independently in its own context, per the pattern established in Epic 3, not as a duplicate fix.
- Story 2.3's evidence entity is shared/extended (not duplicated) by Story 4.5, with the same malware-scan exclusion (Epic 7 scope).

---

## Story 4.1: Assignment queue and incident context (RES-01, RES-02) — regression coverage on already-correct ownership filtering, not new enforcement

**User Story:** As a Resolver, I want to see my assigned incidents with full context (evidence, comments, prior decisions, timeline), So that I can start investigating without hunting for information elsewhere.

**Note:** confirmed directly against `GetAssignmentsQueryHandler`/`GetAssignmentByReferenceQueryHandler` and the `AssignmentSummary`/`AssignmentDetail` DTOs — ownership scoping (`i.ResolverId == request.ResolverId`) is already correct today. This is a distinct, already-solved problem from APR-01's routing gap (Story 3.1) — assignment is inherently 1:1, so no "level" dimension applies here. The cases below verify already-correct behavior; they are regression tests, not new-enforcement tests.

### TC-4.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-4.1-001 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.1 |
| User Story | As a Resolver, I want to see my assigned incidents with full context (evidence, comments, prior decisions, timeline), so that I can start investigating without hunting for information elsewhere. |
| Acceptance Criteria Reference | "Given an incident is assigned to a Resolver, When they query their assignment queue or the incident detail, Then it appears with severity, status, SLA, location, reporter context (non-identity), and — for detail — the latest investigation snapshot and CAPA rollup — already true today, this AC is a regression test." |
| Test Case Title | Resolver's assignment queue shows an assigned incident with severity, status, SLA, location, and non-identity reporter context (regression on already-correct behavior) |
| Preconditions | An incident is assigned to the Resolver. |
| Test Steps | 1. Resolver queries their assignment queue.<br>2. Inspect the assigned incident's entry. |
| Test Data | Incident: assigned to the querying Resolver, with populated severity, status, SLA, and location data. |
| Expected Result | The incident entry includes severity, status, SLA, location, and reporter context with no identity field present — matching already-established, already-working behavior. |
| Priority | P1 — field-completeness regression; the non-identity confidentiality guarantee itself is already covered by Story 1.1's regression sweep, not new work here |
| Automation Candidate | Yes |

### TC-4.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-4.1-002 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.1 |
| User Story | As a Resolver, I want to see my assigned incidents with full context (evidence, comments, prior decisions, timeline), so that I can start investigating without hunting for information elsewhere. |
| Acceptance Criteria Reference | "Given an incident is assigned to a Resolver, When they query their assignment queue or the incident detail, Then it appears with ... — for detail — the latest investigation snapshot and CAPA rollup — already true today, this AC is a regression test." |
| Test Case Title | Resolver's incident detail view includes the latest investigation snapshot and CAPA rollup (regression on already-correct behavior) |
| Preconditions | An incident is assigned to the Resolver, with an existing investigation snapshot and CAPA data. |
| Test Steps | 1. Resolver requests the detail view of their assigned incident.<br>2. Inspect the response for the investigation snapshot and CAPA rollup. |
| Test Data | Incident: assigned to the querying Resolver, with an existing investigation record and at least one corrective action. |
| Expected Result | Detail view includes severity, status, SLA, location, non-identity reporter context, the latest investigation snapshot, and CAPA rollup — matching already-established, already-working behavior. |
| Priority | P1 — detail-view completeness regression, no new enforcement |
| Automation Candidate | Yes |

### TC-4.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-4.1-003 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.1 |
| User Story | As a Resolver, I want to see my assigned incidents with full context (evidence, comments, prior decisions, timeline), so that I can start investigating without hunting for information elsewhere. |
| Acceptance Criteria Reference | "Given an incident assigned to a different Resolver, When this Resolver queries their queue, Then it does not appear — already true today (ownership filter), this AC is a regression test, not new enforcement." |
| Test Case Title | Resolver's assignment queue does not include an incident assigned to a different Resolver (regression on already-correct ownership filtering, not new enforcement) |
| Preconditions | An incident is assigned to a different Resolver (not the querying one). |
| Test Steps | 1. Resolver queries their own assignment queue.<br>2. Inspect the full set of returned incidents. |
| Test Data | Incident: assigned to a different Resolver. Querying caller: a Resolver with no assignment on this incident. |
| Expected Result | The incident assigned to the other Resolver does not appear in this Resolver's queue — confirms the already-correct `ResolverId` ownership filter continues to hold. |
| Priority | P0 — ownership filtering is a genuine visibility/authorization boundary; even as a regression check on already-correct code, a Resolver seeing another Resolver's assigned incident is a real cross-assignment visibility leak |
| Automation Candidate | Yes |

### TC-4.1-004

| Field | Value |
|---|---|
| Test Case ID | TC-4.1-004 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.1 |
| User Story | As a Resolver, I want to see my assigned incidents with full context (evidence, comments, prior decisions, timeline), so that I can start investigating without hunting for information elsewhere. |
| Acceptance Criteria Reference | "Given an incident assigned to a different Resolver, When this Resolver queries their queue, Then it does not appear — already true today (ownership filter), this AC is a regression test, not new enforcement." (extended to the detail-by-reference endpoint, per the note confirming both `GetAssignmentsQueryHandler` and `GetAssignmentByReferenceQueryHandler` were checked directly). |
| Test Case Title | Resolver's incident-detail-by-reference request for an incident assigned to a different Resolver is denied (regression on already-correct ownership filtering, not new enforcement) |
| Preconditions | An incident is assigned to a different Resolver (not the querying one). |
| Test Steps | 1. Resolver requests the detail view (by reference) of the incident assigned to the other Resolver.<br>2. Inspect the response. |
| Test Data | Incident: assigned to a different Resolver. Querying caller: a Resolver with no assignment on this incident. |
| Expected Result | Access is denied / the incident is not returned — confirms the already-correct ownership filter also holds on the detail-by-reference endpoint, not just the list endpoint. |
| Priority | P0 — same ownership-filter visibility boundary as TC-4.1-003, verified independently on the detail endpoint |
| Automation Candidate | Yes |

---

## Story 4.2: Investigation notes and findings (RES-03) — shares Epic 3's global 409 middleware fix, not a separate fix

**User Story:** As a Resolver, I want to record investigation notes, findings, root cause, and checklist state, So that the incident record captures what happened and survives reload.

**Note:** `SaveInvestigation` declares `[ProducesResponseType(409)]` with no try/catch — the same `ExceptionHandlingMiddleware` gap fixed globally in Story 3.2, not a new or separate fix. This story's own 409 test case verifies the same middleware-level fix in its own context, consistent with how Stories 3.4/3.5 each verified it independently.

### TC-4.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-4.2-001 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.2 |
| User Story | As a Resolver, I want to record investigation notes, findings, root cause, and checklist state, so that the incident record captures what happened and survives reload. |
| Acceptance Criteria Reference | "Given a Resolver saves investigation notes, findings, risk level, and checklist state on their assigned incident, When the save completes, Then the data persists and is returned unchanged on reload — draft from PRD RES-03 directly, no existing-code check performed (not an auth/audit/confidentiality story)." |
| Test Case Title | Resolver saves investigation notes, findings, risk level, and checklist state on their assigned incident — data persists unchanged on reload |
| Preconditions | An incident is assigned to the Resolver. |
| Test Steps | 1. Resolver saves investigation notes, findings, risk level, and checklist state on their assigned incident.<br>2. Reload/re-fetch the investigation record.<br>3. Compare the reloaded data to what was saved. |
| Test Data | Investigation notes: "Root cause traced to a loose guard rail bolt." Findings: representative valid value. Risk level: representative valid value. Checklist state: representative valid value (e.g. a set of checked/unchecked items). |
| Expected Result | The saved data persists and is returned unchanged on reload — no field is lost, truncated, or altered. |
| Priority | P0 — a Resolver's investigation work failing to persist is a real, tangible data-loss failure mode |
| Automation Candidate | Yes |

### TC-4.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-4.2-002 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.2 |
| User Story | As a Resolver, I want to record investigation notes, findings, root cause, and checklist state, so that the incident record captures what happened and survives reload. |
| Acceptance Criteria Reference | "Given a Resolver attempts to save investigation notes on an incident not assigned to them, When submitted, Then it is rejected with 409 via the corrected middleware, not 500." |
| Test Case Title | Resolver attempting to save investigation notes on an incident not assigned to them is rejected with 409, not 500 |
| Preconditions | An incident is assigned to a different Resolver (not the one attempting the save). |
| Test Steps | 1. Resolver attempts to save investigation notes on the incident not assigned to them.<br>2. Inspect the response status code. |
| Test Data | Incident: assigned to a different Resolver. Attempting caller: a Resolver with no assignment on this incident. |
| Expected Result | Response is 409 Conflict, not 500 Internal Server Error — confirms the shared `ExceptionHandlingMiddleware` fix from Story 3.2 correctly applies to this action's own conflict path. |
| Priority | P0 — the shared conflict-handling defect, verified independently and fully in this story's own context |
| Automation Candidate | Yes |

---

## Story 4.3: Root cause controlled vocabulary (RES-04) — fully greenfield

**User Story:** As a Resolver, I want to select root cause from a controlled vocabulary before final resolution, So that RCA data stays consistent and analyzable across incidents.

**Note:** confirmed greenfield — this session's Additional Requirements audit already confirmed `root_cause_library`/`root_cause_records` don't exist in the current schema; `Investigation.RootCause` is currently a free-text field. This story introduces the controlled vocabulary from scratch.

### TC-4.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-4.3-001 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.3 |
| User Story | As a Resolver, I want to select root cause from a controlled vocabulary before final resolution, so that RCA data stays consistent and analyzable across incidents. |
| Acceptance Criteria Reference | "Given a configured root-cause vocabulary exists, When a Resolver attempts to resolve an incident without selecting a root cause from it (where policy requires one), Then resolution is blocked with a clear error." |
| Test Case Title | Resolution attempt without selecting a root cause from the configured vocabulary is blocked with a clear error, when policy requires one |
| Preconditions | A configured root-cause vocabulary exists. Policy requires a root-cause selection for resolution. |
| Test Steps | 1. Resolver attempts to resolve the incident without selecting a root cause from the vocabulary.<br>2. Inspect the response. |
| Test Data | Root-cause vocabulary: configured with representative valid entries. Root cause selected: none. Policy: root-cause-required = true. |
| Expected Result | Resolution is blocked with a clear error indicating a root cause must be selected. |
| Priority | P1 — new validation-guard correctness; failure mode is a data-quality/RCA-analyzability gap, not a security/data-loss consequence |
| Automation Candidate | Yes |

### TC-4.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-4.3-002 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.3 |
| User Story | As a Resolver, I want to select root cause from a controlled vocabulary before final resolution, so that RCA data stays consistent and analyzable across incidents. |
| Acceptance Criteria Reference | "Given a valid root cause is selected from the vocabulary, When the Resolver resolves, Then the selection is stored and linked to the investigation record." |
| Test Case Title | A valid root cause selected from the vocabulary is stored and linked to the investigation record upon resolution |
| Preconditions | A configured root-cause vocabulary exists. |
| Test Steps | 1. Resolver selects a valid root cause from the vocabulary and resolves the incident.<br>2. Query the investigation record directly. |
| Test Data | Root cause selected: a representative valid entry from the configured vocabulary. |
| Expected Result | The selected root cause is stored and linked to the investigation record. |
| Priority | P1 — new greenfield persistence correctness |
| Automation Candidate | Yes |

---

## Story 4.4: CAPA lifecycle — progress and verification (RES-05, RES-09) — highest-risk story in this epic: guard already correct, now reachable

**User Story:** As a Resolver, I want to update a corrective action's progress and have verified CAPAs lock from further edits, So that completed remediation work can't be silently altered afterward.

**Note:** `CorrectiveAction.UpdateProgress`/`Verify()` are fully implemented on the entity, including the lock check (`IsLocked => Status == CapaStatus.Verified`; `UpdateProgress` throws `InvalidOperationException` when locked) — but zero callers of either method exist anywhere today. Only CAPA creation has an endpoint (`POST assignments/{reference}/corrective-actions`). The entity-level guard is real and already correct; this story's job — and its risk — is exposing it via new endpoints, not building the guard itself. Every case below is framed accordingly: the underlying logic is trusted, the new surface area (endpoints + the global 409 mapping making that logic reachable) is what's actually under test.

### TC-4.4-001

| Field | Value |
|---|---|
| Test Case ID | TC-4.4-001 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.4 |
| User Story | As a Resolver, I want to update a corrective action's progress and have verified CAPAs lock from further edits, so that completed remediation work can't be silently altered afterward. |
| Acceptance Criteria Reference | "Given an open or in-progress CAPA, When a Resolver updates its completion percentage and status, Then it persists — new endpoint, UpdateProgress has no caller today." |
| Test Case Title | Resolver updates an Open CAPA's completion percentage and status via the new update-progress endpoint — the update persists |
| Preconditions | A corrective action exists with status Open. |
| Test Steps | 1. Resolver calls the new update-progress endpoint for the Open CAPA, supplying a new completion percentage and status.<br>2. Inspect the response.<br>3. Query the corrective action record directly. |
| Test Data | CAPA: status = Open. New completion percentage: 40%. New status: InProgress. |
| Expected Result | The update persists — completion percentage and status reflect the new values on reload. This is a newly-exposed endpoint calling the entity's already-correct `UpdateProgress` method for the first time in production. |
| Priority | P0 — this endpoint is entirely new and previously unreachable; a persistence failure here is direct data loss of remediation-progress tracking |
| Automation Candidate | Yes |

### TC-4.4-002

| Field | Value |
|---|---|
| Test Case ID | TC-4.4-002 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.4 |
| User Story | As a Resolver, I want to update a corrective action's progress and have verified CAPAs lock from further edits, so that completed remediation work can't be silently altered afterward. |
| Acceptance Criteria Reference | "Given an open or in-progress CAPA, When a Resolver updates its completion percentage and status, Then it persists — new endpoint, UpdateProgress has no caller today." |
| Test Case Title | Resolver updates an In-Progress CAPA's completion percentage and status via the new update-progress endpoint — the update persists |
| Preconditions | A corrective action exists with status InProgress. |
| Test Steps | 1. Resolver calls the new update-progress endpoint for the InProgress CAPA, supplying a new completion percentage and status.<br>2. Inspect the response.<br>3. Query the corrective action record directly. |
| Test Data | CAPA: status = InProgress. New completion percentage: 80%. New status: Completed. |
| Expected Result | The update persists — confirms the new endpoint correctly handles both named starting states (Open and InProgress), not just one. |
| Priority | P0 — same new-endpoint data-loss risk as TC-4.4-001, exercised against the second explicitly-named starting state |
| Automation Candidate | Yes |

### TC-4.4-003

| Field | Value |
|---|---|
| Test Case ID | TC-4.4-003 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.4 |
| User Story | As a Resolver, I want to update a corrective action's progress and have verified CAPAs lock from further edits, so that completed remediation work can't be silently altered afterward. |
| Acceptance Criteria Reference | "Given a completed CAPA, When an authorized user verifies it, Then Status becomes Verified, VerifiedById/VerifiedAtUtc are set — new endpoint, Verify() has no caller today." |
| Test Case Title | Authorized user verifies a Completed CAPA via the new verify endpoint — Status becomes Verified with VerifiedById and VerifiedAtUtc set |
| Preconditions | A corrective action exists with status Completed. |
| Test Steps | 1. Authorized user calls the new verify endpoint for the Completed CAPA.<br>2. Inspect the response.<br>3. Query the corrective action record directly. |
| Test Data | CAPA: status = Completed. Verifying caller: representative authorized user. |
| Expected Result | Status becomes Verified. VerifiedById is set to the verifying user's id. VerifiedAtUtc is set to the verification timestamp. This is the entry point into the entity's immutability guarantee (`IsLocked => Status == Verified`) — if these fields aren't set correctly, the lock logic that depends on them cannot function. |
| Priority | P0 — new endpoint; these fields are both the accountability record for verification and the trigger condition for the immutability guard tested next |
| Automation Candidate | Yes |

### TC-4.4-004

| Field | Value |
|---|---|
| Test Case ID | TC-4.4-004 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.4 |
| User Story | As a Resolver, I want to update a corrective action's progress and have verified CAPAs lock from further edits, so that completed remediation work can't be silently altered afterward. |
| Acceptance Criteria Reference | "Given a verified (locked) CAPA, When any further update is attempted, Then it is rejected with 409 via the corrected middleware (Story 3.2) — the entity already throws InvalidOperationException, only the endpoint plus the global 409 mapping are new." |
| Test Case Title | Update-progress attempt on a verified (locked) CAPA is rejected with 409, not 500 |
| Preconditions | A corrective action exists with status Verified (locked). |
| Test Steps | 1. Resolver attempts to call the update-progress endpoint on the verified CAPA.<br>2. Inspect the response status code.<br>3. Confirm the CAPA's stored data is unchanged. |
| Test Data | CAPA: status = Verified. Update attempt: new completion percentage/status, representative values. |
| Expected Result | Response is 409 Conflict, not 500 — the entity's already-correct `InvalidOperationException` is now correctly surfaced through the global middleware mapping. The CAPA's stored data remains unchanged. This is RES-09's core immutability guarantee, now actually reachable end-to-end for the first time. |
| Priority | P0 — this is the entire point of the story; a gap here means completed remediation work can be silently altered, defeating the immutability guarantee |
| Automation Candidate | Yes |

### TC-4.4-005

| Field | Value |
|---|---|
| Test Case ID | TC-4.4-005 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.4 |
| User Story | As a Resolver, I want to update a corrective action's progress and have verified CAPAs lock from further edits, so that completed remediation work can't be silently altered afterward. |
| Acceptance Criteria Reference | "Given a verified (locked) CAPA, When any further update is attempted, Then it is rejected with 409 via the corrected middleware (Story 3.2) ..." |
| Test Case Title | A second verify attempt on an already-verified (locked) CAPA is rejected with 409, not 500 |
| Preconditions | A corrective action exists with status Verified (locked). |
| Test Steps | 1. Authorized user attempts to call the verify endpoint again on the already-verified CAPA.<br>2. Inspect the response status code.<br>3. Confirm VerifiedById/VerifiedAtUtc are unchanged from the original verification. |
| Test Data | CAPA: status = Verified, with existing VerifiedById/VerifiedAtUtc values. |
| Expected Result | Response is 409 Conflict, not 500 — "any further update" includes a redundant re-verification attempt, which must not silently overwrite the original VerifiedById/VerifiedAtUtc. |
| Priority | P0 — same immutability guarantee as TC-4.4-004, exercised against a re-verification attempt rather than a progress update |
| Automation Candidate | Yes |

---

## Story 4.5: Evidence upload — workflow half (RES-06) — shares Story 2.3's evidence entity, excludes malware-scan rejection (Epic 7)

**User Story:** As a Resolver, I want to attach resolution evidence to an incident, So that closure is backed by documented proof.

**Note:** reuses Story 2.3's already-established coupling resolution — same unidirectional split. This story creates/extends the same evidence entity and incident linkage Story 2.3 introduces (not a second, parallel entity), with the same type/size validation. Malware-scan-based "unsafe file" rejection remains entirely Epic 7's job, consistent with Story 2.3's note.

### TC-4.5-001

| Field | Value |
|---|---|
| Test Case ID | TC-4.5-001 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.5 |
| User Story | As a Resolver, I want to attach resolution evidence to an incident, so that closure is backed by documented proof. |
| Acceptance Criteria Reference | "Given a Resolver attaches a supported, within-limits evidence file to an assigned incident, When processed, Then an evidence record is created and linked, status Pending — same entity Story 2.3 introduces, not a duplicate." |
| Test Case Title | Resolver attaches a supported, within-limits evidence file to their assigned incident — evidence record created and linked, status Pending |
| Preconditions | An incident is assigned to the Resolver. |
| Test Steps | 1. Resolver attaches an evidence file of a supported type and within size limits to their assigned incident.<br>2. Inspect the response.<br>3. Query the created evidence record directly. |
| Test Data | Evidence file: representative valid supported type, size within limit. |
| Expected Result | An evidence record is created, linked to the correct incident, with status = Pending. |
| Priority | P0 — a valid, supported file failing to produce an evidence record is silent evidence data loss, same reasoning as Story 2.3's equivalent case |
| Automation Candidate | Yes |

### TC-4.5-002

| Field | Value |
|---|---|
| Test Case ID | TC-4.5-002 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.5 |
| User Story | As a Resolver, I want to attach resolution evidence to an incident, so that closure is backed by documented proof. |
| Acceptance Criteria Reference | "... an evidence record is created and linked, status Pending — same entity Story 2.3 introduces, not a duplicate." |
| Test Case Title | Evidence attached by a Resolver uses the same shared evidence entity Story 2.3 introduces, not a second/parallel entity |
| Preconditions | An incident is assigned to the Resolver. An evidence record already exists from a Reporter-side submission (Story 2.3) on a different incident, for comparison. |
| Test Steps | 1. Resolver attaches an evidence file to their assigned incident.<br>2. Query the resulting evidence record's underlying entity/table.<br>3. Compare against the entity/table used by Story 2.3's Reporter-submitted evidence records. |
| Test Data | Evidence file: representative valid supported type, size within limit. |
| Expected Result | The Resolver-attached evidence record is stored via the identical shared entity/table Story 2.3 uses — no duplicate/parallel evidence entity exists. |
| Priority | P1 — architectural/data-model correctness; a duplicate entity would be a data-model-fragmentation defect, not itself a leak or loss |
| Automation Candidate | Yes |

### TC-4.5-003

| Field | Value |
|---|---|
| Test Case ID | TC-4.5-003 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.5 |
| User Story | As a Resolver, I want to attach resolution evidence to an incident, so that closure is backed by documented proof. |
| Acceptance Criteria Reference | "And this story does not implement malware-scan-based rejection — Epic 7 scope, consistent with Story 2.3's note." |
| Test Case Title | An evidence file of supported type and within size limit attached by a Resolver is accepted regardless of content safety — no malware-scan-based rejection occurs at this story's layer |
| Preconditions | An incident is assigned to the Resolver. |
| Test Steps | 1. Resolver attaches an evidence file that is of a supported type and within size limits to their assigned incident.<br>2. Inspect the response and the created evidence record. |
| Test Data | Evidence file: supported type, size within limit (content/safety is out of scope for this story's checks). |
| Expected Result | The file is accepted and an evidence record is created with status Pending — this story's validation performs no content-safety/malware-scan check, matching Story 2.3's identical scope boundary. |
| Priority | P1 — confirms the deliberate scope boundary is correctly drawn, consistent with Story 2.3's equivalent check |
| Automation Candidate | Yes |

### TC-4.5-004

| Field | Value |
|---|---|
| Test Case ID | TC-4.5-004 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.5 |
| User Story | As a Resolver, I want to attach resolution evidence to an incident, so that closure is backed by documented proof. |
| Acceptance Criteria Reference | "this story creates/extends the evidence entity + incident linkage (shared with Story 2.3, not a second entity) with type/size validation." |
| Test Case Title | Resolver attaching an evidence file of an unsupported type to their assigned incident is rejected, no evidence record created |
| Preconditions | An incident is assigned to the Resolver. |
| Test Steps | 1. Resolver attaches an evidence file of an unsupported/disallowed type to their assigned incident.<br>2. Inspect the response.<br>3. Confirm no evidence record was created. |
| Test Data | Evidence file: unsupported type (e.g. a format outside the allow-list). |
| Expected Result | Request rejected with a clear error naming the type problem. No evidence record is created — same shared type/size validation logic as Story 2.3, applied at the Resolver's integration point. |
| Priority | P1 — input-validation correctness, shared logic already covered in depth by Story 2.3, verified here for the Resolver-specific integration point |
| Automation Candidate | Yes |

---

## Story 4.6: Resolve incident (RES-07) — standard new-feature verification

**User Story:** As a Resolver, I want to resolve an incident only when configured criteria (required CAPA status, evidence validation) actually pass, So that incidents can't close prematurely.

**Note:** drafted directly from the PRD via epics.md, no prior code-level findings — not an authorization/audit/confidentiality story per the tiering rule.

### TC-4.6-001

| Field | Value |
|---|---|
| Test Case ID | TC-4.6-001 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.6 |
| User Story | As a Resolver, I want to resolve an incident only when configured criteria (required CAPA status, evidence validation) actually pass, so that incidents can't close prematurely. |
| Acceptance Criteria Reference | "Given all configured resolution criteria pass (e.g., required CAPAs verified, evidence validated), When a Resolver resolves the incident, Then status becomes Resolved and a timeline event records it." |
| Test Case Title | Resolver resolves an incident when all configured resolution criteria pass — status becomes Resolved, timeline event records it |
| Preconditions | An incident is assigned to the Resolver. All configured resolution criteria pass (required CAPAs are Verified, evidence is validated). |
| Test Steps | 1. Resolver resolves the incident.<br>2. Inspect the response.<br>3. Query the incident's status and timeline events directly. |
| Test Data | Incident: all required CAPAs status = Verified, evidence validated. |
| Expected Result | Incident status becomes Resolved. A timeline event records the resolution (actor, timestamp, related incident). |
| Priority | P0 — the timeline event is an audit-integrity requirement; a resolution without a recorded event is an audit gap |
| Automation Candidate | Yes |

### TC-4.6-002

| Field | Value |
|---|---|
| Test Case ID | TC-4.6-002 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.6 |
| User Story | As a Resolver, I want to resolve an incident only when configured criteria (required CAPA status, evidence validation) actually pass, so that incidents can't close prematurely. |
| Acceptance Criteria Reference | "Given a configured criterion is not met (e.g., an open CAPA still required), When resolution is attempted, Then it is rejected with a clear error naming the unmet criterion, not resolved silently." |
| Test Case Title | Resolution attempt with an open CAPA still required is rejected, naming that unmet criterion, incident not resolved |
| Preconditions | An incident is assigned to the Resolver. At least one required CAPA is still Open (not Verified). |
| Test Steps | 1. Resolver attempts to resolve the incident.<br>2. Inspect the response.<br>3. Confirm the incident's status remains unchanged. |
| Test Data | Incident: at least one required CAPA status = Open. |
| Expected Result | Resolution is rejected with a clear error naming the open-CAPA criterion specifically. The incident's status remains unchanged, not silently marked Resolved. |
| Priority | P0 — this is the core guarantee the story exists for; a silent pass-through here means an incident with unresolved remediation gets wrongly marked closed |
| Automation Candidate | Yes |

### TC-4.6-003

| Field | Value |
|---|---|
| Test Case ID | TC-4.6-003 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.6 |
| User Story | As a Resolver, I want to resolve an incident only when configured criteria (required CAPA status, evidence validation) actually pass, so that incidents can't close prematurely. |
| Acceptance Criteria Reference | "Given a configured criterion is not met (e.g., an open CAPA still required), When resolution is attempted, Then it is rejected with a clear error naming the unmet criterion, not resolved silently." |
| Test Case Title | Resolution attempt with evidence not validated is rejected, naming that unmet criterion, incident not resolved |
| Preconditions | An incident is assigned to the Resolver. All required CAPAs are Verified, but required evidence has not been validated. |
| Test Steps | 1. Resolver attempts to resolve the incident.<br>2. Inspect the response.<br>3. Confirm the incident's status remains unchanged. |
| Test Data | Incident: all required CAPAs Verified, evidence not validated. |
| Expected Result | Resolution is rejected with a clear error naming the evidence-validation criterion specifically. The incident's status remains unchanged. Confirms the criteria check isn't narrowly hardcoded to CAPA status alone. |
| Priority | P0 — same premature-closure-prevention guarantee, exercised against a different named criterion type |
| Automation Candidate | Yes |

---

## Story 4.7: Assigned action tracking (RES-10) — standard new-feature verification

**User Story:** As a Resolver, I want to monitor all my open, in-progress, completed, overdue, and verified corrective actions in one view, So that nothing falls through the cracks.

**Note:** drafted directly from the PRD via epics.md, no prior code-level findings — pure read/aggregation query, not an authorization/audit/confidentiality story. NFR6's offline/draft-survival half is explicitly a client-side, frontend-blocked concern, not a backend deliverable in this epic — not tested here.

### TC-4.7-001

| Field | Value |
|---|---|
| Test Case ID | TC-4.7-001 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.7 |
| User Story | As a Resolver, I want to monitor all my open, in-progress, completed, overdue, and verified corrective actions in one view, so that nothing falls through the cracks. |
| Acceptance Criteria Reference | "Given a Resolver has corrective actions across multiple incidents in various statuses, When they query their action-tracking view, Then actions are grouped/countable by status (open/in-progress/completed/overdue/verified) across all their assigned incidents, not just one at a time." |
| Test Case Title | Resolver's action-tracking view groups corrective actions by status (open/in-progress/completed/overdue/verified) |
| Preconditions | Resolver has corrective actions in each of the five named statuses (open, in-progress, completed, overdue, verified), across multiple assigned incidents. |
| Test Steps | 1. Resolver queries their action-tracking view.<br>2. Inspect the grouping/counts by status. |
| Test Data | Corrective actions: at least one in each of Open, InProgress, Completed, Overdue, Verified, spread across at least two different assigned incidents. |
| Expected Result | The view groups/counts corrective actions correctly by each of the five named statuses. |
| Priority | P1 — pure read/aggregation correctness, no security/data-loss stake |
| Automation Candidate | Yes |

### TC-4.7-002

| Field | Value |
|---|---|
| Test Case ID | TC-4.7-002 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.7 |
| User Story | As a Resolver, I want to monitor all my open, in-progress, completed, overdue, and verified corrective actions in one view, so that nothing falls through the cracks. |
| Acceptance Criteria Reference | "Given a Resolver has corrective actions across multiple incidents in various statuses, When they query their action-tracking view, Then actions are grouped/countable by status ... across all their assigned incidents, not just one at a time." |
| Test Case Title | Resolver's action-tracking view aggregates corrective actions across all assigned incidents, not scoped to just one |
| Preconditions | Resolver has corrective actions on at least three different assigned incidents. |
| Test Steps | 1. Resolver queries their action-tracking view.<br>2. Confirm actions from all three incidents are present in the combined view, not just one. |
| Test Data | Corrective actions: distributed across three different incidents, all assigned to the same Resolver. |
| Expected Result | The view includes corrective actions from all three incidents in one combined result — confirms the explicit "not just one at a time" cross-incident aggregation requirement. |
| Priority | P1 — the specific cross-incident aggregation guarantee named in the AC |
| Automation Candidate | Yes |

### TC-4.7-003

| Field | Value |
|---|---|
| Test Case ID | TC-4.7-003 |
| Epic | Epic 4: Resolver Investigation & CAPA |
| User Story ID | Story 4.7 |
| User Story | As a Resolver, I want to monitor all my open, in-progress, completed, overdue, and verified corrective actions in one view, so that nothing falls through the cracks. |
| Acceptance Criteria Reference | "Given a Resolver has corrective actions across multiple incidents in various statuses, When they query their action-tracking view, Then actions are grouped/countable by status ..." (implies the view must also handle the empty case cleanly). |
| Test Case Title | Resolver with zero corrective actions queries their action-tracking view and receives an empty/zero-count result without error |
| Preconditions | Resolver has no corrective actions on any assigned incident. |
| Test Steps | 1. Resolver queries their action-tracking view.<br>2. Inspect the response. |
| Test Data | Corrective actions: none exist for this Resolver. |
| Expected Result | The view returns successfully with zero/empty counts per status — no error. |
| Priority | P2 — minor edge-case validation of an empty state, non-critical |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 4.1 | 4 | 2 | 2 | 0 | 0 |
| Story 4.2 | 2 | 2 | 0 | 0 | 0 |
| Story 4.3 | 2 | 0 | 2 | 0 | 0 |
| Story 4.4 | 5 | 5 | 0 | 0 | 0 |
| Story 4.5 | 4 | 1 | 3 | 0 | 0 |
| Story 4.6 | 3 | 3 | 0 | 0 | 0 |
| Story 4.7 | 3 | 0 | 2 | 1 | 0 |
| **Epic 4 Total** | **23** | **13** | **9** | **1** | **0** |

**Priority reasoning, in short:** Story 4.4 is entirely P0, matching its framing as the highest-risk story in this epic — the entity-level lock/guard logic is trusted (already correct), but every case here exercises a brand-new, previously-unreachable endpoint surface (`UpdateProgress`/`Verify`, both with zero callers today) plus the same global 409 mapping fixed in Story 3.2; a defect at this newly-exposed surface directly threatens RES-09's core immutability guarantee. Story 4.1's ownership-filtering cases are P0 despite being explicitly regression-only ("not new enforcement") — the reasoning is impact-based, not code-age-based: a cross-Resolver visibility leak is a real authorization boundary regardless of whether the underlying code is new or already correct, consistent with how Story 1.1's and Story 3.1's equivalent regression checks were also scored P0. Story 4.2's shared-409 case (4.2-002) and Story 4.6's premature-closure-prevention cases are P0 for the same reasons established in Epic 3 (shared conflict-handling defect) and Epic 4 itself (incidents closing prematurely is a data/process-integrity failure the story exists to prevent). Story 4.3 (greenfield vocabulary) and most of Story 4.5 (shared evidence entity, already heavily covered by Story 2.3) land at P1 — new work, but validation/data-model correctness without a security or data-loss consequence of their own. Story 4.7 is the epic's only P2 usage, an empty-state edge case on a pure read/aggregation feature.

All 23 cases are marked Automation Candidate: Yes — Epic 4 has no frontend stories (blocked pending Figma access), and every case, including the newly-exposed CAPA lock/verify paths in Story 4.4, is deterministic and API-verifiable.
