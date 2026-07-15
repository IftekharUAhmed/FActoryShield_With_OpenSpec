---
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-07-08'
storyId: 'APR-03'
storyKey: 'apr-03-concurrent-claim-lock'
storyFile: 'docs/FACTORYSHIELD_PRD.md, _bmad-output/test-artifacts/test-design-qa.md'
atddChecklistPath: '_bmad-output/test-artifacts/atdd-checklist-apr-03-concurrent-claim-lock.md'
generatedTestFiles:
  - 'src/Backend/tests/FactoryShield.Tests/Api/ConcurrentClaimAndDecisionAcceptanceTests.cs'
inputDocuments:
  - 'docs/FACTORYSHIELD_PRD.md (APR-03 line 171: "Claim locking — Approver must claim before deciding; duplicate same-level claim/decision actions return conflict and are audited.")'
  - '_bmad-output/test-artifacts/test-design-qa.md (P0-006: "APR-03: concurrent same-level claim/decision — one rejected + audited", Risk Link BUS-1)'
  - 'src/Backend/FactoryShield.Application/Approvals/Commands/{ClaimApproval,ApproveApproval,RejectApproval}/*.cs (existing handlers, read in full)'
  - 'src/Backend/FactoryShield.Api/Controllers/ApproverController.cs (existing endpoints, read in full)'
  - 'src/Backend/FactoryShield.Domain/Entities/Incident.cs (ClaimByApprover guard), IncidentConfiguration.cs (ConcurrencyToken row-version mapping)'
  - 'src/Backend/tests/FactoryShield.Tests/ (ApiTestBase, FactoryShieldWebAppFactory, JwtTestTokenFactory, UserFactory, IncidentFactory) — reused from Framework Setup / REP-05 ATDD runs'
---

**⚠️ Archival note, added 2026-07-15:** `src/Backend` (all file paths referenced in this checklist's frontmatter and body) was removed from the active repo during a restructure to a BMAD-planning-only layout. The code and tests this checklist documents are preserved on the `archive/original-project-structure` branch. This document is kept as a historical work log, not edited to remove the now-archived paths — it's a record of what was done, not a live reference.

# ATDD Checklist: APR-03 Concurrent Same-Level Claim/Decision

## Step 1: Preflight & Context

**Detected stack:** `backend` (.NET — reused from prior workflow runs, no re-detection needed)

**Story context:** No formal story file exists (same situation as the REP-05 ATDD run). Acceptance criteria synthesized from:

- **PRD APR-03** (line 171): "Claim locking — Approver must claim before deciding; duplicate same-level claim/decision actions return conflict and are audited."
- **test-design-qa.md P0-006**: "APR-03: concurrent same-level claim/decision — one rejected + audited" (Risk Link: BUS-1)

**This run is materially different from the REP-05 ATDD run.** REP-05 was a total implementation gap (nothing existed, stub production types were needed just to compile). APR-03 is a **mostly-implemented feature with concrete, verifiable bugs**, discovered by reading the real handlers and controller:

1. **Wrong status code on conflict.** `ClaimApprovalCommandHandler`/`ApproveApprovalCommandHandler`/`RejectApprovalCommandHandler` correctly throw `InvalidOperationException` on a losing claim/duplicate decision — but `ApproverController.Claim`/`Approve`/`Reject` have **no try/catch at all** (unlike `IncidentsController.Close`, which does catch `InvalidOperationException → Conflict`). The exception falls through to `ExceptionHandlingMiddleware`'s generic `catch (Exception ex)` → **500**, not the 409 that `ClaimApprovalCommand`'s own doc comment promises ("A different approver hitting a decision endpoint returns 409 Conflict") and that all three controller actions already declare via `[ProducesResponseType(StatusCodes.Status409Conflict)]`.
2. **No audit trail for the losing/rejected attempt.** `ClaimApprovalCommandHandler`'s `catch (InvalidOperationException) { ...; throw; }` re-throws immediately, before ever reaching `AddTimelineEventAsync`/`SaveChangesAsync`. So a losing claim attempt currently writes **zero timeline record** — contradicting APR-03's explicit "... and are audited."
3. **Same underlying gap applies to duplicate decisions** (e.g., calling Approve twice, or Approve then Reject on the same incident) — same missing try/catch, same missing audit.

**User-confirmed scope:** cover both the headline concurrent-claim scenario (P0-006) **and** the duplicate-decision case (Approve/Reject called twice) in this batch, since both share the same root cause and fix.

**Existing test framework patterns reused:** `ApiTestBase`, `FactoryShieldWebAppFactory`, `JwtTestTokenFactory`, `UserFactory`, `IncidentFactory`.

**Config flags, knowledge fragments:** identical to the REP-05 ATDD run (same project, same config.yaml) — `test-levels-framework.md`, `test-priorities-matrix.md`, `test-healing-patterns.md`, `data-factories.md`, `test-quality.md`, `fixture-architecture.md` — not reloaded verbatim here; already applied.

## Step 2: Generation Mode

**Mode: AI generation** — backend stack, same rule as the REP-05 run. No recording, no E2E.

## Step 3: Test Strategy

**Acceptance criteria → test scenarios:**

| Test ID | Acceptance Criterion | Test Level | Priority | Risk Link | Notes |
| --- | --- | --- | --- | --- | --- |
| ATDD-APR03-001 | Second approver's claim on an already-claimed incident returns 409, not 500 | API | P0 | BUS-1 | The headline P0-006 bug — handler already throws the right exception, controller just doesn't map it |
| ATDD-APR03-002 | The losing claim attempt writes its own audit/timeline record (actor = losing approver, referencing the incident) | API + DB read | P0 | BUS-1 | The "...and are audited" half of APR-03 — currently zero rows written on the losing path |
| ATDD-APR03-003 | N simultaneous claim requests (`Task.WhenAll`, not sequential) on the same incident → exactly 1 succeeds, all others 409 | API, real concurrency | P0 | BUS-1 | The actual *concurrent* case in P0-006's title — exercises the real `ConcurrencyToken`/DB behavior under parallel load, not just two sequential calls |
| ATDD-APR03-004 | Calling Approve twice on the same incident (by the approver who legitimately claimed it) → second call returns 409, not 500 | API | P1 | BUS-1 | Duplicate-decision case (user-confirmed in-scope) — same missing try/catch, different guard (`status is not Claimed/Submitted`) |
| ATDD-APR03-005 | A non-claiming approver attempting to Reject an incident claimed by someone else → 409, not 500 | API | P1 | BUS-1 | Second duplicate-decision variant — same root cause, different guard (`ApproverId != approverId`); kept as its own case since it exercises Reject's code path, not just Claim/Approve |
| ATDD-APR03-006 | After a losing claim attempt, the winning approver's claim state (ApproverId, Status=Claimed) is unchanged | API + DB read | P2 | BUS-1 | Regression/integrity check — expected to **already pass** (the loser's transaction never commits), kept active (not skipped) as a real safety net, not a red-phase placeholder |

