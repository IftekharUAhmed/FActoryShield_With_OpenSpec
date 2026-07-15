---
stepsCompleted: ['step-01-validate-prerequisites', 'step-02-design-epics']
inputDocuments: ['docs/FACTORYSHIELD_PRD.md']
lastSaved: '2026-07-14'
archiveNote: 'Originally built against openspec/specs/FACTORYSHIELD_PRD.md (see the Note on PRD source below). openspec/ was removed 2026-07-15 during a project restructure to a BMAD-planning-only layout; its canonical PRD content was merged into docs/FACTORYSHIELD_PRD.md first, so this input path now points there. The full pre-restructure repository (including src/Backend, src/Frontend, and the original openspec/ source specs this epics.md analyzed) is preserved on the archive/original-project-structure branch.'
---

# FactoryShield - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for FactoryShield, decomposing the requirements from the PRD into implementable stories.

**Note on inputs:** No Architecture.md exists in this repository (the PRD itself confirms this at §20: "No standalone architecture diagram file was available in the workspace"). Per user direction, the Additional Requirements section below is derived directly from the actual backend codebase (`FactoryShield.Api`/`Application`/`Domain`/`Infrastructure`) instead, and is explicitly labeled as codebase-derived rather than a reviewed Architecture doc. No UX design contract exists either (no Figma access currently) — frontend/UX architecture is left as an explicitly flagged open gap, not inferred.

**Note on PRD source (updated 2026-07-15, original finding preserved below):** at the time this document was written, two PRD copies existed in this repo (`docs/FACTORYSHIELD_PRD.md` and `openspec/specs/FACTORYSHIELD_PRD.md`), differing only in stated tech stack (Spring Boot/Angular vs .NET 10/React 19). `openspec/specs/FACTORYSHIELD_PRD.md` was used as canonical — it matched the actual codebase verified throughout backend work this session. The `docs/` copy was a stale draft. **Since then, the project was restructured to a BMAD-planning-only layout:** `openspec/` (and `src/`) were removed, and the canonical PRD content was merged into `docs/FACTORYSHIELD_PRD.md` beforehand, so a single accurate copy now lives at `docs/FACTORYSHIELD_PRD.md`. The removed backend/frontend codebase and original `openspec/` source specs (role documents, PDFs) this epics.md was built against are preserved on the `archive/original-project-structure` branch, not deleted outright.

**⚠️ Archival note, added 2026-07-15:** this entire epics.md document — all 9 epics, 51 stories, and every "checked directly against the codebase" finding throughout — was produced by reading `src/Backend` (and, unknowingly at the time, predates awareness of `src/Frontend`, which existed on `origin/main` but had not been pulled locally when this analysis was done). Both now live only on `archive/original-project-structure`. Treat every codebase-derived claim in this document (proven-vs-assumed citations, "confirmed gap" notes, file paths) as historical findings against that archived snapshot, not as claims verifiable in the current working tree.

## Requirements Inventory

### Functional Requirements

**Reporter (REP)**

- REP-01: Login, guest, and QR entry — allowed entry modes configurable by factory/category; invalid/disabled modes blocked with a clear message.
- REP-02: Quick incident submission — required fields validate before submit; successful submission creates exactly one incident with reference, source, status, timestamp, reporter context, and timeline event.
- REP-03: Evidence capture — supported photos, videos, voice notes, documents, sensor logs can be uploaded/queued; unsupported/unsafe files rejected with clear errors.
- REP-04: Offline reporting — offline reports save locally with `Not Synced` status, retry safely, prevent duplicate server incidents via payload hash/idempotency keys.
- REP-05: Anonymous/confidential reporting — reporter identity hidden from standard users; authorized identity access logged with actor, reason, timestamp, incident ID.
- REP-06: QR and location prefill — active QR codes prefill factory/department/line/area/machine; invalid QR codes show errors and allow manual fallback where policy permits.
- REP-07: Confirmation and simple status — reporter sees confirmation ID and simplified status view; rejected reports show reason and permitted clarification/dispute actions.
- REP-08: Report on behalf — authorized users can file on behalf of another worker, storing creator and affected/reported-by person separately.
- REP-09: Multilingual UX — reporter flow supports configured factory languages, including Bangla-first deployment where required.

**Approver (APR)**

- APR-01: Routed review queue — approver sees only incidents routed to their role/level, sorted by SLA criticality, severity, age.
- APR-02: Filters and device support — queue filters by severity/category/location/age/status/claim state/factory/SLA stage; mobile/tablet/desktop show equivalent actions.
- APR-03: Claim locking — approver must claim before deciding; duplicate same-level claim/decision actions return conflict and are audited.
- APR-04: Detail review — detail page shows reporter-submitted fields, evidence, location, SLA, prior timeline, and protected identity handling.
- APR-05: Approve and assign — approval requires resolver assignment or configured auto-route plus handoff note; status and reporter-visible state update atomically.
- APR-06: Reject — reject requires a reason, updates reporter-visible status, opens configured clarification/dispute path.
- APR-07: Request more information — approver can request clarification; SLA pause/resume policy configurable and visible in timeline.
- APR-08: Reassign — approver can reassign routed work to correct role/level/resolver queue with reason and timeline record.
- APR-09: Escalate — manual and SLA-based escalations carry full context to next level with clear stage and timeline record.
- APR-10: Notification discipline — notifications use trigger matrix, digesting, mute rules, non-mutable critical escalations to avoid fatigue.
- APR-11: Decision audit — every action records actor, time, before/after state, rationale, related entity in immutable audit timeline.

**Resolver (RES)**

- RES-01: Assignment queue — resolver sees assigned approved incidents with severity, status, SLA, location, reporter context, reference.
- RES-02: Incident context — resolver detail includes original submission, evidence, comments, previous decisions, assignments, timeline.
- RES-03: Investigation — resolver can save investigation owner, dates, notes, risk level, findings, immediate action, lessons learned, checklist state.
- RES-04: Root cause — root cause must be selected from controlled vocabulary before final resolution where configured.
- RES-05: CAPA — resolver can create multiple corrective actions with owner, due date, priority, verification method, progress, cost, status.
- RES-06: Evidence — resolver can upload resolution evidence with validation, retry, malware scan, timeline linkage.
- RES-07: Resolve — incident can resolve only when configured criteria pass (e.g. required CAPA status and evidence validation).
- RES-08: Escalate blocked work — resolver can escalate with mandatory reason; SLA breaches can auto-escalate after grace window.
- RES-09: CAPA verification — completed and verified corrective actions lock from further edits, preserved for audit.
- RES-10: Assigned action tracking — resolver can monitor all open/in-progress/completed/overdue/verified actions.

**Monitoring Governance (GOV)**

- GOV-01: Lifecycle audit timeline — governance can view chronological timeline per incident with event type, actor, timestamp, before/after state, related entity.
- GOV-02: Immutable audit write path — incident-critical writes fail or degrade safely if audit write fails; audit rows insert-only for application roles.
- GOV-03: Dashboard counters — governance can view counters by status, severity, SLA stage, category, department, factory, owner.
- GOV-04: SLA governance — SLA clocks track submitted/claimed/assigned/investigation/CAPA/dispute/warning/breach/paused/resumed states.
- GOV-05: Escalation management — governance can view active escalations, rules, levels, SLA remaining, notification history, acknowledgement state.
- GOV-06: Analytics and reports — governance can view/export trend, department performance, RCA distribution, closure rate, resolution time, severity distribution, recurring issues.
- GOV-07: Reporter funnel monitoring — anonymous-by-construction funnel events track drop-off without linking to users/devices/IP/reporter identity.
- GOV-08: Confidentiality audit — protected identity views logged and reviewed; standard users cannot see restricted reporter identity fields.
- GOV-09: Configuration audit — workflow/SLA/routing/role/notification/AI config changes logged with actor, timestamp, old/new value, approval context.
- GOV-10: AI governance — AI suggestions advisory only unless human-validated; AI-assisted decisions without validation tracked as a KPI.

### NonFunctional Requirements

- NFR1: Availability — production API and frontend target 99.9% uptime, excluding planned maintenance.
- NFR2: Performance — operational screens load initial data within 2s on normal factory network; dashboard refresh within 5s.
- NFR3: Durability — incident, evidence metadata, workflow decisions, audit events must be durable before success response.
- NFR4: Audit durability — audit write path must be highly durable, monitored separately from normal app logs.
- NFR5: Scalability — support multiple factories, departments, lines, thousands of incidents/month.
- NFR6: Offline — reporter/resolver draft/update queues survive app reload and device restart where platform allows.
- NFR7: Accessibility — UI supports keyboard navigation, readable contrast, screen-reader labels for core actions.
- NFR8: Localization — configurable languages and factory-specific terminology.
- NFR9: Observability — API, frontend, jobs, DB, file storage, notification delivery, audit writer metrics monitored.
- NFR10: Backup/Recovery — database and evidence storage have tested backup/restore procedures.
- NFR11: Data retention — retention policies configurable by incident category, evidence type, regulatory requirement.
- NFR12: Authentication (§15.1) — production integrates with enterprise IdP via OIDC/SAML or approved local auth; demo login disabled outside demo/local environments; production-grade password storage if local auth remains enabled.
- NFR13: Authorization (§15.2) — permission model supports role, factory, department, incident ownership, assignment, confidentiality role, workflow state; APIs reject unauthorized actions server-side even if frontend hides them.
- NFR14: Confidentiality (§15.3) — standard users cannot see protected reporter identity for anonymous/confidential incidents; authorized identity access requires reason capture and writes to `identity_access_audit`; reporter-facing status hides internal RCA/CAPA/private comments/restricted evidence unless policy allows.
- NFR15: Audit (§15.4) — timeline events, identity access audit, config audit are compliance-critical; audit write failure blocks or explicitly marks the source operation as failed, never silently continues; audit rows include actor, event, timestamp, source IP/device metadata where allowed, previous/new value, related entity, visibility, policy version where relevant.

### Additional Requirements

**⚠️ Source note:** everything in this section is derived directly from reading the actual backend source code (`src/Backend/FactoryShield.Api`, `.Application`, `.Domain`, `.Infrastructure`) on 2026-07-09/14, per explicit user direction — NOT from a reviewed Architecture.md (none exists). Scope is backend-only. Frontend/UX architecture is a separate, explicitly-flagged open gap below, not inferred from any source.

**Established technical decisions (already implemented, epics/stories should build on these, not replace them):**

