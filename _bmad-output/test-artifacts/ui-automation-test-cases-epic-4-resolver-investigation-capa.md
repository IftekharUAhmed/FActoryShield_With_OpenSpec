# UI Automation Test Cases (Draft) — Epic 4: Resolver Investigation & CAPA

**Design-only, pre-frontend.** See `ui-automation-test-cases-summary.md` for methodology, priority-assignment rule, Ready-vs-Pending-confirmation criteria, and the full rollup. No Playwright code or real locators here — no frontend exists yet.

**This epic:** 7 stories reviewed, 7 included, 8 cases derived (6 Ready, 2 ⚠️ Pending screen confirmation).

---

### Story 4.1 — Assignment queue and incident context (RES-01, RES-02) — **Ready**

**Figma screen:** `ResolverDashboard.tsx` — Confidence: Name-level only

#### UI-TC-4.1-01: Assigned incident appears in the Resolver's queue with full context
- **Priority:** P0
- **Steps:** 1. As the assigned Resolver, open the queue. 2. Open the incident's detail/context view.
- **Expected result:** Severity, status, SLA, location, non-identity reporter context are visible in the queue row; detail view additionally shows the latest investigation snapshot and CAPA rollup.
- **Locator placeholder:** queue row fields, detail context panel; TBD.
- **Grounded in:** Story 4.1 AC — assigned incident shows full context in queue and detail.

#### UI-TC-4.1-02: Incident assigned to a different Resolver does not appear
- **Priority:** P0
- **Steps:** 1. As a Resolver not assigned to a given incident, open the queue.
- **Expected result:** That incident is absent from the queue entirely.
- **Locator placeholder:** queue list; TBD.
- **Grounded in:** Story 4.1 AC — ownership filter, not returned to other resolvers.

---

### Story 4.2 — Investigation notes and findings (RES-03) — **Ready**

**Figma screen:** `InvestigationWorkspace.tsx` — Confidence: Name-level only

#### UI-TC-4.2-01: Investigation notes, findings, and checklist persist across reload
- **Priority:** P0
- **Steps:** 1. As the assigned Resolver, enter notes, findings, risk level, and checklist state. 2. Save. 3. Reload the page.
- **Expected result:** All saved data reappears unchanged after reload.
- **Locator placeholder:** notes/findings/checklist form fields; TBD.
- **Grounded in:** Story 4.2 AC — data persists and returns unchanged on reload.

#### UI-TC-4.2-02: Saving on an incident not assigned to the current Resolver shows a conflict, not a crash
- **Priority:** P0
- **Steps:** 1. As a Resolver not assigned to the incident, attempt to save investigation notes on it.
- **Expected result:** A clear conflict message appears, not a generic error.
- **Locator placeholder:** conflict-message element; TBD.
- **Grounded in:** Story 4.2 AC — rejected 409 via corrected middleware, not 500.

---

### Story 4.3 — Root cause controlled vocabulary (RES-04) — **Ready**

**Figma screen:** `RootCauseAnalysis.tsx` — Confidence: Name-level only

#### UI-TC-4.3-01: Resolution is blocked without a selected root cause where required
- **Priority:** P1
- **Steps:** 1. Attempt to resolve an incident without selecting a root cause, where policy requires one.
- **Expected result:** Resolution is blocked with a clear error naming the missing selection.
- **Locator placeholder:** root-cause selector, blocking-error message; TBD.
- **Grounded in:** Story 4.3 AC — resolution blocked without a valid root-cause selection where required.

#### UI-TC-4.3-02: Selecting a valid root cause from the vocabulary stores and links it
- **Priority:** P1
- **Steps:** 1. Select a valid root cause from the configured vocabulary. 2. Resolve.
- **Expected result:** The selection is shown as stored/linked to the investigation record.
- **Locator placeholder:** root-cause selector, stored-value display; TBD.
- **Grounded in:** Story 4.3 AC — valid selection stored and linked.

---

### Story 4.4 — CAPA lifecycle: progress and verification (RES-05, RES-09) — **Ready**

**Figma screen:** `CorrectiveAction.tsx` — Confidence: Name-level only

#### UI-TC-4.4-01: Resolver updates CAPA progress and completion status
- **Priority:** P0
- **Steps:** 1. Open an open/in-progress CAPA. 2. Update completion percentage and status. 3. Save.
- **Expected result:** The update persists and is reflected on screen.
- **Locator placeholder:** progress-percentage field, status field; TBD.
- **Grounded in:** Story 4.4 AC — progress update, new endpoint/UI surface (currently has no caller anywhere).

