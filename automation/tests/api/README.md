# API Automation Specs (Phase 2)

**Status: empty by design.** No `.spec.ts` files exist here yet — this phase (Automation Planning) is explicitly planning-and-classification only. This folder exists so the structure, naming convention, and CI tagging plan are settled before Phase 2 implementation starts, per `_bmad-output/test-artifacts/automation-summary.md`'s Phase 2 trigger condition (a reproducible backend/dev environment).

## Structure (once populated)

One subfolder per epic, mirroring `_bmad-output/test-artifacts/test-cases-epic-*.md`:

```
tests/api/
  epic-1-identity-access-confidentiality/
  epic-2-reporter-submission/
  epic-3-approver-workflow/
  epic-4-resolver-investigation-capa/
  epic-5-sla-escalation/
  epic-6-notification-delivery/
  epic-7-evidence-storage/
  epic-8-governance-dashboards/
  epic-9-production-operations/
```

## Naming convention

BMAD's `test-levels-framework.md` Test ID Format: `{EPIC}.{STORY}-{LEVEL}-{SEQ}` (e.g. `1.3-INT-001`). This project's spec-file convention derives directly from it:

`{epic}.{story}-{level}-{seq}.spec.ts`, e.g. `1.2-INT-003.spec.ts`

- `{level}` is `INT` for nearly everything in this project today (API Automation Candidate → Integration level per `test-levels-framework.md`'s own decision table), or `E2E` once Phase 3 UI specs exist.
- The file's `test.describe()` block and each `test()` title must state the manual Test Case ID it automates, e.g. `test('TC-1.2-003: reveal with empty reason is rejected with 400, no audit row', ...)`. This is the join key back to `test-automation-classification.md` and `test-case-traceability-matrix.md`'s `Automated Test ID` column.
- Priority and type tags go on every `test()`: `@p0`/`@p1`/`@p2`/`@p3` and `@api` (or `@ui` once Phase 3 exists) per `test-priorities-matrix.md`'s tagging convention, enabling `npm run test:p0` etc.

## Example mapping (illustrative only — not a real file)

`TC-1.2-003` (Story 1.2, "Reveal attempt with an empty-string reason is rejected with 400") → `tests/api/epic-1-identity-access-confidentiality/1.2-INT-003.spec.ts`

Do not create this file until Phase 2 starts.
