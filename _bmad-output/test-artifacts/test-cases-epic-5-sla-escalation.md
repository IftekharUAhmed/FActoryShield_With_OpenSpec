# Test Cases: Epic 5 — SLA Automation & Escalation Engine

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 5, Stories 5.1–5.4)
**Priority scheme:** same as Epics 1–4 — P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 5 has no frontend stories (blocked pending Figma access). All cases are backend/API-level, workflow-action language, sourced only from names/fields/behaviors stated verbatim in epics.md.
**Cross-epic notes carried into this epic:**
- Epic 5 inherits, not retrofits, Epic 3's already-corrected `Incident.PauseSla`/`ResumeSla` domain logic (timestamp-driven due-date shift, correct stage recalculation on resume). Story 5.2 below builds a configuration layer on top of that mechanism and deliberately does not re-test the mechanism itself, per instruction.
- Story 1.1b's query-time identity-masking discipline is carried forward defensively into Story 5.4 — the escalation actor is always the Resolver, never the confidential submitter, so no leak vector exists today, but the story's own text flags this as something to re-verify if escalation-on-behalf-of ever ships.

---

## Story 5.1: SLA clock engine with policy versioning (GOV-04) — fully greenfield

**User Story:** As Monitoring Governance, I want SLA clocks tracked per stage with the policy version pinned at measurement time, So that historical SLA compliance can't drift when policy changes later.

**Note:** confirmed greenfield — no `sla_clocks` entity/table exists today; only `Incident.SlaStage`/`SlaDueAtUtc` (single current-state fields, no per-stage history, no policy-version field). This story introduces the entity and write path from scratch.

### TC-5.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-5.1-001 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.1 |
| User Story | As Monitoring Governance, I want SLA clocks tracked per stage with the policy version pinned at measurement time, so that historical SLA compliance can't drift when policy changes later. |
| Acceptance Criteria Reference | "Given an incident moves through submitted/claimed/assigned/investigation/CAPA stages, When each transition occurs, Then a clock record is written per stage with the SLA policy version active at that moment — new entity and write path, nothing like this exists today." |
| Test Case Title | An incident's stage transition writes a new SLA clock record with the policy version active at that moment |
| Preconditions | An incident transitions into a new stage (e.g. Submitted → Claimed). An SLA policy is currently active. |
| Test Steps | 1. Trigger the incident's stage transition.<br>2. Query the SLA clock records for the incident directly. |
| Test Data | Incident: transitioning from Submitted to Claimed. Active SLA policy: representative valid version. |
| Expected Result | A new clock record is written for the new stage, capturing the SLA policy version currently active. |
| Priority | P0 — this is the entity's foundational write path; a missing clock record is a data-loss/audit-integrity gap for the entire SLA compliance history this story exists to build |
| Automation Candidate | Yes |

### TC-5.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-5.1-002 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.1 |
| User Story | As Monitoring Governance, I want SLA clocks tracked per stage with the policy version pinned at measurement time, so that historical SLA compliance can't drift when policy changes later. |
| Acceptance Criteria Reference | "Given an incident moves through submitted/claimed/assigned/investigation/CAPA stages, When each transition occurs, Then a clock record is written per stage ..." |
| Test Case Title | An incident progressing through all named stages (Submitted → Claimed → Assigned → Investigation → CAPA) accumulates a separate clock record per stage, not a single overwritten record |
| Preconditions | An incident progresses fully through Submitted, Claimed, Assigned, Investigation, and CAPA stages. |
| Test Steps | 1. Drive the incident through each of the five named stages in sequence.<br>2. Query all SLA clock records for the incident. |
| Test Data | Incident: progressed through all five named stages in order. |
| Expected Result | Five distinct clock records exist, one per stage — not a single record repeatedly overwritten. This confirms genuine per-stage history, distinct from the old single-current-state `Incident.SlaStage`/`SlaDueAtUtc` fields this story replaces for historical purposes. |
| Priority | P0 — per-stage history is the entire differentiator of this new entity; a regression to a single overwritten record silently defeats the story's purpose |
| Automation Candidate | Yes |

