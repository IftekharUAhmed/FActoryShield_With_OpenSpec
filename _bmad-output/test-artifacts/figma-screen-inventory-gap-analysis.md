# Figma Screen Inventory & Gap Analysis — Factory Shield (Figma Make)

**Source:** Figma Make file `Factory-Shield` (`figma.com/make/WwmkShnZZjMRc81oNJBTPi`), read via Figma MCP `get_design_context` on 2026-07-16 — full file manifest (~90 source files) returned successfully.

**Cross-checked against:** `_bmad-output/planning-artifacts/epics.md` (9 epics, 51 stories) and the existing `test-case-traceability-matrix.md`.

## ⚠️ Method & Confidence — read before using this document

This inventory is built **only from Figma component/file names and folder structure** — the MCP tool available in this session returned a manifest of ~90 source files (`resource_link` references) but could not dereference their actual text content (a genuine tool limitation, confirmed by a direct fetch attempt that failed). So every mapping below is:

- **Confirmed:** the file exists, with this exact name, in this location, in the real Figma Make project.
- **NOT confirmed:** what fields, buttons, validation rules, states, or interactions the file actually contains. Story-to-screen mappings below are inferred from naming convention and epics.md's own language, not verified against real UI content.

Treat every row as "a screen with this name and this apparent purpose exists — confirm actual behavior before writing any Playwright UI test case against it." Do not skip this confirmation step; several gaps flagged below could just as easily be "content I couldn't see" as "genuinely missing."

### Important reframing (added after checking Figma directly for these answers)