#### UI-TC-4.4-02: Verifying a CAPA locks it from further edits
- **Priority:** P0
- **Steps:** 1. Verify a completed CAPA. 2. Attempt to edit it again.
- **Expected result:** After verification, status shows `Verified` with verifier/timestamp. The subsequent edit attempt is blocked with a clear conflict message (not silently allowed, not a crash) — the CAPA's fields should visibly read as locked/read-only.
- **Locator placeholder:** verify-action trigger, verified-state indicator, locked/read-only field state; TBD.
- **Grounded in:** Story 4.4 AC — verified CAPA locks; further update rejected 409 via corrected middleware.

---

### Story 4.5 — Evidence upload, workflow half (RES-06) — **⚠️ Pending screen confirmation**

**Figma screen:** likely embedded in `InvestigationWorkspace.tsx` (gap-analysis: Open question, high-confidence embed).

#### UI-TC-4.5-01: Resolver attaches resolution evidence to an assigned incident
- **Priority:** P0
- **Steps:** 1. Within the investigation workspace, attach a supported, within-limits evidence file.
- **Expected result:** The evidence appears listed against the incident with a "Pending" status (same shared entity as Epic 2's Story 2.3, not a duplicate concept — malware-scan rejection is excluded from this case, it's Epic 7 scope).
- **Locator placeholder:** evidence-attach control within the workspace; TBD.
- **Grounded in:** Story 4.5 AC — supported file → evidence record created and linked, status `Pending`.
- **⚠️ Pending screen confirmation:** confirm the attach control is actually embedded in `InvestigationWorkspace.tsx`.

---

### Story 4.6 — Resolve incident (RES-07) — **⚠️ Pending screen confirmation**

**Figma screen:** likely an action within `InvestigationWorkspace.tsx` (gap-analysis: Open question, high-confidence embed).

#### UI-TC-4.6-01: Resolve succeeds only when configured criteria pass
- **Priority:** P0
- **Preconditions:** All configured resolution criteria are met (e.g., required CAPAs verified, evidence validated).
- **Steps:** 1. Trigger the resolve action.
- **Expected result:** Status becomes `Resolved`, visible immediately, with a timeline entry recording it.
- **Locator placeholder:** resolve-action trigger, resolved-status display; TBD.
- **Grounded in:** Story 4.6 AC — criteria pass → `Resolved` + timeline event.

#### UI-TC-4.6-02: Resolve is blocked with a named unmet criterion
- **Priority:** P0
- **Preconditions:** A required criterion is not met (e.g., an open CAPA still required).
- **Steps:** 1. Attempt to resolve.
- **Expected result:** Resolution is blocked with a clear error naming the specific unmet criterion — not a silent no-op or generic failure.
- **Locator placeholder:** blocking-error message naming the criterion; TBD.
- **Grounded in:** Story 4.6 AC — unmet criterion → rejected with a clear error naming it.
- **⚠️ Pending screen confirmation:** confirm the resolve action's actual location within the workspace.

---

### Story 4.7 — Assigned action tracking (RES-10) — **⚠️ Pending screen confirmation (highest-priority gap in the whole inventory)**

**Figma screen:** no distinct file found anywhere in the manifest. Gap-analysis flags this as the **single strongest candidate for a genuinely missing screen** across the entire inventory — epics.md's own language describes an aggregate cross-incident view that doesn't cleanly fit any existing file (possibly an undiscovered tab within `ResolverDashboard.tsx`).

#### UI-TC-4.7-01: Resolver sees a rollup of all their CAPAs, grouped by status, across every assigned incident
- **Priority:** P1
- **Preconditions:** A Resolver has corrective actions across multiple incidents in various statuses (open/in-progress/completed/overdue/verified).
- **Steps:** 1. Open the action-tracking view (screen not yet located — treat as a placeholder concept for now). 2. Observe the grouping.
- **Expected result:** Actions are grouped/countable by status across *all* the Resolver's assigned incidents at once, not one incident at a time.
- **Locator placeholder:** entire screen/tab is unconfirmed; no locator target can be meaningfully named yet.
- **Grounded in:** Story 4.7 AC — cross-incident aggregate view grouped by status.
- **⚠️ Pending screen confirmation — highest priority to actually check before any further design work here.** This case is closer to a placeholder than a design: confirm whether an "action tracking" surface exists at all (possibly a `ResolverDashboard.tsx` tab) before expanding this into implementation-ready detail.