### TC-5.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-5.1-003 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.1 |
| User Story | As Monitoring Governance, I want SLA clocks tracked per stage with the policy version pinned at measurement time, so that historical SLA compliance can't drift when policy changes later. |
| Acceptance Criteria Reference | "Then a clock record is written per stage with the SLA policy version active at that moment — new entity and write path." |
| Test Case Title | Each clock record captures the specific SLA policy version active at the exact moment of its own stage transition |
| Preconditions | Two stage transitions occur for the same incident, with the active SLA policy version changing in between. |
| Test Steps | 1. Trigger the incident's first stage transition while Policy Version 1 is active.<br>2. Change the active SLA policy to Version 2.<br>3. Trigger the incident's second stage transition.<br>4. Inspect both clock records' recorded policy versions. |
| Test Data | Policy Version 1: active during the first transition. Policy Version 2: active during the second transition. |
| Expected Result | The first clock record records Policy Version 1. The second clock record records Policy Version 2 — each record independently pins the version active at its own specific moment, not a single incident-wide value. |
| Priority | P0 — this per-record pinning is the mechanical basis for the policy-drift-prevention guarantee tested next |
| Automation Candidate | Yes |

### TC-5.1-004

| Field | Value |
|---|---|
| Test Case ID | TC-5.1-004 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.1 |
| User Story | As Monitoring Governance, I want SLA clocks tracked per stage with the policy version pinned at measurement time, so that historical SLA compliance can't drift when policy changes later. |
| Acceptance Criteria Reference | "Given SLA policy changes after an incident's clock was already recorded, When historical compliance is queried, Then the original incident's compliance is computed against the policy version pinned at the time, not the new policy." |
| Test Case Title | Historical compliance query for a pre-policy-change incident uses the pinned policy version, not a later-changed policy |
| Preconditions | An incident's SLA clock record was written while Policy Version 1 was active. The active SLA policy has since changed to Policy Version 2. |
| Test Steps | 1. Confirm the incident's clock record was written under Policy Version 1.<br>2. Change the active SLA policy to Version 2.<br>3. Query the incident's historical SLA compliance.<br>4. Inspect which policy version the compliance computation used. |
| Test Data | Incident's clock record: Policy Version 1 pinned. Current active policy: Policy Version 2 (changed after the clock was recorded). |
| Expected Result | The compliance computation uses Policy Version 1 — the version pinned at measurement time — not the newly-active Policy Version 2. This is the story's core purpose: historical SLA compliance does not drift when policy changes later. |
| Priority | P0 — the headline guarantee of this story; a regression here silently rewrites historical compliance outcomes whenever policy changes, undermining every governance/audit decision based on that history |
| Automation Candidate | Yes |

### TC-5.1-005

| Field | Value |
|---|---|
| Test Case ID | TC-5.1-005 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.1 |
| User Story | As Monitoring Governance, I want SLA clocks tracked per stage with the policy version pinned at measurement time, so that historical SLA compliance can't drift when policy changes later. |
| Acceptance Criteria Reference | "Given SLA policy changes after an incident's clock was already recorded, When historical compliance is queried, Then the original incident's compliance is computed against the policy version pinned at the time, not the new policy." (implies a clock recorded after the change correctly uses the new version, not the old one). |
| Test Case Title | Historical compliance query for a post-policy-change incident correctly uses the new policy version, not the earlier one |
| Preconditions | The active SLA policy changes from Version 1 to Version 2. A new incident's SLA clock record is written after that change, while Policy Version 2 is active. |
| Test Steps | 1. Change the active SLA policy to Version 2.<br>2. Trigger a stage transition on a new incident, writing its clock record.<br>3. Query that incident's historical SLA compliance.<br>4. Inspect which policy version the compliance computation used. |
| Test Data | New incident's clock record: written while Policy Version 2 is active (after the change). |
| Expected Result | The compliance computation uses Policy Version 2 — the version genuinely active at that incident's measurement time — confirming the pinning mechanism correctly distinguishes before/after the policy change, rather than universally freezing to whichever version existed first. |
| Priority | P0 — the necessary complement to TC-5.1-004; without this, the pinning mechanism could be over-broad (freezing all incidents to one stale version) rather than correctly per-measurement-time |
| Automation Candidate | Yes |

---

## Story 5.2: Configurable SLA pause/resume policy (APR-07, policy half) — new policy-configuration layer only, not a re-test of Epic 3's mechanism

**User Story:** As a factory administrator, I want to configure when/how SLA pausing triggers for request-info flows, So that pause behavior matches each factory's operational policy instead of one hardcoded rule.

