---
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-07-08'
inputDocuments:
  - docs/FACTORYSHIELD_PRD.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/risk-governance.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/probability-impact.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/test-levels-framework.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/test-priorities-matrix.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/nfr-criteria.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/test-quality.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/adr-quality-readiness-checklist.md
---

# Test Design Progress

## Step 1: Detect Mode & Prerequisites

**Mode:** System-Level Test Design

**Rationale:**
- User confirmed intent: System-level (PRD only).
- Inputs available: `docs/FACTORYSHIELD_PRD.md` (Production PRD v1.0, 2026-07-07).
- Inputs missing: No ADR or architecture decision records; no dedicated architecture/tech-spec document; no epic/story files; no `sprint-status.yaml`.

**Gap flagged:** Proceeding without a formal ADR/architecture doc. Architecture context will be inferred from the PRD's stated stack (Spring Boot, Angular, PostgreSQL) and persona/workflow descriptions. Risk and NFR assessment quality may be limited until an architecture doc is provided — recommend generating one via the Architect (Winston) if deeper technical risk coverage is needed.

**Prerequisite check:** PASS (with noted gap) — proceeding per user direction.

## Step 2: Load Context & Knowledge Base

**Config:** tea_use_playwright_utils=true, tea_use_pactjs_utils=false, tea_pact_mcp=none, tea_browser_automation=auto, test_stack_type=auto, risk_threshold=p1

**Detected stack:** No source repository present in this workspace (docs-only planning project). Stack inferred from PRD Section 7/11/12: **fullstack** — Spring Boot REST API (Flyway migrations, PostgreSQL), Angular 17 frontend. Browser exploration skipped (no running app/URL).

**PRD sections extracted:**
- Personas & needs (Sec 5): Reporter, Approver, Resolver, Monitoring Governance
- Core Lifecycle (Sec 6): submit -> route -> claim -> approve/reject -> assign -> investigate -> RCA -> CAPA -> resolve/escalate -> close
- MVP baseline & endpoints (Sec 7): Phase 1-3 implemented endpoints (demo auth, incidents, approvals, resolver, governance)
- Functional Requirements REP-01..09, APR-01..11, RES-01..10, GOV-01..10 (Sec 8) + user stories with Given/When/Then AC (Sec 8.5)
- Workflow States (Sec 9): 16 production incident statuses (MVP only supports 8); 6 SLA stages (MVP only has ON_TRACK); 22 timeline event types
- Data Architecture (Sec 10): production ERD/entities incl. audit, SLA clocks, escalations, identity_access_audit, config_audit_log, funnel_events (anonymous-by-construction)
- API Architecture (Sec 11): /api/v1, idempotency keys, RBAC guard at controller/service boundary, optimistic concurrency for claims
- Frontend requirements (Sec 12): responsive screens, offline banners, confidentiality reveal-with-reason
- Reporting/Analytics (Sec 13), Notifications (Sec 14): trigger matrix, non-mutable critical notifications, delivery retry log
- Security/Privacy/Compliance (Sec 15): OIDC/SAML auth, server-side authz, confidentiality + identity_access_audit, audit failure must block/mark operation
- NFRs (Sec 16): Availability 99.9% (excl. planned maintenance); Performance screens <2s, dashboard refresh <5s; Durability (incident/evidence/workflow/audit writes durable before success response, audit path monitored separately); Scalability (multi-factory, thousands of incidents/month); Offline durability across reload/restart; Accessibility; Localization; Observability; Backup/Recovery (tested, no frequency/retention defined); Data retention (configurable, not yet specified)
- Production Gaps vs MVP (Sec 17): large gap table — RBAC, evidence object storage, offline sync, confidentiality, SLA automation, notifications, governance exports, deployment ops all currently absent/partial
- Acceptance Criteria for Production Readiness (Sec 19): 10 top-level gate criteria
- Assumptions (Sec 20): explicitly confirms **no architecture diagram file exists** in the workspace — corroborates the gap flagged in Step 1

