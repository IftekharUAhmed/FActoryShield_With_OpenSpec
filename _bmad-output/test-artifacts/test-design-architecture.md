---
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-07-08'
workflowType: 'testarch-test-design'
inputDocuments: ['docs/FACTORYSHIELD_PRD.md']
---

# Test Design for Architecture: FactoryShield Production Readiness

**Purpose:** Architectural concerns, testability gaps, and NFR requirements for review by Architecture/Dev teams. Serves as a contract between QA and Engineering on what must be addressed before test development begins.

**Date:** 2026-07-08
**Author:** Murat (Master Test Architect, BMad TEA)
**Status:** Architecture Review Pending
**Project:** FactoryShield (bmad)
**PRD Reference:** `docs/FACTORYSHIELD_PRD.md` (Production PRD v1.0, 2026-07-07)
**ADR Reference:** None exists. PRD Section 20 explicitly confirms no architecture diagram file was available in the workspace — this is a genuine gap, not an oversight in this test design.

---

## Executive Summary

**Scope:** Production readiness for the FactoryShield incident management platform — Reporter, Approver, Resolver, and Monitoring Governance workflows, spanning the full incident lifecycle from submission through approval, investigation, CAPA, closure, and audit.

**Business Context** (from PRD):

- **Problem:** A Phase 1-3 MVP already implements the core incident lifecycle (submit → claim → approve/reject → assign → investigate → resolve/escalate) on Spring Boot + Angular + PostgreSQL, but production readiness requires hardening identity, RBAC, offline sync, object storage, SLA automation, notification delivery, confidentiality controls, CAPA governance, reporting exports, audit immutability, and deployment operations (PRD Sec 1, Sec 17).
- **GA Launch:** Not specified in PRD.

**Architecture** (no ADR exists — inferred from PRD):

- **Key Decision 1 (inferred):** Spring Boot REST API with Flyway migrations, PostgreSQL as source of truth for workflow state and audit (PRD Sec 7, Sec 20).
- **Key Decision 2 (inferred):** Angular 17 frontend aligned to Figma visual system (PRD Sec 7, Sec 12).
- **Key Decision 3 (inferred):** JSON REST API versioned under `/api/v1`, idempotency-key support, server-side RBAC guard at controller/service boundary (PRD Sec 11).

**Expected Scale** (from PRD, partial):

- Multiple factories, departments, and lines; thousands of incidents per month (PRD Sec 16). No concrete concurrency/RPS ceiling is defined — flagged as an open NFR item below.

**Risk Summary:**

- **Total risks:** 12
- **Critical (score = 9, automatic gate blocker):** 3 — SEC-1 (RBAC + confidentiality, combined), DATA-1 (offline sync/duplicate incidents), OPS-1 (undefined RTO/RPO & backup targets)
- **High-priority (score = 6):** 7 — SEC-3, DATA-2, DATA-3, BUS-1, PERF-1, TECH-1, OPS-2
- **Medium (score = 4):** 2 — TECH-2, BUS-2
- **Test effort:** ~53 planned scenarios (16 P0, 31 P1, 6 P2 — see QA doc for the P0 calibration note) plus 2 scenarios blocked pending threshold definition; ~85–130 hours (~2–3.5 weeks for 1 QA, ~1.25–2 weeks for 2 QAs)

---

## Quick Guide

### 🚨 BLOCKERS - Team Must Decide (Can't Proceed Without)

**Pre-Implementation Critical Path** - These MUST be completed before QA can write integration tests:

1. **SEC-1: RBAC + Confidentiality enforcement design** - Architecture must define the server-side row-level permission model (role × factory × department × incident ownership × confidentiality flag) since this is the only enforcement mechanism for the anonymous-reporting Non-Goal (recommended owner: Architect + Backend)
2. **DATA-1: Offline sync design** - Architecture must specify the idempotency-key/payload-hash dedup mechanism and offline draft persistence contract before REP-04 can be implemented or tested (recommended owner: Backend + Architect)
3. **OPS-1: RTO/RPO and backup targets** - PM/Architect must define concrete Recovery Time Objective, Recovery Point Objective, and backup frequency/retention numbers; none are stated anywhere in the PRD, and DR readiness cannot be validated without them (recommended owner: PM + Architect)

**What we need from team:** Complete these 3 items pre-implementation or test development is blocked.

---

### ⚠️ HIGH PRIORITY - Team Should Validate (We Provide Recommendation, You Approve)