**Note:** builds on, does not re-implement, Story 3.6's already-corrected `PauseSla`/`ResumeSla` mechanism (due-date shift, stage recalculation) — that mechanism-level correctness was already fully verified in Epic 3 (see `test-cases-epic-3-approver-workflow.md`, TC-3.6-004/005) and is not re-tested here. The cases below verify only the new policy-configuration layer: whether/when `PauseSla` gets invoked, driven by per-factory/category rules.

### TC-5.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-5.2-001 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.2 |
| User Story | As a factory administrator, I want to configure when/how SLA pausing triggers for request-info flows, so that pause behavior matches each factory's operational policy instead of one hardcoded rule. |
| Acceptance Criteria Reference | "Given a factory has a configured SLA-pause policy, When an incident enters PendingReporterInput, Then Incident.PauseSla is invoked according to that policy's rule (e.g., immediate vs. delayed), not a single hardcoded behavior." |
| Test Case Title | Factory configured with an "immediate" pause policy invokes Incident.PauseSla immediately upon entering PendingReporterInput |
| Preconditions | Factory has a configured SLA-pause policy set to "immediate." |
| Test Steps | 1. Trigger an incident entering PendingReporterInput status for this factory.<br>2. Inspect whether and when `Incident.PauseSla` was invoked. |
| Test Data | Factory SLA-pause policy: "immediate." |
| Expected Result | `Incident.PauseSla` is invoked immediately, at the moment of the status transition — the policy-configuration layer correctly selects the "immediate" rule. |
| Priority | P1 — new policy-selection logic; verifies the configuration layer routes to the correct rule, not the underlying pause mechanism itself (already covered in Epic 3) |
| Automation Candidate | Yes |

### TC-5.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-5.2-002 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.2 |
| User Story | As a factory administrator, I want to configure when/how SLA pausing triggers for request-info flows, so that pause behavior matches each factory's operational policy instead of one hardcoded rule. |
| Acceptance Criteria Reference | "Given a factory has a configured SLA-pause policy, When an incident enters PendingReporterInput, Then Incident.PauseSla is invoked according to that policy's rule (e.g., immediate vs. delayed), not a single hardcoded behavior." |
| Test Case Title | Factory configured with a "delayed" pause policy invokes Incident.PauseSla only after the configured delay, not immediately |
| Preconditions | Factory has a configured SLA-pause policy set to "delayed" with a specific delay duration. |
| Test Steps | 1. Trigger an incident entering PendingReporterInput status for this factory.<br>2. Confirm `Incident.PauseSla` is NOT invoked immediately.<br>3. Wait for the configured delay to elapse.<br>4. Confirm `Incident.PauseSla` is invoked once the delay has elapsed. |
| Test Data | Factory SLA-pause policy: "delayed," delay = representative valid duration. |
| Expected Result | `Incident.PauseSla` is not invoked at the moment of transition, and is invoked only after the configured delay elapses — confirms the "delayed" rule is genuinely distinct from "immediate," not a no-op fallback to the same behavior. |
| Priority | P1 — new policy-selection logic for the second named rule branch |
| Automation Candidate | Yes |

### TC-5.2-003

| Field | Value |
|---|---|
| Test Case ID | TC-5.2-003 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.2 |
| User Story | As a factory administrator, I want to configure when/how SLA pausing triggers for request-info flows, so that pause behavior matches each factory's operational policy instead of one hardcoded rule. |
| Acceptance Criteria Reference | "Given no policy is configured for a factory, When the same transition occurs, Then a sensible default applies (immediate pause) — the current Story 3.6 behavior, unchanged." |
| Test Case Title | Factory with no configured SLA-pause policy falls back to the sensible default (immediate pause), matching unchanged Story 3.6 behavior |
| Preconditions | Factory has no SLA-pause policy configured. |
| Test Steps | 1. Trigger an incident entering PendingReporterInput status for this factory.<br>2. Inspect whether and when `Incident.PauseSla` was invoked. |
| Test Data | Factory SLA-pause policy: not configured (none exists). |
| Expected Result | `Incident.PauseSla` is invoked immediately — the sensible default, identical to Story 3.6's original unconfigured behavior, remains unchanged for factories with no policy set. |
| Priority | P1 — default-fallback correctness; confirms adding the new policy layer doesn't regress factories that haven't configured anything yet |
| Automation Candidate | Yes |

---

## Story 5.3: SLA breach auto-escalation, and hardening manual escalation (APR-09, RES-08) — two distinct fixes

