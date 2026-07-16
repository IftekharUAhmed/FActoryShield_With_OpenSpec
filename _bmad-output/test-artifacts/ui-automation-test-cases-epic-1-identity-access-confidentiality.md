# UI Automation Test Cases (Draft) — Epic 1: Identity, Access Control & Confidentiality

**Design-only, pre-frontend.** See `ui-automation-test-cases-summary.md` for methodology, priority-assignment rule, Ready-vs-Pending-confirmation criteria, and the full rollup. No Playwright code or real locators here — no frontend exists yet.

**This epic:** 5 stories reviewed, 5 included, 8 cases derived (4 Ready, 4 ⚠️ Pending screen confirmation).

---

### Story 1.1 — Standard users cannot see protected reporter identity — **Ready**

**Figma screen:** `IncidentDetail.tsx`, `IncidentList.tsx` — Confidence: Name-level only

#### UI-TC-1.1-01: Confidential incident's identity never renders, in list or detail, for any role
- **Priority:** P0
- **Preconditions:** A confidential incident exists. Tester can log in as each of: Reporter, Approver, Resolver, MonitoringGovernance, Administrator.
- **Steps:**
  1. Log in as each role in turn.
  2. Open the incident list view and locate the confidential incident's row.
  3. Open that incident's detail view.
- **Expected result:** Neither the list row nor the detail view renders a reporter name/username/identity field anywhere, for any role — including MonitoringGovernance/Administrator. Both views show a visible confidentiality indicator (e.g., a "Confidential" badge) so the user can tell the incident is protected, without the indicator itself revealing who the reporter is.
- **Locator placeholder:** confidentiality badge element on both list row and detail header; TBD `data-testid`.
- **Grounded in:** Story 1.1 AC — no identity field in `GET /incidents`/`GET /incidents/{reference}` responses for any authenticated caller; `isConfidential` indicator present.

#### UI-TC-1.1-02: Non-confidential incident shows the same field set, confidentiality indicator off
- **Priority:** P0
- **Preconditions:** A non-confidential incident exists.
- **Steps:** 1. Open the incident in list and detail views as any role.
- **Expected result:** Same field layout as the confidential case (no code path renders identity differently by confidentiality flag); the confidentiality indicator reads "not confidential"/is absent/off.
- **Locator placeholder:** same confidentiality badge element, asserting its "off" state.
- **Grounded in:** Story 1.1 AC — DTO shape does not vary by confidentiality flag.

---

### Story 1.1b — Timeline confidentiality leak fix (GOV-01) — **⚠️ Pending screen confirmation**

**Figma screen:** no distinct file spotted; best inference is a timeline tab inside whichever Governance dashboard file turns out to be real (`GovernanceDashboard.tsx` vs. `MonitoringGovernanceDashboard.tsx` — also unresolved, see gap-analysis open question 1). **Do not assume this tab exists as described until the live preview is checked.**

#### UI-TC-1.1b-01: Governance timeline masks the protected reporter's actions, but not other actors'
- **Priority:** P0
- **Preconditions:** A confidential incident exists with an `IncidentCreated` timeline event authored by the reporter, plus at least one other event authored by a non-reporter actor (e.g., an Approver's claim action).
- **Steps:**
  1. Log in as MonitoringGovernance or Administrator.
  2. Open the incident's timeline view (screen TBD pending confirmation).
  3. Locate the `IncidentCreated` entry and any entry authored by a non-reporter actor.
- **Expected result:** The `IncidentCreated` entry's actor is shown masked (blank/placeholder, not the real name) even for Governance/Admin. The non-reporter-authored entry shows its actor normally, unmasked.
- **Locator placeholder:** per-timeline-row actor field; TBD once the actual timeline screen/tab is located.
- **Grounded in:** Story 1.1b AC — `ActorId` masked at query time when it equals the incident's `SubmitterId`, unconditionally including for `GovernanceOrAdmin`; other actors unmasked.
- **⚠️ Pending screen confirmation:** this case assumes a "timeline" screen/tab exists somewhere in the Governance experience. Confirm which dashboard file (and which tab within it) actually renders this before treating the case as implementation-ready. This is almost certainly the *same* screen as Epic 8's Story 8.1 — confirm before building two separate implementations.

---

### Story 1.2 — Authorized reveal of protected identity, audited — **Ready**

**Figma screen:** `IdentityAudit.tsx` — Confidence: Name-level only

#### UI-TC-1.2-01: Authorized reveal with a reason shows the identity
- **Priority:** P0
- **Preconditions:** A confidential incident exists. User holds MonitoringGovernance or Administrator.
- **Steps:**
  1. Open the incident and trigger the identity-reveal action.
  2. Enter a non-empty reason and submit.
- **Expected result:** The reporter's identity (id/username/display name) is now shown on screen. The action is logged (visible later in an audit view, if one exists — see the Epic 8 file's note on the coverage gap around viewing this log).
- **Locator placeholder:** reveal-action trigger, reason input field, revealed-identity display element; all TBD.
- **Grounded in:** Story 1.2 AC — reveal with non-empty reason returns identity + writes one audit row.

