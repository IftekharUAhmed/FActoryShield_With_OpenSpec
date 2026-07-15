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

# Test Design for QA: FactoryShield Production Readiness

**Purpose:** Test execution recipe for QA team. Defines what to test, how to test it, and what QA needs from other teams.

**Date:** 2026-07-08
**Author:** Murat (Master Test Architect, BMad TEA)
**Status:** Draft
**Project:** FactoryShield (bmad)

**Related:** See Architecture doc (`test-design-architecture.md`) for testability concerns and architectural blockers.

---

## Executive Summary

**Scope:** Production readiness testing for Reporter, Approver, Resolver, and Monitoring Governance workflows across the full incident lifecycle (submit → route → claim → approve/reject → assign → investigate → RCA → CAPA → resolve/escalate → close), plus cross-cutting security, audit, offline, and NFR validation.

**Risk Summary:**

- Total Risks: 12 (3 critical score = 9, 7 high score = 6, 2 medium score = 4)
- Critical Categories: SEC (RBAC/confidentiality/auth), DATA (offline sync, audit durability, evidence), OPS (DR targets, deployment)

**Coverage Summary:**

- P0 tests: ~16 (RBAC/confidentiality matrix, offline dedup, audit fault-injection, claim concurrency, resolve/CAPA gating, core happy path) — see calibration note in Test Coverage Plan
- P1 tests: ~31 (core workflows, SLA/escalation, notifications, reporting, plus items demoted from an over-broad initial P0 pass)
- P2 tests: ~6 (filters, device parity, localization, AI governance KPI)
- P3 tests: 0 identified (no low-risk/nice-to-have items were separated out at this planning stage)
- **Total**: ~53 tests (~2–3.5 weeks with 1 QA, ~1.25–2 weeks with 2 QAs); **2 additional scenarios (DR drill, backup-restore) are blocked** pending OPS-1 resolution

---

## Not in Scope

**Components or systems explicitly excluded from this test plan:**

| Item | Reasoning | Mitigation |
| --- | --- | --- |
| **AI-assisted suggestion accuracy/model quality** | PRD treats AI suggestions as advisory-only, human-validated (GOV-10); model quality is a product/ML concern, not a test-design item | Covered functionally as "AI suggestions marked advisory-only unless validated" (P2); accuracy itself tracked as a product KPI, not a test |
| **Final DR drill and backup-restore integrity test** | Cannot be designed meaningfully without RTO/RPO and backup frequency/retention targets (OPS-1) | Registered as a blocked risk (OPS-1); scenarios will be added once targets are defined |
| **Load/throughput ceiling beyond k6 baseline** | No concrete concurrency/RPS number exists in the PRD | k6 baseline test uses current MVP volume as floor; revisit once a ceiling is defined |

**Note:** Items listed here have been reviewed and flagged for stakeholder follow-up, not silently dropped.

---

## Dependencies & Test Blockers

**CRITICAL:** QA cannot proceed without these items from other teams.

### Backend/Architecture Dependencies (Pre-Implementation)

**Source:** See Architecture doc "Quick Guide" for detailed mitigation plans

1. **Row-level RBAC + confidentiality enforcement design (SEC-1)** - Backend + Architect - Pre-implementation
   - QA needs the finalized permission model (role × factory × department × ownership × confidentiality) to design the authz test matrix
   - Blocks: all P0 authz/confidentiality tests across Reporter/Approver/Governance

2. **Offline sync idempotency/dedup design (DATA-1)** - Backend + Architect - Pre-implementation
   - QA needs the idempotency-key/payload-hash contract to design dedup tests
   - Blocks: REP-04 offline test suite

3. **RTO/RPO and backup frequency/retention targets (OPS-1)** - PM + Architect - Pre-launch
   - QA needs concrete numbers before a DR drill or backup-restore test can be designed at all
   - Blocks: DR drill, backup-restore integrity test (currently unscheduled)

