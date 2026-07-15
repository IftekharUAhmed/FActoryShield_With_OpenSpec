# Test Automation Classification — All 229 Test Cases

**Produced by:** `bmad-testarch-automate` Step 2 (Identify Automation Targets), applying `test-levels-framework.md`'s test-level selection rules and `test-priorities-matrix.md`'s existing P0–P3 assignments (unchanged from Test Case Generation).
**Scope:** every test case in every `test-cases-epic-*.md` file (229 rows: 228 real + 1 blocked placeholder). No Test Case ID is omitted, per instruction.
**Format decision:** consolidated file, not per-epic column edits. Adding an "Automation Type" row to all 229 existing vertical Field|Value tables across 9 already-large files would require ~229 individual edits with high transcription-error risk and would fragment this phase's own output away from this phase's other artifacts. A single file keyed by Test Case ID preserves full traceability (the TC ID *is* the join key back to each epic file and to `test-case-traceability-matrix.md`) while matching this project's established convention of one artifact per phase (test-design → `test-design-qa.md`; test cases → `test-cases-epic-*.md`; traceability → `test-case-traceability-matrix.md`; classification → this file).

---

## Classification criteria (stated explicitly before applying)

Each test case is classified into exactly one of four categories, decided by three questions asked in order:

1. **Does the AC's Expected Result require observing rendered UI state** (a visible screen, element, client-side toggle/animation, layout) that cannot be verified by inspecting an API response, database row, audit/timeline record, exported file, or schema/migration definition? → **UI Automation Candidate.**
2. **If not, is the assertion fully verifiable via backend means alone** — HTTP response (status/body/DTO shape), database state, audit/timeline records, generated export files (CSV/JSON), or schema/migration inspection (e.g. `information_schema` query or migration-file parsing) — deterministically and repeatably, with no human judgment required? → **API Automation Candidate.** This is the majority category today, per instruction's own expectation, since epics.md scopes every one of the 9 epics as backend-only (frontend blocked pending Figma). Per `test-levels-framework.md`, this corresponds to the **Integration** test level.
3. **If the assertion is deterministic but the *tool* is fundamentally not this Playwright/API suite** (load-testing throughput/latency targets, CI/CD pipeline build-deploy-rollback mechanics, static config/secret-leak scanning best done as a CI-stage script) → **Out of Scope for Automation** *for this suite specifically* — not a judgment that the capability is unworthy of automation altogether, just that it belongs to a different discipline/tool (k6/Gatling for load, infra-as-code testing for pipelines).
4. **If the assertion requires human judgment, is inherently non-deterministic/subjective, or the story itself has no acceptance criteria to automate against** (Story 9.6's OPS-1 block is the canonical example named in the brief) → **Manual Only.**

No test case in this project's current 229 was classified UI Automation Candidate — confirmed by applying question 1 to every row, not assumed. This is a direct, honest consequence of every epic being backend-only per epics.md, not a shortcut.

---

## Epic 1: Identity, Access Control & Confidentiality (40 cases)

**Shared rationale for all 40:** every AC in this epic resolves to an HTTP response body (identity field present/absent, status code), a database row (`identity_access_audit`, `TimelineEvent`), or an export file (`IncidentTrendReport`/`ExportReportResult` CSV/JSON) — no rendered UI is involved anywhere in Story 1.1, 1.1b, 1.2, 1.3, or 1.3b's ACs. All 40 → **API Automation Candidate**, Integration level.

| TC ID | Priority | Type | TC ID | Priority | Type |
|---|---|---|---|---|---|
| TC-1.1-001 | P0 | API | TC-1.1-002 | P0 | API |
| TC-1.1-003 | P0 | API | TC-1.1-004 | P0 | API |
| TC-1.1-005 | P1 | API | TC-1.1-006 | P1 | API |
| TC-1.1-007 | P0 | API | TC-1.1-008 | P0 | API |
| TC-1.1-009 | P0 | API | TC-1.1-010 | P0 | API |
| TC-1.1-011 | P0 | API | TC-1.1b-001 | P0 | API |
| TC-1.1b-002 | P1 | API | TC-1.1b-003 | P1 | API |
| TC-1.2-001 | P0 | API | TC-1.2-002 | P0 | API |
| TC-1.2-003 | P0 | API | TC-1.2-004 | P0 | API |
| TC-1.2-005 | P0 | API | TC-1.2-006 | P0 | API |
| TC-1.2-007 | P0 | API | TC-1.2-008 | P0 | API |
| TC-1.2-009 | P0 | API | TC-1.2-010 | P0 | API |
| TC-1.3-001 | P1 | API | TC-1.3-002 | P0 | API |
| TC-1.3-003 | P1 | API | TC-1.3-004 | P0 | API |
| TC-1.3-005 | P1 | API | TC-1.3-006 | P0 | API |
| TC-1.3-007 | P1 | API | TC-1.3-008 | P1 | API |
| TC-1.3-009 | P1 | API | TC-1.3-010 | P0 | API |
| TC-1.3-011 | P0 | API | TC-1.3b-001 | P0 | API |
| TC-1.3b-002 | P0 | API | TC-1.3b-003 | P0 | API |
| TC-1.3b-004 | P1 | API | TC-1.3b-005 | P1 | API |

## Epic 2: Reporter Incident Submission (45 cases)

**Shared rationale:** incident creation, entry-mode config, evidence metadata, dedup, QR resolution, confirmation/status projection, on-behalf-of authorization, and language config are all HTTP/DB-verifiable. All 45 → **API Automation Candidate**, Integration level.

| TC ID | Priority | Type | TC ID | Priority | Type |
|---|---|---|---|---|---|
| TC-2.1-001 | P0 | API | TC-2.1-002 | P1 | API |
| TC-2.1-003 | P1 | API | TC-2.1-004 | P1 | API |
| TC-2.1-005 | P1 | API | TC-2.1-006 | P1 | API |
| TC-2.1-007 | P1 | API | TC-2.1-008 | P1 | API |
| TC-2.2-001 | P0 | API | TC-2.2-002 | P0 | API |
| TC-2.2-003 | P0 | API | TC-2.2-004 | P1 | API |
| TC-2.2-005 | P0 | API | TC-2.2-006 | P1 | API |
| TC-2.3-001 | P0 | API | TC-2.3-002 | P1 | API |
| TC-2.3-003 | P1 | API | TC-2.3-004 | P1 | API |
| TC-2.3-005 | P1 | API | TC-2.4-001 | P0 | API |
| TC-2.4-002 | P0 | API | TC-2.4-003 | P0 | API |
| TC-2.4-004 | P0 | API | TC-2.4-005 | P0 | API |
| TC-2.4-006 | P0 | API | TC-2.4-007 | P1 | API |
| TC-2.5-001 | P1 | API | TC-2.5-002 | P1 | API |
| TC-2.5-003 | P1 | API | TC-2.5-004 | P1 | API |
| TC-2.5-005 | P1 | API | TC-2.5-006 | P0 | API |
| TC-2.5-007 | P1 | API | TC-2.6-001 | P1 | API |
| TC-2.6-002 | P1 | API | TC-2.6-003 | P1 | API |
| TC-2.6-004 | P1 | API | TC-2.6-005 | P1 | API |
| TC-2.7-001 | P1 | API | TC-2.7-002 | P1 | API |
| TC-2.7-003 | P1 | API | TC-2.7-004 | P0 | API |
| TC-2.8-001 | P1 | API | TC-2.8-002 | P1 | API |
| TC-2.8-003 | P1 | API | | | |

## Epic 3: Approver Decision Workflow (29 cases)

**Shared rationale:** queue routing/filters, claim locking, detail-view fields, approve/reject/request-info/reassign actions all resolve to HTTP status codes, DTO fields, or `TimelineEvent`/domain-state DB checks. All 29 → **API Automation Candidate**, Integration level (TC-3.2-003's N-concurrent-claims case is Integration-level concurrency testing, still no UI).

| TC ID | Priority | Type | TC ID | Priority | Type |
|---|---|---|---|---|---|
| TC-3.1-001 | P0 | API | TC-3.1-002 | P0 | API |
| TC-3.1-003 | P2 | API | TC-3.1-004 | P2 | API |
| TC-3.1-005 | P2 | API | TC-3.1-006 | P2 | API |
| TC-3.1-007 | P1 | API | TC-3.2-001 | P0 | API |
| TC-3.2-002 | P0 | API | TC-3.2-003 | P0 | API |
| TC-3.3-001 | P0 | API | TC-3.3-002 | P1 | API |
| TC-3.3-003 | P1 | API | TC-3.4-001 | P0 | API |
| TC-3.4-002 | P1 | API | TC-3.4-003 | P0 | API |
| TC-3.5-001 | P0 | API | TC-3.5-002 | P1 | API |
| TC-3.5-003 | P0 | API | TC-3.6-001 | P0 | API |
| TC-3.6-002 | P1 | API | TC-3.6-003 | P0 | API |
| TC-3.6-004 | P0 | API | TC-3.6-005 | P0 | API |
| TC-3.6-006 | P2 | API | TC-3.7-001 | P0 | API |
| TC-3.7-002 | P0 | API | TC-3.7-003 | P1 | API |
| TC-3.7-004 | P1 | API | | | |

## Epic 4: Resolver Investigation & CAPA (23 cases)

**Shared rationale:** assignment queue/detail, investigation notes, root-cause vocabulary, CAPA lifecycle, evidence attach, resolve, action-tracking — all HTTP/DB-verifiable. All 23 → **API Automation Candidate**, Integration level.

| TC ID | Priority | Type | TC ID | Priority | Type |
|---|---|---|---|---|---|
| TC-4.1-001 | P1 | API | TC-4.1-002 | P1 | API |
| TC-4.1-003 | P0 | API | TC-4.1-004 | P0 | API |
| TC-4.2-001 | P0 | API | TC-4.2-002 | P0 | API |
| TC-4.3-001 | P1 | API | TC-4.3-002 | P1 | API |
| TC-4.4-001 | P0 | API | TC-4.4-002 | P0 | API |
| TC-4.4-003 | P0 | API | TC-4.4-004 | P0 | API |
| TC-4.4-005 | P0 | API | TC-4.5-001 | P0 | API |
| TC-4.5-002 | P1 | API | TC-4.5-003 | P1 | API |
| TC-4.5-004 | P1 | API | TC-4.6-001 | P0 | API |
| TC-4.6-002 | P0 | API | TC-4.6-003 | P0 | API |
| TC-4.7-001 | P1 | API | TC-4.7-002 | P1 | API |
| TC-4.7-003 | P2 | API | | | |

## Epic 5: SLA Automation & Escalation Engine (18 cases)

**Shared rationale:** clock records, policy versioning, pause/resume invocation, escalation (manual + auto-job), acknowledgement — all HTTP/DB-verifiable. The auto-escalation job (Story 5.3) is triggered in tests via directly invoking its application-layer handler (an integration-test pattern, not a UI action) — still API/backend-level. All 18 → **API Automation Candidate**, Integration level.

| TC ID | Priority | Type | TC ID | Priority | Type |
|---|---|---|---|---|---|
| TC-5.1-001 | P0 | API | TC-5.1-002 | P0 | API |
| TC-5.1-003 | P0 | API | TC-5.1-004 | P0 | API |
| TC-5.1-005 | P0 | API | TC-5.2-001 | P1 | API |
| TC-5.2-002 | P1 | API | TC-5.2-003 | P1 | API |
| TC-5.3-001 | P0 | API | TC-5.3-002 | P0 | API |
| TC-5.3-003 | P0 | API | TC-5.3-004 | P0 | API |
| TC-5.3-005 | P0 | API | TC-5.4-001 | P0 | API |
| TC-5.4-002 | P0 | API | TC-5.4-003 | P0 | API |
| TC-5.4-004 | P0 | API | TC-5.4-005 | P2 | API |

## Epic 6: Notification Delivery (14 cases)

**Shared rationale:** delivery-log records, notification content composition, trigger-matrix recipient routing, mute-attempt enforcement, digest batching — all verifiable via querying the delivery-log/notification record created by Story 6.1, not a rendered inbox/UI. All 14 → **API Automation Candidate**, Integration level.

| TC ID | Priority | Type | TC ID | Priority | Type |
|---|---|---|---|---|---|
| TC-6.1-001 | P0 | API | TC-6.1-002 | P1 | API |
| TC-6.1-003 | P0 | API | TC-6.1-004 | P0 | API |
| TC-6.1-005 | P1 | API | TC-6.2-001 | P1 | API |
| TC-6.2-002 | P1 | API | TC-6.2-003 | P0 | API |
| TC-6.2-004 | P0 | API | TC-6.3-001 | P0 | API |
| TC-6.3-002 | P0 | API | TC-6.3-003 | P0 | API |
| TC-6.3-004 | P1 | API | TC-6.3-005 | P0 | API |

## Epic 7: Evidence & Object Storage (15 cases)

**Shared rationale:** byte storage, hash computation/re-verification, malware scan status, retry/terminal-failure state — all verifiable via the upload API + direct object-storage-backend/DB queries (including deliberately corrupting stored bytes to trigger the mismatch case, itself a backend-level test action). All 15 → **API Automation Candidate**, Integration level.

| TC ID | Priority | Type | TC ID | Priority | Type |
|---|---|---|---|---|---|
| TC-7.1-001 | P0 | API | TC-7.1-002 | P0 | API |
| TC-7.1-003 | P1 | API | TC-7.1-004 | P0 | API |
| TC-7.1-005 | P0 | API | TC-7.2-001 | P1 | API |
| TC-7.2-002 | P0 | API | TC-7.2-003 | P0 | API |
| TC-7.2-004 | P0 | API | TC-7.2-005 | P1 | API |
| TC-7.3-001 | P0 | API | TC-7.3-002 | P0 | API |
| TC-7.3-003 | P1 | API | TC-7.3-004 | P0 | API |
| TC-7.3-005 | P0 | API | | | |

## Epic 8: Monitoring Governance Dashboards, Analytics & Reporting (22 cases)

**Shared rationale:** timeline consumption, atomic-write rollback, dashboard counters, config-audit pipeline routing, report export, funnel anonymity, AI-tracking KPI — all HTTP/DB-verifiable, including the two schema-inspection cases (TC-8.6-001/002), which are automatable as a repeatable CI check via a schema-introspection query or migration-file parse (`information_schema.table_constraints` or equivalent) rather than a one-time manual look — still backend-level, no UI. All 22 → **API Automation Candidate**, Integration level.

| TC ID | Priority | Type | TC ID | Priority | Type |
|---|---|---|---|---|---|
| TC-8.1-001 | P0 | API | TC-8.1-002 | P1 | API |
| TC-8.1-003 | P1 | API | TC-8.2-001 | P0 | API |
| TC-8.2-002 | P0 | API | TC-8.3-001 | P1 | API |
| TC-8.3-002 | P1 | API | TC-8.3-003 | P1 | API |
| TC-8.3-004 | P1 | API | TC-8.3-005 | P1 | API |
| TC-8.4-001 | P0 | API | TC-8.5-001 | P1 | API |
| TC-8.5-002 | P1 | API | TC-8.5-003 | P1 | API |
| TC-8.5-004 | P0 | API | TC-8.6-001 | P0 | API |
| TC-8.6-002 | P0 | API | TC-8.6-003 | P0 | API |
| TC-8.6-004 | P1 | API | TC-8.7-001 | P1 | API |
| TC-8.7-002 | P1 | API | TC-8.7-003 | P0 | API |

## Epic 9: Production Operations & Deployment (22 real + 1 blocked)

**Not a uniform epic** — this is the one epic where all four categories actually appear.

| TC ID | Priority | Type | Rationale (only given where it deviates from the epic-wide pattern) |
|---|---|---|---|
| TC-9.1-001 | P0 | API | Verifiable via a CI-stage static config/secret-scan script + runtime `IConfiguration` inspection — backend-level, no UI, but the "API call" here is a config-inspection mechanism, not a traditional HTTP request. Flagged so it isn't silently miscategorized as a typical endpoint test. |
| TC-9.1-002 | P0 | API | Same mechanism as TC-9.1-001, applied to the DB connection string. |
| TC-9.1-003 | P0 | API | Same mechanism as TC-9.1-001, applied to the Redis connection string. |
| TC-9.1-004 | P1 | **Out of Scope** | Tests the CI/CD pipeline's own build/migrate/deploy mechanics, not the FactoryShield application — belongs to infra-as-code/pipeline testing tooling (future `bmad-testarch-ci` territory), not this Playwright/API suite. |
| TC-9.1-005 | P1 | **Out of Scope** | Same reasoning — tests the documented rollback procedure's own execution, not application behavior. |
| TC-9.2-001 | P0 | API | Query the dedicated audit-monitoring channel/sink programmatically. |
| TC-9.2-002 | P0 | API | Same. |
| TC-9.2-003 | P0 | API | Same. |
| TC-9.2-004 | P0 | API | Same. |
| TC-9.2-005 | P1 | API | Same. |
| TC-9.3-001 | P1 | API | Query a metrics-export endpoint (e.g. `/metrics`) programmatically. |
| TC-9.3-002 | P1 | API | Same. |
| TC-9.3-003 | P1 | API | Same. |
| TC-9.3-004 | P1 | API | Same. |
| TC-9.3-005 | P1 | API | Same. |
| TC-9.4-001 | P0 | API | Standard write-then-immediately-query-DB pattern. |
| TC-9.4-002 | P0 | API | **Blocked dependency, not a classification change** — same mechanism as TC-9.4-001, but not executable until Epic 7's Story 7.1 ships (see `automation-backlog.md`). |
| TC-9.5-001 | P1 | **Out of Scope** | Load-testing throughput/latency target — belongs to a dedicated load-testing tool (k6/Gatling/similar), not Playwright functional assertions. Automatable, just not by this suite. |
| TC-9.5-002 | P1 | **Out of Scope** | Same reasoning, second named performance target. |
| TC-9.6-001 | N/A | **Manual Only** | The explicit example named in the brief: Story 9.6 has zero acceptance criteria in epics.md, blocked pending OPS-1. Nothing to automate against — remains manual/placeholder until OPS-1 resolves and real ACs exist. |
| TC-9.7-001 | P0 | API | Retention-job trigger + DB state query; "period elapsed" simulated via backdated timestamps in test data, a standard technique. |
| TC-9.7-002 | P0 | API | Same. |
| TC-9.7-003 | P0 | API | Same. |

---

## Rollup

### Overall (229 total)

| Category | Count | % of total |
|---|---|---|
| API Automation Candidate | 224 | 97.8% |
| Out of Scope for Automation | 4 | 1.7% |
| Manual Only | 1 | 0.4% |
| UI Automation Candidate | 0 | 0.0% |

### Per epic

| Epic | Total | API | UI | Manual Only | Out of Scope |
|---|---|---|---|---|---|
| Epic 1 | 40 | 40 | 0 | 0 | 0 |
| Epic 2 | 45 | 45 | 0 | 0 | 0 |
| Epic 3 | 29 | 29 | 0 | 0 | 0 |
| Epic 4 | 23 | 23 | 0 | 0 | 0 |
| Epic 5 | 18 | 18 | 0 | 0 | 0 |
| Epic 6 | 14 | 14 | 0 | 0 | 0 |
| Epic 7 | 15 | 15 | 0 | 0 | 0 |
| Epic 8 | 22 | 22 | 0 | 0 | 0 |
| Epic 9 | 23 (22 real + 1 blocked) | 18 | 0 | 1 | 4 |
| **Total** | **229** | **224** | **0** | **1** | **4** |

### By priority, within API Automation Candidate only (224 cases — this is the Automation Backlog's raw material, phased fully in `automation-backlog.md`)

Derived from the Test Case Generation phase's original totals (126 P0 / 95 P1 / 7 P2 / 0 P3 = 228 real cases), minus the 4 Out-of-Scope cases (all originally P1: TC-9.1-004, TC-9.1-005, TC-9.5-001, TC-9.5-002) and the 1 Manual-Only case (Priority N/A, not part of the 228). No P0 case falls outside API Automation Candidate.

| Priority | Count |
|---|---|
| P0 | 126 |
| P1 | 91 |
| P2 | 7 |
| P3 | 0 |
| **Total** | **224** |
