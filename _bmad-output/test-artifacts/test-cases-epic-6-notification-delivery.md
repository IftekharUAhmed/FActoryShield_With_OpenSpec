# Test Cases: Epic 6 — Notification Delivery

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 6, Stories 6.1–6.3)
**Priority scheme:** same as Epics 1–5 — P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 6 has no frontend stories (blocked pending Figma access). All cases are backend/API-level, workflow-action language, sourced only from names/fields/behaviors stated verbatim in epics.md.
**Epic-level confirmed-greenfield note:** `NotificationsHub.cs` only manages SignalR group join/leave today; nothing ever pushes a message through it, and no notification entity, email/SMS sender, or delivery-log code exists anywhere. Story 6.1 is the entirely new foundational piece the rest of this epic builds on.

---

## Story 6.1: Notification delivery infrastructure — foundational delivery-log/retry mechanism, with an explicit confidentiality build requirement

**User Story:** As a platform operator, I want a channel-agnostic notification delivery mechanism with a persisted delivery log, So that in-app/email/push/SMS notifications can be sent, retried, and audited consistently.

**Note:** confirmed greenfield — no delivery abstraction, delivery-log entity, or email/SMS sender integration exists anywhere today. The confidentiality constraint is stated in epics.md as an explicit build requirement, not an afterthought: "notification content must never embed protected reporter identity for a confidential incident — the same default-hidden principle Story 1.1 established for API responses applies here." Per instruction, the confidentiality case below is treated as the same class as Epic 1's identity-masking tests (P0), not a formatting detail.

### TC-6.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-6.1-001 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.1 |
| User Story | As a platform operator, I want a channel-agnostic notification delivery mechanism with a persisted delivery log, so that in-app/email/push/SMS notifications can be sent, retried, and audited consistently. |
| Acceptance Criteria Reference | "Given a notification is triggered for any channel (in-app, email, push, SMS), When it's sent, Then a delivery-log record is created with channel, recipient, trigger, status, and retry count — new entity, nothing like this exists today." |
| Test Case Title | A triggered notification creates a delivery-log record with channel, recipient, trigger, status, and retry count |
| Preconditions | A notification-triggering event occurs. |
| Test Steps | 1. Trigger a notification via a representative channel.<br>2. Query the delivery-log record created for it. |
| Test Data | Channel: representative valid value (e.g. in-app). Recipient: representative valid user. Trigger: representative valid event type. |
| Expected Result | A delivery-log record exists with channel, recipient, trigger, status, and retry count all populated correctly. |
| Priority | P0 — this is the foundational audit-trail entity the epic's "audited consistently" guarantee depends on; a missing delivery-log record is itself an audit-integrity gap |
| Automation Candidate | Yes |

### TC-6.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-6.1-002 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.1 |
| User Story | As a platform operator, I want a channel-agnostic notification delivery mechanism with a persisted delivery log, so that in-app/email/push/SMS notifications can be sent, retried, and audited consistently. |
| Acceptance Criteria Reference | "Given a notification is triggered for any channel (in-app, email, push, SMS), When it's sent, Then a delivery-log record is created with channel, recipient, trigger, status, and retry count ..." |
| Test Case Title | Notifications triggered across all four named channels (in-app, email, push, SMS) each independently produce a correctly channel-tagged delivery-log record |
| Preconditions | A notification-triggering event occurs, deliverable across all four named channels. |
| Test Steps | 1. Trigger a notification for the in-app channel; inspect its delivery-log record's channel field.<br>2. Repeat for email.<br>3. Repeat for push.<br>4. Repeat for SMS. |
| Test Data | Channels: in-app, email, push, SMS — each exercised independently. |
| Expected Result | Each of the four channels produces its own delivery-log record, correctly tagged with its own channel value — confirms the channel-agnostic design genuinely covers all four named channels, not just one. |
| Priority | P1 — channel-completeness correctness; a gap in one channel's wiring is a coverage gap, not itself a new leak/loss beyond what TC-6.1-001 already establishes |
| Automation Candidate | Yes |