**User-confirmed NFR thresholds (beyond PRD Sec 16 table):**
- Availability: 99.9% uptime, excluding planned maintenance
- Performance: operational screens <2s load (normal factory network); dashboard refresh <5s
- Durability: incident/evidence/workflow-decision/audit writes must be durable before success response; audit write path monitored separately from app logs

**Confirmed genuine gaps (no value to assume):**
- RTO/RPO: not defined anywhere in PRD
- Backup/recovery: only "must be tested" — no frequency or retention number specified

**Knowledge fragments loaded:** risk-governance.md, probability-impact.md, test-levels-framework.md, test-priorities-matrix.md, nfr-criteria.md, test-quality.md, adr-quality-readiness-checklist.md (all core/extended System-Level required set). playwright-cli.md not loaded (no browser target to explore in this docs-only workspace).

## Step 3: Testability & Risk Assessment

### 🚨 Testability Concerns (System-Level)

**Controllability:**
- No test-data seeding APIs or fixtures specified (PRD is silent) — creating incidents in specific workflow states (e.g., `PENDING_CLOSE_APPROVAL`, `BREACHED` SLA) for testing will require either full lifecycle traversal or seeding endpoints that don't yet exist. Gap vs ADR checklist 1.3.
- No mock/stub seams called out for external dependencies: IdP (OIDC/SAML), object storage, malware scan service, notification channels (email/push/SMS). Gap vs ADR checklist 1.1.
- Idempotency keys for incident submission/offline sync (Sec 11) and optimistic concurrency for claims/decisions (Sec 11) are strong controllability primitives *if implemented as specified* — they make duplicate-submission and race-condition tests deterministic rather than timing-dependent.
- No sample request/response documentation (cURL/JSON) exists yet since there's no OpenAPI/API contract artifact. Gap vs ADR checklist 1.4.

**Observability:**
- Immutable `timeline_events` with actor/timestamp/before-after state (Sec 8.4, 10.4) is a strong observability primitive — lifecycle assertions can be made deterministically by querying timeline rather than inferring state from UI.
- SLA clocks store policy version to prevent recalculation drift (Sec 10.4) — good for reproducible SLA testing across policy changes.
- No distributed tracing / correlation ID / RED metrics requirement stated anywhere in the PRD. Gap vs ADR checklist 6.1/6.3 — will make cross-service failure diagnosis (API → notification worker → audit writer) hard to test or debug.

**Reliability (isolation/reproducibility/parallel safety):**
- No test-data segregation strategy stated (e.g., tenant/factory-scoped test headers) despite a multi-factory hierarchy that structurally supports it. Gap vs ADR checklist 2.1.
- No synthetic data generation strategy stated — notable because reporter anonymity/PII protection is a hard constraint (Sec 15.3), so test fixtures must never use real reporter identity. Gap vs ADR checklist 2.2.
- No environment reset/teardown mechanism specified. Gap vs ADR checklist 2.3.

### ✅ Testability Assessment Summary (already strong)

- Insert-only, immutable audit trail (timeline, identity access, config) gives every workflow transition a deterministic, queryable ground truth for assertions.
- Idempotency keys + optimistic concurrency (if implemented per spec) turn two of the hardest classes of bugs (duplicate submission, race-condition claims) into controllable, repeatable test scenarios instead of flaky timing tests.
- Anonymous-by-construction funnel analytics (no FK to identity) is a testable negative-assertion target (verify absence of PII in funnel tables).
- Clear, enumerated state machines (16 incident statuses, 6 SLA stages, 22 timeline event types) give a finite, testable transition graph instead of an open-ended state space.

### Architecturally Significant Requirements (ASRs)