#### UI-TC-1.2-02: Reveal blocked without a reason, and blocked entirely for unauthorized roles
- **Priority:** P0
- **Preconditions:** Same incident. Two sessions: (a) MonitoringGovernance/Administrator, (b) Approver/Resolver/Reporter.
- **Steps:**
  1. As (a), trigger reveal and submit with an empty reason field.
  2. As (b), attempt to trigger the reveal action at all.
- **Expected result:** (a) submission is blocked client-side or shows a clear validation error; no identity is shown. (b) the reveal action is either not visible/not offered on screen for this role, or attempting it surfaces a clear permission-denied message — no identity is shown either way.
- **Locator placeholder:** reason-field validation message; reveal-action visibility/disabled state for unauthorized roles.
- **Grounded in:** Story 1.2 AC — empty reason → 400, no reveal; unauthorized role → 403, no reveal.

---

### Story 1.3 — Factory-scoped authorization enforcement — **⚠️ Pending screen confirmation**

**Figma screen:** gap-analysis maps this to `rbac.ts`/`UserRolePermissions.tsx`/`Administration.tsx` ("Name-level only"), but those are admin/config screens — the AC's actual user-facing surface is almost certainly the Approver/Resolver/Incident-detail screens where a factory-scoped user attempts an out-of-scope action, not an admin screen. **Flagged pending confirmation for this reason, deviating from the gap-analysis doc's own confidence label**, since the mapped file doesn't match where the behavior would actually be observed.

#### UI-TC-1.3-01: Out-of-scope incident action is blocked with a clear message, in-scope action proceeds
- **Priority:** P0
- **Preconditions:** A user holds a role grant scoped to Factory A only. Incidents exist in both Factory A and Factory B.
- **Steps:**
  1. Attempt an incident-scoped action (claim/approve/reject/assignment detail, depending on role) on a Factory A incident.
  2. Attempt the same class of action on a Factory B incident.
- **Expected result:** Step 1 proceeds normally. Step 2 is blocked with a clear permission-denied message on screen — not a generic crash/500-style error, and not simply an invisible/absent action with no explanation.
- **Locator placeholder:** permission-denied message/toast element; TBD.
- **Grounded in:** Story 1.3 AC — Factory B request rejected 403 despite role name otherwise passing; Factory A request proceeds.
- **⚠️ Pending screen confirmation:** confirm this rejection actually surfaces as a user-facing message on whichever screen exposes the action (most likely `IncidentDetail.tsx`/`ApproverQueue.tsx`/`ResolverDashboard.tsx`), not the admin screens gap-analysis literally named.

---

### Story 1.3b — Factory-scoped list filtering for Approver and Resolver queues — **⚠️ Pending screen confirmation**

**Figma screen:** same mismatch as Story 1.3 — the actual surface is `ApproverQueue.tsx`/`ResolverDashboard.tsx`, not the admin files gap-analysis's row literally names.

#### UI-TC-1.3b-01: Queue only shows the user's own factory-scoped incidents
- **Priority:** P0
- **Preconditions:** An Approver (or Resolver) has `ScopeFactoryId` set to Factory A. Pending/assigned incidents exist in both Factory A and Factory B.
- **Steps:**
  1. Log in as the factory-scoped Approver/Resolver.
  2. Open their queue/assignment list.
- **Expected result:** Only Factory A incidents appear in the list — Factory B incidents are absent from the rendered list, not present-but-hidden by client-side filtering (i.e., they should never appear in the underlying data driving the view).
- **Locator placeholder:** queue list container / row elements; TBD.
- **Grounded in:** Story 1.3b AC — server-side filtering to granted factory scope(s) on both Approver and Resolver queue endpoints.
- **⚠️ Pending screen confirmation:** confirm `ApproverQueue.tsx`/`ResolverDashboard.tsx` are in fact the queue screens (highly likely by name, but not yet visually confirmed).
