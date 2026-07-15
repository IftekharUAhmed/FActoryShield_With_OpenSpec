# Locator Inventory — Template

**Status: structure only. Zero rows populated.** Per BMAD's Confidence Gate (`confidence-gate.md`): "Selectors and page objects... must have explored the live application via `playwright-cli` or read existing page object patterns. Confidence < 5 if neither." No live application and no Figma file have been explored, so Confidence is 0 for every possible entry — populating this table today would mean fabricating selectors, which the two hard constraints for this phase explicitly forbid.

This file exists so that, once Figma access is granted and the playbook in `figma-utilization-playbook.md` runs, populating it is a matter of filling in a pre-agreed structure — not inventing one under time pressure.

## Column definitions

| Column | Meaning |
|---|---|
| Page Object | Which provisional Page Object (see `page-object-model-planning.md`) this element belongs to |
| Element Description | Plain-language description of the element (e.g. "Reveal Identity button") |
| Locator Strategy | `data-testid` (preferred, per `automation/docs/conventions.md`) or a documented fallback strategy, never guessed CSS/text |
| Locator Value | The actual `data-testid` value (or fallback selector) — **populate only after confirming it exists in the implemented UI**, not just the Figma design (see playbook Section 3 — Figma alone doesn't guarantee the attribute ships) |
| Confirmed Via | `playwright-cli` exploration of a real running instance, or a read of an existing page-object/component file — cite which, per the Confidence Gate's evidence requirement |
| Test Case IDs | Which manual Test Case ID(s) from `test-cases-epic-*.md` this locator supports (join key, same discipline as `test-automation-classification.md`) |
| Confidence | 1–10, per `confidence-gate.md`. Anything below 5 does not get committed — resolve the Unknown first |
| Notes | Any caveat, e.g. "confirmed in Figma only, not yet in shipped markup — do not implement against this until dev confirms" |

## Template (empty)

| Page Object | Element Description | Locator Strategy | Locator Value | Confirmed Via | Test Case IDs | Confidence | Notes |
|---|---|---|---|---|---|---|---|
| *(TBD)* | *(TBD)* | *(TBD)* | *(TBD)* | *(TBD)* | *(TBD)* | *(TBD)* | *(TBD)* |

## Anti-pattern reminder (from `confidence-gate.md`, applied to this file specifically)

❌ Do not write a plausible-looking row like `IncidentDetailPage | Reveal Identity button | data-testid | reveal-identity-btn | (assumed) | TC-1.2-001 | 8 | —` before Figma/implementation access exists. That row has a vanity Confidence score with no real Rationale — exactly the anti-pattern the gate exists to catch. If a row appears in this file before Figma access is granted, treat it as a bug in this document, not a shortcut worth keeping.
