# UI Automation Test Cases (Draft) — Epic 5: SLA Automation & Escalation Engine

**Design-only, pre-frontend.** See `ui-automation-test-cases-summary.md` for methodology, priority-assignment rule, Ready-vs-Pending-confirmation criteria, and the full rollup. No Playwright code or real locators here — no frontend exists yet.

**This epic:** 4 stories reviewed, 4 included, 5 cases derived (4 Ready, 1 ⚠️ Pending screen confirmation).

---

### Story 5.1 — SLA clock engine with policy versioning (GOV-04) — **Ready**

**Figma screen:** `SLAManagement.tsx` — Confidence: Name-level only

#### UI-TC-5.1-01: Governance can view per-stage SLA clock history with the policy version pinned at each stage
- **Priority:** P0
- **Steps:** 1. As Governance, open an incident's SLA clock view.
- **Expected result:** Each stage transition (submitted/claimed/assigned/investigation/CAPA) shows its own clock record and the SLA policy version that was active when it was recorded — not just a single current-state field.
- **Locator placeholder:** per-stage clock history rows, policy-version display; TBD.
- **Grounded in:** Story 5.1 AC — clock record per stage with pinned policy version; historical compliance computed against the pinned version, not a later policy change.

---

### Story 5.2 — Configurable SLA pause/resume policy (APR-07, policy half) — **⚠️ Pending screen confirmation**

**Figma screen:** likely a settings sub-tab within the same `SLAManagement.tsx` screen (gap-analysis: Open question, embedded).

#### UI-TC-5.2-01: Admin configures a factory's SLA-pause policy and it takes effect on the next request-info transition
- **Priority:** P1
- **Steps:** 1. As an admin, configure a factory's SLA-pause rule (e.g., delayed vs. immediate). 2. Trigger a request-info transition (Epic 3's Story 3.6) on an incident in that factory.
- **Expected result:** The pause behaves per the configured policy, visibly different from the default (immediate) behavior used when no policy is configured.
- **Locator placeholder:** policy-configuration form fields (screen TBD); pause-timing indicator on the incident's SLA display.
- **Grounded in:** Story 5.2 AC — configured policy governs pause rule; no policy configured → sensible default (immediate, unchanged from Story 3.6).
- **⚠️ Pending screen confirmation:** confirm whether this is really a tab within `SLAManagement.tsx` or lives elsewhere (e.g., `Administration.tsx`).

---

### Story 5.3 — SLA breach auto-escalation, and hardening manual escalation (APR-09, RES-08) — **Ready**

**Figma screen:** `EscalationManagement.tsx` — Confidence: Name-level only

#### UI-TC-5.3-01: Breached SLA auto-escalates and is distinguishable from a manual escalation
- **Priority:** P0
- **Preconditions:** An incident's SLA reaches `Breached` with no manual escalation yet.
- **Steps:** 1. Wait for/trigger the auto-escalation job. 2. Open the escalation register.
- **Expected result:** A new escalation entry appears, attributed to the system (not a named Resolver), with a reason indicating automatic SLA-breach escalation — visibly distinct from a manually-triggered entry.
- **Locator placeholder:** escalation entry row, actor/attribution field, reason field; TBD.
- **Grounded in:** Story 5.3 AC — auto-escalation records system actor + automatic-escalation reason; does not double-escalate an already-escalated incident.

#### UI-TC-5.3-02: Resolver escalation attempt on an unassigned incident shows a permission error, not a generic failure
- **Priority:** P0
- **Steps:** 1. As a Resolver not assigned to an incident, attempt to escalate it.
- **Expected result:** A clear permission-denied message is shown (this is the corrected 403-not-401 bug — from a UI standpoint, the important observable is that it's a permission message, not a "please log in" style message).
- **Locator placeholder:** permission-denied message element; TBD.
- **Grounded in:** Story 5.3 AC — ownership-mismatch escalation attempt returns 403 (was 401).

---

### Story 5.4 — Escalation management view (GOV-05) — **Ready**

**Figma screen:** `EscalationManagement.tsx` — Confidence: Name-level only

#### UI-TC-5.4-01: Governance views active escalations with rule, level, SLA-remaining, notification history, and acknowledgement state
- **Priority:** P0
- **Steps:** 1. As Governance, open the escalation management view.
- **Expected result:** Each active escalation entry shows its rule/level, remaining SLA, notification history, and current acknowledgement state.
- **Locator placeholder:** escalation entry detail fields; TBD.
- **Grounded in:** Story 5.4 AC — new entity/query surfacing all these fields per entry.

#### UI-TC-5.4-02: Acknowledging an escalation updates the view and the incident's timeline
- **Priority:** P0
- **Steps:** 1. Acknowledge an active escalation. 2. Re-check the escalation view and the incident's timeline.
- **Expected result:** The acknowledgement state updates in the escalation view and a corresponding timeline entry appears on the incident.
- **Locator placeholder:** acknowledge-action trigger, acknowledgement-state display; TBD.
- **Grounded in:** Story 5.4 AC — acknowledgement reflected in the view and the incident's timeline.