**User Story:** As Monitoring Governance, I want SLA breaches to trigger automatic escalation, and manual escalation to report the correct authorization status when misused, So that overdue work surfaces without waiting on a human to notice, and API error semantics are trustworthy.

**Note:** this story contains two genuinely distinct fixes, tested separately below, not combined:
1. **Wrong-status-code correction:** `EscalateAssignmentCommandHandler`'s ownership-mismatch check currently throws `UnauthorizedAccessException`, mapped by the middleware to 401 — wrong, since the caller is authenticated, just not authorized for this specific incident (a 403 case). A different bug class than Story 3.2's missing-409 mapping — a wrong-status-code issue, not a missing one.
2. **New auto-escalation job infrastructure:** confirmed via a whole-backend grep for `BackgroundService`/`IHostedService`/Hangfire/Quartz — zero results, no background-job infrastructure exists anywhere today. This is genuinely new infrastructure, reusing the existing, already-correct `EscalateAssignmentCommandHandler` escalation path rather than duplicating its logic, and must be idempotent against already-escalated incidents.

### TC-5.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-5.3-001 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.3 |
| User Story | As Monitoring Governance, I want SLA breaches to trigger automatic escalation, and manual escalation to report the correct authorization status when misused, so that overdue work surfaces without waiting on a human to notice, and API error semantics are trustworthy. |
| Acceptance Criteria Reference | "Given a Resolver who is not assigned to an incident attempts to escalate it, When the request is processed, Then the response is 403, not 401 — corrected bug, currently wrong." |
| Test Case Title | Non-assigned Resolver's escalation attempt returns 403, not 401 |
| Preconditions | An incident is assigned to a different Resolver than the one attempting the escalation. |
| Test Steps | 1. A Resolver not assigned to the incident attempts to escalate it.<br>2. Inspect the response status code. |
| Test Data | Incident: assigned to Resolver A. Escalating caller: Resolver B (not assigned). |
| Expected Result | Response is 403 Forbidden, not 401 Unauthorized — the caller is authenticated but not authorized for this specific incident, which the corrected middleware/handler behavior must now correctly signal. |
| Priority | P0 — wrong-status-code defects are themselves authorization-semantics bugs; a 401 here would incorrectly imply the caller isn't authenticated at all, masking the real (authorization-scoping) nature of the rejection |
| Automation Candidate | Yes |

### TC-5.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-5.3-002 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.3 |
| User Story | As Monitoring Governance, I want SLA breaches to trigger automatic escalation, and manual escalation to report the correct authorization status when misused, so that overdue work surfaces without waiting on a human to notice, and API error semantics are trustworthy. |
| Acceptance Criteria Reference | "Given an incident's SLA reaches Breached with no manual escalation yet, When the auto-escalation job runs, Then it calls the same escalation path EscalateAssignmentCommandHandler already uses ... — new job infrastructure, reusing existing escalation logic rather than duplicating it." |
| Test Case Title | Auto-escalation job on a Breached incident with no prior manual escalation creates an escalation via the same EscalateAssignmentCommandHandler path already used by manual escalation |
| Preconditions | An incident's SLA has reached Breached status. No manual escalation has occurred on it yet. |
| Test Steps | 1. Trigger the auto-escalation job's evaluation run.<br>2. Inspect the resulting escalation record/timeline event.<br>3. Confirm it was produced via the same code path as manual escalation (e.g. identical event shape/fields to a manually-triggered `IncidentEscalated` event), not a separate/duplicate implementation. |
| Test Data | Incident: SlaStage = Breached, no prior escalation. |
| Expected Result | An escalation is created via the same `EscalateAssignmentCommandHandler` path manual escalation already uses — confirms the new job reuses existing, already-audited logic rather than duplicating it with potentially inconsistent behavior. |
| Priority | P0 — new greenfield job infrastructure; reuse-not-duplication is itself a correctness/consistency guarantee, since a parallel implementation could diverge from the already-validated manual path's behavior |
| Automation Candidate | Yes |

### TC-5.3-003

