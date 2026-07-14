import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertCircle,
} from 'lucide-react';
import { Button, Card, CardBody, cn } from '@/components/ui';
import { useCreateIncident } from '@/features/incidents/hooks/useIncidents';
import { useAppStore } from '@/store';
import { WizardStepIndicator } from '@/features/incidents/components/WizardStepIndicator';
import { OfflineAwareForm } from '@/features/incidents/components/OfflineAwareForm';
import { incidentsApi } from '@/features/incidents/api/incidents.api';
import type { IncidentCategory, Severity } from '@/lib/enums';
import { getDraft } from '@/lib/idb';
import {
  reporterWizardSchema,
  STEP_VALIDATORS,
  type ReporterWizardFormValues,
} from './reporterWizard.schema';
import {
  StepGeneralInfo,
  StepReporter,
  StepDetails,
  StepLocation,
  StepSeverity,
  StepAttachments,
  StepAiSummary,
  StepReview,
} from './WizardSteps';

/* ====================================================================== *
 *  REPORTER WIZARD — PRD §8.1 / REPORTER.md §4
 *
 *  8-step incident submission wired to POST /api/v1/incidents.
 *  Every field is bound through `react-hook-form` with a `zodResolver`,
 *  so validation messages flow into the UI from the schema and
 *  forward-navigation is gated on the per-step validity derived from
 *  the live form state.
 * ====================================================================== */

const STEPS = [
  { id: 1, label: 'General Info' },
  { id: 2, label: 'Reporter' },
  { id: 3, label: 'Details' },
  { id: 4, label: 'Location' },
  { id: 5, label: 'Severity' },
  { id: 6, label: 'Attachments' },
  { id: 7, label: 'AI Summary' },
  { id: 8, label: 'Review' },
] as const;

function localNowIsoLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIsoUtc(local: string): string {
  if (!local) return new Date().toISOString();
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return d.toISOString();
}

function isUuid(value: string | undefined | null): value is string {
  if (!value || typeof value !== 'string') return false;
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(value.trim());
}