1. **SEC-3: Auth transition (demo login → OIDC/SAML)** - Recommend a config/environment gate that makes the demo-login endpoint unreachable outside demo/local, verified by an automated test — Backend to approve the gating mechanism
2. **DATA-2: Audit write durability** - Recommend fault-injection tests that force an audit-write failure and assert the source operation blocks or is explicitly marked failed (never silent) — Backend to approve the failure-handling contract
3. **PERF-1: Dashboard/governance analytics performance at scale** - Recommend k6 load testing against production-representative data volume before go-live, treated as release-gate evidence rather than a Playwright test — Backend to approve query/aggregation approach under load

**What we need from team:** Review recommendations and approve (or suggest changes).

---

### 📋 INFO ONLY - Solutions Provided (Review, No Decisions Needed)

1. **Test strategy**: Favor API-level tests for business logic/workflow correctness; reserve E2E for cross-role user journeys and UI-critical paths (per `test-levels-framework.md`)
2. **Tooling**: Playwright + `@seontechnologies/playwright-utils` (API request, auth-session) for API/E2E; k6 for load/performance; CI static analysis for maintainability
3. **Tiered CI/CD**: PR (<15 min, functional API/E2E), Nightly (time-based SLA tests, full state-machine regression, evidence pipeline), Weekly (k6 load, accessibility scan, audit chaos suite, CI/CD dry-runs)
4. **Coverage**: ~53 test scenarios prioritized P0-P2 (no P3 identified) with risk-based classification; 2 scenarios blocked pending OPS-1 resolution
5. **Quality gates**: P0 = 100% pass, P1 ≥ 95% pass, score-9 risks mitigated or explicitly waived before release

**What we need from team:** Just review and acknowledge (we already have the solution).

---

## For Architects and Devs - Open Topics 👷

### Risk Assessment

**Total risks identified:** 12 (3 critical score = 9, 7 high score = 6, 2 medium score = 4)

#### Critical Risks (Score = 9) - AUTOMATIC GATE BLOCKER

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **SEC-1** | **SEC** | Combined RBAC + confidentiality risk. RBAC is currently seeded personas/session context only; confidentiality/identity protection has only partial UI/form support. Row-level RBAC *is* the confidentiality enforcement mechanism — a broken authz boundary is how protected reporter identity leaks. Failure is irreversible (identity exposure cannot be undone) and directly contradicts PRD Non-Goal (no reverse-linkable anonymous identity). | 3 | 3 | **9** | Combined authz + confidentiality test matrix (role × action × ownership × confidentiality) before implementation; server-side deny-by-default tests; identity-access-audit assertions | Backend + QA | Pre-implementation |
| **DATA-1** | **DATA** | Offline sync (REP-04) not implemented; without idempotency keys/payload hashes, offline factory-floor safety-incident reports risk duplication or silent loss. | 3 | 3 | **9** | Idempotency-key dedup suite + reload/device-restart persistence tests before offline rollout | Backend + QA | Pre-implementation |
| **OPS-1** | **OPS** | RTO/RPO and backup/retention frequency undefined anywhere in the PRD. No way to validate DR readiness without targets. | 3 | 3 | **9** | Escalate to PM/Architect to define targets before production go-live gate | PM + Architect | Pre-launch |

#### High-Priority Risks (Score = 6)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SEC-3 | SEC | Demo DB-backed login (MVP) vs required OIDC/SAML enterprise IdP; demo login must be disabled outside demo/local. | 2 | 3 | 6 | Config/env gating test + IdP integration suite | Backend + QA |
| DATA-2 | DATA | Audit durability/insert-only enforcement not yet built; silent audit-write failure would break compliance trail undetected. | 2 | 3 | 6 | Fault-injection tests on audit writer | Backend + QA |
| DATA-3 | DATA | Evidence handling is metadata-only (MVP) vs required object storage + malware scan + retry + hash. | 3 | 2 | 6 | Evidence upload test suite (rejection, scan-pending, retry) | Backend + QA |
| BUS-1 | BUS | Claim/decision race conditions (APR-03) — duplicate same-level claim/decision must be blocked; optimistic concurrency unproven. | 2 | 3 | 6 | Concurrency test: two simultaneous same-level actions, one rejected + audited | QA |
| PERF-1 | PERF | Dashboard/governance analytics must refresh <5s, screens load <2s at scale (thousands of incidents/month, multiple factories) — aggregation cost unproven. | 2 | 3 | 6 | k6 load test at production-representative volume | QA + Backend |
| TECH-1 | TECH | SLA automation (clocks/warnings/breach/auto-escalation) unimplemented beyond MVP's single `ON_TRACK` stage. | 3 | 2 | 6 | Time-based tests with mocked/fast-forwarded clocks | Backend + QA |
| OPS-2 | OPS | Deployment operations (env config, secrets, migrations, CI/CD, monitoring) is local-dev-stack only; no production pipeline exists. | 2 | 3 | 6 | Scaffold CI/CD quality gates (`*ci` workflow) before first prod deploy | DevOps + QA |

