---
title: 'TEA Test Design → BMAD Handoff Document'
version: '1.0'
workflowType: 'testarch-test-design-handoff'
inputDocuments: ['docs/FACTORYSHIELD_PRD.md', '_bmad-output/test-artifacts/test-design-architecture.md', '_bmad-output/test-artifacts/test-design-qa.md']
sourceWorkflow: 'testarch-test-design'
generatedBy: 'TEA Master Test Architect (Murat)'
generatedAt: '2026-07-08'
projectName: 'FactoryShield (bmad)'
---

# TEA → BMAD Integration Handoff

## Purpose

This document bridges TEA's test design outputs with BMAD's epic/story decomposition workflow (`create-epics-and-stories`). It provides structured integration guidance so that quality requirements, risk assessments, and test strategies flow into implementation planning.

## TEA Artifacts Inventory

| Artifact | Path | BMAD Integration Point |
| --- | --- | --- |
| Test Design (Architecture) | `_bmad-output/test-artifacts/test-design-architecture.md` | Epic quality requirements, architecture blockers, risk classification |
| Test Design (QA) | `_bmad-output/test-artifacts/test-design-qa.md` | Story acceptance criteria, test coverage plan, story test requirements |
| Risk Assessment | Embedded in both test design docs (Step 3 in progress file) | Epic risk classification, story priority |
| Coverage Strategy | Embedded in QA test design doc (Test Coverage Plan) | Story test requirements, P0-P2 scenario list |
| Progress/working file | `_bmad-output/test-artifacts/test-design-progress.md` | Full audit trail of assumptions, gaps, and decisions made during test design |

## Epic-Level Integration Guidance

### Risk References

P0/P1 risks that should appear as epic-level quality gates when epics are created:

- **SEC-1 (score 9)** → Any epic touching RBAC, authorization, or reporter identity/confidentiality must gate on the combined authz + confidentiality test matrix passing before merge.
- **DATA-1 (score 9)** → The Offline Reporting epic must gate on the idempotency-key dedup suite and reload/device-restart persistence tests.
- **OPS-1 (score 9)** → The Deployment/DR epic cannot be scoped for a DR drill or backup-restore story until PM/Architect supply RTO/RPO and backup frequency/retention values; treat this as an epic-level blocking dependency, not a story detail.
- **SEC-3, DATA-2, DATA-3, BUS-1, PERF-1, TECH-1, OPS-2 (score 6 each)** → Should each appear as an explicit acceptance criterion or a dedicated hardening story within their respective functional epic (see Risk-to-Story Mapping below).

### Quality Gates

Recommended epic-level quality gates based on risk assessment:

- No epic touching incident submission, approval, or resolution may close without its P0 test scenarios (see QA doc Test Coverage Plan) passing at 100%.
- The RBAC/Confidentiality epic and the Offline Sync epic are release blockers for the entire platform — no epic should be marked "production-ready" while SEC-1 or DATA-1 remain open.
- Any epic with a score-6 risk must carry a named mitigation owner before it can be scheduled into a sprint (per `risk-governance.md` mitigation-required threshold).

## Story-Level Integration Guidance

### P0/P1 Test Scenarios → Story Acceptance Criteria

The following P0 test scenarios (full list in QA doc, IDs per the current QA doc Test Coverage Plan) should become mandatory acceptance criteria on their corresponding story, not optional test coverage:

- REP-04 stories: P0-002/P0-003 (idempotency dedup, reload/restart persistence) — DATA-1
- REP-05 stories: P0-004/P0-005 (identity hidden, identity-access-audit written) — SEC-1
- APR-03 stories: P0-006 (concurrent claim/decision conflict) — BUS-1
- APR-09 stories: P0-008 (SLA auto-escalation) — TECH-1 (note: P1-029 covers the underlying SLA-clock/policy-version mechanism)
- RES-04/RES-07 stories: P0-010/P0-012 (resolution blocked without RCA/CAPA) — BUS-2
- GOV-02 stories: P0-013 (audit-write failure blocks/marks operation) — DATA-2
- GOV-07 stories: P0-014 (funnel anonymity) — SEC-1 (note: P1-030 covers the protected-identity-view audit log)
- Any authz-touching story: P0-015 (full authz matrix, deny-by-default) — SEC-1