- Clean Architecture layering: `FactoryShield.Domain` (entities/enums, no dependencies) → `FactoryShield.Application` (MediatR commands/queries, FluentValidation validators, repository abstractions) → `FactoryShield.Infrastructure` (EF Core/Npgsql persistence, repositories, JWT issuer) → `FactoryShield.Api` (ASP.NET Core controllers, DI composition root).
- CQRS via MediatR; every write is a `Command`, every read a `Query`, each with its own handler class.
- Request validation via FluentValidation, wired as a MediatR pipeline behavior (`ValidationBehavior<,>`) that runs before every handler.
- Persistence: EF Core 9.0 + Npgsql, code-first migrations (2 applied so far: `InitialCreate`, `AddPhase4Entities`). PostgreSQL confirmed as source of truth, matching PRD §20.
- Auth: JWT Bearer (HMAC-SHA256), issued today only via a demo-login endpoint (`POST /api/v1/auth/demo-login`) — no real IdP/OIDC/SAML integration exists yet (NFR12 is unmet).
- RBAC: role-name string constants (`RoleNames`: `Reporter`, `Approver`, `Resolver`, `MonitoringGovernance`, `Administrator`) enforced via `[Authorize(Roles = ...)]` at the controller/action level, plus composite groups (`AllRoles`, `OperationsStaff`, `ApproverOrAdmin`, `ResolverOrAdmin`, `GovernanceOrAdmin`). This is role-based only — PRD NFR13 additionally requires factory/department/ownership/confidentiality-scoped permissions, which do not exist yet.
- Redis-backed fixed-window rate limiting is wired (`RedisFixedWindowRateLimiter`), but only a dev-tier policy exists today.
- SignalR (`NotificationsHub`) is registered and mapped at `/hubs/notifications`, but no notification triggers, delivery log, retry, or digest/mute logic exists — this is scaffolding only, not the PRD §14 notification system.
- Serilog structured logging + correlation-ID middleware are in place.
- Global exception-handling middleware maps specific exception types to HTTP status codes (`UnauthorizedAccessException`→401, `FluentValidation.ValidationException`→400, `KeyNotFoundException`→404, else→500) — **known, verified gap**: `InvalidOperationException` (used for workflow-conflict cases like APR-03's duplicate-claim guard) is NOT mapped anywhere and falls through to 500 instead of 409, despite `ApproverController`'s own `[ProducesResponseType(StatusCodes.Status409Conflict)]` annotations promising otherwise. Confirmed via a dedicated ATDD investigation this session (see `_bmad-output/test-artifacts/atdd-checklist-apr-03-concurrent-claim-lock.md`). Relevant to any APR-03/APR-05/APR-06 stories.
- Optimistic concurrency: `Incident.ConcurrencyToken` is mapped as an EF Core row-version — real, working DB-level concurrency control exists, but nothing currently converts a `DbUpdateConcurrencyException` into a client-facing 409 either (same class of gap as above).

**Data model — actual vs. PRD §10.3 target (backend-derived gap list):**

Currently implemented entities (`FactoryShield.Domain/Entities`): `AppUser`, `Role`, `UserRole`, `Incident`, `TimelineEvent`, `CorrectiveAction`, `Investigation`, `Factory`, `Line`, `Asset`, `QrCode`, `ConfigAuditLog`, `ReportExportLog`.

PRD §10.3 entities with **no corresponding implementation found** (production-required, currently missing): `permissions` (fine-grained RBAC beyond role names), `departments`, `areas`, `machines` (factory hierarchy is only `Factory`→`Line`→`Asset` today, not the full `Factory→Department→Line→Area→Machine` chain), `incident_original_payloads`, `evidence_files` (only an `EvidenceUploaded` timeline event type exists — no dedicated evidence entity, object storage key, hash, or scan-status fields), `offline_drafts`, `root_cause_library`/`root_cause_records` (root cause is not a controlled vocabulary yet), `capa_evidence`, `sla_clocks` (only a `SlaStage` enum + `SlaDueAtUtc` field on `Incident` exist — no per-entity SLA clock table), `escalations` (no dedicated entity — `IncidentStatus.Escalated` exists but no escalation record/history), `notifications` (no delivery-log entity — see SignalR note above), `comments`, `disputes`, **`identity_access_audit`** (confirmed absent this session — see REP-05/GOV-08 ATDD work, `_bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md`), `qr_health_events`, `guest_sessions`, `funnel_events`.

**API surface actually implemented** (`FactoryShield.Api/Controllers`, all under `/api/v1`, matching PRD §11's versioning requirement): `AuthController` (demo-login only), `IncidentsController` (create/list/detail/dashboard-summary/close), `ApproverController` (pending/claim/approve/reject), `ResolverController` (assignments list/detail/investigation/corrective-actions stub/resolve/escalate), `GovernanceController` (counters/timeline), `ReportsController` (incident-trend/export), `AdminController` (users/roles/factories/lines — factory hierarchy admin only goes as deep as Line, no Department/Area/Machine CRUD), `QrController`. PRD §11's additional planned groups (`/me`, `/incidents/{reference}/evidence`, `/corrective-actions`, `/escalations`, `/notifications`, `/admin/config` beyond factories/lines, `/funnel-events`) have no controller yet.

**Frontend/UX architecture — explicitly flagged open gap, NOT inferred:**

There is no frontend codebase in this repository, and no current access to the Figma design referenced throughout PRD §12 (separate, unresolved access issue). PRD §12's required screens (Reporter portal, Approver queue/decision workflow, Resolver workspace, RCA, CAPA board, Escalation Management, Analytics/Reports, Governance views, Admin config) and UX requirements (responsive behavior, touch-friendly controls, Figma-aligned density, status badges, offline banners, protected-data reveal-with-reason UX) are carried forward from the PRD as-is into the requirements inventory below, but **no technical frontend architecture (framework setup, state management, component structure, API client, design token implementation) has been derived or assumed.** Epics/stories touching the frontend should be scoped as "requirements only, implementation architecture TBD" until Figma access is resolved and a frontend Architecture pass is done.

### UX Design Requirements

No UX design contract found in this repository (no `DESIGN.md`/`EXPERIENCE.md` spine, no legacy UX doc). Not extracted — see the explicit frontend/UX gap flag in Additional Requirements above.

### FR Coverage Map

| Requirement | Epic | Notes |
| --- | --- | --- |
| REP-01 | Epic 2, Story 2.2 | Entry mode config — guest/anonymous path confirmed greenfield, no existing code |
| REP-02 | Epic 2, Story 2.1 | Quick submission — already implemented, Story 2.1 is verification/regression, not new build |
| REP-03 | Epic 2 (Story 2.3, declared-metadata half) + Epic 7 (Stories 7.1/7.2, storage/hash/scan half) | Confirmed total greenfield at every layer — no evidence code, no object storage client, no malware scanner, no multipart upload endpoint exist anywhere; unidirectional coupling, not bidirectional like APR-07 |
| REP-04 | Epic 2, Story 2.4 | Built from test-design-qa.md P0-002 (idempotency dedup — already implemented, payload-hash fallback is new) + P0-003 (offline survival — client-side, frontend-blocked; backend-serviceable slice is `OfflineQueued` + sync endpoint) |
| REP-05 | Epic 1, Stories 1.1/1.2 | Identity hidden from standard users (1.1) + authorized reveal (1.2) |
| REP-06 | Epic 2, Story 2.5 | QR prefill — substantially already implemented (`QrController`/`ResolveQrQueryHandler`), story is mostly verification + one new policy gate |
| REP-07 | Epic 2, Story 2.6 | Confirmation (already implemented) + reporter-facing rejection status (new, reads Epic 3's decision data) |
| REP-08 | Epic 2, Story 2.7 | Report on behalf — creator/affected-person split already implemented; new work is authorization gating on who may use it |
| REP-09 | Epic 2, Story 2.8 | Multilingual — scope narrowed to backend-serviceable slice only (language config, translation-key-friendly errors); actual UI translation is frontend-blocked |
| APR-01 | Epic 3, Story 3.1 | Routed queue — confirmed gap: no role/level routing exists today, only claimed-approver hiding |
| APR-02 | Epic 3, Story 3.1 | Filters — confirmed gap: no filter params exist on the query today; device-parity is frontend-blocked |
| APR-03 | Epic 3, Story 3.2 | Claim locking — closes verified 409/audit gap from `ConcurrentClaimAndDecisionAcceptanceTests` |
| APR-04 | Epic 1 (Stories 1.1/1.1b) + Epic 3 (Story 3.3) | Confidentiality handling in Epic 1; Approver-facing consumption in Epic 3, no new confidentiality logic |
| APR-05 | Epic 3, Story 3.4 | Approve + assign — already substantially implemented; shares Story 3.2's 409 fix |
| APR-06 | Epic 3, Story 3.5 | Reject — already substantially implemented; shares Story 3.2's 409 fix |
| APR-07 | Epic 3 (Story 3.6) + Epic 5 (Story 5.2) | **Split story, not split epic; Story 3.6 fixes shared domain logic (`PauseSla`/`ResumeSla`) Story 5.2 inherits** — see dependency note below |
| APR-08 | Epic 3, Story 3.7 | Reassign — confirmed greenfield, no existing command/handler |
| APR-11 | Epic 3 (Stories 3.2/3.4/3.5/3.6/3.7, collectively) | Decision audit — not a separate story; the acceptance bar every decision-writing story in Epic 3 already commits to individually, per the duplicate-coverage guard |
| APR-09 | Epic 5, Story 5.3 | SLA-based escalation — new job infra, reuses existing `EscalateAssignmentCommandHandler` |
| APR-10 | Epic 6, Story 6.3 | Notification discipline — confirmed greenfield (Stories 6.1/6.2 build the delivery/trigger foundation this depends on) |
| RES-01 | Epic 4, Story 4.1 | Assignment queue — ownership filter already correct today, only factory-scope (1.3b) pending |
| RES-02 | Epic 4, Story 4.1 | Incident context — confirmed no identity field in full DTO read; covered by Story 1.1's regression sweep |
| RES-03 | Epic 4, Story 4.2 | Investigation — shares the corrected global 409 fix (Story 3.2) |
| RES-04 | Epic 4, Story 4.3 | Root cause — confirmed greenfield (no `root_cause_library` exists, reusing earlier session finding) |
| RES-05 | Epic 4, Story 4.4 | CAPA progress — entity fully built, confirmed zero callers of `UpdateProgress` anywhere; no endpoint exists |
| RES-06 | Epic 4 (Story 4.5, declared-metadata half) + Epic 7 (Stories 7.1/7.2/7.3, storage/scan/retry half) | Unidirectional coupling, same pattern as REP-03/Story 2.3 — shares the same evidence entity, not a duplicate |
| RES-07 | Epic 4, Story 4.6 | Resolve — drafted from PRD directly, not an auth/audit/confidentiality story, no check performed |
| RES-08 | Epic 5, Story 5.3 | Manual escalation already fully implemented (read in full while drafting Epic 5) — one real bug found and fixed (403-not-401 on ownership mismatch); auto-escalation-on-breach is the new work |
| RES-09 | Epic 4, Story 4.4 | CAPA verification lock — confirmed already implemented on the entity (`IsLocked`, `Verify()`), but confirmed zero callers; guard is real, feature is unreachable until Story 4.4 exposes it |
| RES-10 | Epic 4, Story 4.7 | Action tracking — drafted from PRD directly, pure aggregation query, no check performed |
| GOV-01 | Epic 8, Story 8.1 (+ Epic 1 Story 1.1b) | Lifecycle audit timeline is Epic 8's; but Epic 1 **Story 1.1b** (split out from 1.1, see below) fixes a confidentiality leak in the *existing* timeline endpoint (`ActorId` unmasked for the confidential submitter) found during story review — query-time masking only, `TimelineEvent` storage untouched (NFR15) |
| GOV-02 | Epic 8, Story 8.2 | Already true by construction (atomic `SaveChangesAsync` per handler) — verification story, not new build |
| GOV-03 | Epic 8, Story 8.3 | Dashboard counters — confirmed gap: only status/severity/SLA-stage exist, category/department/factory/owner missing |
| GOV-04 | Epic 5, Story 5.1 | SLA governance/clocks — confirmed greenfield, only single-current-state fields exist today, no per-stage history/policy-version |
| GOV-05 | Epic 5, Story 5.4 | Escalation management view — confirmed greenfield, today an escalation is only a `TimelineEvent`, no dedicated entity |
| GOV-06 | Epic 8, Story 8.5 | Analytics/reports — confirmed only 1 of 13 PRD §13 reports exists; sizing concern flagged, likely needs further splitting at story-authoring stage |
| GOV-07 | Epic 8, Story 8.6 | Funnel monitoring — confirmed greenfield; no-FK-to-users constraint stated as a build requirement, schema-level not just app-level |
| GOV-08 | Epic 1 | Confidentiality audit |
| GOV-09 | Epic 8, Story 8.4 | Configuration audit — substantially already implemented (`AuditedConfigWritePipeline`, dual-control enforced); real work is verifying every admin handler actually routes through it |
| GOV-10 | Epic 8, Story 8.7 | AI governance — confirmed no AI code exists anywhere; ships the tracking mechanism ahead of any AI feature |
| NFR1 (Availability) | Epic 9 (Stories 9.1/9.3/9.5, collectively) | Not actually blocked by OPS-1 — corrected stale note; only NFR10 (backup/recovery) is genuinely blocked, uptime target is independent. No single story owns an uptime SLA; it's achieved through deployment practice (9.1), observability (9.3), and scalability (9.5) together |
| NFR2 (Performance) | *Cross-cutting* | Quality bar for every epic, not a discrete deliverable |
| NFR3 (Durability) | Epic 9, Story 9.4 | Reuses Epic 8 Story 8.2's finding (already true for DB writes); extends the requirement to Epic 7's evidence storage once built |
| NFR4 (Audit durability) | Epic 9, Story 9.2 | Confirmed gap: Serilog setup has one pipeline, no separation between audit writes and general logs |
| NFR5 (Scalability) | Epic 9, Story 9.5 | Load-testing/infra-sizing story, drafted from PRD directly |
| NFR6 (Offline) | Epic 2, Story 2.4 (+ Epic 4 secondary) | Reporter primary — backend-serviceable slice only (`OfflineQueued` status + sync dedup); actual device-restart survival is frontend-blocked. Resolver draft-survival secondary, not yet storied. |
| NFR7 (Accessibility) | *Cross-cutting* | Also frontend-blocked (see scoping note) |
| NFR8 (Localization) | Epic 2, Story 2.8 | Scope narrowed to backend-serviceable slice (language config + translation-key-friendly errors); UI translation itself is frontend-blocked |
| NFR9 (Observability) | Epic 9, Story 9.3 | Drafted from PRD directly, audit-writer piece covered by Story 9.2 |
| NFR10 (Backup/Recovery) | Epic 9, Story 9.6 | Genuinely blocked on OPS-1 — story is a stub only, no ACs written, pending PM/Architect |
| NFR11 (Data retention) | Epic 9, Story 9.7 | Consumes Epic 7's evidence metadata, doesn't re-derive it; no retention mechanism exists today |
| NFR12 (Authentication) | Epic 1 | |
| NFR13 (Authorization) | Epic 1 (Stories 1.3 + 1.3b) | Factory-scoping axis only, via existing-but-inert `UserRole.ScopeFactoryId`. Story 1.3b reaches into Epic 3/4 query handlers ahead of those epics; both told to inherit it. Department/ownership/assignment/workflow-state axes remain open. |
| NFR14 (Confidentiality) | Epic 1 | |
| NFR15 (Audit) | Epic 8, Story 8.2 (monitoring/review only — no earlier epic waits on this) | NFR15's text (§15.4, quoted above) is already complete on its own — there is no schema Epic 8 must first define. Verified against the codebase: `TimelineEvent` and `ConfigAuditLog` are already two independently-implemented, insert-only audit tables with no shared `IAuditWriter` abstraction between them — this codebase's real pattern is each audit concern builds its own insert-only table directly against the PRD text, not against a contract another epic authors. Epic 1's `identity_access_audit` follows that same established pattern (see Epic 1 note) and does not depend on Epic 8. Epic 8 owns compliance *monitoring* of the block-on-failure rule and governance *visibility* into all audit tables (GOV-01/GOV-02), not their schema. |

**Cross-epic dependency — APR-07 (resolved via Boundary & Edge Case Sweep, 2026-07-14):** the request-info *workflow transition* (status → `PendingReporterInput`, timeline event, reporter clarifies) has no dependency on Epic 5 and ships standalone in Epic 3. Epic 5 cannot move earlier either — its SLA clocks need Epic 3/4's actions (claim, approve, assign, investigate) to exist as the states they measure.

Shipping the workflow transition with *zero* SLA interaction would bake in a real fairness defect: the SLA clock keeps running while the Approver is blocked waiting on the Reporter, someone else's latency. Verified against the actual domain model: `Incident.PauseSla(DateTime pausedAtUtc)` / `ResumeSla(DateTime resumedAtUtc)` **already exist** in `FactoryShield.Domain/Entities/Incident.cs` — but both are currently naive: neither method uses its own timestamp parameter, `PauseSla` just sets `SlaStage = Paused`, and `ResumeSla` unconditionally resets to `SlaStage = Healthy` without shifting `SlaDueAtUtc` forward by the paused duration or recalculating the stage the elapsed time actually warrants.

**Resolution — Epic 3 fixes shared domain logic, not a local patch:** Epic 3's request-info story must (a) call `PauseSla`/`ResumeSla` on entering/leaving `PendingReporterInput`, and (b) fix `ResumeSla` itself to correctly shift `SlaDueAtUtc` and recalculate `SlaStage` on resume instead of hardcoding `Healthy`. **`PauseSla`/`ResumeSla` are domain-layer methods (`FactoryShield.Domain`), not Epic-3-scoped code** — Epic 5's SLA automation engine will call these same two methods once it exists, and inherits whatever behavior Epic 3 leaves them with. Epic 5 must NOT rediscover the unused-timestamp-parameter bug as a surprise, and must NOT revert Epic 3's fix under the assumption it's local, throwaway Epic-3 scope — it is the corrected baseline Epic 5 builds on.

Epic 5 is descoped to the **configurable policy** half of APR-07 only (per-factory/category rules for when/how pause triggers) plus the full multi-entity SLA clock/policy-versioning engine (GOV-04) — genuinely Epic-5-only work, now that the domain-level pause/resume correctness is Epic 3's responsibility.

## Epic List

### Epic 1: Identity, Access Control & Confidentiality

Every persona operates under real, server-enforced permissions; protected reporter identity is hidden by default and only revealed by authorized roles with mandatory reason capture, fully audited. Foundational — nearly every other epic depends on it — but delivers a complete, standalone, testable system on its own.

**FRs covered:** REP-05, GOV-08, APR-04 (confidentiality portion), NFR12, NFR13, NFR14

**Implementation notes:** Directly closes the REP-05/GOV-08 gap already scaffolded (unreviewed) on the `wip/rep-05-atdd-scaffold-unreviewed` branch — that scaffold's `identity_access_audit` stub, `RevealIdentityCommand`/`Validator`/`Handler`, and the `identity-reveal` route are a starting point, not a finished design; they need real RBAC/audit design sign-off before being built out, per the branch's own commit message. `identity_access_audit`'s row shape is built directly against NFR15's already-complete text (§15.4) plus REP-05/GOV-08's reason-capture requirement — **no dependency on Epic 8.** Follow the same insert-only, no-Update/Delete-methods discipline `TimelineEvent` already establishes elsewhere in this codebase.

**Frontend:** blocked pending Figma access — no UI stories in this epic; backend/API delivery only.

### Story 1.1: Standard users cannot see protected reporter identity

As any authenticated user without an explicit identity-reveal action,
I want the system to never include a confidential incident's reporter identity in normal read responses,
So that confidentiality is enforced by default, not by relying on every caller behaving correctly.

**Status note:** the underlying product behavior this story formalizes is already true on `main` today — `IncidentSummary` (the DTO backing `GET /api/v1/incidents` and `GET /api/v1/incidents/{reference}`) has no `SubmitterId`/identity field at all, for any caller, regardless of role. This was previously verified by a test (`GetByReference_never_exposes_submitter_identity_even_for_an_authorized_caller`) — but that test currently exists **only** on the quarantined `wip/rep-05-atdd-scaffold-unreviewed` branch, not on `main`. This story's deliverable is to (re)implement that verification directly on `main`, independent of the quarantined branch, so the behavior is actually protected by a test rather than merely true by accident of current DTO shape.

**Scope boundary vs. Story 1.2:** this story covers the *default* read paths (list/detail), where identity must **always** be absent, for every role, with no exceptions. Story 1.2's dedicated reveal endpoint is the one deliberate, audited exception path — the two stories are not testing the same thing.

**Acceptance Criteria:**

**Given** a confidential incident exists
**When** any authenticated caller — including `MonitoringGovernance`/`Administrator` — calls `GET /api/v1/incidents/{reference}` or `GET /api/v1/incidents`
**Then** the response contains no submitter/reporter identity field of any kind
**And** the response does include an `isConfidential` (or equivalent) indicator so callers can see the incident *is* protected, satisfying APR-04's "protected identity handling" requirement, without the indicator itself leaking who the reporter is

**Given** a non-confidential incident exists
**When** any authenticated caller calls the same endpoints
**Then** the response still contains no submitter/reporter identity field — the DTO shape does not vary by confidentiality flag, so there is no code path where identity is ever serialized via these endpoints

**Given** the two endpoints above
**When** their response DTOs are inspected
**Then** the test asserts directly against the serialized JSON (not just the C# type) that no `submitterId`/`reporterIdentity`-shaped key is present, guarding against a future DTO change accidentally reintroducing the field

**Regression coverage across every other incident-returning endpoint** (verified during story review, not assumed):

**Given** `ApprovalQueueItem` (Approver `GET /api/v1/approvals/pending`) and `AssignmentSummary`/`AssignmentDetail` (both Resolver assignment endpoints)
**When** their response DTOs are inspected
**Then** the same JSON-level assertion applies — no `submitterId`/`reporterIdentity`-shaped key present. These are currently safe by DTO shape (no identity field exists on any of the three records); the test exists to keep them safe, not because they're broken today.

**Given** `IncidentTrendReport`/`ExportReportResult` (Reports `incident-trend`/`export`)
**Then** confirmed safe by DTO shape — `IncludeConfidential` gates aggregate row inclusion only, never surfaces identity. Lighter-touch: one assertion confirming no identity-shaped field exists, not a full per-field sweep, since there is no per-incident row shape here to regress on.

### Story 1.1b: Timeline confidentiality leak fix (GOV-01)

As a Governance/Administrator user or auditor of this system,
I want the incident timeline endpoint to never expose the confidential reporter's real identity outside Story 1.2's audited reveal path,
So that the timeline can't be used as a silent, unaudited bypass of confidentiality controls.

**Split from Story 1.1 (2026-07-14):** found during Story 1.1's endpoint-by-endpoint verification sweep, but separated into its own story on review — distinct code path (`GovernanceController`/`GetIncidentTimelineQueryHandler`, not `IncidentsController`), and a live security bug is a different severity of work than confirming already-safe endpoints stay safe. Filing it under a "verification/hardening" title risked under-scrutiny.

**The bug:** `TimelineEntry.ActorId` is returned verbatim for every event with zero confidentiality filtering. `CreateIncidentCommandHandler` writes the `IncidentCreated` event with `actorId: submitterId` — so today, any `GovernanceOrAdmin` caller gets the reporter's identity via the timeline endpoint alone, no reason required, no audit row written, fully bypassing Story 1.2. Not isolated to `IncidentCreated` either — `TimelineEventType.ReporterClarified` (Epic 3) will be authored the same way (actor = whoever performed the action = the Reporter), so a narrow fix would leave a second leak vector for Epic 3 to reopen.

**Fix approach (explicit, so it isn't rebuilt differently later):** redact at **query/projection time only**, inside `GetIncidentTimelineQueryHandler` — never at write time. `TimelineEvent.ActorId` in storage stays exactly as written, permanently, untouched — NFR15 requires audit completeness, and destroying the real actor id at the write path would violate that. Only the `GET /api/v1/governance/incidents/{reference}/timeline` **response** masks `ActorId` — replaced with `null` (or a stable placeholder), not silently omitted — specifically when an event's `ActorId` equals the incident's protected `SubmitterId`, compared by value at query time, not hardcoded to the `IncidentCreated` event type alone. This applies **unconditionally, including to `GovernanceOrAdmin` callers** — Story 1.2's reveal-with-reason-and-audit is the only legitimate path to the real identity, even for roles that could otherwise call this endpoint directly.

**Acceptance Criteria:**

**Given** a confidential incident with an `IncidentCreated` timeline event whose `ActorId` equals the incident's `SubmitterId`
**When** a `GovernanceOrAdmin` caller calls `GET /api/v1/governance/incidents/{reference}/timeline`
**Then** the returned `ActorId` for that event is masked (`null` or the stable placeholder) — asserted directly against the actual returned value, not merely "no error is thrown" or "response is 200"
**And** the underlying `TimelineEvent` row in the database is unchanged — still carries the real `submitterId` — confirmed by a direct DB read in the same test, proving the fix is query-side only. These two assertions are a pair and must both be present: proving the response is masked without also proving storage is untouched leaves the query-time-vs-write-time distinction — the entire point of this fix's design — unverified.

**Given** a non-confidential incident's timeline, or any timeline event whose `ActorId` does not equal the incident's `SubmitterId` (e.g. `ApprovalClaimed` authored by an Approver)
**When** any authorized caller calls the timeline endpoint
**Then** `ActorId` is returned unmasked — this fix must not over-redact actors who aren't the protected reporter

### Story 1.2: Authorized reveal of protected identity, audited

As a Governance or Administrator user,
I want to reveal a confidential incident's reporter identity by providing a reason,
So that I can investigate or review the incident while the access is fully attributable.

**Scope decision (explicit, stated — not inherited from the quarantined `wip/rep-05-atdd-scaffold-unreviewed` branch, which carries no design approval):** this story ships `[Authorize(Roles = RoleNames.GovernanceOrAdmin)]` as a **global, unscoped** check — any user holding `MonitoringGovernance` or `Administrator` can reveal identity for a confidential incident in **any** factory, not just ones they're otherwise scoped to. This is a deliberate interim decision, not an oversight deferred to Story 1.3:

- NFR13 lists "confidentiality role" as a permission-model axis distinct from "factory" — the PRD does not require factory-scoping to be a prerequisite for confidentiality authorization.
- `Administrator` is already global/unscoped everywhere else in this codebase (`AdminController` manages all factories/lines/users platform-wide); this story is consistent with that existing trust model, not a new risk class.
- `MonitoringGovernance`'s own PRD persona description (§5.4) is oversight of "systemic patterns" across the platform, which argues for cross-factory visibility being intentional rather than a gap.
- **Compensating control:** every reveal requires a non-empty reason and writes a full audit row before the identity is returned — nothing here is silently ungoverned even without row-level scoping.

This decision is provisional pending real RBAC-design-authority review, and may be tightened to factory/department-scoped access in a future story once that review happens (see forward note in Story 1.3) — it is not being presented as a permanent architectural conclusion.

**Acceptance Criteria:**

**Given** a confidential incident exists and the caller holds `MonitoringGovernance` or `Administrator`
**When** the caller calls the reveal endpoint with a non-empty reason
**Then** the response returns the incident's submitter identity (id, username, display name)
**And** exactly one `identity_access_audit` row is written with actor id, reason, incident id, and a timestamp, before the response is returned
**And** the write is insert-only — no update/delete path exists for this table, matching `TimelineEvent`'s established pattern

**Given** a confidential incident exists and the caller holds `MonitoringGovernance` or `Administrator`
**When** the caller calls the reveal endpoint with an empty or missing reason
**Then** the request is rejected with 400 and no identity is returned
**And** no `identity_access_audit` row is written

**Given** an authenticated caller who does NOT hold `MonitoringGovernance` or `Administrator` (e.g. Approver, Resolver, Reporter)
**When** they call the reveal endpoint, regardless of reason
**Then** the request is rejected with 403
**And** no identity is returned and no audit row is written

**Given** an unauthenticated caller
**When** they call the reveal endpoint
**Then** the request is rejected with 401

**Given** the incident reference does not exist
**When** an authorized caller calls the reveal endpoint with a valid reason
**Then** the request is rejected with 404
**And** no audit row is written

**And** this story does not implement factory/department-level scoping of the `GovernanceOrAdmin` check — that is explicitly out of scope here per the decision above, not a missed requirement

### Story 1.3: Factory-scoped authorization enforcement

As a factory-scoped Approver, Resolver, or Governance user,
I want the API to enforce my role grant's factory scope against the incidents I try to access,
So that I can't act on or view incidents outside the factory my role was actually granted for.

**Scope note (NFR13 is large, this closes one axis of it):** role, factory, department, incident ownership, assignment, confidentiality role, and workflow state are all named as NFR13 permission-model axes. This story closes the **factory-scoping** axis only. Department/ownership/assignment/workflow-state scoping remain real, unaddressed gaps — flagged as follow-up stories, not silently claimed as done.

**Grounded in what already exists:** `UserRole.ScopeFactoryId` (nullable — `null` means an unscoped/global grant) is already persisted with a unique index (`UserId`, `RoleId`, `ScopeFactoryId`) but is never read by any query or authorization check today. Every current `[Authorize(Roles = ...)]` check is role-name-only; this story adds the factory-scope comparison as a reusable primitive on top — it doesn't replace the role check.

**Split from Story 1.3 (2026-07-14):** the list-endpoint filtering ACs were pulled out into Story 1.3b, organized by ownership rather than raw handler count — this story keeps only what's Epic 1's own territory (the reusable primitive, detail/action endpoints, and `IncidentsController`'s own list endpoint); Story 1.3b explicitly reaches into Epic 3/4 query handlers ahead of those epics being drafted.

**Acceptance Criteria:**

**Given** a user holds a role grant with `ScopeFactoryId` set to Factory A
**When** they call an incident-scoped endpoint (Approver claim/approve/reject, Resolver assignment detail/investigation/resolve/escalate, Incidents detail) for an incident whose `FactoryId` is Factory A
**Then** the request proceeds as normal (role check + factory-scope check both pass)

**Given** the same user
**When** they call the same class of endpoint for an incident whose `FactoryId` is Factory B (not their granted scope)
**Then** the request is rejected with 403, even though their role name alone would otherwise pass `[Authorize(Roles = ...)]`

**Given** a user holds a role grant with `ScopeFactoryId = null` (unscoped/global grant — e.g., `Administrator`, and `MonitoringGovernance` per Story 1.2's stated decision)
**When** they call the same endpoints for an incident in any factory
**Then** the request proceeds — `null` scope means platform-wide, consistent with `Administrator`'s existing global behavior elsewhere in this codebase

**Given** a user holds multiple role grants with different `ScopeFactoryId` values (e.g., Approver scoped to Factory A, and a separate grant scoped to Factory B)
**When** they call an endpoint for an incident in either factory
**Then** access is permitted if **any** of their grants covers that factory — scopes are additive across multiple `UserRole` rows, not restricted to a single grant

**Given** `GET /api/v1/incidents` (Epic 1/`IncidentsController`'s own list endpoint)
**When** a factory-scoped user calls it
**Then** results are filtered server-side to only incidents within their granted factory scope(s) — not returned-then-hidden client-side

**Forward note for Story 1.2:** this story does not retroactively change Story 1.2's decision. `GovernanceOrAdmin`'s identity-reveal check remains global/unscoped as explicitly stated there. If a future RBAC-authority review decides identity-reveal should also be factory-scoped, that's a new, explicit story built on top of this one's `ScopeFactoryId` enforcement — not an automatic side effect of this story shipping.

### Story 1.3b: Factory-scoped list filtering for Approver and Resolver queues

As a factory-scoped Approver or Resolver,
I want my pending/assignment queue to only ever show incidents in the factory my role was granted for,
So that I never see (or have to notice and ignore) incidents outside my scope, and there's no client-side reliance on hiding them.

**Ownership note (why this is its own story, not folded into 1.3):** this story's changes live in `GetPendingApprovalsQuery` (Approver, Epic 3's query handler) and the Resolver assignment list query (Epic 4's query handler) — territory that belongs to epics not yet drafted. It's built here, now, on top of Story 1.3's factory-scope primitive, because the queue-filtering gap exists today regardless of when Epic 3/4's own stories get written. Epic 3 and Epic 4 are told below that they inherit this filtering already in place — the same "inherits, not retrofits" pattern used for Epic 5/`PauseSla`.

**Acceptance Criteria:**

**Given** an Approver with `ScopeFactoryId` set to Factory A, and pending incidents exist in both Factory A and Factory B
**When** they call the Approver pending-queue endpoint (`GetPendingApprovalsQuery`)
**Then** only Factory A incidents are returned — Factory B incidents are filtered server-side, never included then expected to be hidden client-side

**Given** a Resolver with `ScopeFactoryId` set to Factory A, and assigned incidents exist in both Factory A and Factory B
**When** they call either Resolver assignment endpoint (list or detail-bearing list)
**Then** only Factory A incidents are returned, same server-side filtering discipline as the Approver queue

**Given** an Approver or Resolver with an unscoped (`ScopeFactoryId = null`) grant
**When** they call their respective queue endpoint
**Then** all incidents across all factories are returned, consistent with Story 1.3's global-grant behavior

**Given** this story ships before Epic 3 and Epic 4 are drafted
**When** those epics' own stories are written later
**Then** their queue-query stories must treat this filtering as already-inherited baseline behavior to preserve, not a gap to discover or a filter to accidentally remove when touching the same query handlers — see the forward notes now added to Epic 3 and Epic 4's descriptions

### Epic 2: Reporter Incident Submission

A Reporter can submit a complete incident — online or offline, with evidence, QR-prefilled context, in their language — from any allowed entry point, with confirmation and duplicate-safe retry.

**FRs covered:** REP-01, REP-02, REP-03 (workflow half), REP-04, REP-06, REP-07, REP-08, REP-09, NFR6 (offline, primary), NFR8 (localization)

**Frontend:** blocked pending Figma access — no UI stories in this epic; backend/API delivery only.

### Story 2.1: Quick incident submission (REP-02)

As a Reporter,
I want to submit an incident with required details in one call,
So that the responsible team gets a traceable, timestamped record immediately.

**Proven, not assumed:** `CreateIncidentCommandHandler`/`CreateIncidentCommandValidator` already implement this end-to-end — required-field validation (`FactoryId`, `Category`, `Severity`, `Description`, `ObservedAtUtc` all `NotEmpty`/`IsInEnum`), atomic incident + `IncidentCreated` timeline event write, reference generation. This story is a verification/hardening pass on existing code, not new construction — checked directly against `CreateIncidentCommandHandler.cs`, `CreateIncidentCommandValidator.cs`.

**Acceptance Criteria:**

**Given** all required fields are provided
**When** a Reporter submits an incident
**Then** exactly one incident is created with a unique reference, `Submitted` status, timestamp, reporter context, and one `IncidentCreated` timeline event, committed atomically

**Given** a required field is missing or invalid (e.g. empty description, unrecognized category)
**When** the Reporter submits
**Then** the submission is rejected with 400 and field-level validation errors, and no incident is created

### Story 2.2: Entry mode configuration — login, guest, QR (REP-01)

As a factory administrator,
I want to configure which entry modes (login, guest, QR) are allowed per factory/category,
So that reporting access matches each factory's policy.

**Confirmed gap, not assumed:** checked directly — `IncidentsController.Create` requires `[Authorize(Roles = RoleNames.AllRoles)]` at the controller level; there is no anonymous/guest incident-submission path anywhere in the codebase today. `AppUser.ExternalSubject`'s doc comment says "Null for guest sessions," but no guest-session creation or anonymous-submission code exists — that comment describes an intent, not a built feature. This story is genuinely greenfield for the guest/anonymous path; login-mode entry already works via existing auth.

**Cross-epic note:** guest-session anonymous submission, once built, must still produce a real `SubmitterId` for `TimelineEvent.ActorId`/FK purposes (per Story 1.1b's finding that `ActorId` FKs to `app_users`) — likely via a lightweight, unauthenticated-but-tracked guest `AppUser` row per session, not a null actor. This is a real design decision for whoever implements this story, not resolved here.

**Acceptance Criteria:**

**Given** a factory/category has guest and QR entry enabled, login disabled
**When** an unauthenticated request attempts incident submission via the guest or QR-originated path
**Then** it succeeds, producing a real, FK-safe submitter identity per the design above

**Given** a factory/category has only login entry enabled
**When** an unauthenticated request attempts submission
**Then** it is rejected with a clear error, not a generic 401

**Given** entry-mode configuration exists per factory/category
**When** an admin queries or updates it
**Then** changes take effect for subsequent submission attempts without a deployment

### Story 2.3: Evidence capture — workflow half (REP-03)

As a Reporter,
I want to attach evidence (photos, videos, voice notes, documents, sensor logs) to an incident,
So that the incident is understandable without repeated explanation.

**Determination on Epic 7 coupling (explicit, as requested):** checked the codebase directly — despite the PRD's own §7 "Current MVP Implementation Baseline" claiming "Evidence metadata persistence" is already implemented and §10.1 listing `evidence_metadata` as a current MVP table, **zero evidence-related code exists anywhere** (no entity, DTO, migration, or endpoint — the only trace is the unused `EvidenceUploaded` enum value). The PRD's claimed baseline is wrong here, same class of discrepancy as the Spring Boot/Angular PRD-copy mismatch found earlier. This means REP-03 is not "partially built with a storage gap" — it's total greenfield, same as Epic 1's Story 1.2 was.

Given that, the coupling is **unidirectional, not bidirectional like APR-07 was**: Epic 7 needs an evidence entity/incident-linkage to exist before it can add durable storage on top; Epic 2 does not need Epic 7's storage/hash/malware-scan to exist to accept and stage evidence. **Resolution:** this story creates the evidence entity (new — nothing to extend), linked to the incident, with file-type/size/format allow-list validation and a `Pending` storage status — but explicitly does **not** implement the "unsafe files rejected" half of REP-03's AC, since "unsafe" means malware-scanned, which is Epic 7's capability. Epic 7 extends this same entity with real storage key/hash/scan-status fields — inheriting it, not creating a second one, same pattern as `PauseSla` (Epic 3→5) and `ScopeFactoryId` (Epic 1→3/4).

**Acceptance Criteria:**

**Given** a Reporter submits an incident with an evidence file of a supported type and within size limits
**When** the request is processed
**Then** an evidence record is created, linked to the incident, with status `Pending` (not durably stored/scanned yet — that's Epic 7)

**Given** a Reporter submits a file of an unsupported type or over the size limit
**When** the request is processed
**Then** it is rejected with a clear error naming the specific problem (type or size), and no evidence record is created

**And** this story does not implement malware-scan-based "unsafe file" rejection — explicitly Epic 7 scope, not a missed requirement here

### Story 2.4: Offline reporting and duplicate prevention (REP-04, NFR6)

As a Reporter working with unreliable connectivity,
I want my submission attempts — including retries — to never create duplicate incidents,
So that a network hiccup doesn't produce two reports for the same event.

**Built directly from test-design-qa.md's P0-002/P0-003, not re-derived from the PRD independently, per instruction:**
- P0-002 ("duplicate submission blocked via idempotency key/payload hash"): **already implemented and verified by direct code read** — `CreateIncidentCommandHandler` checks `FindByIdempotencyKeyAsync` before creating, returns the existing incident's result on a repeat call with the same key. **Gap found, not assumed:** this only covers the *idempotency-key* half of P0-002 — there is no *payload-hash* fallback dedup for callers that don't supply a key. This story adds that fallback.
- P0-003 ("offline draft survives reload/device restart, syncs without duplication"): **"survives reload/device restart" is inherently client-side local storage — a frontend concern, and frontend is blocked pending Figma access per this epic's existing scoping note, not a new exception to it.** This story's backend-serviceable scope is: an `OfflineQueued` status transition (the enum value already exists — `IncidentStatus.OfflineQueued = 1` — but is currently never assigned anywhere, verified by direct grep) and a sync endpoint that accepts a batch of offline-queued submissions with idempotency keys, deduplicating exactly like the single-submission path.

**Acceptance Criteria:**

**Given** a submission with an idempotency key matching a previously-created incident
**When** the request is retried (network timeout, client retry, etc.)
**Then** the original incident is returned, no duplicate is created — already true today, this AC is a regression test on existing behavior

**Given** a submission with no idempotency key, but a payload identical to a very recently-submitted incident (same factory, category, description, observed time within a short window)
**When** the request is processed
**Then** payload-hash-based dedup catches it the same way idempotency-key dedup does — this is the actual new backend work in this story

**Given** a batch sync request containing multiple offline-queued submissions, some with idempotency keys matching already-synced incidents
**When** the sync endpoint processes the batch
**Then** already-synced entries are matched and skipped (not duplicated), new entries are created with `OfflineQueued` → `Submitted` transition and a timeline event recording the sync

**Cross-document note:** once this story ships, `test-design-qa.md`'s P0-002/P0-003 "Blocked on offline design" notes are stale and should be revisited — not updated here, since that's a different document's maintenance, but flagged so it isn't missed.

### Story 2.5: QR and location prefill (REP-06)

As a Reporter scanning a machine's QR code,
I want the factory/location context to prefill automatically,
So that I don't have to manually identify where I am.

**Proven, not assumed — this is substantially already built:** checked `QrController`/`ResolveQrQueryHandler` directly. `GET /r/{shortCode}` is a real, working, `[AllowAnonymous]` endpoint that resolves a QR code to its asset (factory/line/location), already checking `IsActive` and `ExpiresAtUtc`. This story is primarily a verification pass plus closing one real gap.

**Gap found, not assumed:** the QR-resolve endpoint works, but nothing was checked linking its output to the incident-creation flow's manual-fallback path, or confirming per-factory/category QR-requirement policy exists. Verify and close these specifically.

**Acceptance Criteria:**

**Given** a valid, active, non-expired QR short code
**When** it's resolved via `GET /r/{shortCode}`
**Then** the asset's factory/line/location context is returned — already true today, this AC is a regression test on existing behavior

**Given** an invalid, expired, or disabled QR code
**When** it's resolved
**Then** a 404 is returned, and the incident-creation flow accepts manual factory/location entry instead (verify `CreateIncidentCommand`'s optional `DepartmentId`/`LineId`/`AreaId`/`MachineId`/`QrCodeId` fields already support this — they do structurally; confirm no policy blocks it)

**Given** a factory/category configured to *require* QR entry (no manual fallback permitted)
**When** a submission arrives without a valid QR context
**Then** it is rejected — this policy gate does not exist today and is the real new work in this story

### Story 2.6: Confirmation and simplified status (REP-07)

As a Reporter,
I want to see my incident's reference and a simplified status after submitting,
So that I know it was received and roughly where it stands.

**Proven, not assumed:** `CreateIncidentResult` already returns `Id`, `Reference`, `Status`, `SubmittedAtUtc` — the confirmation half of this story already works, verified by direct read of `CreateIncidentCommand.cs`.

**Cross-epic note:** the "rejected reports show reason and permitted clarification/dispute actions" half of this AC depends on Epic 3's reject/request-info decisions (APR-06/APR-07) actually having happened — this story surfaces whatever decision Epic 3 already recorded, it does not duplicate Epic 3's decision logic. Sequencing-wise this is fine since Epic 3 doesn't depend on this story either; it's a one-directional read dependency, not a blocker.

**Acceptance Criteria:**

**Given** a successful submission
**When** the Reporter views their confirmation
**Then** they see the reference, current status, and submission timestamp — already true today, this AC is a regression test

**Given** an incident that Epic 3 has since rejected with a reason
**When** the Reporter checks status
**Then** they see a simplified, reporter-appropriate status plus the rejection reason and any permitted clarification/dispute action — this is new work: a reporter-facing status projection that reads Epic 3's decision data, does not exist today

### Story 2.7: Report on behalf (REP-08)

As an authorized user filing on behalf of a coworker,
I want to record who submitted the report separately from who it's about,
So that both identities are tracked correctly without conflating them.

**Proven, not assumed:** checked `Incident.cs`/`CreateIncidentCommand.cs` directly — `AffectedPersonReference` already exists as a distinct field from `SubmitterId` on both the entity and the command. Creator (`SubmitterId`) and affected/reported-by person (`AffectedPersonReference`) are already stored separately. This story is a verification pass, not new construction.

**Acceptance Criteria:**

**Given** a submission includes `AffectedPersonReference` distinct from the authenticated submitter
**When** the incident is created
**Then** `SubmitterId` reflects the creator and `AffectedPersonReference` reflects who it's filed on behalf of, stored as separate fields — already true today, this AC is a regression test

**Given** policy restricts which roles may file on behalf of another person
**When** an unauthorized role attempts it
**Then** the request is rejected — **gap found, not assumed:** no such authorization check exists today; anyone who can create an incident can currently set any `AffectedPersonReference` freely. This is the real new work in this story.

### Story 2.8: Multilingual submission support (REP-09, NFR8)

As a Reporter working in a factory's local language,
I want the submission flow's backend-sourced content (validation errors, category/status labels) to be translatable,
So that language isn't a barrier to reporting.

**Scope narrowed deliberately, not silently:** checked directly — zero localization infrastructure exists in the backend today (no `IStringLocalizer`, `CultureInfo` handling, or resource files anywhere). "Multilingual UX" as PRD §8.1 frames it is overwhelmingly a frontend rendering concern, and frontend is blocked pending Figma access per this epic's existing scoping note — this is not a new exception to that, it's the same blocker. The bounded backend piece this story can actually deliver: (a) a factory-level configured list of allowed languages, queryable by the (currently nonexistent) frontend once built, and (b) structuring backend-originated user-facing strings (validation messages, category/status enum labels) as translation-key-friendly rather than hardcoded English sentences, so a future frontend pass can localize them without a backend rework.

**Acceptance Criteria:**

**Given** a factory has a configured list of allowed languages (e.g., Bangla-first per PRD)
**When** that configuration is queried
**Then** it's returned via API — new work, no such configuration exists today

**Given** a validation failure on incident submission
**When** the error is returned
**Then** it's structured with a stable error code alongside the English message, not English-text-only — so a future frontend can map codes to localized strings without backend changes

**And** this story does not implement any actual translated UI text — that is frontend work, blocked pending Figma access, consistent with every other story in this epic

### Epic 3: Approver Decision Workflow

An Approver sees only their routed queue, claims work without collision, and makes every decision (approve+assign, reject, request info, reassign) atomically and audibly.

**FRs covered:** APR-01, APR-02, APR-03, APR-04 (general detail-review layout), APR-05, APR-06, APR-07 (workflow-transition half, including the shared-domain SLA pause/resume fix — see cross-epic dependency note above), APR-08, APR-11

**Implementation notes:** Closes the verified APR-03 409/audit-mapping gap found by `ConcurrentClaimAndDecisionAcceptanceTests` (missing `InvalidOperationException → 409 Conflict` mapping — corrected while researching Epic 4 from an `ApproverController`-local framing to its real scope: `ExceptionHandlingMiddleware` itself, since `ResolverController` was found to share the identical gap; see Story 3.2). Missing audit write on the losing claim path remains Approver-specific, fixed in Story 3.2. The request-info story also fixes `Incident.PauseSla`/`ResumeSla` (domain-layer, `FactoryShield.Domain`) to correctly account for their timestamp parameters — this is shared logic Epic 5 depends on and inherits, not local Epic 3 scope; do not treat it as throwaway or revertible once Epic 5 starts.

**Inherited from Epic 1 (Story 1.3b — read before touching `GetPendingApprovalsQuery`):** the Approver pending-queue query already carries factory-scope filtering (`UserRole.ScopeFactoryId`) by the time this epic's stories are written. This is deliberate, inherited baseline behavior, not a gap to (re)discover and not a filter to accidentally remove while building out APR-01/APR-02's own queue/filter stories on the same handler.

**Frontend:** blocked pending Figma access — no UI stories in this epic; backend/API delivery only.

**Tiering note:** Epic 3 is not a full-targeted-check tier (only Epic 2/Epic 7 are). Per-story, checks below were done only where a story touches authorization/audit/confidentiality, or reuses findings already established elsewhere this session — not as a fresh blanket sweep.

### Story 3.1: Routed review queue with filters (APR-01, APR-02)

As an Approver,
I want to see only incidents routed to my role/level, filterable by severity/category/location/age/status/claim-state,
So that I focus on what's actually mine to review.

**Targeted check (authorization/visibility scoping — exception applies regardless of tier):** read `GetPendingApprovalsQueryHandler` directly. **Confirmed gap:** it filters only by status (`Submitted`/`Claimed`) and hides other approvers' already-claimed items — there is no role/level-based routing at all today. Any authenticated Approver currently sees every Submitted/Claimed incident platform-wide. Factory-scoping is Story 1.3b's job (inherited per Epic 3's own note above, not yet layered on since 1.3b isn't built); **level/role-based routing is a distinct, currently-nonexistent third dimension this story must add.** No filter query parameters exist on `GetPendingApprovalsQuery` beyond `ApproverId`/`Skip`/`Take` either — APR-02's filters are genuinely new.

**Acceptance Criteria:**

**Given** incidents exist at multiple approval levels (e.g., Level 1 Supervisor, Level 2 Safety)
**When** a Level 1 Approver queries their queue
**Then** only incidents routed to Level 1 are returned — new routing logic, does not exist today

**Given** the queue endpoint is called with severity/category/status/claim-state filter parameters
**When** the query executes
**Then** results are filtered server-side accordingly — new query parameters, `GetPendingApprovalsQuery` does not accept any today beyond pagination and `ApproverId`

**And** mobile/tablet/desktop "equivalent actions" (APR-02's device-parity clause) is a frontend concern, blocked pending Figma access, consistent with this epic's scoping note

### Story 3.2: Claim locking with correct conflict handling (APR-03)

As an Approver,
I want a duplicate claim attempt to be rejected with a proper conflict response and audited,
So that same-level collisions are handled safely, not as server errors.

**Reuses already-established findings, no new check needed:** this story is the production fix for the gap `ConcurrentClaimAndDecisionAcceptanceTests` (in `FactoryShield.Tests`) already proved this session — `ApproverController.Claim` has no try/catch mapping `InvalidOperationException → 409 Conflict`, so a losing claim currently returns 500; and the losing attempt writes no audit record at all. See `_bmad-output/test-artifacts/atdd-checklist-apr-03-concurrent-claim-lock.md` for the full investigation.

**Fix scope corrected while researching Epic 4 (sizing correction, not a new bug):** originally scoped this as an `ApproverController`-local try/catch. Checking `ResolverController`'s `SaveInvestigation`/`Resolve`/`Escalate` — all three also declare `[ProducesResponseType(409)]` with zero try/catch anywhere — confirms the same gap in a third controller. Three controllers sharing one exact gap means the root cause is `ExceptionHandlingMiddleware` itself never mapping `InvalidOperationException → 409` globally, not three independent per-controller bugs. **The fix belongs in the middleware** (one new catch clause, alongside the existing `UnauthorizedAccessException`/`ValidationException`/`KeyNotFoundException` handlers), not scattered as separate try/catch blocks per controller — this single change closes Approver's gap and Resolver's identical gap (see Epic 4) at once, and any future controller gets it for free.

**Acceptance Criteria:**

**Given** an incident is already claimed by another approver
**When** a second approver attempts to claim it
**Then** the response is 409 (not 500) and a `TimelineEvent` is written recording the losing attempt (actor, incident, timestamp) — both currently failing, per the ATDD scaffold's `[Skip]`-marked tests; removing those `Skip` flags is this story's red-phase starting point

**Given** N simultaneous claim attempts on the same incident
**When** they resolve
**Then** exactly one succeeds (200), all others 409 — verified by `N_simultaneous_claims_on_the_same_incident_yield_exactly_one_winner`, currently `[Skip]`ped

**Note for Stories 3.4/3.5:** the same missing try/catch affects `Approve`/`Reject`'s own conflict guards (already proven by `Calling_approve_twice_on_the_same_incident_returns_409_on_the_second_call` and `Non_claiming_approver_attempting_to_reject_returns_409_not_500`, both `[Skip]`ped in the same test file). This is one shared fix across all three actions, not three separate fixes — implement once, verify via all three scaffolds.

### Story 3.3: Detail review with confidentiality-aware layout (APR-04)

As an Approver,
I want the incident detail view to show full context while respecting confidentiality rules,
So that I can review effectively without seeing protected identity I'm not authorized for.

**Reuses Epic 1's already-established findings, no new check needed:** Story 1.1 confirmed `IncidentSummary`/`GetByReference` already exposes no identity field to any caller, with an `isConfidential` indicator present. This story is the Approver-facing consumption of that already-built confidentiality contract, not new confidentiality logic.

**Acceptance Criteria:**

**Given** an Approver opens a confidential incident's detail view
**When** the response is returned
**Then** it includes reporter-submitted fields, evidence, location, SLA, and prior timeline, with the `isConfidential` indicator present and no identity field — already guaranteed by Story 1.1, this AC is a consumption-level regression test, not new enforcement

**Given** a non-confidential incident
**When** the same view is requested
**Then** the same fields are present, `isConfidential` is false

### Story 3.4: Approve and assign resolver (APR-05)

As an Approver,
I want to approve an incident and assign a Resolver with a handoff note,
So that investigation can begin with the right context.

**Already substantially implemented** (`ApproveApprovalCommandHandler`, read during the APR-03 investigation) — status transition, atomic Resolver assignment, and both `ApprovalApproved`/`ResolverAssigned` timeline events already exist. **Shares Story 3.2's conflict-handling fix** — see the note there; do not re-implement a separate 409 mapping for this action.

**Acceptance Criteria:**

**Given** the claiming Approver provides a Resolver id and optional handoff note
**When** they approve
**Then** status, Resolver assignment, and both timeline events update atomically — already true today, this AC is a regression test

**Given** a second approve attempt on an already-approved incident
**When** it's called
**Then** 409 is returned (currently 500 — same shared gap as Story 3.2, fixed once there)

### Story 3.5: Reject with reason (APR-06)

As an Approver,
I want to reject an incident with a mandatory reason,
So that the Reporter understands the outcome and the correct follow-up path opens.

**Already substantially implemented** (`RejectApprovalCommandHandler`, read during the APR-03 investigation) — reason is mandatory-validated, status transitions to `Rejected`, timeline event captures the reason. **Shares Story 3.2's conflict-handling fix.**

**Acceptance Criteria:**

**Given** the claiming Approver provides a rejection reason
**When** they reject
**Then** status becomes `Rejected`, the reason is stored in the timeline event, and Story 2.6's reporter-facing status projection can read it — already true today except the 2.6 consumption path, which is new on the 2.6 side, not here

**Given** a non-claiming approver attempts to reject
**When** called
**Then** 409 is returned (currently 500 — same shared gap as Story 3.2)

### Story 3.6: Request more information (APR-07, workflow-transition half)

As an Approver,
I want to request clarification from the Reporter without losing SLA fairness,
So that waiting on the Reporter doesn't count against my own response time.

**Fully resolved earlier this session, no new check needed** — see Epic 1/5's cross-epic dependency note above. This story: (a) adds the `PendingReporterInput`/`ReporterClarified` status transition and timeline events (new), and (b) calls the now-corrected `Incident.PauseSla`/`ResumeSla` (fixed as part of this same story, per the earlier resolution) on entering/leaving that state.

**Acceptance Criteria:**

**Given** an Approver requests information on a claimed incident
**When** the request is submitted
**Then** status becomes `PendingReporterInput`, a `RequestInfoSent` timeline event is written, and `Incident.PauseSla` is called — all new

**Given** the Reporter clarifies
**When** clarification is submitted
**Then** status returns to its prior state, a `ReporterClarified` timeline event is written, and `Incident.ResumeSla` is called with the corrected due-date-shift/stage-recalculation logic (not the original hardcoded-`Healthy` behavior)

**And** the configurable-policy half (per-factory/category pause rules) remains explicitly out of scope here — Epic 5's job, per the existing cross-epic note

### Story 3.7: Reassign (APR-08)

As an Approver,
I want to reassign misrouted work to the correct role/level/resolver queue with a reason,
So that incorrectly routed incidents move to where they can actually be handled.

**Confirmed greenfield, targeted check performed since this writes a new audit trail:** grepped for any existing `Reassign` command/handler — none exists. Fully new command, handler, and endpoint.

**Acceptance Criteria:**

**Given** a claimed incident is routed to the wrong role/level
**When** the claiming Approver reassigns it with a reason
**Then** the incident's routing updates, a timeline event records actor/reason/before-after routing state, and the original claim is released so the new target can claim it

**Given** reassignment is attempted without a reason
**When** submitted
**Then** it's rejected with 400 — reason is mandatory, matching the pattern already established by reject (Story 3.5)

**Note on APR-11 (decision audit):** not a separate story — it's the acceptance bar every decision-writing story in this epic (3.2, 3.4, 3.5, 3.6, 3.7) already commits to individually (actor, time, before/after state, rationale, related entity, on every action). Giving it its own story would just re-assert what the others already require, violating the duplicate-coverage guard established earlier this session.

### Epic 4: Resolver Investigation & CAPA

A Resolver investigates an assigned incident end-to-end — root cause, CAPA, evidence, resolution — with verified CAPA locked from further edits.

**FRs covered:** RES-01, RES-02, RES-03, RES-04, RES-05, RES-06 (workflow half), RES-07, RES-09, RES-10, NFR6 (offline, secondary — draft survival)

**Inherited from Epic 1 (Story 1.3b — read before touching the Resolver assignment query):** the Resolver assignment-queue query already carries factory-scope filtering (`UserRole.ScopeFactoryId`) by the time this epic's stories are written. Deliberate, inherited baseline behavior, not a gap to (re)discover and not a filter to accidentally remove while building out RES-01's own queue story on the same handler.

**Frontend:** blocked pending Figma access — no UI stories in this epic; backend/API delivery only.

**Tiering note:** Epic 4 is not a full-targeted-check tier (only Epic 2/Epic 7 are). Checks below were done only where a story touches authorization/audit/confidentiality (the exception, regardless of tier), or reuses findings already established elsewhere this session.

**Forward note for Epic 5 (RES-08, not this epic's FR — flagged, not scoped here):** `EscalateAssignmentCommand`/`EscalateAssignmentRequest` already exist in `ResolverController` — manual resolver-initiated escalation is not greenfield. Epic 5 isn't building this from scratch, only verifying/hardening the existing manual path and adding the SLA-breach auto-escalation automation on top. Not restructuring Epic 4's boundary to add a story for this — RES-08 was already assigned wholly to Epic 5 when the epic list was approved.

### Story 4.1: Assignment queue and incident context (RES-01, RES-02)

As a Resolver,
I want to see my assigned incidents with full context (evidence, comments, prior decisions, timeline),
So that I can start investigating without hunting for information elsewhere.

**Targeted check (authorization/visibility scoping — exception applies regardless of tier):** read `GetAssignmentsQueryHandler`/`GetAssignmentByReferenceQueryHandler` and the full `AssignmentSummary`/`AssignmentDetail` DTOs directly (not just the partial read from earlier this session). **Different finding than APR-01's gap, not the same bug:** the query already filters to `i.ResolverId == request.ResolverId` — correct ownership scoping exists today, since assignment is inherently 1:1 (unlike Approver's queue, which must show all unclaimed work platform-wide). No "level" dimension is needed here the way it was for Approver. Only factory-scoping (Story 1.3b, already inherited per this epic's note above) remains pending. **Confidentiality check:** full DTO field list confirmed — no `SubmitterId`/identity field anywhere; already covered by Story 1.1's regression sweep, not new work here.

**Acceptance Criteria:**

**Given** an incident is assigned to a Resolver
**When** they query their assignment queue or the incident detail
**Then** it appears with severity, status, SLA, location, reporter context (non-identity), and — for detail — the latest investigation snapshot and CAPA rollup — already true today, this AC is a regression test

**Given** an incident assigned to a different Resolver
**When** this Resolver queries their queue
**Then** it does not appear — already true today (ownership filter), this AC is a regression test, not new enforcement

### Story 4.2: Investigation notes and findings (RES-03)

As a Resolver,
I want to record investigation notes, findings, root cause, and checklist state,
So that the incident record captures what happened and survives reload.

**Shares the global 409 fix (Story 3.2, corrected scope):** `SaveInvestigation` declares `[ProducesResponseType(409)]` with no try/catch — the same `ExceptionHandlingMiddleware` gap, not a new one. No separate fix needed here.

**Acceptance Criteria:**

**Given** a Resolver saves investigation notes, findings, risk level, and checklist state on their assigned incident
**When** the save completes
**Then** the data persists and is returned unchanged on reload — draft from PRD RES-03 directly, no existing-code check performed (not an auth/audit/confidentiality story)

**Given** a Resolver attempts to save investigation notes on an incident not assigned to them
**When** submitted
**Then** it is rejected with 409 via the corrected middleware, not 500

### Story 4.3: Root cause controlled vocabulary (RES-04)

As a Resolver,
I want to select root cause from a controlled vocabulary before final resolution,
So that RCA data stays consistent and analyzable across incidents.

**Confirmed greenfield, reusing an already-established finding (no new check needed):** this session's Additional Requirements audit already confirmed `root_cause_library`/`root_cause_records` don't exist in the current schema — `Investigation.RootCause` is currently a free-text field. This story introduces the controlled vocabulary.

**Acceptance Criteria:**

**Given** a configured root-cause vocabulary exists
**When** a Resolver attempts to resolve an incident without selecting a root cause from it (where policy requires one)
**Then** resolution is blocked with a clear error

**Given** a valid root cause is selected from the vocabulary
**When** the Resolver resolves
**Then** the selection is stored and linked to the investigation record

### Story 4.4: CAPA lifecycle — progress and verification (RES-05, RES-09)

As a Resolver,
I want to update a corrective action's progress and have verified CAPAs lock from further edits,
So that completed remediation work can't be silently altered afterward.

**Confirmed gap, not assumed — targeted check performed since this is the core of RES-09's immutability guarantee:** `CorrectiveAction.UpdateProgress`/`Verify()` are fully implemented on the entity, including the lock check (`IsLocked => Status == CapaStatus.Verified`, `UpdateProgress` throws `InvalidOperationException` when locked) — but grepped Application + Api directly and **found zero callers of either method anywhere.** Only CAPA creation has an endpoint today (`POST assignments/{reference}/corrective-actions`); there is no update-progress or verify endpoint. The immutability guard is real and correct, it's just unreachable — this story's job is exposing it, not building the guard itself.

**Acceptance Criteria:**

**Given** an open or in-progress CAPA
**When** a Resolver updates its completion percentage and status
**Then** it persists — new endpoint, `UpdateProgress` has no caller today

**Given** a completed CAPA
**When** an authorized user verifies it
**Then** `Status` becomes `Verified`, `VerifiedById`/`VerifiedAtUtc` are set — new endpoint, `Verify()` has no caller today

**Given** a verified (locked) CAPA
**When** any further update is attempted
**Then** it is rejected with 409 via the corrected middleware (Story 3.2) — the entity already throws `InvalidOperationException`, only the endpoint plus the global 409 mapping are new

### Story 4.5: Evidence upload — workflow half (RES-06)

As a Resolver,
I want to attach resolution evidence to an incident,
So that closure is backed by documented proof.

**Reuses Story 2.3/Epic 7's already-established coupling resolution, no new derivation:** same unidirectional split — this story creates/extends the evidence entity + incident linkage (shared with Story 2.3, not a second entity) with type/size validation; malware-scan-based "unsafe" rejection remains Epic 7's job, same as Story 2.3.

**Acceptance Criteria:**

**Given** a Resolver attaches a supported, within-limits evidence file to an assigned incident
**When** processed
**Then** an evidence record is created and linked, status `Pending` — same entity Story 2.3 introduces, not a duplicate

**And** this story does not implement malware-scan-based rejection — Epic 7 scope, consistent with Story 2.3's note

### Story 4.6: Resolve incident (RES-07)

As a Resolver,
I want to resolve an incident only when configured criteria (required CAPA status, evidence validation) actually pass,
So that incidents can't close prematurely.

**Drafted directly from PRD, no existing-code check performed** — not an authorization/audit/confidentiality story per the tiering rule, and no prior finding this session touched `ResolveIncidentCommandHandler`.

**Acceptance Criteria:**

**Given** all configured resolution criteria pass (e.g., required CAPAs verified, evidence validated)
**When** a Resolver resolves the incident
**Then** status becomes `Resolved` and a timeline event records it

**Given** a configured criterion is not met (e.g., an open CAPA still required)
**When** resolution is attempted
**Then** it is rejected with a clear error naming the unmet criterion, not resolved silently

### Story 4.7: Assigned action tracking (RES-10)

As a Resolver,
I want to monitor all my open, in-progress, completed, overdue, and verified corrective actions in one view,
So that nothing falls through the cracks.

**Drafted directly from PRD, no existing-code check performed** — pure read/aggregation query, not an authorization/audit/confidentiality story.

**Acceptance Criteria:**

**Given** a Resolver has corrective actions across multiple incidents in various statuses
**When** they query their action-tracking view
**Then** actions are grouped/countable by status (open/in-progress/completed/overdue/verified) across all their assigned incidents, not just one at a time

**NFR6 (offline, secondary):** resolver draft-update queues surviving reload/restart is the same client-side concern as Epic 2's NFR6 primary — frontend-blocked, not a backend deliverable in this epic.

### Epic 5: SLA Automation & Escalation Engine

SLA clocks track every stage automatically with policy versioning; breaches trigger automatic escalation; Governance sees the full escalation register.

**FRs covered:** GOV-04, GOV-05, APR-07 (configurable pause *policy* only — the pause/resume mechanism itself ships in Epic 3, see cross-epic dependency note above), APR-09, RES-08

**Implementation notes:** Depends on Epic 3 and Epic 4's actions existing as measurement points for SLA clocks. **Inherits, not retrofits,** `Incident.PauseSla`/`ResumeSla` from Epic 3 — these are shared domain-layer methods Epic 3 already fixed (timestamp-driven due-date shift, correct stage recalculation on resume). Epic 5 must build the configurable-policy layer and the full clock/escalation engine on top of that corrected baseline, not re-patch or assume the methods are still naive.

**Frontend:** blocked pending Figma access — no UI stories in this epic; backend/API delivery only.

**Tiering note:** Epic 5 is not a full-targeted-check tier. The one check performed below (escalation) falls under the audit/authorization exception, since escalation is an audit-trail-writing, authorization-gated action, and Epic 4 had already flagged the existing command as something Epic 5 would build on rather than re-derive.

**Targeted check performed (audit/authorization exception):** read `EscalateAssignmentCommandHandler` in full, not just its signature. It's more complete than Epic 4's forward note implied — reason-required validation, ownership check, status guard, and a correctly-shaped `IncidentEscalated` timeline event (actor is always the Resolver, never the confidential submitter, so this path doesn't carry GOV-01's identity-leak risk). **One real, distinct bug found by reading it, not assumed:** the ownership-mismatch check ("not assigned to the current resolver") throws `UnauthorizedAccessException`, which the middleware maps to 401 — but that's the wrong status code. 401 means "not authenticated"; this caller *is* authenticated, just not authorized for this specific incident, which is a 403 case. This is a different bug class than the missing-409 mapping (Story 3.2) — a wrong-status-code issue, not a missing one.

### Story 5.1: SLA clock engine with policy versioning (GOV-04)

As Monitoring Governance,
I want SLA clocks tracked per stage with the policy version pinned at measurement time,
So that historical SLA compliance can't drift when policy changes later.

**Confirmed greenfield, reusing this session's earlier Additional Requirements finding, no new check needed:** no `sla_clocks` entity/table exists — only `Incident.SlaStage`/`SlaDueAtUtc` (single current-state fields, no per-stage history, no policy-version field) confirmed present via Epic 1/3's already-read `Incident.cs`.

**Acceptance Criteria:**

**Given** an incident moves through submitted/claimed/assigned/investigation/CAPA stages
**When** each transition occurs
**Then** a clock record is written per stage with the SLA policy version active at that moment — new entity and write path, nothing like this exists today

**Given** SLA policy changes after an incident's clock was already recorded
**When** historical compliance is queried
**Then** the original incident's compliance is computed against the policy version pinned at the time, not the new policy

### Story 5.2: Configurable SLA pause/resume policy (APR-07, policy half)

As a factory administrator,
I want to configure when/how SLA pausing triggers for request-info flows,
So that pause behavior matches each factory's operational policy instead of one hardcoded rule.

**Builds on, does not re-implement, Story 3.6's corrected `PauseSla`/`ResumeSla`:** per the cross-epic note above, the pause/resume *mechanism* (due-date shift, stage recalculation) is Epic 3's already-fixed domain logic. This story adds the *policy configuration layer* on top — per-factory/category rules for whether pause is automatic, immediate, or delayed.

**Acceptance Criteria:**

**Given** a factory has a configured SLA-pause policy
**When** an incident enters `PendingReporterInput`
**Then** `Incident.PauseSla` is invoked according to that policy's rule (e.g., immediate vs. delayed), not a single hardcoded behavior

**Given** no policy is configured for a factory
**When** the same transition occurs
**Then** a sensible default applies (immediate pause) — the current Story 3.6 behavior, unchanged

### Story 5.3: SLA breach auto-escalation, and hardening manual escalation (APR-09, RES-08)

As Monitoring Governance,
I want SLA breaches to trigger automatic escalation, and manual escalation to report the correct authorization status when misused,
So that overdue work surfaces without waiting on a human to notice, and API error semantics are trustworthy.

**Reuses the full `EscalateAssignmentCommandHandler` read above — no re-derivation:** this story (a) fixes the confirmed wrong-status-code bug (ownership mismatch should be 403, not 401), and (b) adds the genuinely new capability: a scheduled/triggered job that calls the same escalation path automatically when `SlaStage` reaches `Breached`, rather than waiting for a Resolver to escalate manually. **Confirmed just now, not assumed:** grepped the whole backend for `BackgroundService`/`IHostedService`/Hangfire/Quartz — zero results. No background-job infrastructure exists anywhere in this codebase today; this is new infrastructure, not a config flip.

**Acceptance Criteria:**

**Given** a Resolver who is not assigned to an incident attempts to escalate it
**When** the request is processed
**Then** the response is 403, not 401 — corrected bug, currently wrong

**Given** an incident's SLA reaches `Breached` with no manual escalation yet
**When** the auto-escalation job runs
**Then** it calls the same escalation path `EscalateAssignmentCommandHandler` already uses, recording the system (not a resolver) as actor, with a reason indicating automatic SLA-breach escalation — new job infrastructure, reusing existing escalation logic rather than duplicating it

**Given** an incident already manually escalated
**When** the auto-escalation job later evaluates it
**Then** it does not double-escalate — idempotent against already-escalated state

### Story 5.4: Escalation management view (GOV-05)

As Monitoring Governance,
I want to see active escalations with rule, level, SLA-remaining, notification history, and acknowledgement state,
So that overdue or compliance-sensitive work isn't hidden in the general timeline.

**Confirmed greenfield, reusing this session's earlier Additional Requirements finding, no new check needed:** no dedicated `escalations` entity exists — today an escalation is only a `TimelineEvent` with `EventType = IncidentEscalated`, with no level/rule/acknowledgement tracking. This story needs a proper `Escalation` entity, not just a richer timeline query.

**Defensive note carried forward from Story 1.1b, not a new finding:** `EscalateAssignmentCommandHandler`'s `actorId` is always the Resolver, never the confidential submitter, so this view doesn't inherit GOV-01's leak vector as currently written — but if a future story ever lets an escalation reference the reporter (e.g., "escalate on behalf of"), the same query-time-masking discipline from Story 1.1b applies before this view ships that data to Governance.

**Acceptance Criteria:**

**Given** active escalations exist across multiple incidents
**When** Governance queries the escalation management view
**Then** each entry shows rule/level, SLA-remaining, notification history, and acknowledgement state — new entity and query, nothing like this exists today

**Given** Governance acknowledges an escalation
**When** the acknowledgement is recorded
**Then** it's reflected in the view and in the incident's timeline

### Epic 6: Notification Delivery

Users receive timely, channel-appropriate notifications per the trigger matrix, with non-mutable critical alerts, digesting, and delivery/retry tracking — replacing today's bare SignalR scaffold with a real system.

**FRs covered:** APR-10 (+ PRD §14 as a whole)

**Frontend:** blocked pending Figma access — no UI stories in this epic; backend/API delivery only.

**Tiering note:** Epic 6 is not a full-targeted-check tier. One check was performed anyway (see below) because "notification content" is a confidentiality-adjacent surface — the exception applies regardless of tier.

**Targeted check performed (confidentiality exception):** read `NotificationsHub.cs` in full and grepped for any `IHubContext`/notification-sending caller anywhere in the codebase. Confirmed genuinely greenfield: the hub only manages SignalR group join/leave (`OnConnectedAsync`/`Subscribe`); nothing ever pushes a message through it, and no notification entity, email/SMS sender, or delivery-log code exists anywhere. This matches what was already stated in the original Additional Requirements section, but that statement had not actually been verified until now — it holds up.

### Story 6.1: Notification delivery infrastructure

As a platform operator,
I want a channel-agnostic notification delivery mechanism with a persisted delivery log,
So that in-app/email/push/SMS notifications can be sent, retried, and audited consistently.

**Confirmed greenfield** (see epic-level check above) — no delivery abstraction, no delivery-log entity, no email/SMS sender integration exists anywhere today. This story is the foundational piece everything else in this epic builds on.

**Confidentiality constraint, stated explicitly as a build requirement, not an afterthought:** notification content must never embed protected reporter identity for a confidential incident — the same default-hidden principle Story 1.1 established for API responses applies here. A notification referencing a confidential incident may include the reference/category/severity, never the reporter's identity fields.

**Acceptance Criteria:**

**Given** a notification is triggered for any channel (in-app, email, push, SMS)
**When** it's sent
**Then** a delivery-log record is created with channel, recipient, trigger, status, and retry count — new entity, nothing like this exists today

**Given** a delivery attempt fails
**When** the retry policy runs
**Then** it retries according to a configured policy and updates the delivery-log status, rather than silently dropping the notification

**Given** a notification concerns a confidential incident
**When** its content is composed
**Then** it includes reference/category/severity but never a reporter identity field — enforced the same way Story 1.1 enforces it on API responses

### Story 6.2: Trigger matrix wiring

As a user of any persona,
I want the lifecycle events that already happen (submission, decisions, assignments, SLA changes, escalations) to actually generate notifications,
So that I'm proactively told about things relevant to me instead of having to check manually.

**Builds on already-existing lifecycle events, not new business logic:** every trigger in PRD §14's list (incident submitted, approval decision, resolver assignment, CAPA created, SLA warning/breach, escalation, etc.) already has a corresponding `TimelineEvent`/domain action from Epics 2–5. This story's job is wiring the trigger matrix (which event → which recipients → which channels) on top of Story 6.1's delivery mechanism, not re-deriving the lifecycle logic itself.

**Acceptance Criteria:**

**Given** an event in PRD §14's trigger matrix occurs (e.g., high/critical incident submitted, SLA breach, escalation created)
**When** it fires
**Then** the correct recipients (by role/assignment/factory scope) receive a notification via Story 6.1's delivery mechanism

**Given** an event not in the trigger matrix occurs
**When** it fires
**Then** no notification is generated — the matrix is a deliberate allow-list, not "notify on everything"

### Story 6.3: Non-mutable critical alerts and digesting (APR-10)

As a user receiving frequent non-critical notifications,
I want them digested to reduce noise, while critical SLA/compliance alerts remain impossible to mute,
So that important signals don't get lost or silenced.

**Acceptance Criteria:**

**Given** a notification is classified as critical (SLA breach, compliance-relevant escalation)
**When** a user attempts to mute or disable it
**Then** the mute setting is rejected or has no effect on that category — this must be enforced server-side, not just absent from the frontend (consistent with NFR13's "APIs reject unauthorized actions server-side even if frontend hides them" principle applied here to notification preferences)

**Given** non-critical notifications accumulate for a user over a configured window
**When** the digest job runs
**Then** they're batched into a single digest notification rather than delivered individually

### Epic 7: Evidence & Object Storage

Uploaded evidence (Reporter and Resolver) is durably stored with hash verification, malware scanning, retry, and retention — not just metadata rows.

**FRs covered:** REP-03 (storage/validation half), RES-06 (storage/scan/retry half)

**Inherited from Epic 2 (Story 2.3 — read before touching evidence code):** the evidence entity and its incident linkage are created by Story 2.3, not this epic — confirmed greenfield at the time Story 2.3 was written (no evidence code existed anywhere in the codebase, despite the PRD's claimed MVP baseline saying otherwise). This epic **extends that same entity** with real storage key, hash, malware-scan-status, and retry fields — it does not create a second evidence entity. The "unsafe file rejected" half of REP-03's AC (malware scanning) is this epic's responsibility; Story 2.3 only validates type/size.

**Frontend:** blocked pending Figma access — no UI stories in this epic; backend/API delivery only.

**Tiering note:** Epic 7 is a full-targeted-check tier (with Epic 2), per the original CRITICAL/HIGH designation. Checks below cover every major capability this epic needs, not just the auth/audit/confidentiality exception.

**Full targeted checks performed:** grepped the whole backend for object-storage clients (`BlobServiceClient`, `IAmazonS3`, MinIO, any `IFileStorage` abstraction), malware-scan integration (ClamAV or any `IVirusScanner`), hashing utilities, Polly/retry-policy packages, and `IFormFile`/multipart handling anywhere in the Api layer. **All zero results.** This is more greenfield than the epic's own opening line implied — it's not just "no storage backend chosen," there is no file-upload HTTP mechanism at all today.

**Boundary clarification vs. already-approved Stories 2.3/4.5 (their ACs are unaffected, this just resolves an ambiguity in what they were validating):** since no `IFormFile`/multipart handling exists anywhere, Stories 2.3/4.5 validate **declared metadata** (filename, declared MIME type, declared size in the request body) — not received file bytes. This epic is where actual multipart HTTP handling and byte storage are introduced for the first time; Stories 2.3/4.5's type/size-validation ACs still hold, just against declared values rather than a stream.

**Boundary clarification vs. NFR11 (data retention, Epic 9's FR, not this epic's):** this epic ensures evidence records carry the metadata a retention job would need (evidence type, upload timestamp) — it does not implement retention policy enforcement itself. That's Epic 9's job per the existing coverage map; not scope-creeping it here.

### Story 7.1: Object storage integration with hash verification

As a platform operator,
I want uploaded evidence bytes durably stored in object storage with a verified content hash,
So that evidence is retrievable and tamper-evident, not just a metadata row.

**Confirmed greenfield** (see epic-level checks above) — no object storage client, no hashing utility, and no multipart upload endpoint exist anywhere. This story introduces all three: the actual `IFormFile`-accepting endpoint, an `IFileStorage`-style abstraction (Clean Architecture pattern, matching how every other external dependency in this codebase is abstracted behind an Application-layer interface with an Infrastructure implementation), and SHA-256 (or equivalent) hash computation on upload.

**Acceptance Criteria:**

**Given** an evidence record exists in `Pending` status (created by Story 2.3/4.5) and the actual file bytes are now uploaded
**When** the upload completes
**Then** the file is stored via the `IFileStorage` abstraction, its content hash is computed and stored, and the evidence record's status moves to the next stage (e.g., `Stored`/`PendingScan`) — all new, nothing like this exists today

**Given** a stored evidence file is later requested
**When** retrieved
**Then** its hash is re-verified against the stored value before being returned, detecting tampering/corruption

### Story 7.2: Malware scanning and the "unsafe file" rejection (REP-03, RES-06)

As a platform operator,
I want uploaded evidence scanned for malware before it's considered safe to store/serve,
So that "unsupported or unsafe files are rejected" (REP-03's full AC) is actually enforced, not just type/size checked.

**Confirmed greenfield** — no malware-scan integration exists anywhere (see epic-level check). This is the piece Stories 2.3/4.5 explicitly deferred ("this story does not implement malware-scan-based 'unsafe file' rejection — explicitly Epic 7 scope").

**Acceptance Criteria:**

**Given** a file has been stored (Story 7.1) and hash-verified
**When** the malware scan runs
**Then** the evidence record's scan status updates to clean/infected, and an infected file is quarantined/rejected, not served to any caller regardless of role

**Given** a scan is still pending
**When** any caller requests the evidence
**Then** it is not servable until scan status is clean — "pending" is not the same as "safe"

### Story 7.3: Upload/scan retry and failure handling

As a Reporter or Resolver whose evidence upload or scan fails transiently,
I want the system to retry automatically rather than silently losing the attempt,
So that a network blip or scanner timeout doesn't mean lost evidence.

**Confirmed greenfield** — no retry-policy library (Polly or otherwise) is referenced anywhere in the solution (see epic-level check); retry must be built or a library added, not assumed to already exist via some other integration.

**Acceptance Criteria:**

**Given** a storage write or malware scan fails transiently (timeout, transient network error)
**When** the retry policy runs
**Then** it retries a bounded number of times with backoff, and the evidence record's status reflects retry-in-progress, not silent failure

**Given** retries are exhausted without success
**When** the final attempt fails
**Then** the evidence record's status reflects a terminal failure state visible to the uploader, not an indefinite "pending"

### Epic 8: Monitoring Governance Dashboards, Analytics & Reporting

Governance gets full lifecycle timeline visibility, dashboard counters, exportable analytics/reports, config-change audit, anonymous funnel monitoring, and AI-governance tracking.

**FRs covered:** GOV-01, GOV-02, GOV-03, GOV-06, GOV-07, GOV-09, GOV-10, NFR15 (Audit — compliance monitoring/review of the already-fixed §15.4 text, not schema authorship; no earlier epic depends on Epic 8 for this)

**Frontend:** blocked pending Figma access — no UI stories in this epic; backend/API delivery only.

**Tiering note:** Epic 8 is not a full-targeted-check tier. Checks below were performed for GOV-02/GOV-09 (audit-logging exception) and GOV-03/GOV-06 (verifying already-partially-implemented code before scoping, not exploratory); GOV-01 reuses Epic 1's fix; GOV-07's confidentiality constraint is stated proactively per the established pattern; GOV-10 got one cheap confirmation check.

### Story 8.1: Lifecycle audit timeline (GOV-01) — Governance consumption

As Monitoring Governance,
I want to view the chronological audit timeline for any incident,
So that every lifecycle action is inspectable.

**Already resolved, no new work, no new check:** the endpoint (`GET /api/v1/governance/incidents/{reference}/timeline`) and its confidentiality fix already exist per Epic 1's Story 1.1b — `ActorId` is masked at query time when it equals the incident's protected `SubmitterId`, storage stays untouched. This story is governance's own consumption of that already-correct endpoint; no new confidentiality logic belongs here.

**Acceptance Criteria:**

**Given** Governance requests an incident's timeline
**When** the response returns
**Then** all events show correctly (masked where Story 1.1b's rule applies) — already true today, this AC is a regression test, not new enforcement

### Story 8.2: Immutable audit write path (GOV-02)

As Monitoring Governance,
I want incident-critical writes to fail (not silently succeed) if their accompanying audit write fails,
So that audit completeness is never silently broken.

**Verification story, not new build — reuses already-read handlers, no fresh check needed:** every handler read this session (`CreateIncidentCommandHandler`, `ClaimApprovalCommandHandler`, `ApproveApprovalCommandHandler`, etc.) bundles the domain-entity write and its `TimelineEvent` write into a single `SaveChangesAsync` call — this is already atomic by construction (EF Core's implicit transaction), so an audit-write failure already fails the whole operation today, it doesn't silently succeed. This story's job is confirming that pattern holds everywhere, not building new failure-handling.

**Acceptance Criteria:**

**Given** a domain write and its `TimelineEvent` are both part of one `SaveChangesAsync` call (the established pattern across all handlers)
**When** the timeline-event portion would fail to persist (e.g., a constraint violation)
**Then** the entire operation rolls back — already true today by EF Core transaction semantics, this AC is a regression test confirming the pattern, auditing that no handler bypasses it

### Story 8.3: Dashboard counters — full dimension coverage (GOV-03)

As Monitoring Governance,
I want counters broken down by category, department, factory, and owner — not just status/severity/SLA-stage,
So that I can see volume patterns across every dimension the PRD requires.

**Confirmed gap, not assumed — read `GovernanceCounters`/`GetCountersQueryHandler` directly:** `ByStatus`, `BySeverity`, `BySlaStage`, and `TotalIncidents` already exist and work. **Category, department, factory, and owner breakdowns are missing** — PRD GOV-03 explicitly requires all seven dimensions; only three exist today.

**Acceptance Criteria:**

**Given** incidents exist across multiple categories, departments, factories, and owners
**When** Governance queries dashboard counters
**Then** the response includes `ByCategory`, `ByDepartment`, `ByFactory`, and `ByOwner` breakdowns alongside the three that already exist — new work, extending the existing DTO/handler, not replacing them

### Story 8.4: Configuration audit — coverage verification (GOV-09)

As Monitoring Governance,
I want every configuration-changing admin action to be logged with actor, timestamp, old/new value, and dual-control approval,
So that no config change happens outside the audit trail.

**Substantially already implemented, not greenfield — read `ConfigAuditLog`/`AuditedConfigWritePipeline` in full:** this is more complete than expected — dual-control (co-signer must differ from actor) is already enforced, before/after JSON snapshots, atomic write, and a centralized pipeline specifically designed to prevent handlers from drifting in how they write audit rows. GOV-09's AC ("actor, timestamp, old/new value, and approval context") is already satisfied by this pipeline's shape. **The real open question, not yet checked:** does every admin config-write handler actually call `AuditedConfigWritePipeline`, or do some bypass it? That's this story's actual verification work, not rebuilding the pipeline.

**Acceptance Criteria:**

**Given** every admin config-changing command (factory/line/role/user changes, etc.)
**When** each handler is audited for this story
**Then** every one of them routes through `AuditedConfigWritePipeline` — any that don't are the real gap this story closes, not a new pipeline

### Story 8.5: Analytics and reports expansion (GOV-06)

As Monitoring Governance,
I want the reports PRD §13 lists (trend, department performance, RCA distribution, closure rate, resolution time, severity distribution, recurring issues, SLA compliance, CAPA, factory comparison, funnel, escalation register, audit exceptions) available and exportable,
So that recurring issues and department trends can actually be reviewed, not just incident trend.

**Sizing concern flagged proactively, not discovered after the fact:** read `ReportsHandlers.cs` directly — only **one** of PRD §13's thirteen named reports exists today (`IncidentTrendReport`, CSV/JSON export). Twelve are missing entirely. Cramming all twelve into one story's AC would violate this session's own story-sizing discipline (not completable in a single dev session) — **this is written as one story here for epics-document purposes, but flagging explicitly that it will very likely need to be split into several stories at the story-authoring/sprint-planning stage** (e.g., by natural grouping: trend/severity/closure-rate reports; CAPA/RCA/factory-comparison reports; funnel/escalation-register/audit-exceptions reports — the last group depends on Epic 5's `Escalation` entity and Epic 7's evidence data existing).

**Acceptance Criteria:**

**Given** the twelve missing report types
**When** each is implemented
**Then** it follows the existing `IncidentTrendReport` pattern (query handler + CSV/JSON export, `IncludeConfidential` gating aggregate rows only — already proven safe, not new confidentiality logic) rather than inventing a new reporting pattern per report

**And** this story explicitly does not commit to delivering all twelve in one pass — see the sizing note above

### Story 8.6: Reporter funnel monitoring (GOV-07)

As Monitoring Governance,
I want anonymous funnel analytics showing where reporting sessions drop off,
So that reporting friction can be diagnosed without surveilling individual reporters.

**Confirmed greenfield, reusing this session's earlier Additional Requirements finding, no new check needed:** no `funnel_events`/`reporting_sessions` entities exist.

**Confidentiality constraint stated explicitly as a build requirement, not discovered later:** PRD GOV-07/§10.4 require funnel events to have **no FK to users, devices, IPs, or reporter identities** — this must be a schema-level constraint from the first migration, not a policy enforced only in application code.

**Acceptance Criteria:**

**Given** reporting sessions occur across the submission flow
**When** funnel events are recorded (session started, step reached, abandoned, completed)
**Then** they carry no FK to `app_users` or any device/IP identifier — enforced at the schema level, verified by inspecting the migration, not just application-layer intent

**Given** funnel data is queried
**When** Governance views drop-off by step
**Then** it's aggregate-only (counts per step), never resolvable back to an individual session or user

### Story 8.7: AI governance tracking (GOV-10)

As Monitoring Governance,
I want AI-assisted decisions tracked as validated or unvalidated, with a KPI for unvalidated usage,
So that AI suggestions remain advisory, never authoritative, and drift is visible.

**Confirmed greenfield (cheap check, not exploratory):** grepped for any existing AI/suggestion-related code — none exists. No AI feature exists anywhere in this codebase yet for this story to govern; this story defines the tracking/KPI mechanism that any *future* AI feature must plug into, not a retrofit of existing AI code.

**Acceptance Criteria:**

**Given** a future AI-assisted suggestion feature exists and a user acts on its suggestion
**When** the action is recorded
**Then** it's tagged as human-validated or not, and a KPI counter for unvalidated AI-assisted decisions is queryable — new tracking mechanism; no AI feature exists yet to generate this data, so this story ships the mechanism ahead of the feature

### Epic 9: Production Operations & Deployment

Ops/SRE can deploy, monitor, back up, and recover the production system via documented, tested procedures.

**FRs covered:** NFR1, NFR3, NFR4, NFR5, NFR9, NFR10, NFR11

**⚠️ Blocked:** depends on OPS-1 (RTO/RPO and backup frequency/retention targets) — the same unresolved CRITICAL blocker flagged in the original risk assessment (`_bmad-output/test-artifacts/test-design-qa.md`, Dependencies & Test Blockers), owned by PM + Architect, pre-launch. Without concrete numbers, backup/recovery and DR-drill stories can only be stubbed, not written to completion, the same way frontend stories are blocked pending Figma access.

**Frontend:** N/A (ops/infrastructure epic, no end-user UI).

**Cross-cutting quality bars (not owned by any single epic):** NFR2 (Performance), NFR7 (Accessibility — also frontend-blocked).

**Tiering note:** Epic 9 is not a full-targeted-check tier. One check was performed (Story 9.2) since NFR4/NFR9 both specifically call out audit-writer monitoring as distinct from general observability — audit-adjacent, exception applies. Everything else here is infra/ops scope with no auth/audit/confidentiality surface, drafted from PRD directly.

**Targeted check performed (audit-monitoring exception):** read `Program.cs`'s Serilog configuration and confirmed no handler anywhere uses a distinct logger/sink for audit writes (`TimelineEvent`/`ConfigAuditLog`) versus general application logs — everything goes through the same `ILogger<T>` into the same Console + File sinks. NFR4's "monitored separately from normal app logs" is not implemented today.

### Story 9.1: CI/CD deployment pipeline and environment configuration

As an Ops/SRE engineer,
I want environment-specific configuration, secrets, and automated deployment,
So that production releases aren't manual, ad hoc, or dependent on committed dev secrets.

**Derived from the epic's own goal statement and PRD §17 ("Local dev stack → Environment config, secrets, migrations, CI/CD, monitoring"), not a separately-numbered FR/NFR** — flagged explicitly since the coverage map has nowhere else to point this story.

**Reuses Story 1.4's already-established finding:** the JWT secret checked into `appsettings.json` and demo-login's missing environment gate (both fixed in Story 1.4) are the concrete instances of exactly the gap this story addresses at the infrastructure level — environment-specific secrets/config sourced from real secret management, not source-committed defaults.

**Acceptance Criteria:**

**Given** a production deployment
**When** the application starts
**Then** all secrets (JWT signing key, DB connection string, Redis connection string) are sourced from environment-specific configuration/secret management, never from a committed `appsettings.json` value

**Given** a code change is merged
**When** the CI/CD pipeline runs
**Then** it builds, runs migrations, and deploys without manual intervention, with a documented rollback procedure

### Story 9.2: Audit write path durability and separate monitoring (NFR4)

As Monitoring Governance and Ops,
I want the audit write path monitored separately from general application logs,
So that an audit-writer degradation is never lost in normal log noise.

**Confirmed gap, not assumed:** checked `Program.cs`'s Serilog setup directly — one pipeline, one set of sinks (Console + File), no distinction between audit writes and general logs anywhere. This story adds that separation (a dedicated log category/sink, or metric specifically for audit-write success/failure), building on the already-atomic write guarantee from Epic 8's Story 8.2 — that story ensures audit failures aren't silent to the *operation*; this story ensures they're not silent to *Ops*.

**Acceptance Criteria:**

**Given** a `TimelineEvent` or `ConfigAuditLog` write succeeds or fails
**When** it's logged
**Then** it's tagged/routed distinctly from general application logs (e.g., a dedicated Serilog sub-logger or metric), queryable/alertable separately — new work, no such separation exists today

### Story 9.3: Observability — metrics across the full stack (NFR9)

As an Ops/SRE engineer,
I want API, job, DB, file storage, notification delivery, and audit-writer metrics monitored,
So that degradation in any subsystem is visible before it becomes an incident.

**Acceptance Criteria:**

**Given** the application is running in production
**When** metrics are scraped/exported
**Then** API latency/error rates, DB health, file-storage (Epic 7) health, notification-delivery (Epic 6) success/failure rates, and audit-writer metrics (Story 9.2) are all observable in one monitoring surface — drafted from PRD directly, no existing-code check performed beyond the audit-writer piece already covered in Story 9.2

### Story 9.4: Durability guarantees across all write paths (NFR3)

As a platform stakeholder,
I want incident, evidence, workflow-decision, and audit writes to be durable before a success response is returned,
So that a client-visible "success" never masks a write that didn't actually persist.

**Reuses Epic 8's Story 8.2 finding, extended to Epic 7:** incident/workflow/audit writes are already durable-before-response by construction (atomic `SaveChangesAsync`, confirmed in Epic 8). **Cross-epic note:** evidence durability additionally depends on Epic 7's object storage write completing before the API returns success — this story verifies that dependency is respected once Epic 7 ships, not a separate mechanism.

**Acceptance Criteria:**

**Given** any incident/workflow/audit-writing operation
**When** it returns success to the caller
**Then** the write is already durably persisted — already true today for DB writes (Epic 8 Story 8.2), and must hold for Epic 7's object storage writes too once built

### Story 9.5: Scalability targets (NFR5)

As Ops/SRE,
I want the platform to support multiple factories, departments, lines, and thousands of incidents per month,
So that growth doesn't require an architecture rework.

**Acceptance Criteria:**

**Given** production-representative data volume (multiple factories, thousands of incidents/month)
**When** load-tested
**Then** the system meets NFR2's performance targets (2s initial load, 5s dashboard refresh) at that volume — drafted from PRD directly, no existing-code check performed, this is a load-testing/infra-sizing story not a code-correctness one

### Story 9.6: Backup and recovery (NFR10) — blocked, stub only

As Ops/SRE,
I want tested backup and restore procedures for the database and evidence storage,
So that data loss has a bounded, verified recovery path.

**⚠️ Explicitly blocked, not written to completion — consistent with the epic-level note:** OPS-1 (RTO/RPO and backup frequency/retention targets) remains unresolved, owned by PM + Architect. Writing concrete ACs here would fabricate numbers nobody has approved. This story is a stub: it exists to hold the FR's place in the coverage map and cannot be estimated or built until OPS-1 resolves.

**Acceptance Criteria:** none written — pending OPS-1. Placeholder only.

### Story 9.7: Data retention policies (NFR11)

As Ops/Compliance,
I want retention policies configurable by incident category, evidence type, and regulatory requirement,
So that data isn't kept longer (or deleted sooner) than compliance requires.

**Cross-epic note, reused from Epic 7:** Epic 7's evidence records already carry the metadata (evidence type, upload timestamp) a retention job needs — Epic 7 does not implement retention itself, this story does, consuming that metadata rather than re-deriving it.

**Acceptance Criteria:**

**Given** a configured retention policy per incident category/evidence type
**When** the retention period elapses
**Then** the applicable data is handled per policy (archived/deleted per regulatory requirement) — drafted from PRD directly, no existing-code check performed, no retention mechanism exists today for this to extend
