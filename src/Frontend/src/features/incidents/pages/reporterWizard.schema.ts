import { z } from 'zod';

/* --------------------------------------------------------------------------
 * Zod schema for the 8-step Reporter wizard.
 *
 * The schema mirrors REPORTER.md §4 (Form Data Contract) and the wire shape
 * of `CreateIncidentRequest`. Every field is bound via `react-hook-form` and
 * validated on every change.
 *
 * Per-step "required" transition rules from REPORTER.md §4 are
 * implemented as exported pure functions (`stepOneValid`...`stepEightValid`)
 * so the wizard body can gate forward navigation without scattering ad-hoc
 * checks.
 * -------------------------------------------------------------------------- */

export const incidentTypeSchema = z.object({
  category: z.number(),
  typeLabel: z.string().min(1, 'Select an incident type'),
  shortTitle: z
    .string()
    .min(3, 'Title must be at least 3 characters')
    .max(120, 'Title cannot exceed 120 characters'),
});

export const reporterSchema = z.object({
  reporterName: z.string().min(1, 'Reporter name is required'),
  reporterRole: z.string().min(1, 'Reporter role is required'),
  onBehalfOf: z.boolean(),
  reportedOnBehalfOfId: z.string().optional().or(z.literal('')),
  reportedOnBehalfOfLabel: z.string().optional().or(z.literal('')),
  contactPreference: z.enum(['call', 'message', 'email']),
});

export const detailsSchema = z.object({
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description cannot exceed 2000 characters'),
  observedAtLocal: z
    .string()
    .min(1, 'Observed time is required')
    .refine((v) => {
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return false;
      return d.getTime() <= Date.now() + 60_000;
    }, 'Observed time cannot be in the future'),
  immediateImpact: z.string().max(500).optional().or(z.literal('')),
  affectedPersonEnabled: z.boolean(),
  affectedPersonReference: z.string().optional().or(z.literal('')),
});

export const locationBaseSchema = z.object({
  factoryId: z.string().min(1, 'Pick a factory or enter a free-text location'),
  departmentId: z.string().optional().or(z.literal('')),
  lineId: z.string().optional().or(z.literal('')),
  areaId: z.string().optional().or(z.literal('')),
  machineId: z.string().optional().or(z.literal('')),
  locationText: z.string().optional().or(z.literal('')),
  qrCodeId: z.string().optional().or(z.literal('')),
});

export const locationSchema = locationBaseSchema.refine(
  (v) =>
    (v.factoryId && v.factoryId.length > 0) ||
    (v.locationText && v.locationText.trim().length > 0),
  {
    message: 'Factory or free-text location is required',
    path: ['factoryId'],
  },
);

export const severitySchema = z.object({
  severity: z.number(),
  severityJustification: z.string().max(500).optional().or(z.literal('')),
  confidential: z.boolean(),
});

export const attachmentsSchema = z.object({
  evidence: z.array(
    z.object({
      rowId: z.string(),
      fileName: z.string(),
      sizeBytes: z.number(),
      contentType: z.string().optional(),
      sha256: z.string().length(64, 'SHA-256 must be 64 hex characters'),
      visibility: z.enum(['Standard', 'Confidential']),
      // File implements the structured-clone algorithm, so IndexedDB can
      // persist it as part of the draft payload. Optional keeps legacy
      // metadata-only drafts readable; submission will surface a clear
      // re-attach error instead of uploading an empty blob.
      file: z.custom<File>((value) => value instanceof File).optional(),
    }),
  ),
  noEvidence: z.boolean(),
});

export const aiSummarySchema = z.object({
  aiSummary: z.string().min(1, 'AI summary is required'),
  aiSummaryAccepted: z.boolean().refine((v) => v === true, {
    message: 'Accept or skip the AI summary to continue',
  }),
  aiRegenerationCount: z.number().min(0).max(3),
});

export const reviewSchema = z.object({
  acknowledged: z.boolean().refine((v) => v === true, {
    message: 'You must acknowledge before submitting',
  }),
});

/* ----------------------- composed full-form schema ----------------------- */

export const reporterWizardSchema = incidentTypeSchema
  .merge(reporterSchema)
  .merge(detailsSchema)
  .merge(locationBaseSchema)
  .merge(severitySchema)
  .merge(attachmentsSchema)
  .merge(aiSummarySchema)
  .merge(reviewSchema);

export type ReporterWizardFormValues = z.infer<typeof reporterWizardSchema>;

/* -------------------------------------------------------------------------- *
 *  Per-step validation helpers.
 *
 *  Each step transitions forward only when its respective validation passes.
 *  We resolve validation step-by-step against the live RHF `formState` so the
 *  "Next" button becomes enabled exactly when the step's required fields are
 *  valid.
 * -------------------------------------------------------------------------- */

export function stepOneValid(v: Partial<ReporterWizardFormValues>): boolean {
  return (
    typeof v.category === 'number' &&
    typeof v.typeLabel === 'string' &&
    v.typeLabel.length > 0 &&
    typeof v.shortTitle === 'string' &&
    v.shortTitle.length >= 3 &&
    v.shortTitle.length <= 120
  );
}

export function stepTwoValid(v: Partial<ReporterWizardFormValues>): boolean {
  if (typeof v.reporterName !== 'string' || v.reporterName.length === 0) return false;
  if (typeof v.reporterRole !== 'string' || v.reporterRole.length === 0) return false;
  if (v.onBehalfOf) {
    if (
      !v.reportedOnBehalfOfId ||
      typeof v.reportedOnBehalfOfId !== 'string' ||
      v.reportedOnBehalfOfId.length === 0
    ) {
      return false;
    }
  }
  if (!v.contactPreference) return false;
  return true;
}

export function stepThreeValid(v: Partial<ReporterWizardFormValues>): boolean {
  if (typeof v.description !== 'string' || v.description.trim().length < 10) return false;
  if (typeof v.observedAtLocal !== 'string' || v.observedAtLocal.length === 0) return false;
  const d = new Date(v.observedAtLocal);
  if (Number.isNaN(d.getTime())) return false;
  if (d.getTime() > Date.now() + 60_000) return false;
  if (v.affectedPersonEnabled) {
    if (
      !v.affectedPersonReference ||
      typeof v.affectedPersonReference !== 'string' ||
      v.affectedPersonReference.trim().length === 0
    ) {
      return false;
    }
  }
  return true;
}

export function stepFourValid(v: Partial<ReporterWizardFormValues>): boolean {
  const factoryOk = typeof v.factoryId === 'string' && v.factoryId.length > 0;
  const textOk = typeof v.locationText === 'string' && v.locationText.trim().length > 0;
  return factoryOk || textOk;
}

export function stepFiveValid(v: Partial<ReporterWizardFormValues>): boolean {
  return typeof v.severity === 'number';
}

export function stepSixValid(v: Partial<ReporterWizardFormValues>): boolean {
  if (v.noEvidence === true) return true;
  if (Array.isArray(v.evidence) && v.evidence.length > 0) return true;
  return false;
}

export function stepSevenValid(v: Partial<ReporterWizardFormValues>): boolean {
  return Boolean(v.aiSummaryAccepted) && typeof v.aiSummary === 'string' && v.aiSummary.length > 0;
}

export function stepEightValid(v: Partial<ReporterWizardFormValues>): boolean {
  return v.acknowledged === true;
}

export const STEP_VALIDATORS: Array<(v: Partial<ReporterWizardFormValues>) => boolean> = [
  stepOneValid,
  stepTwoValid,
  stepThreeValid,
  stepFourValid,
  stepFiveValid,
  stepSixValid,
  stepSevenValid,
  stepEightValid,
];