### Data-TestId Requirements

Recommended `data-testid` conventions for the Angular frontend to keep E2E tests resilient (per `selector-resilience.md` principles):

- Status/severity badges: `data-testid="incident-status-badge"`, `data-testid="incident-severity-badge"`
- Claim/approve/reject/reassign/escalate action buttons: `data-testid="action-claim"`, `data-testid="action-approve"`, etc.
- Protected/confidential field reveal controls: `data-testid="reveal-identity-{reason-required}"`
- Offline/sync status banners: `data-testid="offline-banner"`, `data-testid="sync-pending-indicator"`
- Timeline/audit entries: `data-testid="timeline-event-{eventType}"`

## Risk-to-Story Mapping

| Risk ID | Category | P×I | Recommended Story/Epic | Test Level |
| --- | --- | --- | --- | --- |
| SEC-1 | SEC | 3×3=9 | Epic: RBAC & Confidentiality Enforcement (cross-cutting, blocks Reporter/Approver/Governance epics) | API (authz matrix) |
| DATA-1 | DATA | 3×3=9 | Epic: Offline Reporting & Sync | API + E2E |
| OPS-1 | OPS | 3×3=9 | Epic: Deployment & Disaster Recovery (blocked pending PM/Architect targets) | Manual/CI (DR drill) |
| SEC-3 | SEC | 2×3=6 | Epic: Authentication & Identity Provider Migration | API |
| DATA-2 | DATA | 2×3=6 | Epic: Audit & Compliance (Governance) | API (fault-injection) |
| DATA-3 | DATA | 3×2=6 | Epic: Evidence Handling & Object Storage | API |
| BUS-1 | BUS | 2×3=6 | Epic: Approver Workflow (claim locking) | API |
| PERF-1 | PERF | 2×3=6 | Epic: Governance Dashboard & Analytics | k6 |
| TECH-1 | TECH | 3×2=6 | Epic: SLA Automation & Escalation | API |
| OPS-2 | OPS | 2×3=6 | Epic: Deployment Pipeline & CI/CD | CI |
| TECH-2 | TECH | 2×2=4 | Epic: Workflow State Machine Expansion | E2E (regression) |
| BUS-2 | BUS | 2×2=4 | Epic: Resolver Workflow (CAPA/RCA gating) | API |

## Recommended BMAD → TEA Workflow Sequence

1. **TEA Test Design** (`TD`) → produced this handoff document ✅ (2026-07-08)
2. **BMAD Create Epics & Stories** → consumes this handoff, embeds quality requirements — recommend epics aligned to the Risk-to-Story Mapping table above (RBAC/Confidentiality, Offline Sync, Deployment/DR, Auth Migration, Audit/Compliance, Evidence Handling, Approver Workflow, Governance Dashboard, SLA Automation, CI/CD, State Machine Expansion, Resolver Workflow), plus straightforward functional epics for Reporter/Approver/Resolver/Governance base functionality not already covered by a risk
3. **TEA ATDD** (`AT`) → generates acceptance tests per story once epics/stories exist
4. **BMAD Implementation** → developers implement with test-first guidance
5. **TEA Automate** (`TA`) → generates full test suite
6. **TEA Trace** (`TR`) → validates coverage completeness

## Phase Transition Quality Gates

| From Phase | To Phase | Gate Criteria |
| --- | --- | --- |
| Test Design | Epic/Story Creation | All P0 risks (SEC-1, DATA-1, OPS-1) have a mitigation strategy and named owner — OPS-1 specifically requires PM/Architect to supply RTO/RPO/backup targets before its epic can be scoped |
| Epic/Story Creation | ATDD | Stories have acceptance criteria drawn from the QA test design doc's P0/P1 scenarios |
| ATDD | Implementation | Failing acceptance tests exist for all P0/P1 scenarios (~47 tests) |
| Implementation | Test Automation | All acceptance tests pass |
| Test Automation | Release | Trace matrix shows ≥80% coverage of P0/P1 requirements; SEC-1/DATA-1/OPS-1 mitigated or explicitly waived |