| ASR | Status |
| --- | --- |
| Immutable/insert-only audit path with block-or-mark-failed semantics on write failure | ACTIONABLE |
| Claim locking / duplicate-decision prevention via optimistic concurrency | ACTIONABLE |
| Anonymous/confidential reporter identity protection + anonymous-by-construction funnel analytics | ACTIONABLE |
| Offline drafts + idempotent sync surviving reload/device restart | ACTIONABLE |
| SLA automation (clocks, warnings, breach, policy-version, auto-escalation) | ACTIONABLE |
| RBAC enforced server-side across all controllers, row-level visibility | ACTIONABLE |
| Evidence handling (malware scan, hash, retry, storage key, visibility scope) | ACTIONABLE |
| Notification trigger matrix, non-mutable critical notifications, delivery retry log | ACTIONABLE |
| Reporting/export respecting RBAC + confidentiality + row-level visibility | ACTIONABLE |
| Accessibility (keyboard nav, contrast, screen-reader labels) | FYI |
| Localization (configurable languages, Bangla-first) | FYI |

### Risk Assessment Matrix

Scoring: Probability 1(unlikely)-3(likely) × Impact 1(minor)-3(critical) = Score 1-9. ≥6 requires mitigation; =9 is an automatic gate blocker (per `risk-governance.md`/`probability-impact.md`).

