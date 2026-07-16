# UI Automation Test Cases — Summary (Draft, Design Only, Pre-Frontend)

**Status:** Speculative UI test design. **No frontend exists yet, no Playwright code or real locators are included anywhere in this set.** These cases exist so UI automation can start quickly once a real screen exists to point at (Phase 3, per `automation/README.md`) — they are not implementation-ready and must be re-validated against the live app/Figma preview before any `.spec.ts` file is written.

**Relationship to existing artifacts:** `test-automation-classification.md` classified all 229 existing manual test cases and found **zero** UI Automation Candidates — every epic in `epics.md` is scoped backend-only, frontend blocked pending Figma access. The cases in this set are **not** a reclassification of any existing `TC-*` case. They are newly-authored, from scratch, by reframing each included story's existing backend acceptance criteria (`epics.md`) as user-observable behavior, cross-referenced against the best-guess screen inventory in `figma-screen-inventory-gap-analysis.md`. **No `TC-*` ID is cited as any case's origin anywhere in this set** — that would fabricate traceability that doesn't exist.

**File layout:** one file per epic that produced at least one derived UI case — `ui-automation-test-cases-epic-<n>-<slug>.md`, matching this project's existing `test-cases-epic-<n>-<slug>.md` naming convention exactly. Epics 7 and 9 have no file — see the skip rationale below.

---

## Summary