Figma itself cannot answer the open questions below either — and there's a structural reason why: **every epic in `epics.md` explicitly states "Frontend: blocked pending Figma access — no UI stories in this epic; backend/API delivery only"** (Epic 9's version: "N/A, no end-user UI"). None of the 51 stories ever specified frontend behavior. That means this Figma Make prototype was not built *from* these stories — it was generated independently (most likely from the PRD directly, or an AI's own interpretation of it). There is no authoritative documented answer to check against for many of these questions; there never was one written.

Given that, the "Best inference" column added below is reasoned from each story's backend acceptance-criteria language plus standard UX/implementation patterns (e.g. "approve requires a reason" almost always renders as an action+field on the same screen showing the incident, not a dedicated screen) — **it is inference, not confirmed fact.** Use it as a working hypothesis to sanity-check against the live preview when you get a chance, not as ground truth to feed TA blindly.

## Full file inventory (product-relevant files only)

Excluded from this table: `src/app/components/ui/*` (35 generic shadcn primitives — button, dialog, table, etc., not product screens), `ImageWithFallback.tsx` (utility).

| File | Apparent role |
|---|---|
| `src/app/App.tsx` | Root routing/navigation shell |
| `src/app/rbac.ts` | Frontend role/permission logic (real RBAC code, not just UI) |
| `src/app/components/LoginPage.tsx` | Login / role selection |
| `src/app/components/layout/Header.tsx`, `Sidebar.tsx`, `Footer.tsx` | Navigation shell, cross-cutting |
| `src/app/components/NotificationPanel.tsx` | Notification display |
| `src/app/components/UIComponentsShowcase.tsx` | **Appears to be a dev/design-system reference page, not a real product screen** — excluded from story mapping below |
| `src/app/components/incident/ReporterPortal.tsx` | Reporter entry container |
| `src/app/components/incident/ReportIncident.tsx` | Incident submission form |
| `src/app/components/incident/ReporterDashboard.tsx` | Reporter landing/overview |
| `src/app/components/incident/ReporterStatus.tsx` | Reporter-facing status view |
| `src/app/components/incident/OfflineDrafts.tsx` | Offline draft queue |
| `src/app/components/incident/QRManagement.tsx` | QR code handling |
| `src/app/components/incident/ApproverDashboard.tsx` | Approver landing/overview |
| `src/app/components/incident/ApproverQueue.tsx` | Approver queue |
| `src/app/components/incident/IncidentDetail.tsx` | Shared incident detail view |
| `src/app/components/incident/IncidentList.tsx`, `IncidentDashboard.tsx` | Shared list/dashboard views |
| `src/app/components/incident/DisputeManagement.tsx` | Dispute/clarification handling |
| `src/app/components/incident/ResolverDashboard.tsx` | Resolver landing/overview |
| `src/app/components/incident/InvestigationWorkspace.tsx` | Investigation notes/findings |
| `src/app/components/incident/RootCauseAnalysis.tsx` | Root cause selection |
| `src/app/components/incident/CorrectiveAction.tsx` | CAPA lifecycle |
| `src/app/components/incident/SLAManagement.tsx` | SLA clocks/policy |
| `src/app/components/incident/EscalationManagement.tsx` | Escalation register |
| `src/app/components/incident/GovernanceDashboard.tsx`, `MonitoringGovernanceDashboard.tsx` | Governance landing — **two similarly named files, see open question below** |
| `src/app/components/incident/AnalyticsDashboard.tsx` | Analytics/reports |
| `src/app/components/incident/ConfigAuditLog.tsx` | Config change audit |
| `src/app/components/incident/IdentityAudit.tsx` | Identity-reveal audit (governance-facing) |
| `src/app/components/incident/Administration.tsx`, `UserRolePermissions.tsx`, `WorkflowConfig.tsx`, `IncidentConfig.tsx` | Admin/config screens |

## Epic → Story → Figma screen cross-reference

### Epic 1: Identity, Access Control & Confidentiality

| Story | Apparent Figma screen(s) | Confidence | Best inference (unconfirmed) |
|---|---|---|---|
| 1.1 — Default identity masking | `IncidentDetail.tsx`, `IncidentList.tsx` (masking should show up as absence of a field — cannot confirm from name alone) | Name-level only | — |
| 1.1b — Timeline masking fix | No distinct timeline-viewer file spotted; may be a tab/section inside `GovernanceDashboard.tsx` or `IncidentDetail.tsx` | **Open question** | Most likely a timeline tab inside whichever Governance dashboard file is real (epics.md ties this to Story 8.1, Governance's own timeline consumption) — not a dedicated file. Embedded, not a gap. |
| 1.2 — Authorized reveal, audited | `IdentityAudit.tsx` | Name-level only | — |
| 1.3 / 1.3b — Factory-scoped authorization | `rbac.ts` (real logic file, strongest signal in this whole inventory), `UserRolePermissions.tsx`, `Administration.tsx` | Name-level only, but `rbac.ts` being an actual code file (not just a screen) is a good sign real logic exists to inspect later | — |

### Epic 2: Reporter Incident Submission

| Story | Apparent Figma screen(s) | Confidence | Best inference (unconfirmed) |
|---|---|---|---|
| 2.1 — Quick submission | `ReportIncident.tsx` | Name-level only | — |
| 2.2 — Entry mode config | `Administration.tsx` or `IncidentConfig.tsx` (admin-side); Reporter-side entry via `ReporterPortal.tsx`/`LoginPage.tsx` | **Open question** — no single obvious "entry mode" screen | Admin-side toggle likely lives in `Administration.tsx`/`IncidentConfig.tsx`; the Reporter-side effect (which entry paths are available) shows up as different states of `LoginPage.tsx`/`ReporterPortal.tsx`, not a screen of its own. Embedded, not a gap. |
| 2.3 — Evidence capture | Likely a sub-section of `ReportIncident.tsx`, not a standalone file | **Open question** | High-confidence embed: an attach-file widget within the submission form is the standard pattern, and epics.md models evidence as attached-to-incident, not a separate flow. Embedded, not a gap. |
| 2.4 — Offline reporting | `OfflineDrafts.tsx` | Name-level only | — |
| 2.5 — QR prefill | `QRManagement.tsx` | Name-level only | — |
| 2.6 — Confirmation/status | `ReporterStatus.tsx`, `ReporterDashboard.tsx` | Name-level only | — |
| 2.7 — Report on behalf | No distinct file — likely a field/toggle inside `ReportIncident.tsx` | **Open question** | epics.md frames this as a field-level distinction (creator vs. affected person on the same submission), not a separate flow — high-confidence embed inside `ReportIncident.tsx`. Embedded, not a gap. |
| 2.8 — Multilingual | No distinct file — likely a global setting, not a dedicated screen | Expected — this story is backend-scoped even in epics.md itself | — |

### Epic 3: Approver Decision Workflow

| Story | Apparent Figma screen(s) | Confidence | Best inference (unconfirmed) |
|---|---|---|---|
| 3.1 — Routed queue + filters | `ApproverQueue.tsx` | Name-level only | — |
| 3.2 — Claim locking | Likely an action/state within `ApproverQueue.tsx`, not a separate screen | **Open question** | epics.md's own phrasing ("approver must claim before deciding") describes a button/state on a queue row, not a screen. High-confidence embed in `ApproverQueue.tsx`. Not a gap. |
| 3.3 — Detail review | `IncidentDetail.tsx` (shared) | Name-level only | — |
| 3.4 — Approve + assign | Likely an action/modal within `IncidentDetail.tsx` or `ApproverQueue.tsx` | **Open question — no dedicated file found** | "Approval requires resolver assignment... plus handoff note" (epics.md) is a form, naturally rendered as a modal/panel on `IncidentDetail.tsx` when opened by the claiming Approver. High-confidence embed, not a gap. |
| 3.5 — Reject with reason | Same as above | **Open question — no dedicated file found** | Same reasoning as 3.4 — a reason-field modal on `IncidentDetail.tsx`. High-confidence embed, not a gap. |
| 3.6 — Request more info | `DisputeManagement.tsx`? (naming suggests dispute, not clarification — needs confirming, may be the wrong screen entirely) | **Open question, possible mis-mapping** | Revised: epics.md explicitly says Story 3.6 "opens configured clarification/dispute path" — its own language links request-info directly to dispute handling. `DisputeManagement.tsx` is now the **more likely correct mapping**, not a mis-mapping — it probably serves both Story 3.6 (Approver's request) and Story 2.6 (Reporter's response) as two views of the same workflow. |
| 3.7 — Reassign | No distinct file found | **Open question — possible gap** | "Reassigns it with a reason" (epics.md) again reads as an action+field, most likely on `ApproverQueue.tsx` or `IncidentDetail.tsx`. Moderate-confidence embed — lower priority to chase than 4.7/6.3/8.6 below. |

### Epic 4: Resolver Investigation & CAPA

| Story | Apparent Figma screen(s) | Confidence | Best inference (unconfirmed) |
|---|---|---|---|
| 4.1 — Assignment queue + context | `ResolverDashboard.tsx` | Name-level only | — |
| 4.2 — Investigation notes | `InvestigationWorkspace.tsx` | Name-level only | — |
| 4.3 — Root cause vocabulary | `RootCauseAnalysis.tsx` | Name-level only | — |
| 4.4 — CAPA lifecycle | `CorrectiveAction.tsx` | Name-level only | — |
| 4.5 — Evidence upload (workflow half) | Likely embedded in `InvestigationWorkspace.tsx` | **Open question** | Same reasoning as Story 2.3 — an attach-evidence widget within the workspace, not a separate screen. High-confidence embed, not a gap. |
| 4.6 — Resolve incident | Likely an action within `InvestigationWorkspace.tsx` | **Open question** | "Resolve only when criteria pass" (epics.md) is a validated button on the workspace, not a screen. High-confidence embed, not a gap. |
| 4.7 — Action tracking | No distinct file found | **Open question — possible gap** | epics.md explicitly asks for an aggregate view "across all their assigned incidents, not just one at a time" — that's meaningfully different from `CorrectiveAction.tsx` (which is most likely a single-CAPA editor). This is the **strongest candidate for a genuinely missing screen** in the whole inventory: a "My Actions" rollup tab doesn't obviously fit any existing file, though it could be an undiscovered tab within `ResolverDashboard.tsx`. Flag as highest-priority to actually check. |

### Epic 5: SLA Automation & Escalation Engine

| Story | Apparent Figma screen(s) | Confidence | Best inference (unconfirmed) |
|---|---|---|---|
| 5.1 — SLA clock engine | `SLAManagement.tsx` | Name-level only | — |
| 5.2 — Configurable pause/resume policy | `SLAManagement.tsx` (same file, different tab/section?) | **Open question** | Policy config is most likely a settings sub-tab within the same `SLAManagement.tsx` screen as the clock view (per-factory/category rules are admin config, not a distinct workflow). Embedded, not a gap. |
| 5.3 — Auto-escalation | `EscalationManagement.tsx` | Name-level only | — |
| 5.4 — Escalation management view | `EscalationManagement.tsx` | Name-level only | — |

### Epic 6: Notification Delivery

| Story | Apparent Figma screen(s) | Confidence | Best inference (unconfirmed) |
|---|---|---|---|
| 6.1 — Delivery infrastructure | `NotificationPanel.tsx` | Name-level only | — |
| 6.2 — Trigger matrix wiring | Backend-only per epics.md; no screen expected | Expected absence | — |
| 6.3 — Non-mutable critical alerts, digesting | `NotificationPanel.tsx` (mute/digest controls unconfirmed) | **Open question — needs confirming mute-control UI exists and is actually disabled for critical alerts** | This one reads as genuinely uncertain: epics.md frames it as a user *preferences* screen (mute/digest settings), which is a different UI concept than `NotificationPanel.tsx` (most likely just the notification inbox/feed). No obvious settings file exists. **Second-strongest candidate for a genuinely missing screen** — flag for checking, alongside 4.7. |

### Epic 7: Evidence & Object Storage

| Story | Apparent Figma screen(s) | Confidence | Best inference (unconfirmed) |
|---|---|---|---|
| 7.1 / 7.2 / 7.3 — Storage, scanning, retry | **No dedicated screen found anywhere in the manifest.** Most likely surfaces as upload-progress/status UI embedded inside `ReportIncident.tsx` or `InvestigationWorkspace.tsx` (shared evidence entity per epics.md), not a standalone screen. | **Flagged gap — confirm whether evidence upload status/retry/scan-result states are visually represented anywhere before assuming zero UI test cases here** | epics.md's own AC language for these three stories is entirely mechanical (hash verification, scan status, retry-with-backoff) with zero "views/sees" language, unlike almost every other story — the PRD itself may never have described this as a distinct UI concept. Most likely a small status badge/indicator on the evidence attachment, not a screen. Lowest-priority of the three flagged candidates — least likely to be a real gap. |

### Epic 8: Monitoring Governance Dashboards, Analytics & Reporting

| Story | Apparent Figma screen(s) | Confidence | Best inference (unconfirmed) |
|---|---|---|---|
| 8.1 — Lifecycle audit timeline | No distinct file — possibly a tab inside `GovernanceDashboard.tsx` | **Open question** | Same reasoning as 1.1b — a timeline tab inside whichever Governance dashboard file turns out to be the real one. Embedded, not a gap. |
| 8.2 — Immutable audit write path | Backend-only verification story per epics.md; no screen expected | Expected absence | — |
| 8.3 — Dashboard counters | `AnalyticsDashboard.tsx`, `GovernanceDashboard.tsx` | Name-level only | — |
| 8.4 — Config audit | `ConfigAuditLog.tsx` | Name-level only | — |
| 8.5 — Analytics/reports expansion | `AnalyticsDashboard.tsx` | Name-level only | — |
| 8.6 — Funnel monitoring | No distinct file found | **Open question — possible gap** | epics.md describes a genuinely distinct analytics view (drop-off funnel chart) — plausibly a tab within `AnalyticsDashboard.tsx` rather than embedded incidentally. **Third candidate worth checking**, similar priority to 4.7/6.3, though slightly more likely to already be a tab in an existing dashboard than a fully separate screen. |
| 8.7 — AI governance tracking | No distinct file found | **Open question — possible gap, though also plausible since no AI feature exists yet per epics.md** | epics.md is explicit that "no AI feature exists anywhere" and this story "ships the tracking mechanism ahead of any AI feature." A prototype UI wouldn't typically build a screen to track a feature that doesn't exist yet. **Lowest priority to chase of all the open questions** — an absent screen here is expected and not concerning. |

### Epic 9: Production Operations & Deployment

No screens expected or found — epics.md itself states this is "N/A (ops/infrastructure epic, no end-user UI)." Zero Figma coverage here is **correct, not a gap.**

## Explicit open questions / things to confirm before generating Playwright UI test cases

**Since Figma can't answer these either (no UI stories were ever written to check against — see reframing note above), reasoned best-inference answers are given below. None of these are confirmed.**

1. **`GovernanceDashboard.tsx` vs. `MonitoringGovernanceDashboard.tsx`** — two similarly named files exist. **Best inference:** epics.md consistently names this persona "Monitoring Governance" (never just "Governance") throughout every GOV-* requirement and every Epic 8 story. That naming precision suggests `MonitoringGovernanceDashboard.tsx` is more likely the "real"/primary dashboard matching the documented persona, while `GovernanceDashboard.tsx` could be an earlier draft, a shared/simplified variant, or split by scope (aggregate dashboard vs. per-incident governance actions). This is a pure Figma-naming-artifact question with no epics.md text to resolve it definitively — lower confidence than the story-mapping inferences above.
2. **No dedicated screens found for:** Story 3.4 (approve+assign), 3.5 (reject), 3.7 (reassign), 4.7 (action tracking), 8.1 (timeline), 8.6 (funnel), 8.7 (AI governance), and all of Epic 7 (evidence storage/scan/retry). Per-row inference is now filled in above — most of these read as high-confidence embeds (modals/tabs on existing screens), not gaps. The exceptions worth actually prioritizing for a manual check, ranked by how likely they are to be a genuinely missing screen rather than an embed I just can't see:
   - **Highest priority: Story 4.7** (action tracking) — epics.md's own language describes an aggregate cross-incident view that doesn't cleanly fit any existing file.
   - **Second priority: Story 6.3** (mute/digest preferences) — a settings-style screen that's conceptually distinct from the notification feed/inbox `NotificationPanel.tsx` most likely is.
   - **Third priority: Story 8.6** (funnel monitoring) — plausibly just a tab in `AnalyticsDashboard.tsx`, but worth a quick look given no better candidate exists.
   - **Lowest priority: Epic 7 (7.1/7.2/7.3) and Story 8.7** — both have a structural reason to expect no dedicated screen (Epic 7's ACs are purely mechanical with no "views" language; Story 8.7 exists ahead of any real AI feature per epics.md's own admission), so an absent screen here is expected, not concerning.
3. **`DisputeManagement.tsx`'s mapping — revised, not just flagged.** epics.md's own Story 3.6 text explicitly says request-info "opens configured clarification/dispute path" — its language directly links the two. Best inference now: `DisputeManagement.tsx` is likely the correct screen for Story 3.6, and probably doubles as Story 2.6's Reporter-facing "permitted clarification/dispute action" — two personas' views of the same underlying workflow, not a mis-mapping.
4. **`UIComponentsShowcase.tsx`** — best inference: the name itself ("Showcase") strongly matches the standard convention for a dev/design-system component gallery (akin to Storybook), not a real product screen. High confidence this is correctly excluded, though still worth a 10-second glance to be sure it isn't a real style-guide feature someone will ask you to test.

## Next steps — how to use this document with TEA

1. **Confirm the open questions above first**, ideally by walking through the live Figma Make preview role-by-role (Reporter → Approver → Resolver → Governance → Sys Admin) and checking off which screens/tabs actually exist versus what's guessed here. Update this document's "Confidence" column from "Name-level only" to "Confirmed" as you go.
2. Once confirmed, this document is exactly the kind of "already-authored spec" the TA (Automate) workflow is built to read (per its own source: it reads story + AC, PRD/tech-spec, existing test-design docs, and source code — not Figma directly). Save this file under `_bmad-output/test-artifacts/` (e.g. `figma-screen-inventory-gap-analysis.md`, matching this project's existing naming convention) so it's discoverable in the repo TA already scans.
3. Run `bmad-tea` → `TA` and point it at this document plus the existing `test-cases-epic-*.md` files — ask it to classify which existing manual test cases are now UI-automatable given these confirmed screens, and to generate the new Playwright UI test case candidates (design only, per your original instruction — no implementation yet).
4. Follow with `bmad-tea` → `TR` (Trace) to extend `test-case-traceability-matrix.md` with the new UI test cases, keeping the Story → Manual Test Case → Playwright Test chain intact.
5. Treat every "Open question" row above as a required check before TA generates a test case against that story — an unconfirmed guess should not silently become a Playwright test case citing a screen that doesn't actually exist that way.
