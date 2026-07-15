// Data factory for CorrectiveAction (CAPA). Field names taken verbatim from epics.md Story 4.4:
// Status (CapaStatus enum, values Open/InProgress/Completed/Verified appear by name in the
// manual test cases TC-4.4-001/002/003), VerifiedById, VerifiedAtUtc.
//
// Confidence gate: Confidence 8 — Rationale: epics.md Story 4.4 names
// `CorrectiveAction.UpdateProgress`/`Verify()` and `IsLocked => Status == CapaStatus.Verified`
// directly, and TC-4.4-003's Expected Result names VerifiedById/VerifiedAtUtc explicitly.
// Unknowns: the CAPA creation endpoint's full request shape beyond status is not detailed in
// epics.md (only "POST assignments/{reference}/corrective-actions" is named) — left minimal.

import { faker } from '@faker-js/faker';

export type CorrectiveActionInput = {
  incidentReference: string;
  status: 'Open' | 'InProgress' | 'Completed' | 'Verified';
  completionPercentage?: number;
  verifiedById?: string;
  verifiedAtUtc?: string;
};

export const createCorrectiveActionInput = (
  overrides: Partial<CorrectiveActionInput> = {},
): CorrectiveActionInput => ({
  incidentReference: overrides.incidentReference ?? faker.string.alphanumeric(10),
  status: overrides.status ?? 'Open',
  completionPercentage: overrides.completionPercentage,
  ...overrides,
});
