# UI Automation Test Cases (Draft) — Epic 3: Approver Decision Workflow

**Design-only, pre-frontend.** See `ui-automation-test-cases-summary.md` for methodology, priority-assignment rule, Ready-vs-Pending-confirmation criteria, and the full rollup. No Playwright code or real locators here — no frontend exists yet.

**This epic:** 7 stories reviewed, 7 included, 10 cases derived (4 Ready, 6 ⚠️ Pending screen confirmation).

---

### Story 3.1 — Routed review queue with filters (APR-01, APR-02) — **Ready**

**Figma screen:** `ApproverQueue.tsx` — Confidence: Name-level only

#### UI-TC-3.1-01: Approver's queue shows only incidents routed to their level
- **Priority:** P0
- **Preconditions:** Incidents exist at multiple approval levels (e.g., Level 1, Level 2).
- **Steps:** 1. Log in as a Level 1 Approver. 2. Open the queue.
- **Expected result:** Only Level-1-routed incidents appear.
- **Locator placeholder:** queue list/row elements; TBD.
- **Grounded in:** Story 3.1 AC — level-based routing, new logic.

#### UI-TC-3.1-02: Queue filters narrow results by severity/category/status/claim-state
- **Priority:** P0
- **Steps:** 1. Apply a severity filter. 2. Apply a category filter. 3. Apply a claim-state filter.
- **Expected result:** Each filter narrows the visible queue accordingly, server-driven (not just a client-side visual filter over already-fetched data).
- **Locator placeholder:** filter control elements per dimension; TBD.
- **Grounded in:** Story 3.1 AC — server-side filter parameters, new on this query.

---

### Story 3.2 — Claim locking with correct conflict handling (APR-03) — **⚠️ Pending screen confirmation**

**Figma screen:** likely an action/state within `ApproverQueue.tsx`, not a separate screen (gap-analysis: Open question, high-confidence embed).

#### UI-TC-3.2-01: Second approver's claim attempt on an already-claimed incident shows a clear conflict, not an error page
- **Priority:** P0
- **Preconditions:** Two Approver sessions, same incident unclaimed initially.
- **Steps:** 1. Approver A claims the incident. 2. Approver B attempts to claim the same incident.
- **Expected result:** Approver A's claim succeeds and the incident shows as claimed/locked by them. Approver B sees a clear "already claimed" conflict message — not a generic server-error page.
- **Locator placeholder:** claim button, claimed-state indicator, conflict-message element; TBD.
- **Grounded in:** Story 3.2 AC — losing claim attempt returns 409 (not 500), with a `TimelineEvent` recorded.
- **⚠️ Pending screen confirmation:** confirm claim/lock state renders as described within `ApproverQueue.tsx` rather than a separate detail-view state.

---

### Story 3.3 — Detail review with confidentiality-aware layout (APR-04) — **Ready**

**Figma screen:** `IncidentDetail.tsx` (shared) — Confidence: Name-level only