| Field | Value |
|---|---|
| Test Case ID | TC-5.3-003 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.3 |
| User Story | As Monitoring Governance, I want SLA breaches to trigger automatic escalation, and manual escalation to report the correct authorization status when misused, so that overdue work surfaces without waiting on a human to notice, and API error semantics are trustworthy. |
| Acceptance Criteria Reference | "Given an incident's SLA reaches Breached with no manual escalation yet, When the auto-escalation job runs, Then it calls the same escalation path ..., recording the system (not a resolver) as actor ..." |
| Test Case Title | Auto-escalation job's resulting escalation event records the system as actor, not a resolver |
| Preconditions | An incident's SLA has reached Breached status. No manual escalation has occurred on it yet. |
| Test Steps | 1. Trigger the auto-escalation job's evaluation run.<br>2. Inspect the resulting escalation record/timeline event's actor field. |
| Test Data | Incident: SlaStage = Breached, no prior escalation. |
| Expected Result | The escalation event's actor is recorded as the system (not any human resolver id) — correctly attributing this as an automated action, distinct from a manual escalation's actor (which is always the escalating Resolver). |
| Priority | P0 — audit-integrity: misattributing an automated action to a human actor is an audit-trail-accuracy defect |
| Automation Candidate | Yes |

### TC-5.3-004

| Field | Value |
|---|---|
| Test Case ID | TC-5.3-004 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.3 |
| User Story | As Monitoring Governance, I want SLA breaches to trigger automatic escalation, and manual escalation to report the correct authorization status when misused, so that overdue work surfaces without waiting on a human to notice, and API error semantics are trustworthy. |
| Acceptance Criteria Reference | "Given an incident's SLA reaches Breached with no manual escalation yet, When the auto-escalation job runs, Then it calls the same escalation path ..., with a reason indicating automatic SLA-breach escalation ..." |
| Test Case Title | Auto-escalation job's resulting escalation event's reason indicates automatic SLA-breach escalation, distinguishable from a manual escalation reason |
| Preconditions | An incident's SLA has reached Breached status. No manual escalation has occurred on it yet. |
| Test Steps | 1. Trigger the auto-escalation job's evaluation run.<br>2. Inspect the resulting escalation record/timeline event's reason field. |
| Test Data | Incident: SlaStage = Breached, no prior escalation. |
| Expected Result | The escalation event's reason indicates it was an automatic SLA-breach escalation (e.g. references the breach condition), distinguishable from a human-supplied manual escalation reason. |
| Priority | P0 — audit-integrity: the rationale field must correctly and distinguishably record why/how the escalation occurred, so Governance can tell automated from manual escalations in the record |
| Automation Candidate | Yes |

### TC-5.3-005

| Field | Value |
|---|---|
| Test Case ID | TC-5.3-005 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.3 |
| User Story | As Monitoring Governance, I want SLA breaches to trigger automatic escalation, and manual escalation to report the correct authorization status when misused, so that overdue work surfaces without waiting on a human to notice, and API error semantics are trustworthy. |
| Acceptance Criteria Reference | "Given an incident already manually escalated, When the auto-escalation job later evaluates it, Then it does not double-escalate — idempotent against already-escalated state." |
| Test Case Title | Auto-escalation job does not double-escalate an incident that has already been manually escalated |
| Preconditions | An incident's SLA has reached Breached status. It has already been manually escalated once. |
| Test Steps | 1. Confirm exactly one escalation record/event exists for the incident (the manual one).<br>2. Trigger the auto-escalation job's evaluation run against this same incident.<br>3. Re-count the incident's escalation records/events. |
| Test Data | Incident: SlaStage = Breached, one existing manual escalation already recorded. |
| Expected Result | No second escalation is created — exactly one escalation record/event still exists after the job runs. The job is idempotent against already-escalated state. |
| Priority | P0 — explicit idempotency guarantee; a failure here produces duplicate escalation events (audit clutter/data-integrity issue) and would trigger duplicate downstream notifications in Epic 6 |
| Automation Candidate | Yes |

---

## Story 5.4: Escalation management view (GOV-05) — fully new Escalation entity and query, including acknowledgement-state tracking

**User Story:** As Monitoring Governance, I want to see active escalations with rule, level, SLA-remaining, notification history, and acknowledgement state, So that overdue or compliance-sensitive work isn't hidden in the general timeline.

**Note:** confirmed greenfield — no dedicated `escalations` entity exists today; an escalation is currently only a `TimelineEvent` with `EventType = IncidentEscalated`, with no level/rule/acknowledgement tracking. This story needs a proper `Escalation` entity, not just a richer timeline query. **Defensive note carried forward from Story 1.1b:** `EscalateAssignmentCommandHandler`'s actor is always the Resolver, never the confidential submitter, so this view does not inherit GOV-01's identity-leak vector as currently written — verified directly below, since confidentiality-touching surfaces get the full targeted check regardless of tier.