/** Form context bridge — exposes the wizard form to step components. */
export function ReporterWizardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pushToast = useAppStore((s) => s.ui.pushToast);
  const user = useAppStore((s) => s.auth.user);

  const [step, setStep] = useState<number>(1);
  const [reference, setReference] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Cryptographically random UUID per mount — used as the IndexedDB
  // draft key so reloads resume the same wizard instance. If the URL
  // carries `?resume=<id>` (link from /drafts) we adopt that ID instead
  // so the auto-save timer continues writing to the same row.
  const draftId = useMemo(() => {
    const fromUrl = searchParams.get('resume');
    if (fromUrl && fromUrl.trim().length > 0) return fromUrl.trim();
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }, [searchParams]);

  const createIncident = useCreateIncident();

  // ---- default values for the form ------------------------------------
  const defaultValues = useMemo<ReporterWizardFormValues>(
    () => ({
      // Step 1
      category: undefined as unknown as IncidentCategory,
      typeLabel: '',
      shortTitle: '',
      // Step 2
      reporterName: user?.displayName ?? user?.username ?? '',
      reporterRole: 'Line Operator',
      onBehalfOf: false,
      reportedOnBehalfOfId: '',
      reportedOnBehalfOfLabel: '',
      contactPreference: 'message',
      // Step 3
      description: '',
      observedAtLocal: localNowIsoLocal(),
      immediateImpact: '',
      affectedPersonEnabled: false,
      affectedPersonReference: '',
      // Step 4
      factoryId: '',
      departmentId: '',
      lineId: '',
      areaId: '',
      machineId: '',
      locationText: '',
      qrCodeId: '',
      // Step 5
      severity: undefined as unknown as Severity,
      severityJustification: '',
      confidential: false,
      // Step 6
      evidence: [],
      noEvidence: false,
      // Step 7
      aiSummary: '',
      aiSummaryAccepted: false,
      aiRegenerationCount: 0,
      // Step 8
      acknowledged: false,
    }),
    [user?.displayName, user?.username],
  );

  // ---- react-hook-form ------------------------------------------------
  const form = useForm<ReporterWizardFormValues>({
    resolver: zodResolver(reporterWizardSchema),
    mode: 'onChange',
    defaultValues,
  });

  // ---- When ?resume=... is present, hydrate the form from IDB --------
  // Runs once on mount; the URL param dictates the draft to re-hydrate.
  useEffect(() => {
    const fromUrl = searchParams.get('resume');
    if (!fromUrl) return;
    let cancelled = false;
    (async () => {
      try {
        const row = await getDraft(fromUrl);
        if (!row || cancelled) return;
        const p = (row.payload ?? {}) as Partial<ReporterWizardFormValues>;
        form.reset({
          ...form.getValues(),
          ...p,
        } as ReporterWizardFormValues);
        if (typeof row.step === 'number' && row.step >= 1 && row.step <= STEPS.length) {
          setStep(row.step);
        }
        if (searchParams.get('entry') === 'qr') {
          // Future QR prefill — land the user on the location step.
          setStep(4);
        }
        pushToast({
          tone: 'info',
          title: 'Draft restored',
          description: `Resuming Step ${row.step ?? 1} of ${row.totalSteps ?? 8}.`,
        });
      } catch {
        // IDB unavailable — start blank rather than fail the wizard.
      }
    })();
    return () => {
      cancelled = true;
    };
    // intentionally only on mount: we only want to read ?resume once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const values = form.watch();
  const currentStepValid = useMemo(() => {
    const validator = STEP_VALIDATORS[step - 1];
    return validator ? validator(values) : false;
  }, [step, values]);

  // observedAtLocal auto-defaulted in defaultValues (no useEffect needed).

  function next() {
    if (!currentStepValid) return;
    setStep((s) => Math.min(s + 1, STEPS.length));
  }
  function back() {
    setStep((s) => Math.max(s - 1, 1));
  }
  function jumpTo(target: number) {
    // Allow free back-navigation; forward jumps only land on already-valid steps.
    if (target <= step) {
      setStep(target);
      return;
    }
    for (let i = step; i < target; i++) {
      if (!STEP_VALIDATORS[i - 1]?.(values)) return;
    }
    setStep(target);
  }

  async function handleSubmit() {
    setSubmitError(null);
    const v = form.getValues();

    const idempotencyKey =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    // Validate every step before submitting (defense in depth).
    for (let i = 0; i < STEP_VALIDATORS.length; i++) {
      if (!STEP_VALIDATORS[i]?.(v)) {
        setStep(i + 1);
        setSubmitError(`Step ${i + 1} (${STEPS[i]?.label}) is incomplete.`);
        return;
      }
    }

    if (typeof v.category !== 'number' || typeof v.severity !== 'number') {
      setSubmitError('Category and severity are required.');
      return;
    }

    // Defensive guard: the backend `CreateIncidentRequest.FactoryId` is a
    // non-nullable Guid, so an empty string in the form would 400 the entire
    // payload. `stepFourValid` already requires either a factoryId OR a
    // free-text location, but we still guard here in case the user erased
    // the picker after step 4 was marked valid.
    if (!v.factoryId || typeof v.factoryId !== 'string' || v.factoryId.trim().length === 0) {
      setSubmitError('Please pick a factory on the Location step before submitting.');
      setStep(4);
      return;
    }
    const trimmedFactoryId = v.factoryId.trim();
    // Light-weight UUID sanity check — a non-UUID string would also fail
    // System.Text.Json binding for `Guid FactoryId` and surface as 400.
    if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(trimmedFactoryId)) {
      setSubmitError('Selected factory is invalid. Please re-select from the Location step.');
      setStep(4);
      return;
    }

    // Build the payload. IMPORTANT: All optional GUID fields are explicitly
    // set to `null` (not omitted) when empty so the wire shape matches the
    // OfflineDraftsPage sync path byte-for-byte. ASP.NET Core's JSON
    // deserializer treats an empty-string Guid? as a parse error → HTTP 400,
    // whereas `null` cleanly binds to a default `Guid?` value.
    //
    // String fields (`locationText`, `affectedPersonReference`) follow the
    // same pattern: explicit `null` when blank rather than conditional spread,
    // so the backend's validators (`MaximumLength`) do not trip on an empty
    // string and the response shape is identical regardless of entry path.
    const payload = {
      factoryId: trimmedFactoryId,
      category: v.category as IncidentCategory,
      severity: v.severity as Severity,
      observedAtUtc: toIsoUtc(v.observedAtLocal),
      description: v.description.trim(),
      isConfidential: Boolean(v.confidential),
      idempotencyKey,
      // Optional GUID fields — explicit null when not a valid UUID.
      departmentId: isUuid(v.departmentId) ? v.departmentId : null,
      lineId: isUuid(v.lineId) ? v.lineId : null,
      areaId: isUuid(v.areaId) ? v.areaId : null,
      machineId: isUuid(v.machineId) ? v.machineId : null,
      // qrCodeId is a Guid? on the wire — a free-text QR shortcode like
      // "QR-SWM-0042" would 400 the request. Pass through only when the value
      // is a syntactically valid UUID; otherwise leave null so the backend
      // does not attempt to bind a non-Guid string.
      qrCodeId:
        v.qrCodeId && v.qrCodeId.trim() && isUuid(v.qrCodeId.trim())
          ? v.qrCodeId.trim()
          : null,
      // Optional string fields — explicit null when blank.
      locationText: v.locationText && v.locationText.trim() ? v.locationText.trim() : null,
      affectedPersonReference:
        v.affectedPersonReference && v.affectedPersonReference.trim()
          ? v.affectedPersonReference.trim()
          : null,
    };

    let resultRef: string;
    try {
      const result = await createIncident.mutateAsync(payload);
      resultRef = result.reference;
      setReference(resultRef);
      // The wizard just synced its IDB-backed draft (if any) to the backend.
      // Clear both stores so /drafts reflects the new state on the next render.
      try {
        const { deleteDraft } = await import('@/lib/idb');
        await deleteDraft(draftId);
      } catch {
        // IDB unavailable — fall back to clearing the in-memory mirror only.
      }
      useAppStore.getState().offline.removeDraft(draftId);
    } catch (err) {
      const message =
        (err as { response?: { data?: { error?: string } }; message?: string })
          ?.response?.data?.error ||
        (err as { message?: string })?.message ||
        'Failed to submit incident. Please try again.';
      setSubmitError(message);
      return;
    }

    // Stream any queued evidence (mirrors REPORTER.md §5.6).
    if (Array.isArray(v.evidence) && v.evidence.length > 0) {
      let failed = 0;
      let missingBytes = 0;
      for (const row of v.evidence) {
        // Legacy drafts created before File/Blob persistence may contain
        // metadata but no bytes. Never manufacture an empty Blob — that
        // would create invalid evidence while appearing successful.
        if (!(row.file instanceof Blob) || row.file.size === 0) {
          failed++;
          missingBytes++;
          continue;
        }
        try {
          await incidentsApi.uploadEvidence(resultRef, {
            file: row.file,
            sha256: row.sha256,
            fileName: row.fileName,
            visibility: row.visibility === 'Confidential' ? 1 : 0,
            idempotencyKey: `${resultRef}:${row.sha256}`,
          });
        } catch {
          failed++;
        }
      }
      if (failed > 0) {
        pushToast({
          tone: 'warning',
          title: 'Some evidence could not be uploaded',
          description:
            missingBytes > 0
              ? `${missingBytes} legacy file(s) must be re-attached; ${failed - missingBytes} upload(s) failed. Open Attachments to retry.`
              : `${failed}/${v.evidence.length} file(s) failed. Retry from the Attachments tab.`,
        });
      }
    }
  }

  // ---- confirmation screen (REPORTER.md §8) ---------------------------
  if (reference) {
    return (
      <ConfirmationScreen
        reference={reference}
        onSubmitAnother={() => {
          form.reset(defaultValues);
          setReference(null);
          setSubmitError(null);
          setStep(1);
        }}
        onOpenReport={() => navigate(`/incidents/${reference}/overview`)}
      />
    );
  }

  return (
    <FormProvider {...form}>
      <OfflineAwareForm
        draftId={draftId}
        stepLabel={`Step ${step} of ${STEPS.length} · ${STEPS[step - 1]?.label}`}
        payload={values}
        preview={values.shortTitle || values.typeLabel || 'Untitled incident'}
        step={step}
        totalSteps={STEPS.length}
        onSubmit={handleSubmit}
        disabled={step !== STEPS.length || !currentStepValid}
      >
        <div className="space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Reporter · New Incident
              </p>
              <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-slate-900">
                Report an Incident
              </h1>
              <p className="mt-1 text-[13px] text-slate-500">
                Complete the eight steps below. Your report will be routed to the appropriate
                approver and tracked through resolution.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[12px] text-slate-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Auto-save enabled · resumes from <em className="ml-1 not-italic font-medium text-slate-700">Offline Drafts</em>
            </div>
          </header>

          <Card>
            <CardBody className="space-y-5">
              <WizardStepIndicator steps={STEPS} currentStep={step} onStepClick={jumpTo} />

              <p className="text-center text-[12.5px] font-medium text-slate-500">
                Step {step} of {STEPS.length}
              </p>

              <div>
                {step === 1 ? <StepGeneralInfo /> : null}
                {step === 2 ? <StepReporter /> : null}
                {step === 3 ? <StepDetails /> : null}
                {step === 4 ? <StepLocation /> : null}
                {step === 5 ? <StepSeverity /> : null}
                {step === 6 ? <StepAttachments /> : null}
                {step === 7 ? <StepAiSummary /> : null}
                {step === 8 ? <StepReview /> : null}
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <span className="font-semibold">Submit failed:</span> {submitError}
                  </span>
                </div>
              ) : null}
            </CardBody>

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
              <Button
                type="button"
                variant="ghost"
                onClick={back}
                disabled={step === 1}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Previous
              </Button>
              <span className="text-[11.5px] text-slate-500">
                Saves automatically · resume from Offline Drafts
              </span>
              {step < STEPS.length ? (
                <Button
                  type="button"
                  onClick={next}
                  disabled={!currentStepValid}
                  className={cn(!currentStepValid && 'opacity-50')}
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              ) : (
                <Button
                  type="submit"
                  onClick={() => {
                    /* submit handled by OfflineAwareForm */
                  }}
                  disabled={!currentStepValid || createIncident.isPending}
                  isLoading={createIncident.isPending}
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                  leftIcon={!createIncident.isPending ? <Send className="h-4 w-4" /> : undefined}
                >
                  Submit Incident
                </Button>
              )}
            </div>
          </Card>
        </div>
      </OfflineAwareForm>
    </FormProvider>
  );
}

/* ====================================================================== *
 *  Confirmation screen (REPORTER.md §8)
 * ====================================================================== */

function ConfirmationScreen({
  reference,
  onSubmitAnother,
  onOpenReport,
}: {
  reference: string;
  onSubmitAnother: () => void;
  onOpenReport: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center gap-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
        <Check className="h-7 w-7" />
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
          Incident submitted
        </p>
        <p className="mt-1 font-mono text-[28px] font-semibold tracking-tight text-slate-900">
          {reference}
        </p>
        <p className="mt-1 text-[13px] text-slate-500">
          Track progress from <em>My Reports</em>.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="secondary" onClick={onSubmitAnother}>
          Submit another
        </Button>
        <Button
          variant="primary"
          onClick={onOpenReport}
        >
          Open report
        </Button>
      </div>
    </div>
  );
}

export default ReporterWizardPage;