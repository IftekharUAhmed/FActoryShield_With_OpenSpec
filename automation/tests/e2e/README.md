# UI Automation Specs (Phase 3)

**Status: empty, and will stay empty for a while.** Zero UI Automation Candidates exist in `test-automation-classification.md` today — every one of the 229 current manual test cases is backend/API-level, because every one of epics.md's 9 epics is explicitly scoped as "blocked pending Figma access — no UI stories in this epic."

This folder is a structural placeholder only, so the convention is settled ahead of time (see naming rule below), not because work is imminent.

## What has to happen before this folder gets its first real file

1. Frontend user stories get added to epics.md (none exist yet — a prerequisite this repo doesn't control from the automation side).
2. Figma access is granted and the playbook in `_bmad-output/test-artifacts/figma-utilization-playbook.md` is executed, producing real UI-concrete manual test cases and a locator inventory.
3. A deployed environment (or a locally-served built frontend) exists to point Playwright's browser context at.

All three, not any one. See `_bmad-output/test-artifacts/automation-summary.md`'s Phase 3 trigger condition.

## Naming convention (for when it applies)

Same pattern as `tests/api/README.md`, with `{level}` = `E2E`: `{epic}.{story}-E2E-{seq}.spec.ts`, joined back to a manual Test Case ID inside the test title, e.g. `test('TC-2.2-001: guest submission succeeds with FK-safe identity', ...)`.