#### UI-TC-3.3-01: Approver detail view shows full context with confidentiality respected
- **Priority:** P0
- **Steps:** 1. Open a confidential incident's detail view as an Approver. 2. Open a non-confidential incident's detail view.
- **Expected result:** Both show reporter-submitted fields, evidence, location, SLA, and prior timeline. The confidential one shows the `isConfidential` indicator and no identity field (per Epic 1's Story 1.1); the non-confidential one shows the same layout with the indicator off.
- **Locator placeholder:** detail-view field container, confidentiality indicator; TBD.
- **Grounded in:** Story 3.3 AC — consumption of Story 1.1's already-established confidentiality contract.

---

### Story 3.4 — Approve and assign resolver (APR-05) — **⚠️ Pending screen confirmation**

**Figma screen:** likely an action/modal within `IncidentDetail.tsx` or `ApproverQueue.tsx` — no dedicated file found (gap-analysis: Open question).

#### UI-TC-3.4-01: Approve with resolver assignment and handoff note updates status atomically
- **Priority:** P0
- **Steps:** 1. As the claiming Approver, open the approve action. 2. Select a Resolver and enter an optional handoff note. 3. Confirm.
- **Expected result:** Status, resolver assignment, and the visible timeline both update together — no intermediate state where one updated and the other didn't.
- **Locator placeholder:** approve-action trigger, resolver-select field, handoff-note field, updated status/timeline display; TBD.
- **Grounded in:** Story 3.4 AC — resolver id + optional note → atomic status/assignment/timeline update.

#### UI-TC-3.4-02: Second approve attempt on an already-approved incident shows a conflict, not a crash
- **Priority:** P0
- **Steps:** 1. Approve the incident once. 2. Attempt to approve it again.
- **Expected result:** The second attempt shows a clear conflict message, not a generic error.
- **Locator placeholder:** conflict-message element on repeat approve attempt; TBD.
- **Grounded in:** Story 3.4 AC — second approve returns 409, not 500.
- **⚠️ Pending screen confirmation:** confirm whether this renders as a modal on `IncidentDetail.tsx` or an inline action on `ApproverQueue.tsx`.

---

### Story 3.5 — Reject with reason (APR-06) — **⚠️ Pending screen confirmation**

**Figma screen:** same as Story 3.4 — no dedicated file found (gap-analysis: Open question).

#### UI-TC-3.5-01: Reject requires a non-empty reason and updates reporter-visible status
- **Priority:** P0
- **Steps:** 1. As the claiming Approver, open the reject action. 2. Attempt to submit with an empty reason. 3. Submit with a valid reason.
- **Expected result:** Step 2 is blocked with a validation message; no rejection occurs. Step 3 succeeds — status becomes `Rejected` and the reason is later visible to the Reporter (Epic 2's Story 2.6).
- **Locator placeholder:** reject-action trigger, reason-field validation message; TBD.
- **Grounded in:** Story 3.5 AC — reason mandatory, status → `Rejected`.

#### UI-TC-3.5-02: Non-claiming approver's reject attempt shows a conflict, not a crash
- **Priority:** P0
- **Steps:** 1. As an approver who has not claimed the incident, attempt to reject it.
- **Expected result:** A clear conflict message appears, not a generic error.
- **Locator placeholder:** conflict-message element; TBD.
- **Grounded in:** Story 3.5 AC — non-claiming reject attempt returns 409, not 500.
- **⚠️ Pending screen confirmation:** same screen ambiguity as Story 3.4.

---

### Story 3.6 — Request more information (APR-07, workflow-transition half) — **⚠️ Pending screen confirmation**

**Figma screen:** `DisputeManagement.tsx` — gap-analysis revised this mapping after checking epics.md's own language (Story 3.6 "opens configured clarification/dispute path"), now the more-likely-correct screen but still flagged as an inference, not confirmed.

#### UI-TC-3.6-01: Requesting info pauses SLA visibly; reporter clarification resumes it
- **Priority:** P0
- **Steps:** 1. As the claiming Approver, request clarification on the incident. 2. Observe status/timeline. 3. As the Reporter, submit clarification. 4. Observe status/timeline again.
- **Expected result:** After step 1, status shows `PendingReporterInput` and the timeline/SLA display indicates the SLA clock is paused. After step 3, status returns to its prior state, the timeline shows the clarification event, and the SLA display reflects the resumed (correctly-shifted) clock.
- **Locator placeholder:** status badge, SLA-pause indicator, clarification submission field (reporter side), timeline entries; TBD.
- **Grounded in:** Story 3.6 AC — `PendingReporterInput` transition + `PauseSla`; `ReporterClarified` transition + corrected `ResumeSla`.
- **⚠️ Pending screen confirmation:** confirm `DisputeManagement.tsx` actually serves both the Approver's request-info action and the Reporter's clarification response as gap-analysis infers — this is presented as the two personas' shared view of one workflow, not yet verified.

---

### Story 3.7 — Reassign (APR-08) — **⚠️ Pending screen confirmation**

**Figma screen:** no distinct file found — moderate-confidence embed in `ApproverQueue.tsx` or `IncidentDetail.tsx` (gap-analysis: Open question, possible gap).

#### UI-TC-3.7-01: Reassign with a reason updates routing and releases the original claim
- **Priority:** P0
- **Steps:** 1. As the claiming Approver on a misrouted incident, open the reassign action. 2. Enter a reason and target role/level/resolver queue. 3. Confirm.
- **Expected result:** The incident's routing visibly updates; the original claim is released (another approver at the new target can now claim it); the reason is recorded and later visible in the timeline.
- **Locator placeholder:** reassign-action trigger, target-selection field, reason field; TBD.
- **Grounded in:** Story 3.7 AC — routing update + timeline record + claim release.

#### UI-TC-3.7-02: Reassignment without a reason is blocked
- **Priority:** P0
- **Steps:** 1. Attempt to reassign without entering a reason.
- **Expected result:** Submission is blocked with a validation message; no routing change occurs.
- **Locator placeholder:** reason-field validation message; TBD.
- **Grounded in:** Story 3.7 AC — reason mandatory, 400 without it.
- **⚠️ Pending screen confirmation:** this is the gap-analysis doc's own second-highest-priority "possible gap" candidate after Story 4.7 — confirm a reassign action/screen exists at all before treating this as more than a placeholder.
