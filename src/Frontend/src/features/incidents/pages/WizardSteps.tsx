import { useEffect, useState } from 'react';
import {
  Loader2,
  Camera,
  Upload,
  X,
  FileText,
  EyeOff,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Controller, useFormContext } from 'react-hook-form';
import {
  Badge,
  Button,
  Select,
  cn,
} from '@/components/ui';
import { useAssets, useFactories, useLines, useUserLookup } from '@/features/incidents/hooks/useFactories';
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_TONE,
  type IncidentCategory,
  type Severity,
} from '@/lib/enums';
import type { ReporterWizardFormValues } from './reporterWizard.schema';

/* --------------------------------------------------------------------------
 * Wizard step components for the 8-step Reporter wizard (REPORTER.md §4).
 *
 * Every step is a controlled child of the parent RHF form — it pulls
 * `register`, `control`, `formState`, and `watch` from the parent
 * `FormProvider`. This means:
 *   - No internal state for fields bound via `register` (single source of truth).
 *   - Validation messages and isValid/invalid flow back through RHF.
 *   - Step transitions and submit logic live in the parent wizard body,
 *     not inside each step component.
 * -------------------------------------------------------------------------- */

/* -------------------- helpers -------------------------------------------- */

const CATEGORY_OPTIONS: ReadonlyArray<{
  value: IncidentCategory;
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral';
}> = [
  { value: 0, tone: 'danger' }, // Safety
  { value: 1, tone: 'info' }, // Quality
  { value: 2, tone: 'warning' }, // Maintenance
  { value: 3, tone: 'success' }, // Environmental
  { value: 4, tone: 'warning' }, // Security
  { value: 5, tone: 'info' }, // Compliance
  { value: 6, tone: 'info' }, // Production
  { value: 99, tone: 'neutral' }, // Other
];

const INCIDENT_TYPE_OPTIONS = [
  { value: 'Near-miss', label: 'Near-miss' },
  { value: 'First-aid injury', label: 'First-aid injury' },
  { value: 'Recordable injury', label: 'Recordable injury' },
  { value: 'Property damage', label: 'Property damage' },
  { value: 'Quality defect', label: 'Quality defect' },
  { value: 'Environmental release', label: 'Environmental release' },
  { value: 'Security breach', label: 'Security breach' },
  { value: 'Audit finding', label: 'Audit finding' },
  { value: 'Other', label: 'Other' },
];

const SEVERITY_OPTIONS: ReadonlyArray<{
  value: Severity;
  tone: 'success' | 'info' | 'warning' | 'danger';
  headline: string;
  description: string;
}> = [
  { value: 0, tone: 'success', headline: 'Low', description: 'Minor — No injury, minimal impact' },
  { value: 1, tone: 'info', headline: 'Medium', description: 'Moderate — First aid required' },
  { value: 2, tone: 'warning', headline: 'High', description: 'Serious — Medical treatment needed' },
  { value: 3, tone: 'danger', headline: 'Critical', description: 'Life-threatening — Immediate action' },
];

const CONTACT_PREFERENCE_OPTIONS: Array<{
  value: 'call' | 'message' | 'email';
  label: string;
}> = [
  { value: 'call', label: 'Call' },
  { value: 'message', label: 'Message' },
  { value: 'email', label: 'Email' },
];

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
}