### TC-6.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-6.1-003 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.1 |
| User Story | As a platform operator, I want a channel-agnostic notification delivery mechanism with a persisted delivery log, so that in-app/email/push/SMS notifications can be sent, retried, and audited consistently. |
| Acceptance Criteria Reference | "Given a delivery attempt fails, When the retry policy runs, Then it retries according to a configured policy and updates the delivery-log status, rather than silently dropping the notification." |
| Test Case Title | A failed delivery attempt is retried per the configured policy, with the delivery-log status updated, rather than being silently dropped |
| Preconditions | A notification delivery attempt fails (e.g. the channel's transport is unavailable). |
| Test Steps | 1. Trigger a notification whose delivery attempt fails.<br>2. Allow the retry policy to run.<br>3. Query the delivery-log record's status and retry count. |
| Test Data | Delivery attempt: simulated failure on first attempt. Retry policy: representative configured policy. |
| Expected Result | The notification is retried according to the configured policy, and the delivery-log status is updated to reflect the failure/retry — the notification is never silently dropped with no trace. |
| Priority | P0 — "rather than silently dropping the notification" is explicitly the failure mode being prevented; a silently-dropped notification with no status update is a data-loss/audit-integrity gap, and could mean a critical alert (see Story 6.3) is lost without anyone knowing |
| Automation Candidate | Yes |

### TC-6.1-004

| Field | Value |
|---|---|
| Test Case ID | TC-6.1-004 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.1 |
| User Story | As a platform operator, I want a channel-agnostic notification delivery mechanism with a persisted delivery log, so that in-app/email/push/SMS notifications can be sent, retried, and audited consistently. |
| Acceptance Criteria Reference | "Given a notification concerns a confidential incident, When its content is composed, Then it includes reference/category/severity but never a reporter identity field — enforced the same way Story 1.1 enforces it on API responses." |
| Test Case Title | Notification content composed for a confidential incident contains no reporter identity field of any kind |
| Preconditions | A confidential incident exists and triggers a notification (e.g. escalation created, SLA breach). |
| Test Steps | 1. Trigger a notification concerning the confidential incident.<br>2. Inspect the composed notification content in full. |
| Test Data | Incident: confidential = true. |
| Expected Result | The composed notification content contains no submitter/reporter identity field of any kind, on any channel. |
| Priority | P0 — same class as Epic 1's identity-masking tests, per explicit instruction; a confidentiality leak here would defeat the default-hidden principle established for API responses, now bypassed via a different surface (notifications) |
| Automation Candidate | Yes |

### TC-6.1-005

| Field | Value |
|---|---|
| Test Case ID | TC-6.1-005 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.1 |
| User Story | As a platform operator, I want a channel-agnostic notification delivery mechanism with a persisted delivery log, so that in-app/email/push/SMS notifications can be sent, retried, and audited consistently. |
| Acceptance Criteria Reference | "Given a notification concerns a confidential incident, When its content is composed, Then it includes reference/category/severity but never a reporter identity field ..." |
| Test Case Title | Notification content composed for a confidential incident still includes reference, category, and severity |
| Preconditions | A confidential incident exists and triggers a notification. |
| Test Steps | 1. Trigger a notification concerning the confidential incident.<br>2. Inspect the composed notification content for reference, category, and severity. |
| Test Data | Incident: confidential = true, with populated reference, category, and severity values. |
| Expected Result | The composed notification content includes the incident's reference, category, and severity — the positive completeness half, distinct from the non-leak assertion in TC-6.1-004. |
| Priority | P1 — a missing permitted field is a usability/completeness defect (the notification is less useful), not a confidentiality leak |
| Automation Candidate | Yes |

---

## Story 6.2: Trigger matrix wiring — existing lifecycle events wired as a deliberate allow-list

**User Story:** As a user of any persona, I want the lifecycle events that already happen (submission, decisions, assignments, SLA changes, escalations) to actually generate notifications, So that I'm proactively told about things relevant to me instead of having to check manually.

**Note:** builds on already-existing lifecycle events from Epics 2–5, not new business logic — every trigger in PRD §14's list already has a corresponding `TimelineEvent`/domain action. This story's job is wiring the trigger matrix (which event → which recipients → which channels) on top of Story 6.1's delivery mechanism, not re-deriving the lifecycle logic itself. The matrix is explicitly a deliberate allow-list, not "notify on everything" — the negative case below is included per instruction.

### TC-6.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-6.2-001 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.2 |
| User Story | As a user of any persona, I want the lifecycle events that already happen (submission, decisions, assignments, SLA changes, escalations) to actually generate notifications, so that I'm proactively told about things relevant to me instead of having to check manually. |
| Acceptance Criteria Reference | "Given an event in PRD §14's trigger matrix occurs (e.g., high/critical incident submitted, SLA breach, escalation created), When it fires, Then the correct recipients (by role/assignment/factory scope) receive a notification via Story 6.1's delivery mechanism." |
| Test Case Title | A high/critical incident-submitted event, present in the trigger matrix, generates a notification to the correctly role/assignment/factory-scoped recipients |
| Preconditions | A high/critical incident submission occurs, matching a trigger-matrix entry. |
| Test Steps | 1. Trigger a high/critical incident submission.<br>2. Inspect which recipients received a notification via Story 6.1's delivery mechanism. |
| Test Data | Incident: severity = High or Critical, in a specific factory. |
| Expected Result | The correctly role/assignment/factory-scoped recipients receive a notification, delivered via Story 6.1's mechanism. |
| Priority | P1 — core routing-correctness workflow check |
| Automation Candidate | Yes |

### TC-6.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-6.2-002 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.2 |
| User Story | As a user of any persona, I want the lifecycle events that already happen (submission, decisions, assignments, SLA changes, escalations) to actually generate notifications, so that I'm proactively told about things relevant to me instead of having to check manually. |
| Acceptance Criteria Reference | "Given an event in PRD §14's trigger matrix occurs (e.g., high/critical incident submitted, SLA breach, escalation created), When it fires, Then the correct recipients (by role/assignment/factory scope) receive a notification via Story 6.1's delivery mechanism." |
| Test Case Title | An SLA-breach event, present in the trigger matrix, generates a notification to the correctly scoped recipients |
| Preconditions | An incident's SLA reaches Breached, matching a trigger-matrix entry. |
| Test Steps | 1. Trigger an SLA breach on an incident.<br>2. Inspect which recipients received a notification. |
| Test Data | Incident: SlaStage = Breached. |
| Expected Result | The correctly role/assignment/factory-scoped recipients receive a notification — confirms the wiring generalizes beyond a single trigger type, not hardcoded to incident-submission only. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-6.2-003

| Field | Value |
|---|---|
| Test Case ID | TC-6.2-003 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.2 |
| User Story | As a user of any persona, I want the lifecycle events that already happen (submission, decisions, assignments, SLA changes, escalations) to actually generate notifications, so that I'm proactively told about things relevant to me instead of having to check manually. |
| Acceptance Criteria Reference | "Given an event in PRD §14's trigger matrix occurs ..., Then the correct recipients (by role/assignment/factory scope) receive a notification ..." (implies a user outside that scope does not). |
| Test Case Title | A trigger-matrix event's notification does not reach a user outside the correct role/assignment/factory scope |
| Preconditions | A trigger-matrix event fires for an incident in Factory A, relevant to a specific role/assignment. |
| Test Steps | 1. Trigger the event.<br>2. Confirm the correctly-scoped recipient(s) receive the notification.<br>3. Confirm a user in Factory B, or holding an unrelated role/assignment, does NOT receive it. |
| Test Data | Incident: Factory A. Out-of-scope user: a user scoped to Factory B, or holding a role/assignment unrelated to this incident. |
| Expected Result | The out-of-scope user receives no notification for this event — confirms recipient routing doesn't over-broadcast beyond the intended, scoped audience. |
| Priority | P0 — recipient over-broadcast is a visibility/scope leak; even though notification content never carries reporter identity (Story 6.1), an over-broad recipient list still leaks incident existence/category/severity to an unauthorized audience, matching the same class of concern as Story 1.3's factory-scope enforcement |
| Automation Candidate | Yes |

### TC-6.2-004

| Field | Value |
|---|---|
| Test Case ID | TC-6.2-004 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.2 |
| User Story | As a user of any persona, I want the lifecycle events that already happen (submission, decisions, assignments, SLA changes, escalations) to actually generate notifications, so that I'm proactively told about things relevant to me instead of having to check manually. |
| Acceptance Criteria Reference | "Given an event not in the trigger matrix occurs, When it fires, Then no notification is generated — the matrix is a deliberate allow-list, not 'notify on everything'." |
| Test Case Title | An event not present in the trigger matrix generates no notification for anyone |
| Preconditions | A lifecycle event occurs that is not listed in the trigger matrix (a domain action/TimelineEvent exists, but has no corresponding trigger-matrix entry). |
| Test Steps | 1. Trigger the non-matrix event.<br>2. Inspect whether any notification/delivery-log record was created as a result. |
| Test Data | Event: a representative lifecycle event type deliberately not included in the trigger matrix. |
| Expected Result | No notification is generated, and no delivery-log record is created as a result of this event — confirms the matrix behaves as a strict allow-list, not a "notify on everything" default. |
| Priority | P0 — explicit negative test case, per instruction; a gap here means unbounded/unintended notification generation, defeating the deliberate allow-list design and creating a scope-creep/noise/trust problem |
| Automation Candidate | Yes |

---

## Story 6.3: Non-mutable critical alerts and digesting (APR-10) — server-side-enforced non-mutability, tested as an attempted bypass

**User Story:** As a user receiving frequent non-critical notifications, I want them digested to reduce noise, while critical SLA/compliance alerts remain impossible to mute, So that important signals don't get lost or silenced.

**Note:** the non-mutability guarantee must be enforced server-side, not merely absent from the frontend — explicitly citing NFR13's "APIs reject unauthorized actions server-side even if frontend hides them" principle. Per instruction, the cases below are written as explicit attempted-bypass test cases (a user actively trying to mute a critical category and the mute failing to take effect), not simply a "digesting works" case.

### TC-6.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-6.3-001 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.3 |
| User Story | As a user receiving frequent non-critical notifications, I want them digested to reduce noise, while critical SLA/compliance alerts remain impossible to mute, so that important signals don't get lost or silenced. |
| Acceptance Criteria Reference | "Given a notification is classified as critical (SLA breach, compliance-relevant escalation), When a user attempts to mute or disable it, Then the mute setting is rejected or has no effect on that category — this must be enforced server-side, not just absent from the frontend." |
| Test Case Title | A user's attempt to mute SLA-breach-classified critical notifications via the API is rejected or has no effect |
| Preconditions | A user is eligible to receive SLA-breach-classified critical notifications. |
| Test Steps | 1. User calls the notification-preferences API attempting to mute/disable the SLA-breach critical category.<br>2. Inspect the API response. |
| Test Data | Notification category: SLA breach (critical). Mute action: attempted disable. |
| Expected Result | The mute-setting request is rejected, or is accepted but recorded as having no effect on this category — server-side, regardless of what the request itself claims to set. |
| Priority | P0 — explicit attempted-bypass test case per instruction; a critical, compliance-relevant alert becoming mutable is a governance-control-bypass risk |
| Automation Candidate | Yes |

### TC-6.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-6.3-002 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.3 |
| User Story | As a user receiving frequent non-critical notifications, I want them digested to reduce noise, while critical SLA/compliance alerts remain impossible to mute, so that important signals don't get lost or silenced. |
| Acceptance Criteria Reference | "Given a notification is classified as critical (SLA breach, compliance-relevant escalation), When a user attempts to mute or disable it, Then the mute setting is rejected or has no effect on that category ..." |
| Test Case Title | A user's attempt to mute compliance-relevant-escalation-classified critical notifications via the API is rejected or has no effect |
| Preconditions | A user is eligible to receive compliance-relevant-escalation-classified critical notifications. |
| Test Steps | 1. User calls the notification-preferences API attempting to mute/disable the compliance-relevant-escalation critical category.<br>2. Inspect the API response. |
| Test Data | Notification category: compliance-relevant escalation (critical). Mute action: attempted disable. |
| Expected Result | The mute-setting request is rejected, or is accepted but recorded as having no effect on this category. |
| Priority | P0 — the second named critical category, tested independently rather than assumed to behave identically to TC-6.3-001 |
| Automation Candidate | Yes |

### TC-6.3-003

| Field | Value |
|---|---|
| Test Case ID | TC-6.3-003 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.3 |
| User Story | As a user receiving frequent non-critical notifications, I want them digested to reduce noise, while critical SLA/compliance alerts remain impossible to mute, so that important signals don't get lost or silenced. |
| Acceptance Criteria Reference | "... the mute setting is rejected or has no effect on that category — this must be enforced server-side, not just absent from the frontend (consistent with NFR13's 'APIs reject unauthorized actions server-side even if frontend hides them' principle applied here to notification preferences)." |
| Test Case Title | After an attempted mute of a critical category, the user still actually receives a subsequent notification in that category — proving the bypass attempt genuinely failed, not just that the mute API call responded a certain way |
| Preconditions | A user has attempted to mute the SLA-breach critical category (per TC-6.3-001), whether the API rejected the request or silently accepted it with no effect. |
| Test Steps | 1. After the attempted mute, trigger a new SLA-breach event relevant to this user.<br>2. Inspect whether the user actually received the resulting notification. |
| Test Data | User: has an attempted (rejected-or-no-effect) mute setting on SLA-breach critical notifications. New SLA-breach event: relevant to this user. |
| Expected Result | The user actually receives the SLA-breach notification despite their attempted mute — this is the true behavioral proof required by "has no effect," not merely that the mute-setting API call itself returned a particular status code. |
| Priority | P0 — this is the actual server-side enforcement proof the NFR13 principle demands; a mute API that "correctly" rejects the setting but whose delivery path still checks a stale/bypassable preference would fail silently without this end-to-end check |
| Automation Candidate | Yes |

### TC-6.3-004

| Field | Value |
|---|---|
| Test Case ID | TC-6.3-004 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.3 |
| User Story | As a user receiving frequent non-critical notifications, I want them digested to reduce noise, while critical SLA/compliance alerts remain impossible to mute, so that important signals don't get lost or silenced. |
| Acceptance Criteria Reference | "Given non-critical notifications accumulate for a user over a configured window, When the digest job runs, Then they're batched into a single digest notification rather than delivered individually." |
| Test Case Title | Accumulated non-critical notifications are batched into a single digest notification when the digest job runs |
| Preconditions | Multiple non-critical notifications have accumulated for a user within the configured digest window. |
| Test Steps | 1. Trigger multiple non-critical notifications for the same user within the digest window.<br>2. Allow the digest job to run.<br>3. Inspect what the user actually received. |
| Test Data | Non-critical notifications: at least 3, all within the configured digest window for the same user. |
| Expected Result | The user receives one batched digest notification containing all accumulated items, rather than each notification delivered individually. |
| Priority | P1 — core workflow/noise-reduction feature; the underlying notifications aren't lost, only batched, so failure here is a usability defect, not a security/data-loss one |
| Automation Candidate | Yes |

### TC-6.3-005

| Field | Value |
|---|---|
| Test Case ID | TC-6.3-005 |
| Epic | Epic 6: Notification Delivery |
| User Story ID | Story 6.3 |
| User Story | As a user receiving frequent non-critical notifications, I want them digested to reduce noise, while critical SLA/compliance alerts remain impossible to mute, so that important signals don't get lost or silenced. |
| Acceptance Criteria Reference | "Given non-critical notifications accumulate for a user over a configured window, When the digest job runs, Then they're batched into a single digest notification rather than delivered individually." (implies critical notifications must NOT be folded into the digest batch). |
| Test Case Title | A critical (SLA-breach or compliance-relevant-escalation) notification is delivered individually and immediately, not held for digest batching |
| Preconditions | A user has non-critical notifications accumulating within the digest window. A critical notification (SLA breach) also occurs for this user during the same window. |
| Test Steps | 1. Trigger accumulating non-critical notifications for the user within the digest window.<br>2. Trigger a critical SLA-breach notification for the same user, within the same window, before the digest job runs.<br>3. Inspect whether the critical notification was delivered immediately/individually, or held until the digest job ran. |
| Test Data | Non-critical notifications: accumulating within the window. Critical notification: SLA breach, occurring mid-window. |
| Expected Result | The critical notification is delivered individually and immediately, not folded into or delayed by the digest batch. |
| Priority | P0 — if a critical alert were silently absorbed into a delayed digest batch, that would functionally mute/delay it despite technically not being "muted," defeating the exact guarantee TC-6.3-001/002/003 establish |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 6.1 | 5 | 3 | 2 | 0 | 0 |
| Story 6.2 | 4 | 2 | 2 | 0 | 0 |
| Story 6.3 | 5 | 4 | 1 | 0 | 0 |
| **Epic 6 Total** | **14** | **9** | **5** | **0** | **0** |

**Priority reasoning, in short:** per explicit instruction, Story 6.1's confidentiality case (TC-6.1-004) is scored P0 as the same class as Epic 1's identity-masking tests, not treated as a formatting nicety — a notification is a genuinely different surface than an API response, and this story's own text frames the constraint as "a build requirement, not an afterthought." Story 6.1's delivery-log creation and the "don't silently drop" retry/status-update guarantee (TC-6.1-001, TC-6.1-003) are P0 for audit-integrity reasons — this is the foundational record everything else in the epic depends on being trustworthy. Story 6.2's positive routing cases are P1 (workflow correctness), but the negative allow-list case (TC-6.2-004, explicitly requested) and the out-of-scope-recipient case (TC-6.2-003) are P0 — an over-broad trigger matrix or an over-broad recipient list both leak incident existence/category/severity data to an audience the design never intended, a visibility-scoping concern in the same family as Story 1.3's factory-scope enforcement. Story 6.3 is the most heavily P0-weighted of the three stories: per instruction, the non-mutability guarantee is tested as a genuine attempted-bypass sequence (attempt the mute, then prove the notification still actually arrives — TC-6.3-003 — not just that the mute API call returned some status code), and the digest/critical-alert interaction (TC-6.3-005) is P0 because silently absorbing a critical alert into a delayed digest batch would functionally achieve the same silencing the non-mutability guarantee exists to prevent, even without technically "muting" anything. Only the digest-batching mechanism itself (TC-6.3-004) and channel-completeness/routing-completeness checks (TC-6.1-002, TC-6.1-005, TC-6.2-001/002) land at P1 — real new work, but without a leak, loss, or bypass consequence of their own.

All 14 cases are marked Automation Candidate: Yes — Epic 6 has no frontend stories (blocked pending Figma access), and every case, including the attempted-bypass sequence in Story 6.3, is deterministic and API-verifiable.
