# Page Object Model — Planning (Provisional)

**Status: provisional, names only, pending real screen structure from Figma.** Every page object below is derived purely from the workflow-action language already present in the 229 manual test cases and the epics.md story list — not from any Figma screen, since none has been seen. Treat every name here as a *concept placeholder*, not a commitment: Figma may show one screen where this document guesses two, or vice versa; a real screen/flow inventory (per `figma-utilization-playbook.md` Section 2) supersedes this document once it exists.

No code exists for any of these — this is naming and boundary planning only, per the hard constraint against writing page objects in this phase.

## How each entry was derived

Each provisional Page Object cites the specific workflow-action phrases from the manual test cases that imply its existence (e.g. "Approver requests their pending-approvals queue" implies a queue-list screen), and the Test Case IDs whose *future UI companion cases* (see the Figma playbook's Section 4) would live on it. **The existing 229 test cases themselves stay API-level and are not reassigned here** — this table anticipates the *next* generation of UI-specific cases that Figma access will make possible.

| Provisional Page Object | Epic / Story | Derived from (workflow-action language) | Representative Test Case IDs whose future UI companions would live here |
|---|---|---|---|
| `IncidentDetailPage` | Epic 1 (1.1, 1.1b, 1.2, 3.3) | "requests the detail view of the confidential incident," "views the confirmation" | TC-1.1-001/002, TC-1.2-001–010, TC-3.3-001–003 |
| `IncidentListPage` | Epic 1 (1.3, 1.3b), Epic 3 (3.1) | "requests the incident list," "queries their queue" | TC-1.3-011, TC-1.3b-001–005, TC-3.1-001–007 |
| `GovernanceTimelinePage` | Epic 1 (1.1b), Epic 8 (8.1) | "Governance requests an incident's timeline" | TC-1.1b-001–003, TC-8.1-001–003 |
| `IncidentSubmissionPage` | Epic 2 (2.1, 2.2, 2.5, 2.7, 2.8) | "Reporter submits an incident," "supplying all otherwise-required fields" | TC-2.1-001–008, TC-2.2-001–006, TC-2.5-005–007, TC-2.7-001–004 |
| `EntryModeConfigPage` | Epic 2 (2.2) | "Admin updates the factory/category's entry-mode configuration" | TC-2.2-004–006 |
| `EvidenceUploadPage` | Epic 2 (2.3), Epic 4 (4.5), Epic 7 (7.1, 7.2, 7.3) | "attaches an evidence file," "Resolver attaches resolution evidence" | TC-2.3-001–005, TC-4.5-001–004, TC-7.1-*, TC-7.2-*, TC-7.3-* |
| `QrScanResolutionPage` | Epic 2 (2.5) | "scanning a machine's QR code," "resolves the QR short code" | TC-2.5-001–007 |
| `SubmissionStatusPage` | Epic 2 (2.6) | "Reporter checks status of their rejected incident" | TC-2.6-001–005 |
| `ApproverQueuePage` | Epic 3 (3.1, 3.2) | "Approver queries their pending-approvals queue," "attempts to claim it" | TC-3.1-001–007, TC-3.2-001–003 |
| `ApprovalDecisionPage` | Epic 3 (3.4, 3.5, 3.6, 3.7) | "approves the incident," "rejects the incident, supplying a rejection reason," "requests information," "reassigns the incident" | TC-3.4-*, TC-3.5-*, TC-3.6-*, TC-3.7-* |
| `ResolverAssignmentQueuePage` | Epic 4 (4.1) | "Resolver queries their assignment queue" | TC-4.1-001–004 |
| `InvestigationWorkspacePage` | Epic 4 (4.2, 4.3, 4.6) | "saves investigation notes, findings, risk level, and checklist state," "selects a root cause," "resolves the incident" | TC-4.2-001–002, TC-4.3-001–002, TC-4.6-001–003 |
| `CapaLifecyclePage` | Epic 4 (4.4) | "updates its completion percentage and status," "verifies it" | TC-4.4-001–005 |
| `ActionTrackingPage` | Epic 4 (4.7) | "queries their action-tracking view" | TC-4.7-001–003 |
| `EscalationManagementPage` | Epic 5 (5.4) | "Governance queries the escalation management view," "acknowledges an escalation" | TC-5.4-001–005 |
| `NotificationPreferencesPage` | Epic 6 (6.3) | "attempts to mute or disable it" | TC-6.3-001–003 |
| `GovernanceDashboardPage` | Epic 8 (8.3) | "Governance queries dashboard counters" | TC-8.3-001–005 |
| `ConfigAuditLogPage` | Epic 8 (8.4) | *(implied — no direct "views" phrase in the manual cases, since Story 8.4 is a coverage-verification story; this page is the most provisional entry here)* | TC-8.4-001 |
| `ReportsPage` | Epic 8 (8.5) | "Governance queries the IncidentTrendReport," "exports the IncidentTrendReport as CSV/JSON" | TC-8.5-001–004 |
| `FunnelAnalyticsPage` | Epic 8 (8.6) | "Governance views drop-off by step" | TC-8.6-003–004 |
| `AiGovernanceTrackingPage` | Epic 8 (8.7) | "KPI counter for unvalidated AI-assisted decisions is queryable" | TC-8.7-001–003 |

**Not modeled:** Epic 9 (Production Operations & Deployment) has no end-user UI at all — it's explicitly "N/A (ops/infrastructure epic, no end-user UI)" per epics.md itself, not an oversight in this table.

## Explicit unknowns (do not resolve by guessing)

- Whether `IncidentDetailPage` and `SubmissionStatusPage` are actually the same screen viewed by different personas, or genuinely separate screens, is unknown until Figma's screen inventory exists.
- Whether `ApproverQueuePage` and `ResolverAssignmentQueuePage` share a common base component (given their near-identical workflow-action language) or are fully separate implementations is a frontend architecture decision, not something this planning document can or should presume.
- `ConfigAuditLogPage`'s existence at all is the weakest inference in this table — Story 8.4 is framed entirely as backend coverage verification ("is every admin config-write handler actually routing through the pipeline"), with no manual test case describing a Governance-facing view of the resulting audit log. It may not be a real screen; it's listed provisionally because GOV-09's user story ("So that no config change happens outside the audit trail") implies *someone* eventually reviews it somewhere.

## How this feeds Phase 3

Once `figma-utilization-playbook.md` Section 2's real screen/flow inventory exists, replace this table's "Derived from" and "Representative Test Case IDs" columns with confirmed screen names and finalized test case assignments, and promote each row into an actual `page-objects/` TypeScript file only at that point — not before.
