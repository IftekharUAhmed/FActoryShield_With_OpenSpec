---
stepsCompleted: ['step-01-preflight-and-context', 'step-02-identify-targets']
lastStep: 'step-02-identify-targets'
lastSaved: '2026-07-15'
inputDocuments:
  - '_bmad-output/planning-artifacts/epics.md'
  - '_bmad-output/test-artifacts/test-cases-epic-1-identity-access-confidentiality.md'
  - '_bmad-output/test-artifacts/test-cases-epic-2-reporter-submission.md'
  - '_bmad-output/test-artifacts/test-cases-epic-3-approver-workflow.md'
  - '_bmad-output/test-artifacts/test-cases-epic-4-resolver-investigation-capa.md'
  - '_bmad-output/test-artifacts/test-cases-epic-5-sla-escalation.md'
  - '_bmad-output/test-artifacts/test-cases-epic-6-notification-delivery.md'
  - '_bmad-output/test-artifacts/test-cases-epic-7-evidence-storage.md'
  - '_bmad-output/test-artifacts/test-cases-epic-8-governance-dashboards.md'
  - '_bmad-output/test-artifacts/test-cases-epic-9-production-operations.md'
  - '_bmad-output/test-artifacts/test-case-traceability-matrix.md'
  - '.claude/skills/bmad-tea/resources/knowledge/test-levels-framework.md'
  - '.claude/skills/bmad-tea/resources/knowledge/test-priorities-matrix.md'
  - '.claude/skills/bmad-tea/resources/knowledge/confidence-gate.md'
  - '.claude/skills/bmad-tea/resources/knowledge/playwright-config.md'
  - '.claude/skills/bmad-tea/resources/knowledge/data-factories.md'
  - '_bmad/tea/config.yaml'
  - 'src/Backend/FactoryShield.Api/Properties/launchSettings.json'
  - 'src/Backend/FactoryShield.Api/appsettings.json'
  - 'src/Backend/tests/FactoryShield.Tests/FactoryShield.Tests.csproj'
---

# Automation Planning — Workflow Summary

**⚠️ Archival note, added 2026-07-15:** since this document was written, the project was restructured to a BMAD-planning-only layout — `src/Backend` and `src/Frontend` were removed from the active repo and are preserved on the `archive/original-project-structure` branch. Every finding below (local dev setup, stack detection, `docker-compose` gap analysis) describes that archived codebase, kept as a historical record per the restructure's own scope (references updated, not rewritten). Phase 2/3's trigger conditions are unchanged in substance, but "a reproducible backend/dev environment" now additionally requires restoring or rebuilding the application code itself before an environment question is even reachable.

🧪 **Skill followed:** `bmad-testarch-automate` (Test Automation Expansion) — Create mode, Steps 1–2 only (`step-01-preflight-and-context`, `step-02-identify-targets`). Step 3 (`step-03-generate-tests`) is explicitly **not** run in this pass — it orchestrates worker steps that write actual test code, which the two hard constraints for this phase (no deployed environment, no Figma access) forbid. This file is that workflow's own designated output (`{test_artifacts}/automation-summary.md` per its step frontmatter), continued with this project's own Section 5 mapping below.

---

## 1. Where we are / what's next

### Preflight & stack detection (Step 1)

- **Detected stack:** `backend`. No `package.json`, `playwright.config.*`, or any frontend manifest exists anywhere in this repo — confirmed by directory listing (`src/` contains only `Backend`, a .NET solution). This matches epics.md's own repeated note that every one of the 9 epics is "blocked pending Figma access — no UI stories in this epic; backend/API delivery only."
- **Framework verification:** a backend test project already exists — `src/Backend/tests/FactoryShield.Tests/FactoryShield.Tests.csproj` (xUnit, set up earlier this session via `bmad-testarch-framework`). Per Step 1's rule, this satisfies the halt-condition check for a `backend`-detected stack ("relevant test config exists... test project `*.csproj`") — **no halt required.**
- **Execution mode:** BMad-Integrated. Full manual test case set (229 cases across 9 files) plus a traceability matrix already exist as inputs — this is not a standalone/greenfield codebase-analysis run.

### Total scope

**229 manual test cases** across 9 epics (228 real + 1 blocked placeholder for Story 9.6), fully traced to epics.md's acceptance criteria via `test-case-traceability-matrix.md` (111 AC rows). See `test-automation-classification.md` for the full per-case breakdown produced in this pass.

### What's blocking full automation today

