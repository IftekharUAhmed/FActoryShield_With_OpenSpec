// Data factory for Incident. Field names are taken verbatim from epics.md / the manual test
// cases (FactoryId, Category, Severity, Description, ObservedAtUtc, SubmitterId,
// AffectedPersonReference) — nothing invented here. Pattern per BMAD tea knowledge fragment
// `data-factories.md`: factory-with-overrides, no hardcoded IDs, API-seeded not UI-seeded.
//
// PLANNING-PHASE NOTE: this factory shapes request payloads only. It does not call any API —
// that wiring belongs to Phase 2 implementation, once a target environment exists. Confidence
// gate (per `confidence-gate.md`): Confidence 8 — Rationale: field names cross-checked against
// TC-2.1-001's Test Data and epics.md Story 2.1's AC text (FactoryId/Category/Severity/
// Description/ObservedAtUtc all NotEmpty/IsInEnum per CreateIncidentCommandValidator).
// Unknowns: exact enum value sets for Category/Severity are not enumerated anywhere in epics.md
// or the manual test cases (they consistently say "representative valid value") — left as
// caller-supplied overrides, not guessed here.

import { faker } from '@faker-js/faker';

export type IncidentInput = {
  factoryId: string;
  category: string;
  severity: string;
  description: string;
  observedAtUtc: string;
  submitterId?: string;
  affectedPersonReference?: string;
  idempotencyKey?: string;
  qrCodeId?: string;
  departmentId?: string;
  lineId?: string;
  areaId?: string;
  machineId?: string;
};

export const createIncidentInput = (overrides: Partial<IncidentInput> = {}): IncidentInput => ({
  factoryId: overrides.factoryId ?? faker.string.uuid(),
  category: overrides.category ?? 'REQUIRED_OVERRIDE', // no invented enum value — caller must supply
  severity: overrides.severity ?? 'REQUIRED_OVERRIDE', // same
  description: overrides.description ?? faker.lorem.sentence(),
  observedAtUtc: overrides.observedAtUtc ?? new Date().toISOString(),
  ...overrides,
});