### TC-5.4-001

| Field | Value |
|---|---|
| Test Case ID | TC-5.4-001 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.4 |
| User Story | As Monitoring Governance, I want to see active escalations with rule, level, SLA-remaining, notification history, and acknowledgement state, so that overdue or compliance-sensitive work isn't hidden in the general timeline. |
| Acceptance Criteria Reference | "Given active escalations exist across multiple incidents, When Governance queries the escalation management view, Then each entry shows rule/level, SLA-remaining, notification history, and acknowledgement state — new entity and query, nothing like this exists today." |
| Test Case Title | Escalation management view entry shows rule/level, SLA-remaining, notification history, and acknowledgement state |
| Preconditions | Active escalations exist across multiple incidents, with populated rule/level, SLA-remaining, notification history, and acknowledgement-state data. |
| Test Steps | 1. Governance queries the escalation management view.<br>2. Inspect one entry's fields. |
| Test Data | Escalation: active, with a configured rule/level, computed SLA-remaining value, at least one notification history entry, and a current acknowledgement state. |
| Expected Result | The entry includes rule/level, SLA-remaining, notification history, and acknowledgement state, all populated correctly. |
| Priority | P0 — this is a governance-oversight feature whose explicit purpose is that compliance-sensitive work isn't hidden; missing or incomplete fields here directly undermine that oversight guarantee |
| Automation Candidate | Yes |

### TC-5.4-002

| Field | Value |
|---|---|
| Test Case ID | TC-5.4-002 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.4 |
| User Story | As Monitoring Governance, I want to see active escalations with rule, level, SLA-remaining, notification history, and acknowledgement state, so that overdue or compliance-sensitive work isn't hidden in the general timeline. |
| Acceptance Criteria Reference | "Given Governance acknowledges an escalation, When the acknowledgement is recorded, Then it's reflected in the view and in the incident's timeline." |
| Test Case Title | Governance's acknowledgement of an escalation is reflected in the escalation management view |
| Preconditions | An active, unacknowledged escalation exists. |
| Test Steps | 1. Governance acknowledges the escalation.<br>2. Re-query the escalation management view.<br>3. Inspect the escalation's acknowledgement state. |
| Test Data | Escalation: active, unacknowledged, prior to this action. |
| Expected Result | The escalation's acknowledgement state in the view now reflects the acknowledgement (e.g. acknowledged = true, with acknowledging actor/timestamp). |
| Priority | P0 — this is the acknowledgement-state tracking this story specifically introduces; a failure to reflect it here defeats the feature's purpose |
| Automation Candidate | Yes |

### TC-5.4-003

| Field | Value |
|---|---|
| Test Case ID | TC-5.4-003 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.4 |
| User Story | As Monitoring Governance, I want to see active escalations with rule, level, SLA-remaining, notification history, and acknowledgement state, so that overdue or compliance-sensitive work isn't hidden in the general timeline. |
| Acceptance Criteria Reference | "Given Governance acknowledges an escalation, When the acknowledgement is recorded, Then it's reflected in the view and in the incident's timeline." |
| Test Case Title | Governance's acknowledgement of an escalation is also reflected in the incident's own timeline |
| Preconditions | An active, unacknowledged escalation exists on a specific incident. |
| Test Steps | 1. Governance acknowledges the escalation.<br>2. Query the underlying incident's timeline events directly. |
| Test Data | Escalation: active, unacknowledged, associated with a specific incident. |
| Expected Result | The incident's timeline includes an event reflecting the acknowledgement, in addition to the escalation view being updated — this is a dual-write requirement distinct from TC-5.4-002. |
| Priority | P0 — audit-integrity: the incident's own audit trail must independently capture the acknowledgement, not rely solely on the separate escalation view being correct |
| Automation Candidate | Yes |

### TC-5.4-004

