// Data factory for Evidence declared metadata. Epics.md Epic 7's own boundary clarification is
// load-bearing here: since no IFormFile/multipart handling existed before Epic 7, Stories 2.3/4.5
// validate DECLARED metadata (filename, declared MIME type, declared size in the request body) —
// not received bytes. This factory shapes that declared-metadata request, not a real file upload.
//
// Confidence gate: Confidence 7 — Rationale: field framing taken directly from epics.md's Epic 7
// "Boundary clarification vs. already-approved Stories 2.3/4.5" note.
// Unknowns: the allow-listed supported MIME types and the exact size limit are never stated as
// concrete values anywhere in epics.md or the manual test cases (always "representative valid
// supported type" / "size within limit") — left as required overrides, not guessed.

import { faker } from '@faker-js/faker';

export type EvidenceMetadataInput = {
  incidentReference: string;
  fileName: string;
  declaredMimeType: string;
  declaredSizeBytes: number;
};

export const createEvidenceMetadataInput = (
  overrides: Partial<EvidenceMetadataInput> = {},
): EvidenceMetadataInput => ({
  incidentReference: overrides.incidentReference ?? faker.string.alphanumeric(10),
  fileName: overrides.fileName ?? `${faker.system.commonFileName('jpg')}`,
  declaredMimeType: overrides.declaredMimeType ?? 'REQUIRED_OVERRIDE', // no invented allow-list
  declaredSizeBytes: overrides.declaredSizeBytes ?? 1024,
  ...overrides,
});