async function sha256Hex(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Safely extract a string message from RHF's FieldError union. */
function errMessage(v: unknown): string | undefined {
  if (typeof v === 'string') return v;
  if (v && typeof v === 'object' && 'message' in v) {
    const m = (v as { message?: unknown }).message;
    if (typeof m === 'string') return m;
  }
  return undefined;
}

/* -------------------- primitives ----------------------------------------- */

export function WizardFieldLabel({
  label,
  required,
  hint,
}: {
  label: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-baseline justify-between text-[12px] font-medium text-slate-700">
        <span>
          {label}
          {required ? <span className="ml-1 text-rose-600">*</span> : null}
        </span>
        {hint ? <span className="text-[11px] font-normal text-slate-400">{hint}</span> : null}
      </span>
    </label>
  );
}

function ErrorMessage({ message }: { message: unknown }) {
  const text = errMessage(message);
  if (!text) return null;
  return <span className="mt-1 block text-[11.5px] text-rose-600">{text}</span>;
}

/* -------------------- Step 1 — General Info ------------------------------ */

export function StepGeneralInfo() {
  const { register, control, formState } = useFormContext<ReporterWizardFormValues>();
  const errors = formState.errors;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <WizardFieldLabel label="Category" required />
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <Select
                value={field.value != null ? String(field.value) : ''}
                onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                options={[...CATEGORY_OPTIONS.map((o) => ({
                  value: String(o.value),
                  label: CATEGORY_LABELS[o.value] ?? 'Unknown',
                }))]}
                placeholder="Select Category"
                aria-label="Category"
              />
            )}
          />
          <ErrorMessage message={errors.category?.message} />
        </div>

        <div>
          <WizardFieldLabel label="Incident Type" required />
          <Controller
            control={control}
            name="typeLabel"
            render={({ field }) => (
              <Select
                value={field.value ?? ''}
                onChange={(e) => field.onChange(e.target.value)}
                options={INCIDENT_TYPE_OPTIONS}
                placeholder="Select Incident Type"
                aria-label="Incident type"
              />
            )}
          />
          <ErrorMessage message={errors.typeLabel?.message} />
        </div>
      </div>

      <div>
        <WizardFieldLabel label="Short Title" required hint="Brief, descriptive title of the incident" />
        <input
          type="text"
          placeholder="e.g. Needle injury on sewing machine"
          className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
          {...register('shortTitle')}
        />
        <ErrorMessage message={errors.shortTitle?.message} />
      </div>
    </div>
  );
}

/* -------------------- Step 2 — Reporter ----------------------------------- */

export function StepReporter() {
  const { register, formState, watch, control } = useFormContext<ReporterWizardFormValues>();
  const errors = formState.errors;
  const onBehalfOf = watch('onBehalfOf');
  const reportedOnBehalfOfId = watch('reportedOnBehalfOfId');
  const contactPreference = watch('contactPreference');

  // Live user directory — only fetched once the reporter opts to file on
  // behalf of someone. The lookup endpoint is anonymous, so it stays
  // snappy and never trips an auth check on the read-only path.
  const usersQuery = useUserLookup(Boolean(onBehalfOf));
  const userOptions = (usersQuery.data ?? []).map((u) => ({
    value: u.id,
    label: `${u.displayName} (@${u.username})`,
  }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <WizardFieldLabel label="Reporter name" required hint="Pre-filled from your session" />
          <input
            type="text"
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            {...register('reporterName')}
            readOnly
          />
          <ErrorMessage message={errors.reporterName?.message} />
        </div>

        <div>
          <WizardFieldLabel label="Reporter role" required hint="Pre-filled from your claims" />
          <input
            type="text"
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            {...register('reporterRole')}
            readOnly
          />
          <ErrorMessage message={errors.reporterRole?.message} />
        </div>
      </div>

      <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            {...register('onBehalfOf')}
          />
          <div>
            <p className="text-[13px] font-semibold text-slate-900">
              Report on behalf of someone else (REP-08)
            </p>
            <p className="mt-0.5 text-[12px] text-slate-600">
              Enable when filing on behalf of an authorized reporter. Their identity will be
              tagged on the submission.
            </p>
          </div>
        </label>
      </div>

      {onBehalfOf ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <WizardFieldLabel
              label="Person to report for"
              required
              hint={usersQuery.isPending ? 'Loading employees…' : undefined}
            />
            <Controller
              control={control}
              name="reportedOnBehalfOfId"
              render={({ field }) => (
                <Select
                  value={reportedOnBehalfOfId ?? ''}
                  onChange={(e) => field.onChange(e.target.value)}
                  options={userOptions}
                  placeholder={
                    usersQuery.isPending ? 'Loading employees…' : 'Select Employee'
                  }
                  disabled={usersQuery.isPending}
                  aria-label="On behalf of"
                  rightAdornment={
                    usersQuery.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null
                  }
                />
              )}
            />
            <ErrorMessage message={errors.reportedOnBehalfOfId?.message} />
          </div>
          <div>
            <WizardFieldLabel label="Contact preference" required />
            <Controller
              control={control}
              name="contactPreference"
              render={({ field }) => (
                <Select
                  value={contactPreference ?? ''}
                  onChange={(e) =>
                    field.onChange(e.target.value as 'call' | 'message' | 'email')
                  }
                  options={CONTACT_PREFERENCE_OPTIONS}
                  placeholder="Select contact preference"
                  aria-label="Contact preference"
                />
              )}
            />
            <ErrorMessage message={errors.contactPreference?.message} />
          </div>
        </div>
      ) : (
        <div>
          <WizardFieldLabel label="Contact preference" required />
          <Controller
            control={control}
            name="contactPreference"
            render={({ field }) => (
              <Select
                value={contactPreference ?? ''}
                onChange={(e) => field.onChange(e.target.value as 'call' | 'message' | 'email')}
                options={CONTACT_PREFERENCE_OPTIONS}
                placeholder="Select contact preference"
                aria-label="Contact preference"
              />
            )}
          />
          <ErrorMessage message={errors.contactPreference?.message} />
        </div>
      )}
    </div>
  );
}

