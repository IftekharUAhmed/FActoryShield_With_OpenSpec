# Figma Utilization Playbook

**Status: playbook only — not executed.** Figma access has not been granted as of this writing. Nothing in this document was produced by actually looking at a Figma file; it is the plan for what to do once access exists, following BMAD's Confidence Gate discipline (`confidence-gate.md`) rather than pre-guessing screens or elements. Do not treat any example below as a real screen name, flow, or element — every concrete-sounding example is explicitly hypothetical, marked as such.

---

## 1. Test case quality improvement

Every one of the 229 manual test cases was written at **workflow-action level** — e.g. TC-1.2-001's Test Steps say "MonitoringGovernance user calls the reveal-identity action for the confidential incident, providing a non-empty reason," not "click the 'Reveal Identity' button on the Incident Detail screen and type into the Reason field." This was deliberate: no UI existed, so inventing button labels or field names would have been fabrication, exactly what `confidence-gate.md` exists to prevent.

**Once Figma access exists, tighten — don't rewrite — every UI-relevant test case:**

1. For each test case whose story has a corresponding Figma screen (see Section 2's cross-check), replace the workflow-action phrase with the concrete UI action, citing the screen name and element as evidence (per the Confidence Gate's Rationale requirement).
   - Example transformation (hypothetical, not a real screen): "Reporter submits an incident with an evidence file of a supported type" → "On the **Incident Submission** screen, Reporter attaches a file via the **Evidence Upload** control and taps **Submit**."
2. **Do not change what the Expected Result asserts.** The AC still governs — tightening steps is about *how the action is performed*, not *what must be true afterward*. If a Figma screen suggests the AC itself is incomplete or wrong, that's a distinct finding to raise with the epics.md story, not something to silently fold into a rewritten Expected Result.
3. Precondition tightening follows the same rule: "An incident is claimed by the Approver requesting information" can become "Approver is on the **Approver Queue** screen with the incident's row expanded," once that screen is confirmed to exist and behave that way — but only as a concrete instantiation of the same precondition, not a new one.
4. Re-run the Test Case Generation phase's own 5-point self-check (cross-epic ownership, FR/NFR coverage, proven-vs-assumed, clean diff reread, severity-appropriate sizing) on every tightened case before considering it final — the same discipline that governed the original authoring applies to revision.

## 2. UI element and user flow identification

1. **Extract a screen/flow inventory directly from the Figma file**: every screen name, every named flow (multi-screen sequence), every reusable component (e.g. a shared "confidential incident badge" component, if one exists).
2. **Cross-check against epics.md's actual user stories** — every one of the 51 stories across 9 epics has an explicit "As a [persona], I want..." statement. Build a two-directional map:
   - **Figma screen → story**: for each screen, find the story it implements. If none exists, **flag it as scope creep** — the screen represents functionality not captured anywhere in the approved epics.md, and needs either a retroactive story or removal from scope before automation work is built against it.
   - **Story → Figma screen**: for each of the 51 stories, find its screen(s). If none exists, **flag it as a coverage gap** — a story with acceptance criteria and manual test cases but no design to implement it, which will block that story's UI test cases from ever being tightened per Section 1, and likely blocks the story's own frontend implementation too.
3. Output this as a table (screen | story ID | direction of mismatch | flag), stored alongside the tightened test cases once produced — this becomes the actual, populated version of the currently-empty `page-object-model-planning.md`.

## 3. Locator planning

1. **Before any implementation locator is written**, establish the strategy — already recorded now in `automation/docs/conventions.md`: prefer stable, purpose-built `data-testid` attributes over CSS classes, DOM structure, or visible text (text/structure churn with copy edits and refactors; `data-testid` doesn't).
2. **Figma alone does not guarantee `data-testid` attributes will exist in the shipped markup.** A design file describes visual structure, not implementation attributes. Before Phase 3 implementation starts:
   - Confirm with the frontend dev team that every interactive element and every state-bearing element (masked-identity badge, error banner, loading spinner, disabled button) that a test case needs to assert against will carry a `data-testid`.
   - Propose a naming convention up front (e.g. `data-testid="incident-detail-reveal-reason-input"`) rather than letting each component author its own ad hoc scheme — this is a request to make *before* implementation, not a retrofit after.
3. Record the *confirmed* convention (once agreed) in `automation/docs/conventions.md`, and only then start populating `locator-inventory-template.md` with real values — never speculatively.

## 4. UI behavior validation

Figma files typically document more than the happy path — empty states, error states, loading states, disabled states, and (for this project specifically) **confidentiality-masked views**. Use these to check the *existing* manual test cases for completeness, not just to write new ones:

1. **Cross-check every Epic 1 confidentiality case against its designed masked state.** TC-1.1-001/002 assert "no submitter/reporter identity field of any kind" at the API level — once Figma shows the actual masked UI (what does the Incident Detail screen show *instead of* the reporter's name — blank, a placeholder like "Protected," an icon?), confirm the existing Expected Result still covers it, or add a UI-specific companion case for the rendered masked state itself (a UI Automation Candidate that doesn't exist in the classification today, since no UI exists yet).
2. **Error and validation states**: every P1 "rejected with 400/403/409" API case (there are many, e.g. the entire Story 1.2 non-authorized-caller set) should have a designed error-state counterpart once Figma exists — check it renders the right message, not just the right status code.
3. **Loading and empty states**: several manual cases already test empty-result behavior at the API level (e.g. TC-4.7-003, TC-5.4-005, TC-8.6-*'s implicit empty aggregate). Figma's empty-state designs should be checked against these for consistency (does the UI distinguish "no data yet" from "you're not authorized to see this," matching the underlying API's actual 200-empty vs. 403 distinction?).
4. **Disabled states**: the non-mutable critical alert story (Epic 6, Story 6.3) is the clearest candidate — TC-6.3-001/002/003 test that a mute attempt has no effect *server-side*; Figma may show the mute toggle as visually disabled for critical categories, which would be a *UI-level* companion assertion, not a replacement for the server-side one.

## 5. Supporting automation development

Everything above feeds directly into `page-object-model-planning.md` (currently provisional, names only) becoming real:

- Section 2's screen inventory supplies the actual page names and their boundaries (one Page Object per screen, per the provisional naming already sketched from workflow-action language).
- Section 3's confirmed locator strategy supplies what each Page Object's methods actually query for.
- Section 4's state inventory supplies what assertions belong on each Page Object versus what stays at the API-Automation-Candidate layer (some assertions, per Section 4 above, get a *UI companion* without losing the existing API-level case — not a replacement).

Once all three are in hand, Phase 3 implementation (see `automation-summary.md`) can begin — not before.