1. **No deployed environment or domain.** There is no shared dev/staging/production deployment anywhere. A **local dev setup does exist** (see below) but is not a substitute for a reproducible, shared environment automation can run against unattended.
2. **No Figma access.** No UI element names, screens, or locators can be sourced — and more fundamentally, **no frontend code or frontend user stories exist in epics.md at all yet.** Every one of the 229 existing test cases is backend/API-level by design (per epics.md's own scoping), so Figma's absence blocks zero *existing* test cases today — it blocks the *next* tranche of work: writing new UI-focused manual test cases once frontend stories exist, and tightening the wording of any future UI cases once real screens are visible.
3. **Local dev environment exists but is not "one command."** Checked the actual repo before assuming this was blocked, per instruction:
   - `src/Backend/FactoryShield.Api/Properties/launchSettings.json` defines two profiles: `http` → `http://localhost:5137`, `https` → `https://localhost:7238` (`dotnet run` starts the API locally).
   - `src/Backend/FactoryShield.Api/appsettings.json` has a **hardcoded** dev Postgres connection string (`Host=localhost;Port=5432;Database=factoryshield__dev;...`) and a hardcoded dev Redis endpoint (`localhost:6379`) — this is the exact Story 9.1 gap already flagged in the Epic 9 test cases (secrets committed to `appsettings.json`, not sourced from environment-specific secret management). It does mean, however, that a developer with Postgres and Redis running locally on those ports can `dotnet run` the API today.
   - **No `docker-compose.yml` exists anywhere in the repo** — there is no one-command way to stand up Postgres + Redis alongside the API. A developer must provision those manually today.
   - `FactoryShield.Tests.csproj` references `Testcontainers.PostgreSql` and `Microsoft.AspNetCore.Mvc.Testing` — meaning the **xUnit integration test suite already spins up a real, ephemeral Postgres via Testcontainers and an in-process API host automatically** (Docker daemon required, no manual DB provisioning). This is not the same thing as a Playwright suite hitting real HTTP endpoints over the network, but it confirms Docker-based ephemeral infrastructure is already a proven pattern in this codebase — extending it to a docker-compose file for local Playwright API runs is a small, well-precedented step (flagged as a Phase 2 prerequisite below, not done in this pass since it's infra work outside "planning artifacts only").

**Conclusion on the "is local dev really blocked" question:** API Automation Candidates are **not hard-blocked today** in the sense that a developer *could* point a Playwright API-only test at `http://localhost:5137` right now, given manually-provisioned local Postgres + Redis. They **are practically blocked** for reliable, repeatable team-wide use until either a `docker-compose.yml` exists (small effort, precedented by the test project's own Testcontainers usage) or a shared dev/CI environment is stood up. This distinction is the basis for Phase 2's trigger condition below.

### Phased plan

| Phase | Scope | Trigger to start | Status |
|---|---|---|---|
| **Phase 0** | Test Case Generation — 229 manual test cases + traceability matrix | N/A | ✅ Complete |
| **Phase 1** | Automation Planning — classification, framework scaffolding, backlog, playbooks (this pass) | N/A | ✅ Complete (this document + artifacts below) |
| **Phase 2** | API Automation Implementation — write real Playwright API tests for API Automation Candidates | A **reproducible** backend/dev environment exists — either (a) a `docker-compose.yml` (or equivalent) stands up Postgres + Redis + API in one command, or (b) a shared dev/CI-deployed backend exists. Independent of Figma entirely. | ⛔ Not started — recommend closing the docker-compose gap first (small, precedented effort) rather than depending on ad hoc local setup |
| **Phase 3** | UI Automation Implementation — write real Playwright UI tests, build Page Object Models | **Both** Figma access is granted (for locators/screens/states) **and** a deployed environment (or a locally-served built frontend) exists. Also gated on frontend stories/ACs existing in epics.md at all — none exist yet. | ⛔ Not started — currently has **zero backlog items**, since no UI test cases exist to automate |

---

## 5. BMAD methodology mapping

**Named workflow for this stage:** BMAD does not have a separate, distinctly-named "Automation Planning" workflow. What we're doing in this pass is the **first two steps of `bmad-testarch-automate`** (`step-01-preflight-and-context`, `step-02-identify-targets` — target identification, test-level selection, priority assignment, coverage plan), deliberately **stopped before `step-03-generate-tests`**, which delegates to code-generating worker steps. The planning/implementation split in this project is our own disciplined pause point inside `automate`'s own step sequence, not a BMAD-native separate phase — stated plainly rather than inventing a phase name BMAD doesn't define, consistent with the same "don't invent a parallel structure" instruction that applies to templates.

**Full chain of BMAD `tea` (Murat) skills relevant to this project, in the order they apply, with what each actually contributed:**

| Skill | Used when | What it produced/will produce in this project |
|---|---|---|
| `bmad-testarch-framework` | Session start | xUnit test framework scaffolding (`FactoryShield.Tests.csproj`) |
| `bmad-testarch-atdd` | Session start, twice | Red-phase ATDD scaffolds for APR-03 (`atdd-checklist-apr-03-concurrent-claim-lock.md`) and REP-05 (quarantined to `wip/rep-05-atdd-scaffold-unreviewed`, not merged) |
| *(this project's own extension)* Test Case Generation | This session, prior turns | 229 manual test cases (`test-cases-epic-*.md`) using the P0–P3 scheme, `test-design-qa.md`'s existing criteria text reused, not reinvented |
| `bmad-testarch-automate` | **This turn** | Steps 1–2: stack detection, target identification, test-level/priority classification, coverage plan (`automation-summary.md`, `test-automation-classification.md`) |
| `bmad-testarch-trace` | **This turn** (mechanically, not full interactive run) | Extended `test-case-traceability-matrix.md` with an `Automated Test ID` column — see Section 7 output. Config confirms this: `_bmad/tea/config.yaml` sets `trace_output: _bmad-output/test-artifacts/traceability`, and `test-priorities-matrix.md`'s own "Integration Points" section names `*trace` as the skill responsible for "coverage validation by priority." |
| `bmad-testarch-ci` | **Not run — future** | CI/CD pipeline wiring, once a pipeline target exists. Section 3 below describes only the *plan*, not a live pipeline, per instruction. |
| `bmad-testarch-nfr` / `bmad-testarch-test-review` | **Not run — future, out of this turn's scope** | Non-functional review and test-quality audit gates that sit downstream of automation implementation, not planning |

**Risk-based prioritization driving automation sequencing:** `test-priorities-matrix.md`'s own "Test Execution Order" section is explicit — *"1. Execute P0 tests first (fail fast on critical issues). 2. Execute P1 tests second..."* — and its "Coverage by Priority" table requires P0 to reach the highest automated-coverage bar (>80% integration coverage, all critical paths at E2E). This directly determines the Automation Backlog's phasing in Section 7: every P0 API Automation Candidate is scheduled first within Phase 2, forming the initial CI smoke tier (tag `@p0`), exactly mirroring the P0-first tiering already used consistently across all 9 epics' manual test case priority reasoning.

**Test Levels Framework mapping (`test-levels-framework.md`) — how "UI/API/Manual/Out-of-scope" maps onto BMAD's canonical unit/integration/E2E levels:** this project's Test Case Generation phase used a 4-way split (UI/API/Manual-only/Out-of-scope) suited to *manual* test case authoring. BMAD's own framework for *automated* test levels is unit/integration/E2E. The mapping used throughout this Automation Planning pass:
- **API Automation Candidate** → **Integration level** (per the framework's own table: "API contracts... ✅ Primary" at Integration, "Database operations... ✅ Primary" at Integration). Nearly all of this project's current 229 cases land here, since the backend already exposes its behavior through CQRS command/query handlers with clear API contracts.
- **UI Automation Candidate** → **E2E level** (per the framework's own table: "User journeys... ✅ Primary" at E2E). Zero cases in this category today, since no frontend exists.
- **Manual Only** → below the automation floor entirely — human judgment, load-testing/infra-sizing work (e.g. Story 9.5), or explicitly blocked stories (Story 9.6).
- **Out of Scope for Automation** → one-time environment/infra verification not worth encoding as a repeatable automated test (e.g. one-off schema/migration inspections).

**Test ID / spec-file naming convention** — reused directly from `test-levels-framework.md`, not invented: `{EPIC}.{STORY}-{LEVEL}-{SEQ}`, e.g. `1.3-INT-001`, `1.3-E2E-002`. This project's spec-file convention (Section 3, `automation/docs/conventions.md`) derives the file name from this exact pattern, joined back to the originating `TC-{epic}.{story}-{seq}` manual Test Case ID via the classification file and the extended traceability matrix — see Section 7.

**ATDD checklist pattern extension into automation acceptance criteria:** the ATDD checklists already produced this session for APR-03 and REP-05 follow a specific, now-established local pattern: `[Fact(Skip = "reason")]` red-phase scaffolds, with clearly-bannered production stub types where referenced code doesn't yet exist, removed one at a time as implementation lands. **Phase 2/3 automation implementation should follow the identical discipline**, not write automation only as after-the-fact regression coverage: each P0 API Automation Candidate becomes a `test.skip()` (Playwright) or `[Fact(Skip=...)]`-equivalent red-phase scaffold *alongside* backend work on that story, referencing its Test Case ID and AC in a comment, then flipped to executable once the corresponding handler exists — the same red→green discipline already proven twice in this project, not a new invented process.

---

## Summary

Steps 1–2 of `bmad-testarch-automate` are complete for this project: stack detected as `backend`, BMad-Integrated mode confirmed, 229 test cases loaded as input, and the coverage-plan groundwork (test levels + priorities + BMAD chain mapping) is captured above. Full per-case classification is in `test-automation-classification.md`. Step 3 (test generation) is deliberately not started — see Phase 2/3 trigger conditions above.
