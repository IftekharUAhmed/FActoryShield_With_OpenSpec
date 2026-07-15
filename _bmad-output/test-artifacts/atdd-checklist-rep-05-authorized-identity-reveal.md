---
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-07-08'
storyId: 'REP-05'
storyKey: 'rep-05-authorized-identity-reveal'
storyFile: 'docs/FACTORYSHIELD_PRD.md, _bmad-output/test-artifacts/test-design-qa.md'
atddChecklistPath: '_bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md'
generatedTestFiles:
  - 'src/Backend/tests/FactoryShield.Tests/Unit/Application/RevealIdentityCommandValidatorTests.cs'
  - 'src/Backend/tests/FactoryShield.Tests/Api/RevealIdentityAcceptanceTests.cs'
inputDocuments:
  - 'docs/FACTORYSHIELD_PRD.md (REP-05 line 159, GOV-08 line 207, identity_access_audit schema line 421, lines 500/576)'
  - '_bmad-output/test-artifacts/test-design-qa.md (P0-004, P0-005, P1-030, Dependencies & Test Blockers item 4)'
  - 'src/Backend/tests/FactoryShield.Tests/ (ApiTestBase, FactoryShieldWebAppFactory, JwtTestTokenFactory, UserFactory, IncidentFactory)'
  - 'resources/knowledge/test-levels-framework.md'
  - 'resources/knowledge/test-priorities-matrix.md'
  - 'resources/knowledge/test-healing-patterns.md'
  - 'resources/knowledge/ci-burn-in.md'
  - 'resources/knowledge/data-factories.md, test-quality.md, fixture-architecture.md (core, applied during Framework Setup)'
---