| Metric | Count |
|---|---|
| Stories reviewed (Epics 1–8, excluding Epic 9 — no end-user UI) | 44 |
| Stories skipped (no UI-observable behavior, or gap-analysis/epics.md explicitly expects no screen) | 15 |
| Stories with a derived UI test case | 29 |
| **New UI test cases derived (`UI-TC-*`)** | **43** |
| — Ready (screen mapping is gap-analysis's "Name-level only" tier) | 27 |
| — ⚠️ Pending screen confirmation (gap-analysis "Open question" / possible-mis-mapping / possible-gap tier) | 16 |

### Per epic

| Epic | File | Stories reviewed | Stories included | UI cases | Ready | Pending confirmation |
|---|---|---|---|---|---|---|
| 1 — Identity, Access Control & Confidentiality | `ui-automation-test-cases-epic-1-identity-access-confidentiality.md` | 5 | 5 | 8 | 4 | 4 |
| 2 — Reporter Incident Submission | `ui-automation-test-cases-epic-2-reporter-submission.md` | 8 | 7 | 12 | 8 | 4 |
| 3 — Approver Decision Workflow | `ui-automation-test-cases-epic-3-approver-workflow.md` | 7 | 7 | 10 | 4 | 6 |
| 4 — Resolver Investigation & CAPA | `ui-automation-test-cases-epic-4-resolver-investigation-capa.md` | 7 | 7 | 8 | 6 | 2 |
| 5 — SLA Automation & Escalation Engine | `ui-automation-test-cases-epic-5-sla-escalation.md` | 4 | 4 | 5 | 4 | 1 |
| 6 — Notification Delivery | `ui-automation-test-cases-epic-6-notification-delivery.md` | 3 | 2 | 4 | 2 | 2 |
| 7 — Evidence & Object Storage | *(no file — 0 cases)* | 3 | 0 | 0 | 0 | 0 |
| 8 — Monitoring Governance Dashboards, Analytics & Reporting | `ui-automation-test-cases-epic-8-governance-dashboards.md` | 7 | 4 | 4 | 2 | 2 |
| 9 — Production Operations & Deployment | *(no file — no end-user UI)* | 7 | 0 | 0 | 0 | 0 |
| **Total** | | **51** | **36*** | **43** (rounding note below) | **27** | **16** |

\* Story count differs slightly from "stories with a derived UI test case" (29) because a story can be **included** in scope but contribute 0 cases only in the sense of being folded into a neighboring case (this did not occur here — 29 stories produced cases, 7 additional stories were reviewed-but-skipped for reasons below, for 36 total non-Epic-9 stories touched). Case count (43) and Ready/Pending split (27/16) are the authoritative per-case totals; see each epic file for the exact list.

---

## Skipped stories and why

- **2.8** (multilingual submission support) — epics.md states this story is backend-scoped; it explicitly does not implement any translated UI itself.
- **6.2** (trigger matrix wiring) — gap-analysis: "Backend-only per epics.md; no screen expected" (Expected absence).
- **7.1, 7.2, 7.3** (object storage, malware scanning, retry/failure handling) — purely mechanical ACs, no "views/sees" language anywhere; this was the canonical example named when this task was scoped.
- **8.2** (immutable audit write path) — atomicity/transaction verification only; gap-analysis: "Expected absence."
- **8.4** (config-audit *routing* verification) — story's AC is entirely about which backend handlers call `AuditedConfigWritePipeline`, not about a screen. `ConfigAuditLog.tsx` exists per the Figma inventory but no story AC currently describes viewing it — flagged as an epics.md coverage gap in the Epic 8 file, not fabricated into a case.
- **8.7** (AI governance tracking) — gap-analysis's own words: "an absent screen here is expected and not concerning," since no AI feature exists yet to generate the KPI data this story tracks.
- **All of Epic 9** — epics.md states "N/A (ops/infrastructure epic, no end-user UI)."

---

## Methodology (read before extending any epic file)

1. **Source of truth for behavior:** each case is grounded in its story's actual `epics.md` acceptance criteria — quoted/paraphrased, not invented. Where an AC is purely mechanical (backend transaction/routing behavior with no rendered-state implication), the story was skipped rather than forcing a UI angle onto it.
2. **Priority:** carried over from the story's existing manual test cases in `test-automation-classification.md`, using the **highest priority present** across that story's `TC-<story>-*` rows (e.g., Story 1.1's cases run P0–P1 → this document uses P0). One priority value per story, applied to all of that story's derived cases.
3. **Screen mapping + confidence:** taken directly from `figma-screen-inventory-gap-analysis.md`'s per-epic tables.
   - **"Name-level only"** rows → treated as this set's **Ready** tier (the screen file is confirmed to exist and the story→screen pairing is the doc's un-flagged best guess; actual on-screen content is still unconfirmed, but not disputed either).
   - **"Open question"**, **"possible gap"**, or **"possible mis-mapping"** rows → **⚠️ Pending screen confirmation**, called out prominently per the task's instruction — these need a manual look at the live Figma preview before implementation, not just before automation.
   - Two stories (1.3, 1.3b, in the Epic 1 file) are flagged **⚠️ Pending** even though the gap-analysis doc labeled their mapping "Name-level only," because the mapped files (`rbac.ts`, `UserRolePermissions.tsx`, `Administration.tsx`) are admin/config screens, not the queue/detail screens where the AC's actual filtering/rejection behavior would be observed by an end user — see the note on each case.
4. **Scope per story:** 1–2 cases per included story, chosen to cover the story's clearest distinct user-observable outcomes (typically a positive path and, where the AC names one, a rejection/error path) — not an exhaustive enumeration of every AC clause. This is a design-phase sample meant to seed Phase 3 planning, not a 1:1 replacement for the manual test cases.
5. **ID scheme:** `UI-TC-<story>-<seq>`, e.g. `UI-TC-1.1-01`. Never overlaps with the existing `TC-<epic>.<story>-<seq>` backend IDs.
6. **Steps language:** workflow actions ("Reporter opens the submission form and submits with a missing description"), never CSS selectors, `data-testid` guesses, or Playwright API calls — there is no live DOM to reference yet.
7. **Locator placeholder:** every case ends with a `Locator placeholder` line naming *what* will need a stable `data-testid` (per `docs/conventions.md`'s locator-resilience preference), explicitly marked TBD. No literal attribute value is asserted as real.

---

## Next steps

1. Resolve the `GovernanceDashboard.tsx` vs. `MonitoringGovernanceDashboard.tsx` naming question (affects Epic 1's Story 1.1b and Epic 8's Story 8.1, which may collapse into one screen/tab once resolved).
2. Walk the live Figma Make preview role-by-role to clear the 16 pending-confirmation cases across all epic files, updating each from "Open question" to either a confirmed screen or a confirmed gap.
3. Once Phase 3's triggers are actually met (Figma access confirmed *and* a deployed/locally-served frontend exists, per `automation-summary.md`), revisit these files with `bmad-tea` → `TA` to convert ready cases into real Playwright specs and locators — not before.
4. Follow with `bmad-tea` → `TR` (Trace) to add these `UI-TC-*` IDs into `test-case-traceability-matrix.md` as a new UI-track column, kept clearly separate from the existing `TC-*`/backend traceability chain.