**Test level rationale:** 100% API-level (through the real ASP.NET Core pipeline + real Postgres), zero Unit tests this round — deliberately, unlike the REP-05 batch. The bug here lives specifically in exception→status-code mapping (middleware/controller layer) and real DB concurrency-token behavior; a Unit test would mock those away and miss the actual defect. This matches test-levels-framework's own guidance to favor Integration for "database operations and transactions" and "API endpoint contracts."

**Red-phase confirmation:** ATDD-APR03-001, 002, 003, 004, 005 currently fail against real code — verified by reading the handlers/controller directly (no try/catch maps `InvalidOperationException` to 409 for Claim/Approve/Reject; the losing path never reaches the audit-write call). ATDD-APR03-006 is expected to already pass and is included as regression coverage, not a red-phase placeholder — consistent with how the REP-05 batch also surfaced tests that passed immediately once investigated.

**No production stub types needed this run** — unlike REP-05, everything referenced (`ClaimApprovalCommand`, `ApproverController`, `TimelineEvent`, etc.) already exists. The tests fail for real behavioral reasons, not compile errors, so there's nothing to scaffold before they can run.

## Steps 4–4C: Test Generation & Aggregation

**Execution mode:** `sequential`, single file, generated directly (same reasoning as the REP-05 run — no E2E worker applies to a backend stack, and a single coherent C# file doesn't benefit from subagent parallelization).

**File written:** `src/Backend/tests/FactoryShield.Tests/Api/ConcurrentClaimAndDecisionAcceptanceTests.cs` — 6 test methods:

| Test ID | Status | xUnit representation |
| --- | --- | --- |
| ATDD-APR03-001 (2nd claim → 409) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-APR03-002 (losing claim audited) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-APR03-003 (N concurrent claims, 1 winner) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-APR03-004 (double Approve → 409) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-APR03-005 (non-claimer Reject → 409) | 🔴 RED | `[Fact(Skip=...)]` |
| ATDD-APR03-006 (winner state integrity) | ✅ Expected passing today | Active `[Fact]`, no Skip |

**Concurrency test implementation note:** ATDD-APR03-003 dispatches 5 simultaneous `POST .../claim` calls via `Task.WhenAll` against distinct `HttpRequestMessage`s (each with its own per-request `Authorization` header via `Client.SendAsync`), not `HttpClient.DefaultRequestHeaders` — mutating shared default headers concurrently from parallel tasks would race; `HttpClient.SendAsync` itself is documented thread-safe for concurrent use from one instance.

**No new production stubs required** — reused `ApiTestBase`, `FactoryShieldWebAppFactory`, `JwtTestTokenFactory`, `UserFactory`, `IncidentFactory` from prior runs; also seeds a real Resolver `AppUser` (required by `Incident.ResolverId`'s FK constraint) for the double-Approve scenario.

**Verification:** not run by this agent (no `dotnet` CLI available). **User must confirm:** ATDD-APR03-001–005 show as **Skipped**, ATDD-APR03-006 **passes**, and all prior tests (22 from Framework Setup + 10 from the REP-05 ATDD run) remain green.

## Step 5: Validate & Complete

**Completion summary:**

- **Test file created:** 1 (`ConcurrentClaimAndDecisionAcceptanceTests.cs`) — 6 methods (5 red/skip, 1 already-passing regression check)
- **Production changes:** none — this batch only exposes bugs in existing code via tests, it doesn't touch production files (contrast with REP-05, which required 6 new/modified production files)
- **Checklist path:** `_bmad-output/test-artifacts/atdd-checklist-apr-03-concurrent-claim-lock.md` (this file)
- **The actual fix, once someone picks this up, is small and well-precedented:** add a try/catch in `ApproverController.Claim`/`Approve`/`Reject` mapping `InvalidOperationException → Conflict(...)`, mirroring `IncidentsController.Close`'s existing pattern exactly — plus have the handlers write a `TimelineEvent` on the losing/rejected path before re-throwing (event type: reuse `ApprovalClaimed`/`ApprovalRejected` with a distinguishing summary, or add a new `TimelineEventType` value — implementer's call, deliberately not dictated by these tests).
- **Key risk/assumption:** none of the proposed fix touches this ATDD run's scope — verification of the actual fix is left to whoever implements it and reruns these tests.
- **Next recommended workflow:** implement the small controller/handler fix described above, remove `[Skip]` from each test as you verify it, then re-run `*trace` to close out P0-006's gate status.

## Post-generation fix: test fixture bug found via ATDD-APR03-006

**Symptom (user-reported):** `Winning_claim_state_is_unaffected_by_a_losing_concurrent_attempt` (the one active, non-Skip test) failed with 500 instead of the expected 200 on the *first* (uncontested) claim call.

**Investigation (see full trace in conversation):** confirmed this was neither of the two catalogued production bugs, and not a race/ordering flaw — the test's two calls are fully sequential (`await` then `await`), so there was no ordering ambiguity for the test to get wrong. Root cause was a **test fixture bug**: `SeedClaimableIncidentAsync()` only persists an `AppUser` for the incident's submitter; every approver identity across all six tests was a bare `Guid.NewGuid()` used to mint a JWT, never persisted to the database. `TimelineEvent.ActorId` has a real FK constraint (`TimelineEventConfiguration`, `OnDelete(DeleteBehavior.Restrict)`), so `ClaimApprovalCommandHandler`'s `SaveChangesAsync` threw a Postgres FK violation on the timeline-event insert — uncaught by name in `ExceptionHandlingMiddleware`, falling to the generic 500 handler. Not intermittent — this reproduces on every run, for every test in the file, since it's data-shape, not timing.

**Fix applied:** added a `SeedApproverAsync(string usernameLabel)` helper (reusing `UserFactory`, same pattern as the existing `SeedResolverAsync`/`SeedClaimableIncidentAsync`), and replaced every `Guid.NewGuid()` approver actor id across all 6 tests (not just 006) with a properly seeded `AppUser`. Caught and fixed a second, related bug while doing this: several tests reused the same literal username label (`"winner"`, `"loser"`) across different test methods — since `AppUser.Username` has a unique index and these tests share one Postgres container with no rollback, that would have collided across test methods. Fixed by suffixing every seeded username with a unique fragment inside the helper.

**Also bundled (low-priority, user-approved):** renamed `Winning_claim_state_is_unaffected_by_a_losing_concurrent_attempt` → `Winning_claim_state_is_unaffected_by_a_subsequent_losing_claim_attempt`, with a comment clarifying it's a sequential state-integrity check, not a concurrency check — the real concurrency case is ATDD-APR03-003 (`Task.WhenAll`).

**Not yet verified by this agent** (no `dotnet` CLI available). User should re-run and confirm: the renamed test still passes, and ATDD-APR03-001/002/003/004/005 (still `[Skip]`ped) show no new fixture-related errors if activated later.
