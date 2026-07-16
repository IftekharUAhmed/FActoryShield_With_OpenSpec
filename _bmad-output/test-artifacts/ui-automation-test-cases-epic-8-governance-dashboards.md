# UI Automation Test Cases (Draft) — Epic 8: Monitoring Governance Dashboards, Analytics & Reporting

**Design-only, pre-frontend.** See `ui-automation-test-cases-summary.md` for methodology, priority-assignment rule, Ready-vs-Pending-confirmation criteria, and the full rollup. No Playwright code or real locators here — no frontend exists yet.

**This epic:** 7 stories reviewed, 4 included (Stories 8.2, 8.4, 8.7 skipped — see summary), 4 cases derived (2 Ready, 2 ⚠️ Pending screen confirmation).

---

### Story 8.1 — Lifecycle audit timeline, Governance consumption (GOV-01) — **⚠️ Pending screen confirmation**

**Figma screen:** no distinct file — possibly a tab inside `GovernanceDashboard.tsx` (gap-analysis: Open question, same reasoning as Epic 1's Story 1.1b).

#### UI-TC-8.1-01: Governance views the full incident timeline, with Story 1.1b's masking rule already applied
- **Priority:** P0
- **Steps:** 1. As Governance, open an incident's timeline (screen TBD).
- **Expected result:** All events display correctly, with the protected reporter's actor masked per Epic 1's Story 1.1b rule and every other actor shown normally.
- **Locator placeholder:** timeline entry rows; TBD.
- **Grounded in:** Story 8.1 AC — governance consumption of the already-fixed timeline endpoint.
- **⚠️ Pending screen confirmation:** same open question as Epic 1's Story 1.1b — this is very likely the *same* screen/tab as that case, not a second one; confirm before building two separate implementations.

---

### Story 8.3 — Dashboard counters, full dimension coverage (GOV-03) — **Ready**

**Figma screen:** `AnalyticsDashboard.tsx`, `GovernanceDashboard.tsx` — Confidence: Name-level only

#### UI-TC-8.3-01: Dashboard shows counters across all seven dimensions
- **Priority:** P1
- **Preconditions:** Incidents exist spanning multiple categories, departments, factories, and owners (in addition to status/severity/SLA-stage, which already work today).
- **Steps:** 1. Open the governance dashboard.
- **Expected result:** Counters are visible broken down by category, department, factory, and owner, alongside the existing status/severity/SLA-stage breakdowns.
- **Locator placeholder:** per-dimension counter widgets; TBD.
- **Grounded in:** Story 8.3 AC — new `ByCategory`/`ByDepartment`/`ByFactory`/`ByOwner` breakdowns added to the existing three.

---

### Story 8.5 — Analytics and reports expansion (GOV-06) — **Ready**

**Figma screen:** `AnalyticsDashboard.tsx` — Confidence: Name-level only

#### UI-TC-8.5-01: A newly-added report type is viewable and exportable following the existing trend-report pattern
- **Priority:** P0
- **Preconditions:** At least one of the twelve newly-added report types (per Story 8.5) has shipped.
- **Steps:** 1. Open the analytics view. 2. Select the new report type. 3. Export it.
- **Expected result:** The report renders on screen and exports (CSV/JSON), following the same `IncludeConfidential`-gates-aggregate-rows-only pattern already proven safe on the existing trend report.
- **Locator placeholder:** report-type selector, report display area, export action; TBD.
- **Grounded in:** Story 8.5 AC — new reports follow the existing pattern; note this story is explicitly not committing to all twelve reports in one pass, so this case should be repeated per report as each ships, not treated as one-and-done.

---

### Story 8.6 — Reporter funnel monitoring (GOV-07) — **⚠️ Pending screen confirmation**

**Figma screen:** no distinct file found — plausibly a tab within `AnalyticsDashboard.tsx` (gap-analysis: Open question, possible gap, third-priority candidate to check).

#### UI-TC-8.6-01: Governance views aggregate-only funnel drop-off by step
- **Priority:** P0
- **Preconditions:** Reporting sessions exist across multiple funnel steps (started/step reached/abandoned/completed).
- **Steps:** 1. As Governance, open the funnel monitoring view (screen TBD).
- **Expected result:** Drop-off is shown as aggregate counts per step — never resolvable back to an individual session, user, or device, consistent with the no-FK-to-identity schema constraint.
- **Locator placeholder:** funnel step/count visualization; TBD.
- **Grounded in:** Story 8.6 AC — Governance views aggregate-only drop-off by step, no individual-session resolution.
- **⚠️ Pending screen confirmation:** third-priority "possible gap" candidate per gap-analysis — confirm this view exists (likely as an `AnalyticsDashboard.tsx` tab) before treating this as more than a placeholder.

---

## Flagged epics.md coverage gap (not a test case)

**Story 8.4 (config-audit coverage verification, GOV-09):** the parent FR (GOV-09) implies Governance can *view* configuration audit history, and `ConfigAuditLog.tsx` exists in the Figma inventory as a plausible screen for it — but Story 8.4's actual authored AC is entirely about verifying backend handler routing (`AuditedConfigWritePipeline` coverage), with no "Governance views the config audit log" scenario written anywhere. This means there is currently no story text to ground a UI test case against, even though a screen for it apparently exists. Worth raising at the next epics.md revision pass — not fabricated into a case here.
