# Conventions

These are decisions already made in the Automation Planning phase. Don't re-derive them — extend them if a real gap shows up, but don't silently pick a different convention mid-project.

## Test ID and spec-file naming

BMAD's `test-levels-framework.md` Test ID Format, used as-is: `{EPIC}.{STORY}-{LEVEL}-{SEQ}`.

- `{LEVEL}` is `INT` (Integration) for API Automation Candidates — the overwhelming majority today — or `E2E` for UI Automation Candidates (none exist yet).
- Spec file: `{epic}.{story}-{level}-{seq}.spec.ts`, e.g. `1.2-INT-003.spec.ts`, living under `tests/api/epic-{n}-{slug}/` or `tests/e2e/epic-{n}-{slug}/`.
- Every `test()` title states the manual Test Case ID it automates verbatim, e.g. `test('TC-1.2-003: reveal with empty reason is rejected with 400, no audit row', ...)`. This is the literal join key back to `test-automation-classification.md` and the `Automated Test ID` column in `test-case-traceability-matrix.md` — when a spec ships, that column gets updated with this same ID, not a new one invented at implementation time.

## Tagging (priority + type)

Per `test-priorities-matrix.md`'s established convention — reused, not invented:

- Priority: `@p0`, `@p1`, `@p2`, `@p3` on every `test()`, carried over unchanged from the manual test case's own Priority field.
- Type: `@api` or `@ui` (once Phase 3 exists).
- `npm run test:p0` → `playwright test --grep @p0` (smoke tier, run first per `test-priorities-matrix.md`'s "Test Execution Order").
- `npm run test:p0p1` → `playwright test --grep "@p0|@p1"`.

## Fixtures and test data

Per `data-factories.md`: factory functions with overrides (`createIncidentInput(overrides)`), never static JSON fixtures or hardcoded IDs. Seed via API calls once Phase 2 wiring exists — never via UI interaction, even after Phase 3 starts (UI is for assertion, not setup, per the same fragment).

**Field names come from epics.md and the manual test cases only.** Every factory in `fixtures/factories/` cites where its field names were confirmed, and explicitly leaves anything not concretely stated (enum value sets, size limits, exact role-name strings) as a required override rather than a guessed default. If you need a field that isn't in a factory yet, check epics.md first — don't invent a plausible-sounding one.

## Confidence Gate (BMAD `confidence-gate.md`) — applies throughout this project, not just Figma work

Before proposing any selector, endpoint path, risk classification, fixture, or schema: state a Confidence score (1–10) with a Rationale citing a concrete source (a file path, epics.md line, or an actually-explored live app) and list Unknowns. Confidence < 5 means stop and ask, not generate a plausible guess. Every factory file in this directory already does this in its header comment — keep doing it for anything new. This is exactly why `locator-inventory-template.md` and `page-object-model-planning.md` are structure-only right now: no selector or screen has confidence ≥ 5 without having actually seen Figma or the running app.

## Locator strategy (for Phase 3, planned now per `selector-resilience.md`, applied later)

Prefer stable, purpose-built attributes (`data-testid="..."`) over CSS classes, text content, or DOM structure — text and structure change with copy edits and refactors, `data-testid` doesn't. This preference is recorded now so it's confirmed with design/dev *before* implementation (see `_bmad-output/test-artifacts/figma-utilization-playbook.md`'s locator-planning section) — Figma screens alone don't guarantee `data-testid` attributes exist in the shipped markup; that has to be requested and confirmed separately.

## What changes if a convention here turns out to be wrong

Update this file and note *why* — a wrong convention discovered during Phase 2 (e.g. the demo-login path assumption in `environment-setup.md`) is exactly the kind of Unknown the confidence gate is supposed to surface early, not something to quietly patch around in individual spec files.