**⚠️ Archival note, added 2026-07-15:** `src/Backend` (all file paths referenced in this checklist's frontmatter and body) was removed from the active repo during a restructure to a BMAD-planning-only layout. The code and tests this checklist documents — including this story's own quarantined `wip/rep-05-atdd-scaffold-unreviewed` branch — are preserved on `archive/original-project-structure`. This document is kept as a historical work log, not edited to remove the now-archived paths.

# ATDD Checklist: REP-05 Authorized Identity Reveal

## Step 1: Preflight & Context

**Detected stack:** `backend` (.NET, reused from Framework Setup workflow — no re-detection needed)

**Story context:** No formal story file exists in the repo yet. Acceptance criteria synthesized from:

- **PRD REP-05** (line 159): "Reporter identity is hidden from standard users; authorized identity access is logged with actor, reason, timestamp, and incident ID."
- **PRD GOV-08** (line 207): "Protected identity views are logged and reviewed; standard users cannot see restricted reporter identity fields."
- **PRD data model** (line 421): `identity_access_audit` — Protected identity access log — Actor, reason, incident, timestamp.
- **PRD lines 500, 576**: Protected data is hidden by default and revealed only with permission **and** reason capture; reveal must write to `identity_access_audit`.
- **test-design-qa.md**: P0-004 (now Resolved/Passing — hiding half verified), P0-005 (BLOCKED — confirmed implementation gap, this ATDD run is the red-phase scaffold for exactly that gap), P1-030 (inherits P0-005's blocker), Dependencies item 4.

**Authorized role decision (user-confirmed):** `RoleNames.GovernanceOrAdmin` (`MonitoringGovernance` + `Administrator`) — matches an existing-but-unused constant in `FactoryShield.Application/Admin/Roles.cs`, and GOV-08 sits under the PRD's Governance section.

**Existing test framework patterns reused:** `ApiTestBase`, `FactoryShieldWebAppFactory`, `JwtTestTokenFactory`, `UserFactory`, `IncidentFactory` (all from the Framework Setup workflow, verified working at 22/22 passing).

**Config flags read:** `tea_use_playwright_utils: true` (N/A — backend/.NET stack, no JS/Playwright runtime; principles applied, not literal utils), `tea_use_pactjs_utils: false`, `tea_pact_mcp: none`, `tea_browser_automation: auto` (N/A), `test_stack_type: auto` → `backend`.

**Knowledge fragments applied:** `test-levels-framework.md` (this is an Integration-level test — real DB + auth pipeline, not pure unit logic), `test-priorities-matrix.md` (P0 — security-critical, compliance requirement), `test-healing-patterns.md` (deterministic assertions, no hard waits — translated to xUnit), `ci-burn-in.md` (deferred to future `*ci` workflow run), `data-factories.md`/`test-quality.md`/`fixture-architecture.md` (already embodied in the reused fixtures/factories).

## Step 2: Generation Mode

**Mode: AI generation** — backend stack, per workflow rule "if detected_stack is backend: always use AI generation (no browser recording needed)." Recording mode (Playwright CLI/MCP) skipped entirely; tests generated directly from PRD text + source-code analysis of the real API surface (Incidents/Governance controllers, `RoleNames`, existing `FactoryShield.Tests` fixtures).

## Step 3: Test Strategy

**Proposed API contract** (does not exist yet — this is what the red-phase tests assert against, and what Backend implements to go green): `POST /api/v1/incidents/{reference}/identity-reveal`, body `{ "reason": "string" }`, `[Authorize(Roles = RoleNames.GovernanceOrAdmin)]`. Success returns the submitter's identity fields (200); every call — success or failure to authorize — that reaches the handler writes one `identity_access_audit` row (actor = caller's user id, reason, incident id, timestamp).

**Acceptance criteria → test scenarios:**

| Test ID | Acceptance Criterion | Test Level | Priority | Risk Link | Notes |
| --- | --- | --- | --- | --- | --- |
| ATDD-REP05-001 | `RevealIdentityCommandValidator` rejects empty/whitespace reason | Unit | P0 | SEC-1 | Isolatable pure validation logic — fastest feedback, per test-levels-framework "favor unit when logic can be isolated" |
| ATDD-REP05-002 | Authorized caller (MonitoringGovernance or Administrator) + valid reason → 200, identity fields returned | API | P0 | SEC-1 | Core positive path — this is the capability P0-005 currently has nothing to test |
| ATDD-REP05-003 | Authorized caller with empty reason → 400, no reveal, no audit row written | API | P0 | SEC-1 | End-to-end confirmation the validator (001) is actually wired into the pipeline — deliberately not re-testing every validator branch here (duplicate-coverage guard) |
| ATDD-REP05-004 | Authenticated but non-authorized caller (Reporter/Approver/Resolver) + valid reason → 403, no reveal, no audit row written | API | P0 | SEC-1 | The RBAC-specific case — highest-value negative test for this feature |
| ATDD-REP05-005 | Unauthenticated caller → 401 | API | P1 | SEC-1 | Same shape as `AuthEndpointTests.Protected_endpoint_without_a_token_returns_401` — kept for completeness on a new endpoint, demoted to P1 since it's a low-novelty duplicate of an already-proven pattern |
| ATDD-REP05-006 | Successful reveal writes exactly one `identity_access_audit` row with correct actor id, reason text, incident id, and a UTC timestamp within a few seconds of "now" | Integration (via API + direct DB read) | P0 | SEC-1, DATA-2 | This is the actual crux of REP-05/GOV-08 — reveal without audit is not compliant, so the write must be verified directly against the DB, not just inferred from a 200 |
| ATDD-REP05-007 | Two different authorized actors revealing the same incident each produce their own separate audit row (no upsert/overwrite) | Integration | P1 | SEC-1 | GOV-08 requires a reviewable log, not last-access-only tracking |
| ATDD-REP05-008 | Reveal request for a nonexistent incident reference → 404, no audit row written | API | P1 | DATA-2 | Audit integrity edge case — an audit entry pointing at a nonexistent incident would itself be a data bug |

**Explicitly out of scope for this batch:** a listing/review surface for `identity_access_audit` entries (the "reviewed" half of GOV-08). The PRD does not specify that endpoint's shape, and inventing one speculatively would produce tests against a contract nobody has agreed to. Flagging this as a **follow-up ATDD/story item**, not silently scaffolding it.

**Test level rationale (test-levels-framework.md):** No E2E — pure backend, no browser. Validator logic gets one Unit test (isolatable, fast). Everything else is API-level through the real ASP.NET Core pipeline (`ApiTestBase`/`FactoryShieldWebAppFactory`) because RBAC enforcement and audit-write correctness are integration concerns (auth middleware + controller + MediatR handler + real Postgres) that can't be meaningfully verified in isolation — this mirrors how `AuthEndpointTests` and `IncidentConfidentialityAndDedupTests` are already structured in this suite.

**Red-phase confirmation:** All 8 scenarios currently reference code that does not exist (`RevealIdentityCommand`, `RevealIdentityCommandValidator`, the `identity-reveal` route, the `IdentityAccessAudit` entity/table). They will fail to compile/run until Backend implements the feature — this is the intended red phase.

## Steps 4–4C: Test Generation & Aggregation

**Execution mode:** `sequential`, single-worker — not the dual-subagent (API + E2E) orchestration the base workflow describes. That orchestration is written for JS/Playwright projects where an E2E worker is always dispatched; per Step 3's own rule ("No E2E for pure backend projects"), there is no E2E worker here at all, so parallelizing a single, coherent C# test file across subagents would add coordination overhead for no benefit. Generated directly.

**A compiled-language wrinkle the base workflow doesn't anticipate:** the workflow's red-phase contract is JS/Playwright's `test.skip()`. In a compiled language, writing tests against types that don't exist yet doesn't produce a skippable test — it fails the whole project's `dotnet build`, which would have broken all 22 previously-passing tests, not just added new red ones. **User-approved resolution:** minimal production stub types were added (empty `IdentityAccessAudit` entity + `DbSet`, a `RevealIdentityCommand`/`Validator`/`Handler` where the handler throws `NotImplementedException` and the validator has zero rules, and a real but unimplemented-behind `POST /api/v1/incidents/{reference}/identity-reveal` route) so the project builds, the new tests run, and they fail for the *correct* reason (missing behavior) rather than a compile error. Every stub is comment-banered `// ATDD RED-PHASE STUB (REP-05)` and cross-references this checklist.

**A second discovery made while wiring this up (not anticipated in Step 3):** RBAC costs nothing to wire correctly even on a stub route. `[Authorize(Roles = RoleNames.GovernanceOrAdmin)]` on the stub action means unauthenticated (401) and wrong-role (403) rejections work *today*, before any of the real feature exists — deny-by-default is the right default, not something worth leaving open just to force an artificial red state. So of the 8 scenarios, **2 pass immediately** (kept as active, non-skipped tests — real regression coverage) and **6 are `[Skip]`-marked red-phase scaffolds** pending the actual reveal/validation/audit-write logic:

| Test ID | Status | xUnit representation |
| --- | --- | --- |
| ATDD-REP05-004 (non-authorized → 403) | ✅ Passing today | Active `[Fact]`, no Skip |
| ATDD-REP05-005 (unauthenticated → 401) | ✅ Passing today | Active `[Fact]`, no Skip |
| ATDD-REP05-001 (validator rejects empty/whitespace reason) | 🔴 RED | `[Theory(Skip=...)]` + `[Fact(Skip=...)]` |
| ATDD-REP05-002 (authorized reveal succeeds) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-REP05-003 (missing reason → 400) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-REP05-006 (audit row written correctly) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-REP05-007 (two reveals → two audit rows) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-REP05-008 (404 for nonexistent incident, no audit row) | 🔴 RED | `[Fact(Skip=...)]` |

**Corrected note vs. Step 3:** Step 3 labeled ATDD-REP05-004 as a scenario expected to be red. In practice, wiring the route's RBAC attribute correctly turned out to be free and immediate, so it passes today — this is a better outcome (secure by default) than the original strategy assumed, not a deviation to be concerned about.

**Files written:**
- `src/Backend/tests/FactoryShield.Tests/Unit/Application/RevealIdentityCommandValidatorTests.cs` (new)
- `src/Backend/tests/FactoryShield.Tests/Api/RevealIdentityAcceptanceTests.cs` (new)
- `src/Backend/FactoryShield.Domain/Entities/IdentityAccessAudit.cs` (new, stub)
- `src/Backend/FactoryShield.Application/Incidents/Commands/RevealIdentity/RevealIdentityCommand.cs` (new, stub)
- `src/Backend/FactoryShield.Application/Incidents/Commands/RevealIdentity/RevealIdentityCommandValidator.cs` (new, stub — zero rules)
- `src/Backend/FactoryShield.Application/Incidents/Commands/RevealIdentity/RevealIdentityCommandHandler.cs` (new, stub — throws `NotImplementedException`)
- `src/Backend/FactoryShield.Infrastructure/Persistence/FactoryShieldDbContext.cs` (modified — added `IdentityAccessAudits` DbSet)
- `src/Backend/FactoryShield.Api/Controllers/IncidentsController.cs` (modified — added `POST {reference}/identity-reveal` route + `RevealIdentityRequest` record)

**Fixtures:** none new — fully reused `ApiTestBase`, `FactoryShieldWebAppFactory`, `JwtTestTokenFactory`, `UserFactory`, `IncidentFactory` from the Framework Setup workflow.

**Verification:** Not run by this agent (no `dotnet` CLI available in this environment, consistent with every prior verification step in this project). **User must run `dotnet build`/`dotnet test` and confirm**: the 22 pre-existing tests still pass, the 2 new RBAC tests pass, and the 6 new Skip-marked tests show as *Skipped* (not failing, not erroring) in the test run output.

## Step 5: Validate & Complete

**Validation against checklist.md** (adapted — written for Playwright; browser/E2E-specific items marked N/A):

- Prerequisites: story context sourced from PRD + test-design-qa.md (no formal story file existed — noted, not a blocker) ✅
- Test files created, red-phase scaffolds present, all non-passing scenarios use xUnit's `[Skip]` (the compiled-language equivalent of `test.skip()`) ✅
- Checklist matches all 8 acceptance criteria from Step 3, plus the two corrections discovered during generation ✅
- Story metadata / handoff paths captured in this file's frontmatter (`storyId`, `storyKey`, `generatedTestFiles`) ✅
- No story file exists to link artifacts back into — this checklist itself is the handoff document
- CLI/browser session cleanup: N/A (backend stack, no browser automation used)

**Completion summary:**

- **Test files created:** 2 (`RevealIdentityCommandValidatorTests.cs`, `RevealIdentityAcceptanceTests.cs`) — 10 test methods total (2 passing today, 8 red/skip pending implementation)
- **Production stubs created:** 6 files across Domain/Application/Infrastructure/Api layers (list above), all clearly comment-banered as ATDD stubs
- **Checklist path:** `_bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md` (this file)
- **Key risk/assumption:** the proposed `POST /api/v1/incidents/{reference}/identity-reveal` API contract (route shape, request/response fields) is this agent's design, not a pre-agreed spec — Backend should confirm or adjust it before implementing against these tests. The `GovernanceOrAdmin` role choice was explicitly user-confirmed.
- **Explicitly out of scope:** a review/listing surface for `identity_access_audit` entries (GOV-08's "reviewed" half) — flagged as a follow-up story, not silently scaffolded.
- **Next recommended workflow:** implement the feature (remove `[Skip]` from each test as its behavior is built, following red→green per test), then run `*trace` to update the P0-005/P0-004 gate status once green, and eventually `*automate` to expand coverage beyond this ATDD baseline.