/* -------------------- Step 3 — Details ------------------------------------ */

export function StepDetails() {
  const { register, formState, watch } = useFormContext<ReporterWizardFormValues>();
  const errors = formState.errors;
  const affectedEnabled = watch('affectedPersonEnabled');
  const observedAtLocal = watch('observedAtLocal');

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between">
          <WizardFieldLabel label="Description" required hint="Minimum 10 characters" />
        </div>
        <textarea
          rows={6}
          placeholder="Describe exactly what happened, when, and how. Include all relevant details about the sequence of events…"
          className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
          {...register('description')}
        />
        <ErrorMessage message={errors.description?.message} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <WizardFieldLabel label="When did you observe it?" required />
          <input
            type="datetime-local"
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            value={observedAtLocal ?? ''}
            {...register('observedAtLocal')}
          />
          <ErrorMessage message={errors.observedAtLocal?.message} />
        </div>
        <div>
          <WizardFieldLabel label="Immediate Impact" hint="Optional" />
          <input
            type="text"
            placeholder="What was the immediate impact? Was production stopped? Were people injured?"
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            {...register('immediateImpact')}
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          {...register('affectedPersonEnabled')}
        />
        <div>
          <p className="text-[13px] font-semibold text-slate-900">Add affected person reference</p>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Toggle this on to attach an affected person reference (REP-08).
          </p>
        </div>
      </label>

      {affectedEnabled ? (
        <div>
          <WizardFieldLabel label="Affected person reference" required />
          <input
            type="text"
            placeholder="Name or employee id of the affected person"
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            {...register('affectedPersonReference')}
          />
          <ErrorMessage message={errors.affectedPersonReference?.message} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------- Step 4 — Location ----------------------------------- */

export function StepLocation() {
  const { register, formState, watch, control, setValue } =
    useFormContext<ReporterWizardFormValues>();
  const errors = formState.errors;
  const factoriesQuery = useFactories();
  const factoryOptions = factoriesQuery.data ?? [];
  const factoriesLoading = factoriesQuery.isPending;

  const factoryId = watch('factoryId');
  const lineId = watch('lineId');

  // Cascading lookups — disabled until the parent selection is made.
  const linesQuery = useLines(factoryId);
  const assetsQuery = useAssets(lineId);
  const lineOptions = linesQuery.data ?? [];
  const assetOptions = assetsQuery.data ?? [];

  // When the factory changes, clear the dependent fields so the cascade
  // never carries a stale lineId/machineId from a previous factory.
  useEffect(() => {
    if (!factoryId) {
      setValue('lineId', '', { shouldDirty: true });
      setValue('machineId', '', { shouldDirty: true });
    }
  }, [factoryId, setValue]);

  useEffect(() => {
    if (!lineId) {
      setValue('machineId', '', { shouldDirty: true });
    }
  }, [lineId, setValue]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-3 py-2 text-[12.5px] text-slate-600">
        <Camera className="h-4 w-4 text-slate-500" />
        <span>
          Scan a machine QR with your camera to auto-fill these fields (REP-06).
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <WizardFieldLabel
            label="Factory"
            required
            hint={factoriesLoading ? 'Loading factories…' : 'Where this happened'}
          />
          <Controller
            control={control}
            name="factoryId"
            render={({ field }) => (
              <Select
                value={factoryId ?? ''}
                onChange={(e) => field.onChange(e.target.value)}
                options={[...factoryOptions.map((f) => ({ value: f.id, label: f.name }))]}
                placeholder={factoriesLoading ? 'Loading factories…' : 'Select Factory'}
                disabled={factoriesLoading}
                aria-label="Factory"
                rightAdornment={factoriesLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              />
            )}
          />
          <ErrorMessage message={errors.factoryId?.message} />
        </div>

        <div>
          <WizardFieldLabel
            label="Line / Section"
            hint={!factoryId ? 'Select a factory first' : 'Optional'}
          />
          <Controller
            control={control}
            name="lineId"
            render={({ field }) => (
              <Select
                value={lineId ?? ''}
                onChange={(e) => field.onChange(e.target.value)}
                options={[
                  { value: '', label: '— None —' },
                  ...lineOptions.map((l) => ({ value: l.id, label: l.name })),
                ]}
                placeholder={!factoryId ? 'Select a factory first' : linesQuery.isPending ? 'Loading lines…' : 'Select Line'}
                disabled={!factoryId || linesQuery.isPending}
                aria-label="Line / Section"
                rightAdornment={linesQuery.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              />
            )}
          />
          <ErrorMessage message={errors.lineId?.message} />
        </div>

        <div>
          <WizardFieldLabel
            label="Machine / Equipment"
            hint={!lineId ? 'Select a line first' : 'Optional'}
          />
          <Controller
            control={control}
            name="machineId"
            render={({ field }) => (
              <Select
                value={watch('machineId') ?? ''}
                onChange={(e) => field.onChange(e.target.value)}
                options={[
                  { value: '', label: '— None —' },
                  ...assetOptions.map((a) => ({ value: a.id, label: a.name })),
                ]}
                placeholder={!lineId ? 'Select a line first' : assetsQuery.isPending ? 'Loading machines…' : 'Select Machine'}
                disabled={!lineId || assetsQuery.isPending}
                aria-label="Machine / Equipment"
                rightAdornment={assetsQuery.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              />
            )}
          />
          <ErrorMessage message={errors.machineId?.message} />
        </div>

        <div>
          <WizardFieldLabel label="QR code id" hint="Auto-filled when scanning (REP-06)" />
          <input
            type="text"
            placeholder="e.g. QR-SWM-0042"
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            {...register('qrCodeId')}
          />
        </div>
      </div>

      <div>
        <WizardFieldLabel
          label="Free-text location note"
          hint="Use when no factory applies (e.g. parking lot, visitor corridor)"
        />
        <textarea
          rows={2}
          placeholder="Additional location details — e.g. 'Near the emergency exit on the east side of Line 7, 3rd machine from left'"
          className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
          {...register('locationText')}
        />
      </div>
    </div>
  );
}

/* -------------------- Step 5 — Severity ----------------------------------- */

export function StepSeverity() {
  const { register, formState, watch, control } = useFormContext<ReporterWizardFormValues>();
  const errors = formState.errors;
  const severity = watch('severity');

  return (
    <div className="space-y-5">
      <div>
        <WizardFieldLabel label="Severity Level" required />
        <Controller
          control={control}
          name="severity"
          render={({ field }) => (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SEVERITY_OPTIONS.map((opt) => {
                const active = severity === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => field.onChange(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors',
                      active
                        ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500'
                        : 'border-slate-200 bg-white hover:border-slate-300',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Badge tone={opt.tone}>{opt.headline}</Badge>
                    </div>
                    <span className="text-[12px] text-slate-600">{opt.description}</span>
                  </button>
                );
              })}
            </div>
          )}
        />
        <ErrorMessage message={errors.severity?.message} />
      </div>

      <div>
        <WizardFieldLabel label="Severity justification" hint="Optional context for the chosen level" />
        <textarea
          rows={3}
          placeholder="Why this severity? Add any extra context for the approver…"
          className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
          {...register('severityJustification')}
        />
      </div>

      <label
        className={cn(
          'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
          'border-slate-200 bg-white hover:border-slate-300',
        )}
      >
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          {...register('confidential')}
        />
        <div>
          <p className="flex items-center gap-2 text-[13px] font-semibold text-slate-900">
            <EyeOff className="h-3.5 w-3.5" /> Confidential report (REP-05)
          </p>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Hides your identity from standard users. Authorized access is logged for compliance
            (PRD §15.3).
          </p>
        </div>
      </label>
    </div>
  );
}

/* -------------------- Step 6 — Attachments -------------------------------- */

interface WizardEvidenceRow {
  rowId: string;
  fileName: string;
  sizeBytes: number;
  contentType?: string;
  sha256: string;
  visibility: 'Standard' | 'Confidential';
  /**
   * Live File reference captured when the user picks the file. Held on the
   * form so submission uploads real bytes. IndexedDB's structured clone
   * preserves File/Blob, so the offline draft path keeps the bytes too.
   */
  file?: File;
}

export function StepAttachments() {
  const { register, formState, watch, setValue, control } =
    useFormContext<ReporterWizardFormValues>();
  const errors = formState.errors;
  const evidence = (watch('evidence') ?? []) as WizardEvidenceRow[];
  const noEvidence = watch('noEvidence');

  const [computing, setComputing] = useState(false);

  async function onPickFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setComputing(true);
    try {
      const rows: WizardEvidenceRow[] = [];
      for (const f of Array.from(files)) {
        const sha = await sha256Hex(f);
        rows.push({
          rowId: crypto.randomUUID(),
          fileName: f.name,
          sizeBytes: f.size,
          contentType: f.type || undefined,
          sha256: sha,
          visibility: 'Standard',
          // Keep the live File reference on the form row so submission
          // uploads the real bytes. OfflineAwareForm persists the wizard
          // payload to IndexedDB via structured cloning, which preserves
          // File/Blob objects.
          file: f,
        });
      }
      setValue('evidence', [...evidence, ...rows], { shouldValidate: true });
      setValue('noEvidence', false, { shouldValidate: true });
    } finally {
      setComputing(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <WizardFieldLabel label="Attachments" hint="Optional. SHA-256 is computed client-side" />
        <label
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed bg-slate-50 px-4 py-8 text-sm text-slate-600 transition-colors',
            computing ? 'pointer-events-none opacity-70' : 'hover:bg-slate-100 border-slate-300',
          )}
        >
          {computing ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          ) : (
            <Upload className="h-5 w-5 text-slate-400" />
          )}
          <span className="font-medium text-slate-700">
            {computing ? 'Hashing files…' : 'Click to upload or drag and drop'}
          </span>
          <span className="text-[11.5px] text-slate-500">
            JPG, PNG up to 10 MiB each · MP4, MOV up to 100 MiB · PDF, DOC, XLS up to 25 MiB
          </span>
          <input
            type="file"
            multiple
            className="hidden"
            onChange={(e) => onPickFiles(e.target.files)}
            disabled={computing}
          />
        </label>
        <ErrorMessage message={errors.evidence?.message} />
      </div>

      {evidence.length > 0 ? (
        <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
          {evidence.map((row: WizardEvidenceRow, idx: number) => (
            <li key={row.rowId} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-slate-900">{row.fileName}</p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    {formatBytes(row.sizeBytes)} · sha256:{row.sha256.slice(0, 12)}…
                  </p>
                </div>
              </div>
              <Controller
                control={control}
                name={`evidence.${idx}.visibility` as const}
                render={({ field }) => (
                  <Select
                    value={field.value ?? 'Standard'}
                    onChange={(e) => field.onChange(e.target.value as 'Standard' | 'Confidential')}
                    options={[
                      { value: 'Standard', label: 'Standard' },
                      { value: 'Confidential', label: 'Confidential' },
                    ]}
                    aria-label="Visibility"
                  />
                )}
              />
              <button
                type="button"
                onClick={() => {
                  setValue(
                    'evidence',
                    evidence.filter((e: WizardEvidenceRow) => e.rowId !== row.rowId),
                    { shouldValidate: true },
                  );
                }}
                aria-label={`Remove ${row.fileName}`}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <label
        className={cn(
          'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
          noEvidence
            ? 'border-brand-500 bg-brand-50/60'
            : 'border-slate-200 bg-white hover:border-slate-300',
        )}
      >
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          {...register('noEvidence')}
          onChange={(e) => {
            if (e.target.checked) {
              setValue('evidence', [], { shouldValidate: true });
            }
          }}
        />
        <div>
          <p className="text-[13px] font-semibold text-slate-900">No evidence to attach</p>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Acknowledge that there is no photo, voice note, or document to upload. You can still
            attach files later from the report&apos;s Attachments tab.
          </p>
        </div>
      </label>
    </div>
  );
}

/* -------------------- Step 7 — AI Summary --------------------------------- */

export function StepAiSummary() {
  const { register, formState, watch, setValue } = useFormContext<ReporterWizardFormValues>();
  const errors = formState.errors;
  const aiSummary = watch('aiSummary') ?? '';
  const aiSummaryAccepted = watch('aiSummaryAccepted');
  const regenerationCount = watch('aiRegenerationCount') ?? 0;

  const [generating, setGenerating] = useState(false);
  const [editing, setEditing] = useState(false);

  function buildDraft() {
    const v = watch();
    const cat = CATEGORY_LABELS[v.category as IncidentCategory] ?? 'Incident';
    const sev = SEVERITY_LABELS[v.severity as Severity] ?? '';
    return [
      `${cat} incident (severity: ${sev}).`,
      v.shortTitle ? `Title: ${v.shortTitle}.` : '',
      v.description ? `Description: ${v.description.trim()}` : '',
      v.observedAtLocal ? `Observed at: ${v.observedAtLocal}.` : '',
      v.factoryId ? `Location: factory ${v.factoryId.slice(0, 8)}…` : '',
      v.evidence && v.evidence.length > 0
        ? `${v.evidence.length} evidence file(s) attached.`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  function onGenerate() {
    setGenerating(true);
    setTimeout(() => {
      setValue('aiSummary', buildDraft(), { shouldValidate: true });
      setValue('aiRegenerationCount', regenerationCount + 1, { shouldValidate: false });
      setGenerating(false);
      setEditing(false);
    }, 700);
  }

  function onAccept() {
    setValue('aiSummaryAccepted', true, { shouldValidate: true });
  }

  function onSkip() {
    setValue('aiSummary', aiSummary || '(AI summary skipped by reporter)', {
      shouldValidate: true,
    });
    setValue('aiSummaryAccepted', true, { shouldValidate: true });
  }

  const canRegenerate = regenerationCount < 3;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500 text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-violet-900">Incident summary helper</p>
            <p className="text-[12px] text-violet-700">Local pre-fill — review before accepting</p>
          </div>
        </div>
        <p className="mt-3 text-[12.5px] text-violet-900">
          Generate a draft summary from the data you have entered. You can edit it before
          accepting. A real GenAI service will replace this placeholder once it is enabled by
          your administrator.
        </p>
        <Button
          type="button"
          onClick={onGenerate}
          disabled={generating || !canRegenerate}
          isLoading={generating}
          className="mt-3 w-full bg-violet-600 text-white hover:bg-violet-700"
          leftIcon={<Sparkles className="h-4 w-4" />}
        >
          {aiSummary ? 'Regenerate draft' : 'Generate draft'}
        </Button>
        {!canRegenerate ? (
          <p className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-violet-700">
            <AlertCircle className="h-3 w-3" />
            Regeneration limit reached (3).
          </p>
        ) : null}
      </div>

      {aiSummary ? (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-slate-500">
              {editing ? 'Edit AI summary' : 'AI summary draft'}
            </p>
            <div className="flex items-center gap-2 text-[11.5px] text-slate-500">
              <span>Regenerated {regenerationCount}×</span>
            </div>
          </div>
          {editing ? (
            <textarea
              rows={6}
              className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              {...register('aiSummary')}
            />
          ) : (
            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">
              {aiSummary}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setEditing((v) => !v)}
            >
              {editing ? 'Stop editing' : 'Edit'}
            </Button>
            <Button
              type="button"
              onClick={onAccept}
              disabled={aiSummaryAccepted}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              {aiSummaryAccepted ? 'Accepted' : 'Accept'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onSkip}
              disabled={aiSummaryAccepted}
            >
              Skip
            </Button>
          </div>
        </div>
      ) : null}

      <ErrorMessage message={errors.aiSummary?.message ?? errors.aiSummaryAccepted?.message} />
    </div>
  );
}

/* -------------------- Step 8 — Review & Submit ---------------------------- */

export function StepReview() {
  const { register, formState, watch } = useFormContext<ReporterWizardFormValues>();
  const errors = formState.errors;
  const v = watch();
  const { data: factories = [] } = useFactories();

  const categoryLabel = CATEGORY_LABELS[v.category as IncidentCategory] ?? '—';
  const severityLabel = SEVERITY_LABELS[v.severity as Severity] ?? '—';
  const severityTone = SEVERITY_TONE[v.severity as Severity] ?? 'info';
  const confidential = Boolean(v.confidential);
  const factoryName =
    factories.find((f) => f.id === v.factoryId)?.name ?? v.factoryId ?? null;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Please review all information carefully before submitting. Once submitted, the incident
          will be logged and assigned for investigation.
        </span>
      </div>

      <ReviewSection title="General Information">
        <ReviewRow label="Incident Type" value={v.typeLabel ?? '—'} />
        <ReviewRow label="Category" value={categoryLabel} />
        <ReviewRow label="Factory" value={factoryName ? factoryName : '—'} />
        <ReviewRow label="Location" value={v.locationText ?? '—'} />
      </ReviewSection>

      <ReviewSection title="Reporter">
        <ReviewRow label="Reporter" value={v.reporterName ?? '—'} />
        <ReviewRow label="Role" value={v.reporterRole ?? '—'} />
        {v.onBehalfOf ? (
          <ReviewRow label="On behalf of" value={v.reportedOnBehalfOfLabel || v.reportedOnBehalfOfId || '—'} />
        ) : null}
      </ReviewSection>

      <ReviewSection title="Incident Details">
        <ReviewRow label="Title" value={v.shortTitle ?? '—'} />
        <ReviewRow
          label="Severity"
          value={
            <span className="inline-flex items-center gap-1">
              <Badge tone={severityTone}>{severityLabel}</Badge>
            </span>
          }
        />
        <ReviewRow label="Description" value={v.description ?? '—'} />
        <ReviewRow
          label="Immediate impact"
          value={v.immediateImpact && v.immediateImpact.trim().length > 0 ? v.immediateImpact : '—'}
        />
        <ReviewRow
          label="Confidential"
          value={
            confidential ? (
              <span className="inline-flex items-center gap-1 text-amber-700">
                <EyeOff className="h-3 w-3" /> Yes
              </span>
            ) : (
              'No'
            )
          }
        />
      </ReviewSection>

      <ReviewSection title="Attachments">
        <ReviewRow
          label="Files"
          value={
            v.evidence && v.evidence.length > 0
              ? `${v.evidence.length} file(s)`
              : v.noEvidence
                ? 'None (acknowledged)'
                : '—'
          }
        />
      </ReviewSection>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          {...register('acknowledged')}
        />
        <p className="text-[12.5px] text-slate-600">
          <strong className="text-slate-900">Acknowledge:</strong> I confirm the information
          above is accurate to the best of my knowledge. False reports may be tracked per
          factory policy.
        </p>
      </label>
      <ErrorMessage message={errors.acknowledged?.message} />
    </div>
  );
}

function ReviewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white">
      <p className="border-b border-slate-100 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {title}
      </p>
      <div className="divide-y divide-slate-100">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-3 py-1.5 text-[12.5px]">
      <span className="text-slate-500">{label}</span>
      <span className="max-w-[60%] text-right font-medium text-slate-900">{value}</span>
    </div>
  );
}