| ID | Category | Risk | P | I | Score | Level | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SEC-1 | SEC | **Combined RBAC + confidentiality risk.** RBAC is currently seeded personas/session context only (MVP), and confidentiality/anonymous-identity protection has only "partial UI/form support" (Sec 17) — vs required server-side permission matrix with row-level visibility (Sec 17) and protected-identity model + access audit (REP-05, Sec 15.3). Row-level RBAC *is* the enforcement mechanism for confidentiality, so these are one underlying gap, not two: a broken authz boundary is how protected reporter identity leaks. The Non-Goals section explicitly forbids reverse-linkable anonymous identity (Sec 4), and this failure mode is **irreversible** — once identity is exposed it cannot be walked back — which undermines the core reason the anonymous-reporting feature exists. | 3 | 3 | 9 | CRITICAL (BLOCK) | Design a combined authz + confidentiality test matrix (role × action × ownership × confidentiality flag) before RBAC implementation; server-side deny-by-default tests; identity-access-audit assertion tests on every protected-field view; negative tests proving standard users cannot see restricted identity even via authz edge cases | Backend + QA |
| DATA-1 | DATA | Offline sync (REP-04) is "not implemented" per Sec 17; without working idempotency keys/payload hashes, offline factory-floor reports risk duplication or silent loss of real safety incidents. | 3 | 3 | 9 | CRITICAL (BLOCK) | Idempotency-key dedup test suite + reload/device-restart persistence tests before offline rollout | Backend + QA |
| OPS-1 | OPS | RTO/RPO and backup/retention frequency are undefined anywhere in the PRD (confirmed gap, not assumed). No way to validate DR readiness without targets. | 3 | 3 | 9 | CRITICAL (BLOCK) | Escalate to PM/Architect to define RTO/RPO and backup frequency/retention before production go-live gate | PM + Architect |
| SEC-3 | SEC | Auth is DB-backed demo login (MVP) vs required OIDC/SAML enterprise IdP; demo login must be disabled outside demo/local (Sec 15.1, Sec 17). | 2 | 3 | 6 | HIGH | Config/env test verifying demo auth is unreachable in staging/prod; IdP integration test suite | Backend + QA |
| DATA-2 | DATA | Audit durability/insert-only enforcement (GOV-02, Sec 15.4) not yet built; if audit write silently fails, compliance trail breaks without anyone noticing. | 2 | 3 | 6 | HIGH | Fault-injection tests: force audit-write failure, assert source operation blocks or is explicitly marked failed (never silent) | Backend + QA |
| DATA-3 | DATA | Evidence handling is "metadata only" (MVP) vs required object storage + malware scan + retry + hash (Sec 17, RES-06). | 3 | 2 | 6 | HIGH | Evidence upload test suite: malformed/unsafe file rejection, malware-scan-pending state, retry-on-failure | Backend + QA |
| BUS-1 | BUS | Claim/decision race conditions (APR-03) — duplicate same-level claims/decisions must be blocked; optimistic concurrency not yet proven. | 2 | 3 | 6 | HIGH | Concurrency test: two same-level approvers act simultaneously, assert one is rejected with conflict + audit record | QA |
| PERF-1 | PERF | Dashboard/governance analytics must refresh within 5s and screens load within 2s (Sec 16) across "thousands of incidents per month" and multiple factories — aggregation cost unproven at scale. | 2 | 3 | 6 | HIGH | k6 load test against production-representative data volume before go-live; treat as release-gate evidence, not Playwright | QA + Backend |
| TECH-1 | TECH | SLA automation (clocks/warnings/breach/auto-escalation) is unimplemented beyond MVP's single `ON_TRACK` stage (Sec 9.2, 17). | 3 | 2 | 6 | HIGH | Time-based test design using mocked/fast-forwarded clocks for warning/breach/escalation transitions per policy version | Backend + QA |
| OPS-2 | OPS | Deployment operations (env config, secrets, migrations, CI/CD, monitoring) is "local dev stack" only (Sec 17); no production deployment pipeline exists yet. | 2 | 3 | 6 | HIGH | Scaffold CI/CD quality gates (see `*ci` workflow) before first production deploy attempt | DevOps + QA |
| TECH-2 | TECH | Expanding workflow state machine (16 statuses / 6 SLA stages vs MVP's 8/1) risks regressing already-working Approver/Resolver flows during migration. | 2 | 2 | 4 | MEDIUM (MONITOR) | Full state-transition regression suite run before/after each status-machine expansion PR | Backend + QA |
| BUS-2 | BUS | CAPA/root-cause resolution gating (RES-04/07) is a stub only; incidents could resolve without proper RCA/CAPA verification, undermining the compliance goal. | 2 | 2 | 4 | MEDIUM (MONITOR) | Add resolution-blocking tests: resolve action rejected until required CAPA/RCA criteria pass | QA |

**Highest risks and mitigation priority:** SEC-1 (RBAC + confidentiality, combined), DATA-1 (offline sync/duplicate incidents), and OPS-1 (undefined RTO/RPO/backup targets) are automatic gate blockers (score 9) and should be resolved — or explicitly waived with an approver, reason, and expiry — before a production release gate. SEC-1 carries the added weight of being an irreversible failure mode (identity exposure cannot be undone) directly contradicting a stated Non-Goal. The six remaining score-6 risks (SEC-3, DATA-2, DATA-3, BUS-1, PERF-1, TECH-1, OPS-2) require documented mitigation plans and owners; none currently have one, since no implementation has started.

### NFR Planning Assessment

| Category | Threshold | Source | Status |
| --- | --- | --- | --- |
| Availability | 99.9% uptime, excluding planned maintenance | PRD Sec 16 (user-confirmed) | DEFINED |
| Performance (UI) | Operational screens <2s load; dashboard refresh <5s | PRD Sec 16 (user-confirmed) | DEFINED |
| Performance (load/throughput) | Concurrent users / requests-per-second ceiling | Not stated — only "thousands of incidents/month" | **UNKNOWN** — clarification item |
| Durability | Incident/evidence/workflow-decision/audit writes durable before success response; audit path monitored separately from app logs | PRD Sec 16 (user-confirmed) | DEFINED (qualitative) |
| RTO/RPO | — | Not defined anywhere in PRD (user-confirmed genuine gap) | **UNKNOWN** — registered as OPS-1 risk |
| Backup/Recovery | Backups "must be tested"; no frequency or retention number | PRD Sec 16 (user-confirmed genuine gap) | **UNKNOWN** — registered as OPS-1 risk |
| Scalability | Multi-factory, multi-department, thousands of incidents/month | PRD Sec 16 | PARTIAL — directional only, no concrete ceiling; clarification item |
| Offline | Drafts survive reload/device restart | PRD Sec 16 | PARTIAL — no max offline duration/queue size stated; clarification item |
| Accessibility | Keyboard nav, contrast, screen-reader labels for core actions | PRD Sec 16 | PARTIAL — no WCAG conformance level (A/AA/AAA) named; clarification item |
| Localization | Configurable languages, Bangla-first where required | PRD Sec 16 | DEFINED (functional, not NFR-numeric) |
| Data retention | Configurable by incident category, evidence type, regulatory requirement | PRD Sec 16 | PARTIAL — no concrete retention periods or named regulatory regime; clarification item |
| Security (encryption/secrets) | Not addressed in NFR table | Not stated | **UNKNOWN** — clarification item, gap vs ADR checklist 5.2/5.3 |
| Maintainability | Not addressed in NFR table (coverage %, duplication %, vuln thresholds) | Not stated | **UNKNOWN** — default to CONCERNS per `nfr-criteria.md` until team defines thresholds |

**Boundary note:** This is NFR *planning* (thresholds + evidence sources for future validation), not a PASS/CONCERNS/FAIL assessment — that occurs later via the `*nfr-assess` workflow once implementation evidence exists.

**Genuine unknowns converted to risk/clarification (not guessed):**
- RTO/RPO and backup frequency/retention → OPS-1 (score 9, CRITICAL)
- Load/throughput ceiling, offline queue limits, WCAG level, retention periods, encryption/secrets posture, maintainability thresholds → open clarification items for PM/Architect before these can be scored or validated

## Step 4: Coverage Plan & Execution Strategy

### Coverage Matrix

Test level selection follows `test-levels-framework.md` (favor lower levels; E2E reserved for cross-system/user-facing critical paths). Priorities follow `test-priorities-matrix.md`. Risk-driven scenarios are cross-referenced to the Step 3 risk register by ID.

#### Reporter (REP)

| Req | Scenario | Level | Priority | Risk link |
| --- | --- | --- | --- | --- |
| REP-01 | Allowed entry modes (login/guest/QR) configurable per factory/category; disabled modes blocked with clear message | API | P1 | — |
| REP-02 | Happy-path submit creates exactly one incident + timeline event | E2E | P0 | — |
| REP-02 | Missing required fields blocks submit with validation feedback | API | P0 | — |
| REP-03 | Supported evidence types accepted and linked to incident | API | P1 | DATA-3 |
| REP-03 | Unsupported/unsafe file rejected with clear error | API | P0 | DATA-3 |
| REP-04 | Duplicate submission blocked via idempotency key/payload hash | API | P0 | DATA-1 |
| REP-04 | Offline draft survives reload and device restart, syncs without duplication | E2E | P0 | DATA-1 |
| REP-05 | Standard user cannot view protected/anonymous reporter identity | API | P0 | SEC-1 |
| REP-05 | Authorized identity view writes `identity_access_audit` (actor, reason, timestamp) | API | P0 | SEC-1 |
| REP-06 | Valid QR prefills factory/department/line/area/machine | API | P1 | — |
| REP-06 | Invalid/expired QR shows error, allows manual fallback where permitted | API | P2 | — |
| REP-07 | Confirmation ID + simplified status shown post-submit | E2E | P1 | — |
| REP-07 | Rejected report shows reason + permitted clarification/dispute action | E2E | P1 | — |
| REP-08 | Report-on-behalf stores creator and affected/reported-by separately | API | P1 | — |
| REP-09 | Reporter flow renders in configured languages incl. Bangla-first | E2E | P2 | — |

#### Approver (APR)

| Req | Scenario | Level | Priority | Risk link |
| --- | --- | --- | --- | --- |
| APR-01 | Queue shows only incidents routed to caller's role/level, sorted by SLA/severity/age | API | P0 | SEC-1 |
| APR-02 | Filter combinations (severity/category/location/age/status/claim/factory/SLA) return correct subsets | API | P2 | — |
| APR-02 | Mobile/tablet/desktop expose equivalent actions | E2E | P2 | — |
| APR-03 | Two same-level approvers acting concurrently: one succeeds, one gets conflict + audit record | API | P0 | BUS-1 |
| APR-04 | Detail view respects confidentiality/identity protection rules | API | P0 | SEC-1 |
| APR-05 | Approve + Resolver assignment updates status/assignment/reporter-visible/timeline atomically | E2E | P0 | — |
| APR-06 | Reject requires reason, updates reporter-visible status | API | P0 | — |
| APR-07 | Request-info triggers configurable SLA pause/resume, visible in timeline | API | P1 | TECH-1 |
| APR-08 | Reassign records reason + timeline | API | P1 | — |
| APR-09 | Manual escalation carries full context to next level | API | P1 | TECH-1 |
| APR-09 | SLA-based auto-escalation fires after breach/grace window | API | P0 | TECH-1 |
| APR-10 | Notification trigger matrix + non-mutable critical notifications | API | P1 | — |
| APR-11 | Every approver action recorded immutably (actor/time/before-after/rationale) | API | P0 | DATA-2 |

#### Resolver (RES)

| Req | Scenario | Level | Priority | Risk link |
| --- | --- | --- | --- | --- |
| RES-01 | Assignment queue shows approved incidents with required context | API | P1 | — |
| RES-02 | Detail includes submission, evidence, comments, prior decisions, timeline | API | P1 | — |
| RES-03 | Investigation notes/findings/checklist persist after reload | API | P1 | — |
| RES-04 | Resolution blocked until root cause selected from controlled vocabulary (where configured) | API | P0 | BUS-2 |
| RES-05 | CAPA created with owner/due date/priority/verification method/progress/cost | API | P1 | — |
| RES-06 | Evidence upload: hash, malware-scan-pending state, retry-on-failure, timeline linkage | API | P0 | DATA-3 |
| RES-07 | Resolve blocked until configured CAPA/evidence criteria pass | API | P0 | BUS-2 |
| RES-08 | Escalate with mandatory reason; SLA breach auto-escalates after grace window | API | P1 | TECH-1 |
| RES-09 | Verified CAPA locks from further edits | API | P1 | — |
| RES-10 | Resolver can monitor open/in-progress/completed/overdue/verified actions | API | P2 | — |

#### Monitoring Governance (GOV)

| Req | Scenario | Level | Priority | Risk link |
| --- | --- | --- | --- | --- |
| GOV-01 | Chronological timeline shows event type/actor/timestamp/before-after/related entity | API | P0 | DATA-2 |
| GOV-02 | Forced audit-write failure blocks or explicitly marks source operation failed (never silent) | API | P0 | DATA-2 |
| GOV-03 | Dashboard counters correct by status/severity/SLA/category/department/factory/owner | API | P1 | PERF-1 |
| GOV-04 | SLA clocks track all defined stages with correct policy-version pinning | API | P0 | TECH-1 |
| GOV-05 | Escalation view shows rules/levels/SLA remaining/notification history/ack state | API | P1 | TECH-1 |
| GOV-06 | Analytics/report datasets correct and exportable (PDF/Excel/CSV) | API | P1 | — |
| GOV-07 | Funnel events contain no FK to user/device/IP/reporter identity (schema + data assertion) | API | P0 | SEC-1 |
| GOV-08 | Protected identity views logged and reviewable; standard users blocked | API | P0 | SEC-1 |
| GOV-09 | Config changes (workflow/SLA/routing/roles/notifications/AI) logged with actor/old/new/approval | API | P1 | — |
| GOV-10 | AI suggestions marked advisory-only unless human-validated; unvalidated AI actions tracked as KPI | API | P2 | — |

#### Cross-cutting risk-driven scenarios (not tied to a single requirement ID)

| Scenario | Level | Priority | Risk link |
| --- | --- | --- | --- |
| Full authz matrix: role × action × incident ownership × confidentiality flag, deny-by-default | API | P0 | SEC-1 |
| Fault-injection: DB write fails mid-transaction on incident/evidence/workflow-decision write — assert no false success response | API | P0 | Durability (Sec 16) |
| Full state-transition regression across all 16 incident statuses / 6 SLA stages | E2E | P1 | TECH-2 |
| Demo-login endpoint unreachable outside demo/local environment | API | P0 | SEC-3 |
| CI/CD deployment pipeline: config, secrets, migrations, rollback on health-check failure | CI | P1 | OPS-2 |
| DR drill validating RTO/RPO against target | — | **BLOCKED** | OPS-1 — cannot design until PM/Architect define RTO/RPO |
| Backup restore integrity test at defined frequency/retention | — | **BLOCKED** | OPS-1 — cannot design until frequency/retention defined |

### NFR Coverage and Evidence Plan

| NFR | Validation approach | Evidence artifact | Status |
| --- | --- | --- | --- |
| Availability (99.9%) | Post-launch synthetic monitoring/uptime checks; redundancy validated via deployment pipeline test | Uptime dashboard export | Evidence source identified |
| Performance — UI (<2s load, <5s dashboard refresh) | k6 load test at production-representative data volume + Lighthouse Core Web Vitals | k6 summary report, Lighthouse report | Evidence source identified |
| Durability (writes durable before success response) | API fault-injection tests (kill DB mid-write) | Test report + DB write logs | Evidence source identified |
| Reliability — audit path | Fault-injection on audit writer; assert block-or-mark-failed | Test report | Evidence source identified |
| RTO/RPO | — | — | **BLOCKED** (OPS-1) — no evidence plan possible until targets defined |
| Backup/Recovery | — | — | **BLOCKED** (OPS-1) — no evidence plan possible until frequency/retention defined |
| Scalability (throughput ceiling) | k6 baseline using current MVP volume as floor; revisit once a concrete ceiling is defined | k6 report | Partial — baseline only, ceiling undefined |
| Offline (queue/duration limits) | Reload/device-restart persistence tests once limits are defined | Test report | Partial — limits undefined |
| Accessibility | axe-core automated scan + manual screen-reader spot check against **assumed WCAG 2.1 AA baseline** (flag: not confirmed by PM) | axe-core report, manual audit notes | Assumption flagged, not confirmed |
| Data retention | Deferred until regulatory regime/retention periods are named | — | **BLOCKED** — clarification item |
| Security — encryption/secrets | Baseline assumption: TLS 1.2+, at-rest encryption, secrets manager (not vault); CI secret-scanning | npm/dependency audit + secret-scan CI job | Assumption flagged, not confirmed |
| Maintainability | Default thresholds per `nfr-criteria.md`: ≥80% coverage, <5% duplication, 0 critical/high vulnerabilities | CI coverage/duplication/audit reports | Default proposed, not confirmed |

Full PASS/CONCERNS/FAIL evidence assessment is deferred to `*nfr-assess` once implementation evidence exists — this plan only fixes *what* will be measured and *how*.

### Execution Strategy

- **PR (<15 min budget):** All P0/P1 API-level functional tests (Reporter/Approver/Resolver/Governance happy-path + validation + authz matrix core cases), unit tests, fast integration tests.
- **Nightly:** Full E2E regression (cross-role lifecycle journeys), SLA time-based tests (mocked/fast-forwarded clocks), evidence pipeline tests requiring a real/staged malware scanner, full state-transition regression (TECH-2).
- **Weekly:** k6 performance/load tests (PERF-1), full accessibility scan, audit fault-injection chaos suite at larger scale, CI/CD deployment pipeline dry-runs (OPS-2).
- **Deferred (cannot schedule yet):** DR drill (RTO/RPO) and backup-restore integrity test — blocked on OPS-1 target definition.

### Resource Estimates

| Priority | Estimate |
| --- | --- |
| P0 | ~45–65 hours (broad P0 surface: RBAC/confidentiality matrix, offline dedup, audit fault-injection, claim concurrency, resolve/CAPA gating) |
| P1 | ~30–50 hours |
| P2 | ~15–25 hours |
| P3 | ~4–8 hours |
| **Total** | **~95–150 hours** (roughly 3–4 weeks for 1–2 QA engineers, assuming test fixtures/seeding APIs are built in parallel — see Testability Concerns in Step 3) |

### Quality Gates

- P0 pass rate = 100% before release (includes SEC-1 authz/confidentiality matrix, DATA-1 offline dedup, GOV-02/DATA-2 audit fault-injection, APR-03/BUS-1 claim concurrency, RES-04/07/BUS-2 resolve gating).
- P1 pass rate ≥ 95%.
- SEC-1, DATA-1, and OPS-1 (score-9 risks) mitigated or explicitly waived (approver + reason + expiry) before release gate.
- Coverage target ≥ 80% on P0/P1 scenarios (adjust once real test counts exist).
- NFR validation evidence source identified for every in-scope category (table above); categories still marked BLOCKED or "assumption flagged" default to **CONCERNS** at gate time until PM/Architect confirm thresholds.
- Full NFR PASS/CONCERNS/FAIL status and final gate decision deferred to `*nfr-assess` (evidence-based) and `*trace` Phase 2 (gate decision) — not decided in this document.

## Step 5: Generate Outputs & Validate

**Execution mode:** Sequential (single-worker) — chosen deliberately rather than spawning parallel subagents for straightforward document generation.

**Outputs generated:**
- `_bmad-output/test-artifacts/test-design-architecture.md` (Architecture doc — contract with Architecture/Dev teams)
- `_bmad-output/test-artifacts/test-design-qa.md` (QA doc — test execution recipe)
- `_bmad-output/test-artifacts/test-design/bmad-handoff.md` (BMAD handoff for future `create-epics-and-stories`)

**Validation against `checklist.md`:** Ran a full pass. One material finding: the initial P0 list covered ~47% of all scenarios (25/53), well above the "P0 should cover <10%" best-practice guideline and against the "apply strict P0 criteria" anti-pattern guidance. Corrected by re-applying strict P0 criteria (blocks core + no workaround, not just "high risk") and demoting 9 scenarios to P1 where a workaround existed or coverage was already provided by the authz matrix (P0-015). Final split: 16 P0 (~30%), 31 P1, 6 P2 — still elevated versus generic SaaS guidance, which is noted explicitly in the QA doc as justified by the safety/compliance nature of this domain (irreversible identity exposure, lost/duplicated safety incident reports) rather than left unexplained.

All other checklist items passed: both documents carry Quick Guide tiering (architecture doc), risk tables with full P/I/Score/Mitigation/Owner columns, NFR planning tables without final PASS/CONCERNS/FAIL calls, PR/Nightly/Weekly execution strategy (no smoke/P0/P1/P2 tiering), interval-based resource estimates, and cross-document consistency on risk IDs/priorities/dates.

**Key risks and gate thresholds:** SEC-1, DATA-1, OPS-1 (score 9) are automatic gate blockers. P0 pass rate must be 100%, P1 ≥95%, before release.

**Open assumptions carried into the output docs:** no ADR/architecture document exists (stack inferred from PRD); WCAG 2.1 AA assumed as accessibility baseline; TLS 1.2+/at-rest encryption/secrets-manager assumed as security baseline; default maintainability thresholds (≥80% coverage, <5% duplication, 0 critical/high vulns) proposed absent PRD guidance. None of these are guessed *risk scores* — only flagged as assumptions pending confirmation.