#### Medium-Priority Risks (Score 3-5)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation |
| --- | --- | --- | --- | --- | --- | --- |
| TECH-2 | TECH | Expanding workflow state machine (16 statuses/6 SLA stages vs MVP's 8/1) risks regressing working Approver/Resolver flows during migration. | 2 | 2 | 4 | Full state-transition regression suite around each expansion PR |
| BUS-2 | BUS | CAPA/root-cause resolution gating (RES-04/07) is a stub only; incidents could resolve without proper RCA/CAPA verification. | 2 | 2 | 4 | Resolution-blocking tests until RCA/CAPA criteria pass |

#### Low-Priority Risks (Score 1-2)

None identified — this test design focused on genuine, evidence-backed gaps rather than exhaustively scoring every feature; low-risk items are covered functionally in the QA coverage plan without a dedicated risk entry.

#### Risk Category Legend

- **TECH**: Technical/Architecture (flaws, integration, scalability)
- **SEC**: Security (access controls, auth, data exposure)
- **PERF**: Performance (SLA violations, degradation, resource limits)
- **DATA**: Data Integrity (loss, corruption, inconsistency)
- **BUS**: Business Impact (UX harm, logic errors, revenue)
- **OPS**: Operations (deployment, config, monitoring)

---

### NFR Testability Requirements

**Purpose:** Capture what architecture must provide so NFR validation can be automated later. This is planning guidance, not final evidence assessment.

| NFR Category | Threshold / Requirement | Current Design Support | Gap / Decision Needed | Planned Evidence |
| --- | --- | --- | --- | --- |
| Security | RBAC row-level enforcement; OIDC/SAML auth; confidentiality/identity-access audit | Partial — MVP has seeded personas only, no IdP integration | Architecture must define row-level permission model + IdP integration plan (SEC-1, SEC-3) | Authz test matrix, identity-access-audit assertions, IdP integration tests |
| Performance | Screens <2s load; dashboard refresh <5s; throughput ceiling undefined | Partial — UI thresholds defined, load ceiling unknown | Architecture/PM must define concurrent-user / RPS ceiling | k6 load test report, Lighthouse Core Web Vitals |
| Reliability | 99.9% uptime; durable writes before success response; audit path monitored separately; RTO/RPO and backup frequency/retention undefined | Partial — durability principle stated, no RTO/RPO/backup numbers | **Architecture/PM must define RTO/RPO and backup frequency/retention (OPS-1, blocker)** | Fault-injection test report; DR drill report (blocked until targets exist) |
| Maintainability | Not addressed in PRD NFR table (no coverage/duplication/vuln thresholds) | Unknown | Team must define coverage/duplication/vulnerability thresholds, or accept proposed defaults (≥80% coverage, <5% duplication, 0 critical/high vulns) | CI coverage/duplication/audit reports |

**Unknown thresholds:** RTO/RPO, backup frequency/retention (→ OPS-1 risk), load/throughput ceiling, offline queue size/duration limits, WCAG conformance level, data retention periods/regulatory regime, encryption-at-rest/secrets-management posture, maintainability thresholds. These are registered as clarification items, not guessed values.

**Assessment boundary:** Final PASS/CONCERNS/FAIL status belongs in `nfr-assess` after implementation evidence exists.

---

### Testability Concerns and Architectural Gaps

**🚨 ACTIONABLE CONCERNS - Architecture Team Must Address**

#### 1. Blockers to Fast Feedback (WHAT WE NEED FROM ARCHITECTURE)

| Concern | Impact | What Architecture Must Provide | Owner | Timeline |
| --- | --- | --- | --- | --- |
| **No test-data seeding API** | Cannot cheaply reach deep-lifecycle states (`PENDING_CLOSE_APPROVAL`, `BREACHED` SLA) for testing; forces full lifecycle traversal per test | Provide seeding/test-data endpoints (dev/staging only) to inject specific incident/SLA/workflow states | Backend | Pre-implementation |
| **No mock seams for external dependencies** | IdP (OIDC/SAML), object storage, malware scanner, and notification channels have no stated mock/stub interface — tests will be slow, flaky, or impossible to isolate | Provide dependency-injection points or sandbox/mock endpoints for IdP, storage, malware scan, notifications | Backend | Pre-implementation |
| **No sample API request/response documentation** | No OpenAPI/API contract artifact exists; QA has no ground truth for valid/invalid request shapes | Publish OpenAPI spec or equivalent with sample cURL/JSON requests per endpoint | Backend | Pre-implementation |
| **No distributed tracing / correlation IDs / RED metrics** | Cross-service failures (API → notification worker → audit writer) will be very hard to diagnose in tests or production | Implement W3C Trace Context / correlation IDs and expose RED metrics | Backend | Implementation phase |

**Example:**

- **No API for test data seeding** → Cannot parallelize tests → Provide POST `/api/v1/test-data/seed` endpoint (Backend, pre-implementation)

#### 2. Architectural Improvements Needed (WHAT SHOULD BE CHANGED)

1. **Test data segregation strategy**
   - **Current problem:** No tenant/factory-scoped test-data isolation is specified despite a multi-factory hierarchy that structurally supports it.
   - **Required change:** Enforce factory/department scoping consistently in all queries; support a test-specific header or synthetic factory for isolation.
   - **Impact if not fixed:** Test data pollutes production-adjacent analytics; cross-factory test interference.
   - **Owner:** Backend.
   - **Timeline:** Pre-implementation.

2. **Synthetic test-data generation for anonymous/PII-sensitive flows**
   - **Current problem:** No synthetic data strategy stated; reporter anonymity is a hard constraint (Sec 15.3), so real reporter identity must never appear in test fixtures.
   - **Required change:** Define a Faker-based synthetic data generation approach explicitly prohibited from using production data dumps.
   - **Impact if not fixed:** Risk of GDPR/PII violations from scrubbed-production-data test fixtures.
   - **Owner:** Backend + QA.
   - **Timeline:** Pre-implementation.

3. **Environment reset/teardown mechanism**
   - **Current problem:** No cleanup/reset mechanism specified for destructive tests.
   - **Required change:** Provide automated cleanup hooks or environment reset scripts.
   - **Impact if not fixed:** Environment rot; flaky, order-dependent test failures.
   - **Owner:** Backend + QA.
   - **Timeline:** Pre-implementation.

---

### Testability Assessment Summary

**📊 CURRENT STATE - FYI**

#### What Works Well

- ✅ Insert-only, immutable audit trail (`timeline_events`, `identity_access_audit`, `config_audit_log`) gives every workflow transition a deterministic, queryable ground truth for test assertions instead of inferring state from the UI.
- ✅ Idempotency keys (incident submission/offline sync) and optimistic concurrency (claims/decisions) are strong controllability primitives *if implemented as specified* — they turn duplicate-submission and race-condition bugs into deterministic, repeatable tests instead of flaky timing tests.
- ✅ Anonymous-by-construction funnel analytics (no FK to identity/device/IP) is a clean, testable negative-assertion target.
- ✅ Finite, enumerated state machines (16 incident statuses, 6 SLA stages, 22 timeline event types) give a bounded, testable transition graph instead of an open-ended state space.

#### Accepted Trade-offs (No Action Required)

For this phase, the following are acceptable:

- **No architecture/ADR document** - The PRD is detailed enough (functional requirements, data model, API groups, NFRs) to proceed with system-level test design; architecture context was inferred rather than blocking on a missing document. This should be revisited if deeper technical risk coverage (e.g., precise concurrency model, caching strategy) becomes necessary.
- **No browser/UI exploration performed** - This is a docs-only planning workspace with no running application; Playwright CLI exploration was skipped rather than blocking the test design. Should be revisited once a deployable environment exists.

This is acceptable for the current planning phase and should be revisited once implementation begins and an ADR or running environment becomes available.

---

### Risk Mitigation Plans (High-Priority Risks ≥6)

**Purpose**: Detailed mitigation strategies for all critical/high-priority risks (score ≥6). These risks MUST be addressed before production release.

#### SEC-1: RBAC + Confidentiality Enforcement (Score: 9) - CRITICAL

**Mitigation Strategy:**

1. Architecture defines a server-side row-level permission model (role × factory × department × incident ownership × confidentiality flag) before implementation begins.
2. Backend implements deny-by-default authorization at the controller/service boundary for every endpoint group (`/api/v1/incidents`, `/approvals`, `/resolver`, `/governance`, `/reports`).
3. QA builds a combined authz + confidentiality test matrix covering every role × action × ownership × confidentiality combination, plus identity-access-audit assertions on every protected-field view.

**Owner:** Backend + QA (design: Architect)
**Timeline:** Pre-implementation
**Status:** Planned
**Verification:** 100% pass rate on the authz/confidentiality test matrix; zero instances of protected identity visible to standard-user test accounts.

#### DATA-1: Offline Sync / Duplicate Incident Prevention (Score: 9) - CRITICAL

**Mitigation Strategy:**

1. Architecture/Backend defines the idempotency-key and payload-hash mechanism for offline draft submission.
2. Implement offline draft persistence surviving app reload and device restart.
3. QA builds a dedup test suite (duplicate submission via retried idempotency key) and reload/device-restart persistence E2E tests.

**Owner:** Backend + QA
**Timeline:** Pre-implementation
**Status:** Planned
**Verification:** Zero duplicate incidents created under retried/duplicate submission scenarios; drafts survive reload and device restart in E2E tests.

#### OPS-1: RTO/RPO and Backup Targets (Score: 9) - CRITICAL

**Mitigation Strategy:**

1. PM/Architect define concrete RTO and RPO values.
2. PM/Architect define backup frequency and retention period.
3. Once defined, QA designs a DR drill and backup-restore integrity test against those targets.

**Owner:** PM + Architect
**Timeline:** Pre-launch (blocks DR-related test design until resolved)
**Status:** Planned — currently blocked on stakeholder input
**Verification:** DR drill demonstrates recovery within defined RTO/RPO; backup restore test confirms data integrity within retention window.

#### SEC-3, DATA-2, DATA-3, BUS-1, PERF-1, TECH-1, OPS-2 (Score: 6 each) - HIGH

Mitigation strategies for these are captured concisely in the High-Priority Risks table above (Mitigation column); each requires an assigned owner and documented plan before release, per `risk-governance.md` mitigation-required threshold (score ≥6).

---

### Assumptions and Dependencies

#### Assumptions

1. The current Phase 1-3 MVP schema and codebase are the implementation baseline, not the final production boundary (PRD Sec 20).
2. PostgreSQL remains the source of truth for workflow state and audit events (PRD Sec 20).
3. Figma remains the visual design source for UI alignment (PRD Sec 20).
4. WCAG 2.1 AA is assumed as the accessibility baseline pending PM confirmation (not stated in PRD).
5. TLS 1.2+ and at-rest encryption are assumed as a security baseline pending explicit confirmation (not stated in PRD NFR table).

#### Dependencies

1. ADR/architecture document or equivalent technical decision record - would sharpen risk/testability assessment; not currently blocking but recommended.
2. RTO/RPO and backup frequency/retention definition - required before DR-related test design can proceed (OPS-1).
3. Concrete load/throughput ceiling - required before a definitive performance test plan can be finalized (PERF-1).

#### Risks to Plan

- **Risk**: No architecture document exists, so testability/risk conclusions are inferred rather than confirmed against explicit technical decisions.
  - **Impact**: Some testability concerns (e.g., mock seams, tracing) may already be planned in engineering's head but undocumented, leading to redundant clarification requests.
  - **Contingency**: Recommend generating a formal architecture doc via the Architect (Winston) before implementation begins; treat this test design's architecture inferences as provisional until confirmed.

---

**End of Architecture Document**

**Next Steps for Architecture Team:**

1. Review Quick Guide (🚨/⚠️/📋) and prioritize the 3 blockers (SEC-1, DATA-1, OPS-1)
2. Assign owners and timelines for all score ≥6 risks
3. Validate assumptions (WCAG level, encryption/secrets baseline) and dependencies
4. Provide feedback to QA on testability gaps (seeding API, mock seams, tracing)

**Next Steps for QA Team:**

1. Wait for pre-implementation blockers to be resolved
2. Refer to companion QA doc (`test-design-qa.md`) for the full test scenario coverage plan
3. Begin test infrastructure setup (factories, fixtures, environments) in parallel where possible