4. **Authorized identity-reveal capability + `identity_access_audit` (REP-05)** - Backend - Confirmed missing, not just undesigned
   - Verified 2026-07-08 by searching `FactoryShield.Application`/`FactoryShield.Api`/`FactoryShield.Infrastructure`: no `identity_access_audit` table/entity exists (the only audit entity is `ConfigAuditLog`, for admin config writes), and `Incident.SubmitterId` is never exposed by any endpoint or DTO — it's read internally only, for approver-ownership checks. There is currently no code path, endpoint, query parameter, or admin surface through which an authorized user can view protected/anonymous reporter identity at all.
   - Unlike SEC-1/DATA-1/OPS-1 above (which were blocked on a *design* decision), this is a **confirmed implementation gap**: the confidentiality-hiding half of REP-05 is built and verified (see `IncidentConfidentialityAndDedupTests` in Appendix A — identity is never exposed to anyone, authorized or not), but the authorized-reveal-and-audit half was never built.
   - Blocks: P0-005 (cannot test identity-reveal-audit behavior that doesn't exist)

### QA Infrastructure Setup (Pre-Implementation)

1. **Test Data Factories** - QA
   - Incident/Evidence/Approval/Assignment/CorrectiveAction factories with faker-based randomization
   - Auto-cleanup fixtures for parallel safety; must never use real reporter PII (synthetic data only, per confidentiality constraint)

2. **Test Environments** - QA
   - Local: Docker Compose with Spring Boot + PostgreSQL + Flyway migrations (mirrors current MVP stack)
   - CI/CD: Ephemeral environment per PR, seeded via test-data API (pending Backend to provide it — see Architecture doc blocker)
   - Staging: Production-representative data volume for k6/PERF-1 load testing

**Example factory pattern:**

```typescript
import { test } from '@seontechnologies/playwright-utils/api-request/fixtures';
import { expect } from '@playwright/test';
import { faker } from '@faker-js/faker';

test('incident submission creates exactly one incident @p0 @api', async ({ apiRequest }) => {
  const testIncident = {
    reference: `test-${faker.string.uuid()}`,
    category: 'SAFETY',
    severity: 'HIGH',
    description: faker.lorem.sentence(),
    observedAt: new Date().toISOString(),
  };

  const { status, body } = await apiRequest({
    method: 'POST',
    path: '/api/v1/incidents',
    body: testIncident,
  });

  expect(status).toBe(201);
  expect(body).toHaveProperty('reference');
});
```

---

## Risk Assessment

**Note:** Full risk details in Architecture doc. This section summarizes risks relevant to QA test planning.

### Critical Risks (Score = 9)

| Risk ID | Category | Description | Score | QA Test Coverage |
| --- | --- | --- | --- | --- |
| **SEC-1** | SEC | RBAC + confidentiality combined — irreversible identity-exposure failure mode | **9** | Full authz matrix (role × action × ownership × confidentiality); identity-access-audit assertions; funnel-anonymity schema checks |
| **DATA-1** | DATA | Offline sync not implemented — duplicate/lost safety incidents | **9** | Idempotency-key dedup suite; reload/device-restart persistence E2E |
| **OPS-1** | OPS | RTO/RPO and backup targets undefined | **9** | **Blocked** — no test possible until PM/Architect define targets |

### High-Priority Risks (Score = 6)

| Risk ID | Category | Description | Score | QA Test Coverage |
| --- | --- | --- | --- | --- |
| SEC-3 | SEC | Demo login vs required OIDC/SAML | 6 | Config/env gating test; IdP integration suite |
| DATA-2 | DATA | Audit write durability/insert-only enforcement | 6 | Fault-injection on audit writer |
| DATA-3 | DATA | Evidence handling (malware scan, hash, retry) | 6 | Evidence upload suite (reject/scan-pending/retry) |
| BUS-1 | BUS | Claim/decision race conditions | 6 | Concurrency test: simultaneous same-level actions |
| PERF-1 | PERF | Dashboard/analytics performance at scale | 6 | k6 load test at production-representative volume |
| TECH-1 | TECH | SLA automation unimplemented | 6 | Time-based tests with mocked/fast-forwarded clocks |
| OPS-2 | OPS | Deployment pipeline is local-dev-stack only | 6 | CI/CD pipeline dry-run tests (config, secrets, migration, rollback) |

### Medium/Low-Priority Risks

| Risk ID | Category | Description | Score | QA Test Coverage |
| --- | --- | --- | --- | --- |
| TECH-2 | TECH | Workflow state machine expansion regression risk | 4 | Full state-transition regression suite (16 statuses/6 SLA stages) |
| BUS-2 | BUS | CAPA/RCA resolution gating is a stub | 4 | Resolution-blocking tests until RCA/CAPA criteria pass |

---

## NFR Test Coverage Plan

**Purpose:** Map NFR requirements to planned validation work. This section defines what evidence QA should create or collect; it does not assign final PASS/CONCERNS/FAIL status.

| NFR Category | Requirement / Threshold | Planned Validation | Tool / Level | Evidence Artifact | Priority |
| --- | --- | --- | --- | --- | --- |
| Availability | 99.9% uptime, excl. planned maintenance | Post-launch synthetic monitoring/uptime checks | Monitoring | Uptime dashboard export | P1 |
| Performance (UI) | Screens <2s load; dashboard refresh <5s | Load test at production-representative volume + Core Web Vitals | k6 + Lighthouse | k6 summary + Lighthouse report | P1 (PERF-1; matches P1-017 in Test Coverage Plan) |
| Durability | Incident/evidence/workflow/audit writes durable before success response | Fault-injection (kill DB mid-write), assert no false success | API | Test report + DB write logs | P0 (DATA-2) |
| Reliability (audit path) | Audit writes insert-only, monitored separately from app logs | Fault-injection on audit writer, assert block-or-mark-failed | API | Test report | P0 (DATA-2) |
| Security | RBAC row-level + confidentiality + auth | Full authz/confidentiality matrix + IdP integration tests | API | Test matrix report | P0 (SEC-1, matches P0-015); P1 (SEC-3, matches P1-031 — demo-login gating has a workaround, see Test Coverage Plan calibration note) |
| Scalability | Multi-factory, thousands of incidents/month (no concrete ceiling) | k6 baseline using current MVP volume as floor | k6 | k6 report | P1 (partial — ceiling undefined) |
| Offline | Drafts survive reload/device restart (no max duration/queue size stated) | Reload/restart persistence tests | E2E | Test report | P0 (DATA-1, partial) |
| Accessibility | Keyboard nav, contrast, screen-reader labels (WCAG level unconfirmed — assuming AA) | axe-core automated scan + manual screen-reader spot check | axe-core | axe-core report + audit notes | P2 |
| Data retention | Configurable by category/evidence/regulation (no periods/regime named) | Deferred until regulatory scope is named | — | — | Blocked |
| Maintainability | Not addressed in PRD (defaulting to ≥80% coverage, <5% duplication, 0 critical/high vulns) | CI coverage/duplication/audit jobs | CI/static analysis | Coverage/duplication/audit reports | P2 (default, not confirmed) |
| RTO/RPO, Backup/Recovery | Undefined | — | — | — | **Blocked (OPS-1)** |

**Missing thresholds or evidence sources:** RTO/RPO, backup frequency/retention (OPS-1 blocker), load/throughput ceiling, offline queue/duration limits, WCAG conformance level, data retention periods/regulatory regime, encryption-at-rest/secrets-management posture, maintainability thresholds. These require stakeholder clarification before `nfr-assess` can produce a real PASS/CONCERNS/FAIL decision on them.

---

## Entry Criteria

**QA testing cannot begin until ALL of the following are met:**

- [ ] SEC-1 (RBAC + confidentiality model), DATA-1 (offline sync design), and OPS-1 (RTO/RPO/backup targets) resolved or explicitly waived
- [ ] Test environments provisioned and accessible (local, CI, staging)
- [ ] Test data factories ready (synthetic data only — no real reporter PII)
- [ ] Test-data seeding API and external-dependency mock seams available (see Architecture doc testability gaps)
- [ ] Feature deployed to test environment

## Exit Criteria

**Testing phase is complete when ALL of the following are met:**

- [ ] All P0 tests passing (100%)
- [ ] All P1 tests passing (≥95%, or failures triaged and accepted)
- [ ] No open high-severity bugs on SEC-1, DATA-1, or OPS-1 scenarios
- [ ] Test coverage agreed as sufficient by QA Lead and Dev Lead
- [ ] k6 performance baselines met for PERF-1 (dashboard <5s, screens <2s) at production-representative volume
- [ ] All score ≥6 risks have a documented mitigation status (mitigated, in-progress with owner/deadline, or formally waived)

---

## Test Coverage Plan

**IMPORTANT:** P0/P1/P2/P3 = **priority and risk level** (what to focus on if time-constrained), NOT execution timing. See "Execution Strategy" for when tests run.

### P0 (Critical)

**Criteria:** Blocks core functionality + High risk (≥6) + No workaround + Affects majority of users

**Calibration note:** An initial pass over-classified P0 (~47% of scenarios) by including items already covered by the authz matrix, or items with a practical workaround. Applying strict P0 criteria (per `test-priorities-matrix.md` and this workflow's own anti-pattern guidance) brought P0 down to ~30% of scenarios. That is still above the typical ~10% guideline for general SaaS work — justified here because the domain is a safety-incident/compliance platform where SEC-1 (irreversible identity exposure) and DATA-1 (lost/duplicated safety reports) carry consequences a typical feature doesn't.

| Test ID | Requirement | Test Level | Risk Link | Notes |
| --- | --- | --- | --- | --- |
| P0-001 | REP-02: happy-path submit creates exactly one incident + timeline event | E2E | — | Core lifecycle entry point |
| P0-002 | REP-04: duplicate submission blocked via idempotency key/payload hash | API | DATA-1 | Blocked on offline design |
| P0-003 | REP-04: offline draft survives reload/device restart, syncs without duplication | E2E | DATA-1 | Blocked on offline design |
| P0-004 | REP-05: standard user cannot view protected/anonymous identity | API | SEC-1 | **Resolved/Passing** — covered by `GetByReference_never_exposes_submitter_identity_even_for_an_authorized_caller` (Appendix A). That test proves the stronger case (no caller at all, including an authorized Resolver, can currently see identity), which necessarily covers what P0-004 asks (standard users specifically cannot). **Maintenance note:** the test's "authorized role can't see it either" assertion is only true because the authorized-reveal capability (P0-005) doesn't exist yet. Once P0-005 ships, that specific assertion must change to allow reveal for authorized roles while still asserting denial for standard users — if this test starts failing on the Resolver/authorized-role case after P0-005 lands, that's expected, not a regression. |
| P0-005 | REP-05: authorized identity view writes identity_access_audit | API | SEC-1 | **BLOCKED — confirmed implementation gap** (verified 2026-07-08: no identity-reveal endpoint/path and no `identity_access_audit` table/entity exist anywhere in the codebase; not merely undesigned, not yet built). Cannot write this test until Backend implements the capability. |
| P0-006 | APR-03: concurrent same-level claim/decision — one rejected + audited | API | BUS-1 | |
| P0-007 | APR-05: approve + assignment updates status/timeline atomically | E2E | — | |
| P0-008 | APR-09: SLA-based auto-escalation fires after breach/grace window | API | TECH-1 | |
| P0-009 | APR-11: every approver action recorded immutably | API | DATA-2 | |
| P0-010 | RES-04: resolution blocked until root cause selected | API | BUS-2 | |
| P0-011 | RES-06: evidence upload hash/scan-pending/retry/timeline linkage | API | DATA-3 | |
| P0-012 | RES-07: resolve blocked until CAPA/evidence criteria pass | API | BUS-2 | |
| P0-013 | GOV-02: forced audit-write failure blocks/marks operation, never silent | API | DATA-2 | |
| P0-014 | GOV-07: funnel events contain no FK to user/device/IP/identity | API | SEC-1 | |
| P0-015 | Full authz matrix: role × action × ownership × confidentiality, deny-by-default | API | SEC-1 | |
| P0-016 | Fault-injection: DB write fails mid-transaction on incident/evidence/decision write | API | Durability | |

**Total P0:** ~16 tests

---

### P1 (High)

**Criteria:** Important features + Medium risk (3-4) + Common workflows + Workaround exists but difficult

| Test ID | Requirement | Test Level | Risk Link | Notes |
| --- | --- | --- | --- | --- |
| P1-001 | REP-01: allowed entry modes configurable per factory/category | API | — | |
| P1-002 | REP-03: supported evidence types accepted and linked | API | DATA-3 | |
| P1-003 | REP-06: valid QR prefills factory/department/line/area/machine | API | — | |
| P1-004 | REP-07: confirmation ID + simplified status shown | E2E | — | |
| P1-005 | REP-07: rejection reason + clarification/dispute path | E2E | — | |
| P1-006 | REP-08: report-on-behalf stores creator/affected separately | API | — | |
| P1-007 | APR-07: request-info triggers configurable SLA pause/resume | API | TECH-1 | |
| P1-008 | APR-08: reassign records reason + timeline | API | — | |
| P1-009 | APR-09: manual escalation carries full context | API | TECH-1 | |
| P1-010 | APR-10: notification trigger matrix + non-mutable critical notifications | API | — | |
| P1-011 | RES-01: assignment queue shows required context | API | — | |
| P1-012 | RES-02: detail includes submission/evidence/comments/timeline | API | — | |
| P1-013 | RES-03: investigation notes/findings/checklist persist after reload | API | — | |
| P1-014 | RES-05: CAPA created with owner/due date/priority/verification/progress/cost | API | — | |
| P1-015 | RES-08: escalate with mandatory reason; SLA breach auto-escalates | API | TECH-1 | |
| P1-016 | RES-09: verified CAPA locks from further edits | API | — | |
| P1-017 | GOV-03: dashboard counters correct by all dimensions | API | PERF-1 | |
| P1-018 | GOV-05: escalation view shows rules/levels/SLA/notification history/ack | API | TECH-1 | |
| P1-019 | GOV-06: analytics/report datasets correct and exportable | API | — | |
| P1-020 | GOV-09: config changes logged with actor/old/new/approval | API | — | |
| P1-021 | Full state-transition regression across all 16 statuses/6 SLA stages | E2E | TECH-2 | |
| P1-022 | CI/CD pipeline: config, secrets, migrations, rollback on health-check failure | CI | OPS-2 | |
| P1-023 | REP-02: missing required fields blocks submit (has a workaround — user resubmits) | API | — | Demoted from P0 |
| P1-024 | REP-03: unsupported/unsafe evidence file rejected | API | DATA-3 | Demoted from P0 |
| P1-025 | APR-01: queue shows only incidents routed to caller's role/level | API | SEC-1 | Demoted from P0 — core deny-by-default behavior already covered by P0-015 authz matrix |
| P1-026 | APR-04: detail view respects confidentiality rules | API | SEC-1 | Demoted from P0 — covered by P0-015 authz matrix |
| P1-027 | APR-06: reject requires reason, updates reporter-visible status | API | — | Demoted from P0 |
| P1-028 | GOV-01: chronological timeline complete and accurate | API | DATA-2 | Demoted from P0 — read/observability path, not a write-integrity gate |
| P1-029 | GOV-04: SLA clocks track all stages with correct policy-version pinning | API | TECH-1 | Demoted from P0 — underlying mechanism for P0-008, not independently blocking |
| P1-030 | GOV-08: protected identity views logged and reviewable, standard users blocked | API | SEC-1 | Demoted from P0 — covered by P0-005/P0-015. **Inherits P0-005's blocker**: the "protected identity view" half of this requirement has no implementation to test against either (see Dependencies & Test Blockers item 4). |
| P1-031 | Demo-login endpoint unreachable outside demo/local environment | API | SEC-3 | Demoted from P0 — SEC-3 is a score-6 risk, and an environment-config workaround exists |

**Total P1:** ~31 tests

---

### P2 (Medium)

**Criteria:** Secondary features + Low risk (1-2) + Edge cases + Regression prevention

| Test ID | Requirement | Test Level | Risk Link | Notes |
| --- | --- | --- | --- | --- |
| P2-001 | REP-06: invalid/expired QR shows error, manual fallback | API | — | |
| P2-002 | REP-09: reporter flow renders in configured languages incl. Bangla-first | E2E | — | |
| P2-003 | APR-02: filter combinations return correct subsets | API | — | |
| P2-004 | APR-02: mobile/tablet/desktop expose equivalent actions | E2E | — | |
| P2-005 | RES-10: resolver monitors open/in-progress/completed/overdue/verified actions | API | — | |
| P2-006 | GOV-10: AI suggestions marked advisory-only unless human-validated | API | — | |

**Total P2:** ~6 tests

---

### P3 (Low)

None identified at this planning stage — no scenario was assessed as purely nice-to-have/exploratory/benchmark-only. Revisit once implementation surfaces genuinely low-risk edge cases.

---

## Execution Strategy

**Philosophy:** Run everything in PRs unless there's significant infrastructure overhead. Playwright with parallelization is extremely fast (100s of tests in ~10-15 min).

**Organized by TOOL TYPE:**

### Every PR: Playwright Tests (~10-15 min)

**All functional tests** (from any priority level):

- All P0/P1 API-level functional tests (Reporter/Approver/Resolver/Governance happy-path + validation + core authz matrix cases), unit tests, fast integration tests
- Total: ~47 Playwright tests (P0 + P1, minus the two SLA-clock/full-regression suites that need longer runtime)

**Why run in PRs:** Fast feedback, no expensive infrastructure

### Nightly: Time-Based, Full-Regression & Evidence-Pipeline Tests (~30-60 min)

- Full E2E regression across cross-role lifecycle journeys
- SLA time-based tests (mocked/fast-forwarded clocks) — P0-008, P1-007, P1-009, P1-015, P1-018, P1-029
- Full state-transition regression (P1-021, TECH-2)
- Evidence pipeline tests requiring a real/staged malware scanner (P0-011)

**Why defer to nightly:** Longer-running, needs staged dependencies (malware scanner), broader regression scope than a PR needs

### Weekly: k6 Performance, Chaos & Long-Running (~hours)

- k6 load/performance tests at production-representative volume (PERF-1, P1-017 backing evidence)
- Full accessibility scan (axe-core, P2)
- Audit fault-injection chaos suite at larger scale (DATA-2, beyond the PR-level fault-injection smoke test)
- CI/CD deployment pipeline dry-runs (OPS-2, P1-022)

**Why defer to weekly:** Expensive infrastructure, long-running, infrequent validation sufficient

**Manual/blocked tests** (excluded from automation for now):

- DR drill (RTO/RPO validation) — blocked on OPS-1
- Backup-restore integrity test — blocked on OPS-1
- Documentation validation — manual

---

## QA Effort Estimate

**QA test development effort only** (excludes DevOps, Backend, Data Eng work):

| Priority | Count | Effort Range | Notes |
| --- | --- | --- | --- |
| P0 | ~16 | ~30–45 hours | Complex setup: authz/confidentiality matrix, offline dedup, audit fault-injection, concurrency |
| P1 | ~31 | ~40–60 hours | Standard coverage: workflow API tests, SLA time-based tests, state-machine regression |
| P2 | ~6 | ~15–25 hours | Filters, device parity, localization, AI governance KPI |
| P3 | 0 | — | None identified yet |
| **Total** | ~53 | **~85–130 hours (~2–3.5 weeks, 1 QA)** | Assumes test-data seeding API and mock seams exist (see Architecture doc blockers) |

**Assumptions:**

- Includes test design, implementation, debugging, CI integration
- Excludes ongoing maintenance (~10% effort)
- Assumes test infrastructure (factories, fixtures, seeding API) is ready — currently a testability gap, see Architecture doc

**Dependencies from other teams:**

- See "Dependencies & Test Blockers" section for what QA needs from Backend, PM/Architect, DevOps

---

## Tooling & Access

| Tool or Service | Purpose | Access Required | Status |
| --- | --- | --- | --- |
| xUnit + Microsoft.AspNetCore.Mvc.Testing | API/integration test execution (`WebApplicationFactory<Program>`) | Repo access, CI runner | ✅ In place — `FactoryShield.Tests` |
| Testcontainers.PostgreSql | Real-Postgres isolation for Integration/Api tests (no shared dev DB) | Docker (or Docker-compatible engine) on dev machine + CI runner | ✅ In place |
| FluentAssertions | Explicit, readable test assertions | Repo access | ✅ In place |
| Moq | Mocking Application-layer abstractions for MediatR handler unit tests | Repo access | ✅ In place |
| Bogus | Realistic, collision-free test data factories | Repo access | ✅ In place |
| k6 | Load/performance testing (PERF-1) | Staging environment at production-representative volume | Pending |
| axe-core | Accessibility scanning | CI integration | Pending |
| Malware scan sandbox/mock | Evidence upload testing (DATA-3) | Sandboxed scanner endpoint | Pending — testability gap, see Architecture doc |
| OIDC/SAML test IdP | Auth integration testing (SEC-3) | Test tenant/sandbox IdP | Pending |

**Access requests needed (if any):**

- [ ] Staging environment provisioned with production-representative data volume for k6
- [ ] Sandbox IdP tenant for OIDC/SAML integration tests
- [ ] Sandboxed/mock malware-scan endpoint

---

## Interworking & Regression

**Services and components impacted by this feature:**

| Service/Component | Impact | Regression Scope | Validation Steps |
| --- | --- | --- | --- |
| **Spring Boot API (incidents/approvals/resolver/governance)** | All endpoints expand from MVP scope to full production RBAC/SLA/audit model | Full existing MVP endpoint suite (auth, incidents, approvals, resolver, governance) | Re-run MVP regression suite after each RBAC/SLA/audit change |
| **Angular frontend** | New screens (Escalation Management, Analytics/Reports, Admin config) plus RBAC-aware rendering | Existing Reporter/Approver/Resolver screens | E2E smoke pass on all existing screens after RBAC wiring |
| **PostgreSQL schema** | Significant expansion (SLA clocks, escalations, audit tables, identity access audit, funnel events) | Flyway migration correctness on top of existing MVP tables | Migration test: apply new migrations on a copy of MVP data, verify no data loss |

**Regression test strategy:**

- Every new production entity/table must be validated via Flyway migration tests against a snapshot of current MVP data before merging.
- Cross-team coordination needed between Backend and QA whenever the workflow state machine (TECH-2) is expanded, since claim/approve/resolve regression risk is shared.

---

## Appendix A: Code Examples & Tagging

**xUnit + `WebApplicationFactory` examples** (matching the real fixtures in `FactoryShield.Tests`: `ApiTestBase`, `FactoryShieldWebAppFactory`, `JwtTestTokenFactory`, `UserFactory`/`IncidentFactory`):

```csharp
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FactoryShield.Domain.Enums;
using FactoryShield.Infrastructure.Persistence;
using FactoryShield.Tests.Fixtures;
using FactoryShield.Tests.Helpers;
using FactoryShield.Tests.TestData.Factories;
using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace FactoryShield.Tests.Api;

public sealed class IncidentConfidentialityAndDedupTests : ApiTestBase
{
    public IncidentConfidentialityAndDedupTests(PostgresContainerFixture fixture) : base(fixture)
    {
    }

    // P0 critical test — SEC-1 (confidentiality enforcement)
    [Trait("Priority", "P0")]
    [Trait("Layer", "Api")]
    [Trait("Risk", "Security")]
    [Fact]
    public async Task GetByReference_never_exposes_submitter_identity_even_for_an_authorized_caller()
    {
        // Given: a confidential incident, seeded directly via the DB
        string reference;
        using (var scope = Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
            var submitter = UserFactory.Create();
            db.Users.Add(submitter);
            var incident = IncidentFactory.Create(submitter.Id, isConfidential: true);
            db.Incidents.Add(incident);
            await db.SaveChangesAsync();
            reference = incident.Reference;
        }

        // When: a caller authorized to view incident detail (Resolver) requests it
        var token = JwtTestTokenFactory.IssueToken(Guid.NewGuid(), "resolver1", [RoleName.Resolver]);
        Client.DefaultRequestHeaders.Authorization = new("Bearer", token);
        var response = await Client.GetAsync($"/api/v1/incidents/{reference}");

        // Then: the response never carries submitter/reporter identity fields.
        // Confidentiality is enforced at the read-model boundary — IncidentSummary
        // has no SubmitterId property — not by role-conditional field masking.
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        doc.RootElement.TryGetProperty("submitterId", out _).Should().BeFalse();
        doc.RootElement.TryGetProperty("reporterIdentity", out _).Should().BeFalse();
    }

    // P0 critical test — DATA-1 (offline dedup via idempotency key)
    [Trait("Priority", "P0")]
    [Trait("Layer", "Api")]
    [Trait("Risk", "Data")]
    [Fact]
    public async Task Duplicate_offline_submission_with_the_same_idempotency_key_is_deduplicated()
    {
        // Given: an authenticated submitter
        FactoryShield.Domain.Entities.AppUser submitter;
        using (var scope = Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
            submitter = UserFactory.Create();
            db.Users.Add(submitter);
            await db.SaveChangesAsync();
        }
        var token = JwtTestTokenFactory.IssueToken(submitter.Id, submitter.Username!, [RoleName.Reporter]);
        Client.DefaultRequestHeaders.Authorization = new("Bearer", token);

        var idempotencyKey = Guid.NewGuid().ToString();
        var payload = new
        {
            factoryId = Guid.NewGuid(),
            category = IncidentCategory.Safety,
            severity = Severity.High,
            observedAtUtc = DateTime.UtcNow,
            description = "test",
            idempotencyKey,
        };

        // When: the same offline-queued submission is retried (network retry, app relaunch, etc.)
        var first = await Client.PostAsJsonAsync("/api/v1/incidents", payload);
        var second = await Client.PostAsJsonAsync("/api/v1/incidents", payload);

        // Then: no duplicate incident is created. Both calls return 201 — the handler
        // replays the existing aggregate's result on an idempotency-key hit rather than
        // signaling a different status code — but the returned id/reference are identical,
        // proving a single row exists.
        first.StatusCode.Should().Be(HttpStatusCode.Created);
        second.StatusCode.Should().Be(HttpStatusCode.Created);
        var firstBody = await first.Content.ReadFromJsonAsync<CreateIncidentResponse>();
        var secondBody = await second.Content.ReadFromJsonAsync<CreateIncidentResponse>();
        secondBody!.id.Should().Be(firstBody!.id);
        secondBody.reference.Should().Be(firstBody!.reference);
    }

    private sealed record CreateIncidentResponse(Guid id, string reference);
}
```

**Run by trait (xUnit's tagging equivalent) for selective execution:**

```bash
# Run only P0 tests
dotnet test --filter "Priority=P0"

# Run P0 + P1 tests
dotnet test --filter "Priority=P0|Priority=P1"

# Run only security-risk tests
dotnet test --filter "Risk=Security"

# Run only the Api layer
dotnet test --filter "Layer=Api"

# Run all tests in PR (default)
dotnet test
```

---

## Appendix B: Knowledge Base References

- **Risk Governance**: `risk-governance.md` - Risk scoring methodology
- **Probability-Impact Scale**: `probability-impact.md` - P×I threshold definitions
- **Test Priorities Matrix**: `test-priorities-matrix.md` - P0-P3 criteria
- **Test Levels Framework**: `test-levels-framework.md` - E2E vs API vs Unit selection
- **NFR Criteria**: `nfr-criteria.md` - Security/Performance/Reliability/Maintainability gate matrix
- **Test Quality**: `test-quality.md` - Definition of Done (no hard waits, <300 lines, <1.5 min)
- **ADR Quality Readiness Checklist**: `adr-quality-readiness-checklist.md` - 8-category/29-criteria testability framework used for architecture gap analysis

---

**Generated by:** BMad TEA Agent (Murat)
**Workflow:** `bmad-testarch-test-design`
**Version:** 4.0 (BMad v6)