| Field | Value |
|---|---|
| Test Case ID | TC-5.4-004 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.4 |
| User Story | As Monitoring Governance, I want to see active escalations with rule, level, SLA-remaining, notification history, and acknowledgement state, so that overdue or compliance-sensitive work isn't hidden in the general timeline. |
| Acceptance Criteria Reference | "Defensive note carried forward from Story 1.1b ... EscalateAssignmentCommandHandler's actorId is always the Resolver, never the confidential submitter, so this view doesn't inherit GOV-01's leak vector as currently written." |
| Test Case Title | Escalation management view entry for a confidential incident does not expose reporter/submitter identity |
| Preconditions | An active escalation exists on a confidential incident. |
| Test Steps | 1. Governance queries the escalation management view.<br>2. Inspect the entry corresponding to the confidential incident's escalation, including its actor field. |
| Test Data | Incident: confidential = true, with an active escalation. |
| Expected Result | The escalation entry's actor is the escalating Resolver (or "system" for auto-escalations) — never the confidential submitter's identity. No submitter/reporter identity field is present anywhere in the entry. |
| Priority | P0 — confidentiality-touching surface; the "exception with no exceptions" rule applies regardless of tier, and this is the exact GOV-01-class leak vector explicitly flagged as a risk to re-verify in this story's own text |
| Automation Candidate | Yes |

### TC-5.4-005

| Field | Value |
|---|---|
| Test Case ID | TC-5.4-005 |
| Epic | Epic 5: SLA Automation & Escalation Engine |
| User Story ID | Story 5.4 |
| User Story | As Monitoring Governance, I want to see active escalations with rule, level, SLA-remaining, notification history, and acknowledgement state, so that overdue or compliance-sensitive work isn't hidden in the general timeline. |
| Acceptance Criteria Reference | "Given active escalations exist across multiple incidents, When Governance queries the escalation management view, Then each entry shows rule/level, SLA-remaining, notification history, and acknowledgement state ..." (implies the view must also handle the empty case cleanly). |
| Test Case Title | Governance queries the escalation management view when no active escalations exist and receives an empty result without error |
| Preconditions | No active escalations exist anywhere. |
| Test Steps | 1. Governance queries the escalation management view.<br>2. Inspect the response. |
| Test Data | Escalations: none active. |
| Expected Result | The view returns successfully with an empty result — no error. |
| Priority | P2 — minor edge-case validation of an empty state, non-critical |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 5.1 | 5 | 5 | 0 | 0 | 0 |
| Story 5.2 | 3 | 0 | 3 | 0 | 0 |
| Story 5.3 | 5 | 5 | 0 | 0 | 0 |
| Story 5.4 | 5 | 4 | 0 | 1 | 0 |
| **Epic 5 Total** | **18** | **14** | **3** | **1** | **0** |

**Priority reasoning, in short:** this epic skews heavily P0 because nearly every story is either (a) building the audit/compliance-record backbone Governance depends on (Story 5.1's per-stage clock history and policy-version pinning — a regression here silently corrupts historical compliance data), (b) fixing confirmed defects with real authorization-semantics or audit-trail consequences (Story 5.3's 401→403 wrong-status-code bug and the new auto-escalation job's actor/reason/idempotency guarantees), or (c) a governance-facing oversight feature whose explicit purpose is preventing compliance-sensitive work from being hidden (Story 5.4). Story 5.2 is the epic's sole P1-only story — it's new logic (a configuration-selection layer choosing when to invoke an already-proven-correct mechanism), not a confirmed-bug regression or an audit/authorization boundary, so it's scored consistently with how Story 3.6's analogous "PauseSla-call correctness" case was scored in Epic 3, distinct from that story's ResumeSla-correctness cases which were P0 precisely because those *were* confirmed-bug regressions. Story 5.4's one P2 case is the epic's only non-critical edge case, an empty-state check consistent with the pattern used in Epic 4's Story 4.7.

Two things worth flagging explicitly: Story 5.2's cases deliberately do not re-assert the underlying `PauseSla`/`ResumeSla` due-date-shift/stage-recalculation math — that mechanism-level correctness is already fully covered by Epic 3's TC-3.6-004/005 and re-testing it here would be duplicate coverage of the same guarantee, not new evidence. Story 5.3's two fixes (wrong-status-code correction and new auto-escalation job infrastructure) are kept as fully separate test cases (TC-5.3-001 vs. TC-5.3-002 through 005) per instruction, since they are distinct bug classes with independent failure modes, not one combined defect.

All 18 cases are marked Automation Candidate: Yes — Epic 5 has no frontend stories (blocked pending Figma access), and every case, including the policy-version-pinning cases (TC-5.1-004/005) and the auto-escalation job cases (TC-5.3-002 through 005), is deterministic and API/domain-layer verifiable.
