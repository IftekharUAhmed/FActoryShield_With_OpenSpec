# Automation Backlog

**Source data:** `test-automation-classification.md` (229 cases classified). **Phasing:** `automation-summary.md` Section 1. This document does not re-list all 224 individual Test Case IDs (that duplication already exists in the classification file) — it groups them into an actionable, sequenced backlog by phase, priority, and epic, with the exact filter to reproduce the full ID list at implementation time.

---

## Phase 2 backlog — API Automation (224 cases, 0 executable today — see trigger condition)

**Trigger to start:** a reproducible backend/dev environment — either a `docker-compose.yml` (or equivalent) standing up Postgres + Redis + API in one command, or a shared dev/CI-deployed backend. Independent of Figma. Not met as of this writing (see `automation-summary.md`).

**Sequencing rule:** P0 first, then P1, then P2 (per `test-priorities-matrix.md`'s "Test Execution Order"), and *within* each priority tier, follow epics.md's own build-dependency order — Epic 1 first (every other epic depends on its auth/factory-scoping/confidentiality primitives being verifiable), then Epic 2 (reporter submission, the entry point for all downstream data), then Epics 3–9 in numeric order (matching the cross-epic dependency chain already documented throughout epics.md: Epic 3 inherits Epic 1's Story 1.3b filtering, Epic 5 inherits Epic 3's PauseSla fix, Epic 9 Story 9.4 depends on Epic 7's Story 7.1, etc.).

### Tier 1 — P0 (126 cases, run first, forms the `@p0` CI smoke tier)

| Epic | P0 count | Notes |
|---|---|---|
| Epic 1 — Identity, Access Control & Confidentiality | 28 | Start here — auth/factory-scope/confidentiality primitives everything else depends on |
| Epic 2 — Reporter Incident Submission | 14 | |
| Epic 3 — Approver Decision Workflow | 16 | |
| Epic 4 — Resolver Investigation & CAPA | 13 | |
| Epic 5 — SLA Automation & Escalation Engine | 14 | |
| Epic 6 — Notification Delivery | 9 | |
| Epic 7 — Evidence & Object Storage | 11 | |
| Epic 8 — Governance Dashboards, Analytics & Reporting | 9 | |
| Epic 9 — Production Operations & Deployment | 12 | TC-9.4-002 is P0 but has an internal dependency — see note below |
| **Total** | **126** | Full ID list: filter `test-automation-classification.md` for `Type = API` and `Priority = P0` |

**Internal Phase-2 dependency, not a phase-crossing one:** TC-9.4-002 (object storage durability) cannot be automated until Epic 7's Story 7.1 cases are themselves automated and passing (it re-verifies the same durability guarantee against Epic 7's storage layer specifically). Sequence Epic 7's P0 tier before Epic 9's TC-9.4-002 specifically, even though both are nominally in the same P0 tier and Epic 9 otherwise sorts after Epic 7 anyway under the epic-order rule above.

### Tier 2 — P1 (91 cases, run second, forms the `@p0|@p1` CI tier)

| Epic | P1 count |
|---|---|
| Epic 1 | 12 |
| Epic 2 | 31 |
| Epic 3 | 8 |
| Epic 4 | 9 |
| Epic 5 | 3 |
| Epic 6 | 5 |
| Epic 7 | 4 |
| Epic 8 | 13 |
| Epic 9 | 6 |
| **Total** | **91** |

Full ID list: filter `test-automation-classification.md` for `Type = API` and `Priority = P1`.

### Tier 3 — P2 (7 cases, run only in full regression per `test-priorities-matrix.md`)

All 7 are filter/edge-case cases: TC-3.1-003/004/005/006 (Epic 3 queue filters), TC-3.6-006 (policy-half scope-boundary), TC-4.7-003 (empty-state), TC-5.4-005 (empty-state). Full ID list: filter `test-automation-classification.md` for `Type = API` and `Priority = P2`.

---

## Phase 3 backlog — UI Automation (0 cases today)

**Empty by honest necessity, not by omission.** `test-automation-classification.md` classified zero UI Automation Candidates, because every one of the 9 epics is backend-only per epics.md. This backlog gets populated only after: (1) frontend stories exist in epics.md, (2) Figma access is granted and `figma-utilization-playbook.md` runs, producing UI-tightened/new test cases, and (3) a deployed environment or locally-served frontend exists. See `automation-summary.md`'s Phase 3 trigger condition — all three, not any one.

---

## Not on either backlog — tracked separately

These 5 cases are real, valid manual test cases but don't belong on a Playwright automation backlog at all (see `test-automation-classification.md`'s per-case rationale for why):

| TC ID | Category | Where it actually belongs |
|---|---|---|
| TC-9.1-004, TC-9.1-005 | Out of Scope for Automation | CI/CD pipeline / infra-as-code testing tooling — candidate for a `bmad-testarch-ci` pass once a pipeline exists, not this suite |
| TC-9.5-001, TC-9.5-002 | Out of Scope for Automation | A dedicated load-testing tool (k6/Gatling/similar) — a separate backlog entirely, not Playwright functional assertions |
| TC-9.6-001 | Manual Only | Blocked on OPS-1 (RTO/RPO/retention targets) resolving and real ACs being written — nothing to automate against until then |

---

## Summary counts

| Bucket | Count |
|---|---|
| Phase 2 backlog (API, all priorities) | 224 |
| Phase 3 backlog (UI) | 0 |
| Not on either backlog (Out of Scope + Manual Only) | 5 |
| **Total (matches `test-automation-classification.md`)** | **229** |
