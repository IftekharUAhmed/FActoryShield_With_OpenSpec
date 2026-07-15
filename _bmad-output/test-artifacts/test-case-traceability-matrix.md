# Test Case Traceability Matrix — Epics 1–9

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (all 9 epics) cross-referenced against all 9 `_bmad-output/test-artifacts/test-cases-epic-*.md` files.

**Granularity rule:** one row = one formal Given/When/Then (or standalone "And") block from epics.md's own "Acceptance Criteria" section for that story. Where a test case verifies something stated only in a story's prose/note (not its formal AC list), it is attached to the closest formal AC row rather than inventing a row epics.md doesn't itself define, with a `(+ prose)` marker. This keeps every row traceable to real epics.md structure. This is presented as one continuous logical table, split into per-epic sections (identical columns throughout) for readability.

**Zero-coverage policy:** any AC with no test case is listed with `GAP — no test case generated` and a one-line reason, per instruction — never silently omitted.

**`Automated Test ID` column, added during the Automation Planning phase:** every row is `TBD` — no automated test exists yet anywhere in this project (Phase 2/3 haven't started, see `automation-summary.md`). This column exists so the chain PRD → Epic → Story → AC → Manual Test Case → Automated Test Case is structurally ready to fill in later, not so it looks complete today. `TBD` means "a manual test case exists, automation hasn't been written yet." The three rows with no manual test case at all (Story 1.3b's forward-inheritance GAP, Story 8.5's 11-report GAP, Story 9.6's BLOCKED placeholder) instead say `N/A — no manual test case exists yet`, a meaningfully different state from `TBD` — nothing to automate against until the underlying gap is resolved. When Phase 2/3 implementation lands a real spec, replace `TBD` with the actual spec's Test ID in the `{EPIC}.{STORY}-{LEVEL}-{SEQ}` format (see `automation/docs/conventions.md`), e.g. `1.2-INT-003`.

---

## Epic 1: Identity, Access Control & Confidentiality

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 1.1 | Confidential incident: no identity field on GET detail/list, `isConfidential` present, standard caller | TC-1.1-001, TC-1.1-003 | TBD |
| 1.1 | Non-confidential incident: same detail/list endpoints, DTO shape invariant | TC-1.1-005, TC-1.1-006 | TBD |
| 1.1 | Confidential incident: no identity field even for MonitoringGovernance/Administrator (no exceptions), both endpoints | TC-1.1-002, TC-1.1-004 | TBD |
| 1.1 | `ApprovalQueueItem`/`AssignmentSummary`/`AssignmentDetail` DTOs: no identity-shaped key | TC-1.1-007, TC-1.1-008, TC-1.1-009 | TBD |
| 1.1 | `IncidentTrendReport`/`ExportReportResult`: no identity-shaped field | TC-1.1-010, TC-1.1-011 | TBD |
| 1.1b | Confidential incident, `IncidentCreated` event: `ActorId` masked in response, DB row unchanged | TC-1.1b-001 | TBD |
| 1.1b | Non-confidential incident OR non-reporter-authored event: `ActorId` unmasked | TC-1.1b-002, TC-1.1b-003 | TBD |
| 1.2 | Authorized reveal (MonitoringGovernance/Administrator) with valid reason: identity returned, exactly one audit row | TC-1.2-001, TC-1.2-002 | TBD |
| 1.2 | Authorized caller, empty/missing reason: 400, no identity, no audit row | TC-1.2-003, TC-1.2-004 | TBD |
| 1.2 | Non-authorized caller (Approver/Resolver/Reporter): 403, no identity, no audit row | TC-1.2-005, TC-1.2-006, TC-1.2-007 | TBD |
| 1.2 | Unauthenticated caller: 401 | TC-1.2-008 | TBD |
| 1.2 | Nonexistent incident reference: 404, no audit row | TC-1.2-009 | TBD |
| 1.2 | Reveal check is global/unscoped, not factory-restricted, by design | TC-1.2-010 | TBD |
| 1.3 | `ScopeFactoryId` = Factory A, incident in Factory A: request proceeds (Approver claim, Resolver actions, Incidents detail) | TC-1.3-001, TC-1.3-003, TC-1.3-005 | TBD |
| 1.3 | Same user, incident in Factory B: 403 (same 3 endpoint classes) | TC-1.3-002, TC-1.3-004, TC-1.3-006 | TBD |
| 1.3 | `ScopeFactoryId = null` (unscoped/global grant): request proceeds for any factory | TC-1.3-007, TC-1.3-008 | TBD |
| 1.3 | Multiple role grants with different `ScopeFactoryId`: access permitted if any grant covers the factory (additive, bounded) | TC-1.3-009, TC-1.3-010 | TBD |
| 1.3 | `GET /api/v1/incidents` list: server-side filtered to granted factory scope(s) | TC-1.3-011 | TBD |
| 1.3b | Approver, `ScopeFactoryId` = Factory A, pending incidents in A & B: only A returned (server-side) | TC-1.3b-001 | TBD |
| 1.3b | Resolver, `ScopeFactoryId` = Factory A, assigned incidents in A & B: only A returned (list + detail-bearing list) | TC-1.3b-002, TC-1.3b-003 | TBD |
| 1.3b | Unscoped (`ScopeFactoryId = null`) Approver/Resolver grant: all factories returned | TC-1.3b-004, TC-1.3b-005 | TBD |
| 1.3b | This story ships before Epic 3/4 are drafted → their own queue-query stories (Story 3.1's Approver queue, Story 4.1's Resolver queue) must preserve this filtering as inherited baseline, not accidentally remove it while adding their own new filtering/ownership logic | **GAP — no test case generated.** Epic 3's Story 3.1 test set (TC-3.1-*) covers role/level routing and the new severity/category/status/claim-state filters only; Epic 4's Story 4.1 test set (TC-4.1-*) covers ownership (`ResolverId`) filtering only. Neither includes a regression case re-confirming Story 1.3b's factory-scope filtering still holds on the same query handlers now that each epic's own new filtering logic sits alongside it. | N/A — no manual test case exists yet |

---

## Epic 2: Reporter Incident Submission

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 2.1 | All required fields provided: exactly one incident created atomically, unique reference, `Submitted` status, one `IncidentCreated` timeline event | TC-2.1-001 | TBD |
| 2.1 | Required field missing or invalid: 400, field-level errors, no incident created | TC-2.1-002, TC-2.1-003, TC-2.1-004, TC-2.1-005, TC-2.1-006, TC-2.1-007, TC-2.1-008 | TBD |
| 2.2 | Guest/QR entry enabled, login disabled: unauthenticated submission succeeds, real FK-safe submitter identity | TC-2.2-001, TC-2.2-002 | TBD |
| 2.2 | Only login entry enabled: unauthenticated submission rejected with a clear, non-generic error (not 401) | TC-2.2-003 | TBD |
| 2.2 | Entry-mode config exists per factory/category; admin queries/updates it; changes take effect live, no deployment | TC-2.2-004, TC-2.2-005, TC-2.2-006 | TBD |
| 2.3 | Supported type/size evidence file: evidence record created, linked, status `Pending` | TC-2.3-001, TC-2.3-004 | TBD |
| 2.3 | Unsupported type or over-size file: rejected with clear error naming the problem, no record created | TC-2.3-002, TC-2.3-003 | TBD |
| 2.3 | Malware-scan-based "unsafe file" rejection explicitly not implemented here (Epic 7 scope) | TC-2.3-005 | TBD |
| 2.4 | Idempotency-key match on retry: original incident returned, no duplicate (regression) | TC-2.4-001 | TBD |
| 2.4 | No idempotency key, payload identical to a very recent submission (same factory/category/description/time window): payload-hash dedup catches it | TC-2.4-002, TC-2.4-003, TC-2.4-004 | TBD |
| 2.4 | Batch sync, some entries already-synced: skipped not duplicated; new entries get `OfflineQueued` → `Submitted` transition + sync timeline event | TC-2.4-005, TC-2.4-006, TC-2.4-007 | TBD |
| 2.5 | Valid, active, non-expired QR code resolved via `GET /r/{shortCode}`: asset context returned (regression) | TC-2.5-001 | TBD |
| 2.5 | Invalid/expired/disabled QR code: 404, manual factory/location fallback accepted | TC-2.5-002, TC-2.5-003, TC-2.5-004, TC-2.5-005 | TBD |
| 2.5 | Factory/category requires QR entry (no manual fallback): submission without valid QR rejected; with valid QR still succeeds | TC-2.5-006, TC-2.5-007 | TBD |
| 2.6 | Successful submission: Reporter sees reference/status/timestamp (regression) | TC-2.6-001 | TBD |
| 2.6 | Epic-3-rejected incident: Reporter sees simplified status, rejection reason, permitted clarification/dispute action | TC-2.6-002, TC-2.6-003, TC-2.6-004, TC-2.6-005 | TBD |
| 2.7 | Submission with distinct `AffectedPersonReference`: `SubmitterId` (creator) and `AffectedPersonReference` stored separately (regression) | TC-2.7-001, TC-2.7-002 | TBD |
| 2.7 | Policy restricts who may file on behalf of another person; unauthorized attempt rejected | TC-2.7-003, TC-2.7-004 | TBD |
| 2.8 | Factory's configured allowed-languages list queryable via API | TC-2.8-001 | TBD |
| 2.8 | Validation failure: error includes stable code alongside English message | TC-2.8-002 | TBD |
| 2.8 | No actual translated UI text implemented (frontend-blocked, out of scope) | TC-2.8-003 | TBD |

---

## Epic 3: Approver Decision Workflow

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 3.1 | Incidents at multiple approval levels; Level 1 Approver's queue shows only Level-1-routed incidents (new routing logic) | TC-3.1-001, TC-3.1-002 | TBD |
| 3.1 | Queue endpoint with severity/category/status/claim-state filter params: server-side filtered (new params); no-filter baseline unaffected | TC-3.1-003, TC-3.1-004, TC-3.1-005, TC-3.1-006, TC-3.1-007 | TBD |
| 3.2 | Incident already claimed; second approver's attempt: 409 (not 500), losing-attempt `TimelineEvent` written (actor/incident/timestamp) | TC-3.2-001, TC-3.2-002 | TBD |
| 3.2 | N simultaneous claim attempts: exactly one 200 winner, all others 409 | TC-3.2-003 | TBD |
| 3.3 | Approver's confidential-incident detail view: full context fields, `isConfidential` present, no identity field (consumption regression) | TC-3.3-001, TC-3.3-002 | TBD |
| 3.3 | Non-confidential incident: same fields present, `isConfidential` false | TC-3.3-003 | TBD |
| 3.4 | Claiming Approver approves with Resolver id + optional handoff note: status/assignment/both timeline events update atomically (regression) | TC-3.4-001, TC-3.4-002 | TBD |
| 3.4 | Second approve attempt on already-approved incident: 409 (shared fix, verified in this story's own context) | TC-3.4-003 | TBD |
| 3.5 | Claiming Approver rejects with a reason: status → `Rejected`, reason stored in timeline event (regression); *(+ prose: reason is mandatory-validated)* | TC-3.5-001, TC-3.5-002 | TBD |
| 3.5 | Non-claiming approver attempts to reject: 409 (shared fix, verified in this story's own context) | TC-3.5-003 | TBD |
| 3.6 | Approver requests info on a claimed incident: status → `PendingReporterInput`, `RequestInfoSent` event, `Incident.PauseSla` called | TC-3.6-001, TC-3.6-002 | TBD |
| 3.6 | Reporter clarifies: status returns to prior state, `ReporterClarified` event, `Incident.ResumeSla` called with corrected due-date-shift/stage-recalculation logic | TC-3.6-003, TC-3.6-004, TC-3.6-005 | TBD |
| 3.6 | Configurable per-factory/category pause-policy half explicitly out of scope here (Epic 5's job) | TC-3.6-006 | TBD |
| 3.7 | Claiming Approver reassigns misrouted incident with a reason: routing updates, timeline event records actor/reason/before-after state, original claim released | TC-3.7-001, TC-3.7-002, TC-3.7-003 | TBD |
| 3.7 | Reassignment attempted without a reason: rejected 400 (mandatory, matching Story 3.5's pattern) | TC-3.7-004 | TBD |

---

## Epic 4: Resolver Investigation & CAPA

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 4.1 | Incident assigned to Resolver: appears with severity/status/SLA/location/non-identity reporter context, plus (detail) investigation snapshot + CAPA rollup (regression) | TC-4.1-001, TC-4.1-002 | TBD |
| 4.1 | Incident assigned to a different Resolver: does not appear in this Resolver's queue or detail-by-reference (regression on already-correct ownership filter, not new enforcement) | TC-4.1-003, TC-4.1-004 | TBD |
| 4.2 | Resolver saves investigation notes/findings/risk/checklist on assigned incident: persists unchanged on reload | TC-4.2-001 | TBD |
| 4.2 | Resolver attempts to save notes on an unassigned incident: 409 via shared corrected middleware, not 500 | TC-4.2-002 | TBD |
| 4.3 | Resolver attempts resolution without selecting a root cause from the configured vocabulary (policy requires one): resolution blocked with clear error | TC-4.3-001 | TBD |
| 4.3 | Valid root cause selected from vocabulary: stored and linked to investigation record | TC-4.3-002 | TBD |
| 4.4 | Open or in-progress CAPA: Resolver updates completion %/status via new endpoint: persists | TC-4.4-001, TC-4.4-002 | TBD |
| 4.4 | Completed CAPA: authorized user verifies via new endpoint: `Status` → `Verified`, `VerifiedById`/`VerifiedAtUtc` set | TC-4.4-003 | TBD |
| 4.4 | Verified (locked) CAPA: any further update (progress update or re-verify) rejected 409 via corrected middleware | TC-4.4-004, TC-4.4-005 | TBD |
| 4.5 | Resolver attaches supported, within-limits evidence file to assigned incident: record created/linked, status `Pending`, same shared entity as Story 2.3 *(+ prose: extends Story 2.3's type/size validation to this endpoint — see TC-2.3-002 for the formal AC)* | TC-4.5-001, TC-4.5-002, TC-4.5-004 | TBD |
| 4.5 | Malware-scan-based rejection explicitly not implemented here (Epic 7 scope, consistent with Story 2.3) | TC-4.5-003 | TBD |
| 4.6 | All configured resolution criteria pass: status → `Resolved`, timeline event records it | TC-4.6-001 | TBD |
| 4.6 | A configured criterion not met (e.g. open CAPA, evidence not validated): rejected with clear error naming the unmet criterion, not resolved silently | TC-4.6-002, TC-4.6-003 | TBD |
| 4.7 | Resolver's corrective actions across multiple incidents, various statuses: action-tracking view groups/counts by status across all assigned incidents, not just one at a time | TC-4.7-001, TC-4.7-002, TC-4.7-003 | TBD |

---

## Epic 5: SLA Automation & Escalation Engine

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 5.1 | Incident moves through submitted/claimed/assigned/investigation/CAPA stages: a clock record is written per stage with the SLA policy version active at that moment | TC-5.1-001, TC-5.1-002, TC-5.1-003 | TBD |
| 5.1 | SLA policy changes after a clock was recorded: historical compliance query uses the policy version pinned at measurement time, not the new one | TC-5.1-004, TC-5.1-005 | TBD |
| 5.2 | Factory has a configured SLA-pause policy: `Incident.PauseSla` invoked per that policy's rule (immediate vs. delayed), not one hardcoded behavior | TC-5.2-001, TC-5.2-002 | TBD |
| 5.2 | No policy configured for a factory: sensible default (immediate pause) applies, unchanged from Story 3.6 | TC-5.2-003 | TBD |
| 5.3 | Resolver not assigned to an incident attempts to escalate: 403, not 401 (corrected bug) | TC-5.3-001 | TBD |
| 5.3 | Incident's SLA reaches `Breached`, no manual escalation yet: auto-escalation job calls the same `EscalateAssignmentCommandHandler` path, records system (not Resolver) as actor, reason indicates automatic SLA-breach escalation | TC-5.3-002, TC-5.3-003, TC-5.3-004 | TBD |
| 5.3 | Incident already manually escalated: auto-escalation job does not double-escalate (idempotent) | TC-5.3-005 | TBD |
| 5.4 | Active escalations across multiple incidents: view shows rule/level, SLA-remaining, notification history, acknowledgement state *(+ prose: escalation actor never leaks the confidential submitter's identity, per Story 1.1b's carried-forward defensive note)* | TC-5.4-001, TC-5.4-004, TC-5.4-005 | TBD |
| 5.4 | Governance acknowledges an escalation: reflected in the view and the incident's own timeline | TC-5.4-002, TC-5.4-003 | TBD |

---

## Epic 6: Notification Delivery

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 6.1 | Notification triggered for any channel (in-app/email/push/SMS): delivery-log record created with channel/recipient/trigger/status/retry count | TC-6.1-001, TC-6.1-002 | TBD |
| 6.1 | Delivery attempt fails: retried per configured policy, delivery-log status updated, never silently dropped | TC-6.1-003 | TBD |
| 6.1 | Notification concerns a confidential incident: content includes reference/category/severity, never a reporter identity field | TC-6.1-004, TC-6.1-005 | TBD |
| 6.2 | Trigger-matrix event fires (e.g. high/critical submission, SLA breach, escalation): correct role/assignment/factory-scoped recipients notified via Story 6.1's mechanism | TC-6.2-001, TC-6.2-002, TC-6.2-003 | TBD |
| 6.2 | Event not in the trigger matrix fires: no notification generated (deliberate allow-list, not "notify on everything") | TC-6.2-004 | TBD |
| 6.3 | Notification classified critical (SLA breach, compliance-relevant escalation): mute attempt rejected or has no effect, enforced server-side | TC-6.3-001, TC-6.3-002, TC-6.3-003 | TBD |
| 6.3 | Non-critical notifications accumulate over a configured window: batched into a single digest, not delivered individually | TC-6.3-004, TC-6.3-005 | TBD |

---

## Epic 7: Evidence & Object Storage

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 7.1 | Evidence record in `Pending` status, actual bytes uploaded: file stored via `IFileStorage`, content hash computed/stored, status moves to next stage | TC-7.1-001, TC-7.1-002, TC-7.1-003 | TBD |
| 7.1 | Stored evidence file later requested: hash re-verified against stored value before returning, detecting tampering/corruption | TC-7.1-004, TC-7.1-005 | TBD |
| 7.2 | File stored and hash-verified, malware scan runs: scan status → clean/infected; infected file quarantined/rejected, not served to any caller regardless of role | TC-7.2-001, TC-7.2-002, TC-7.2-003 | TBD |
| 7.2 | Scan still pending: not servable to any caller regardless of role until scan status is clean ("pending" ≠ "safe") | TC-7.2-004, TC-7.2-005 | TBD |
| 7.3 | Storage write or malware scan fails transiently: bounded retry with backoff, status reflects retry-in-progress, not silent failure | TC-7.3-001, TC-7.3-002, TC-7.3-003 | TBD |
| 7.3 | Retries exhausted without success: status reflects a terminal failure state visible to the uploader, not indefinite "pending" | TC-7.3-004, TC-7.3-005 | TBD |

---

## Epic 8: Monitoring Governance Dashboards, Analytics & Reporting

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 8.1 | Governance requests an incident's timeline: all events show correctly, masked where Story 1.1b's rule applies (consumption regression) | TC-8.1-001, TC-8.1-002, TC-8.1-003 | TBD |
| 8.2 | Domain write + `TimelineEvent` in one `SaveChangesAsync`; timeline-event portion fails: entire operation rolls back (verification, not new build) | TC-8.2-001, TC-8.2-002 | TBD |
| 8.3 | Incidents across categories/departments/factories/owners: counters include `ByCategory`/`ByDepartment`/`ByFactory`/`ByOwner` breakdowns alongside the three that already exist, unaffected | TC-8.3-001, TC-8.3-002, TC-8.3-003, TC-8.3-004, TC-8.3-005 | TBD |
| 8.4 | Every admin config-changing command (factory/line/role/user changes, etc.): routes through `AuditedConfigWritePipeline` | TC-8.4-001 (table-driven across factory/line/role/user categories) | TBD |
| 8.5 | The one already-implemented report (`IncidentTrendReport`): follows the pattern (query handler + CSV/JSON export, `IncludeConfidential` aggregate-only gating) | TC-8.5-001, TC-8.5-002, TC-8.5-003, TC-8.5-004 | TBD |
| 8.5 | This story explicitly does not commit to delivering all twelve missing PRD §13 report types in one pass | **GAP — no test case generated**, by explicit design. epics.md states only 1 of 13 PRD §13 report types (`IncidentTrendReport`) is implemented; the other 11 (department performance, RCA distribution, closure rate, resolution time, severity distribution, recurring issues, SLA compliance, CAPA, factory comparison, funnel, escalation register, audit exceptions) have no concrete ACs yet and are explicitly flagged in epics.md for splitting into their own stories before they can be tested. | N/A — no manual test case exists yet |
| 8.6 | Funnel events (session started/step reached/abandoned/completed): carry no FK to `app_users` or any device/IP identifier, enforced at schema level, verified by migration/schema inspection | TC-8.6-001, TC-8.6-002 | TBD |
| 8.6 | Funnel data queried: aggregate-only (counts per step), never resolvable back to an individual session or user | TC-8.6-003, TC-8.6-004 | TBD |
| 8.7 | Future AI-assisted suggestion feature, user acts on it: action tagged human-validated or not, KPI counter for unvalidated decisions queryable | TC-8.7-001, TC-8.7-002, TC-8.7-003 | TBD |

---

## Epic 9: Production Operations & Deployment

| Story | Acceptance Criteria (paraphrased) | Test Case ID(s) | Automated Test ID |
|---|---|---|---|
| 9.1 | Production deployment starts: all secrets (JWT signing key, DB connection string, Redis connection string) sourced from environment-specific secret management, never committed config | TC-9.1-001, TC-9.1-002, TC-9.1-003 | TBD |
| 9.1 | Code change merged: CI/CD pipeline builds/migrates/deploys without manual intervention, documented rollback procedure | TC-9.1-004, TC-9.1-005 | TBD |
| 9.2 | `TimelineEvent`/`ConfigAuditLog` write succeeds or fails: tagged/routed distinctly from general application logs, queryable/alertable separately | TC-9.2-001, TC-9.2-002, TC-9.2-003, TC-9.2-004, TC-9.2-005 | TBD |
| 9.3 | Application running in production, metrics scraped/exported: API/DB/file-storage/notification-delivery/audit-writer metrics all observable in one monitoring surface | TC-9.3-001, TC-9.3-002, TC-9.3-003, TC-9.3-004, TC-9.3-005 | TBD |
| 9.4 | Incident/workflow/audit-writing operation returns success: the write is already durably persisted (DB today; must hold for Epic 7's object storage once built) | TC-9.4-001, TC-9.4-002 *(TC-9.4-002 not executable until Epic 7's Story 7.1 ships — see coverage summary)* | TBD |
| 9.5 | Production-representative data volume, load-tested: system meets NFR2's performance targets (2s initial load, 5s dashboard refresh) | TC-9.5-001, TC-9.5-002 | TBD |
| 9.6 | **No AC exists** — epics.md states "Acceptance Criteria: none written — pending OPS-1. Placeholder only." | **BLOCKED — not a gap in test-case generation, a gap in epics.md itself.** TC-9.6-001 is a single placeholder row (per instruction), not real coverage. Excluded from all coverage totals below. | N/A — Story 9.6 has no acceptance criteria to automate against |
| 9.7 | Configured retention policy per incident category/evidence type, retention period elapses: applicable data archived/deleted per policy; data not yet past its period remains untouched | TC-9.7-001, TC-9.7-002, TC-9.7-003 | TBD |

---

## Row count by epic

| Epic | AC rows (incl. GAP/blocked rows) | Of which GAP/blocked |
|---|---|---|
| Epic 1 | 22 | 1 (Story 1.3b forward-inheritance AC) |
| Epic 2 | 21 | 0 |
| Epic 3 | 15 | 0 |
| Epic 4 | 14 | 0 |
| Epic 5 | 9 | 0 |
| Epic 6 | 7 | 0 |
| Epic 7 | 6 | 0 |
| Epic 8 | 9 | 1 (Story 8.5, 11 report types) |
| Epic 9 | 8 | 1 (Story 9.6, blocked) |
| **Total** | **111** | **3** |
