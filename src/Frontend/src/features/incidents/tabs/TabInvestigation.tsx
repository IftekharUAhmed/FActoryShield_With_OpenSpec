import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  FileSearch,
  Paperclip,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, Button, LoadingState, ErrorState, cn } from '@/components/ui';
import {
  useAssignmentDetail,
  useSaveInvestigation,
  useResolveIncident,
} from '@/features/resolver/hooks/useResolver';
import { IncidentStatus, SEVERITY_LABELS, Severity } from '@/lib/enums';
import { useAppStore } from '@/store';
import { AccessRestrictedState, isForbidden } from '@/features/incidents/components/AccessRestrictedState';

interface FormState {
  notes: string;
  findings: string;
  immediateAction: string;
  lessonsLearned: string;
  rootCause: string;
  riskLevel: Severity | '';
  checklistCompleted: boolean;
}

const EMPTY_FORM: FormState = {
  notes: '',
  findings: '',
  immediateAction: '',
  lessonsLearned: '',
  rootCause: '',
  riskLevel: '',
  checklistCompleted: false,
};

type Step = 'details' | 'findings' | 'evidence';

interface StepDef {
  key: Step;
  label: string;
  description: string;
  icon: typeof ClipboardList;
}

const STEPS: StepDef[] = [
  {
    key: 'details',
    label: 'Details',
    description: 'Risk level, scope, and immediate action.',
    icon: ClipboardList,
  },
  {
    key: 'findings',
    label: 'Findings',
    description: 'Observations, root cause, and lessons learned.',
    icon: FileSearch,
  },
  {
    key: 'evidence',
    label: 'Evidence',
    description: 'Attachments and audit trail.',
    icon: Paperclip,
  },
];

/**
 * PRD RES-03 — Investigation tab (3-step layout).
 *
 * The Figma resolver workflow splits the investigation workspace into
 * three ordered steps so the resolver can focus on one decision at a
 * time without losing context:
 *
 *   1. Details   — risk level, scope, immediate action, free-text notes
 *   2. Findings  — observations, identified root cause, lessons learned
 *   3. Evidence  — attachments + checklist completion (read-only summary
 *                  pointing users at the Attachments tab for binary files)
 *
 * All edits round-trip through `PUT /api/v1/resolver/assignments/{ref}/investigation`.
 * The save button is disabled until the user changes something to avoid
 * accidental empty writes (which would still emit timeline noise).
 */
export function TabInvestigation() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error } = useAssignmentDetail(ref);
  const save = useSaveInvestigation(ref ?? '');
  const resolve = useResolveIncident(ref ?? '');
  const pushToast = useAppStore((s) => s.ui.pushToast);
  const persona = useAppStore((s) => s.persona.active);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [step, setStep] = useState<Step>('details');
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!data?.investigation) {
      setForm(EMPTY_FORM);
      return;
    }
    const inv = data.investigation;
    setForm({
      notes: inv.notes ?? '',
      findings: inv.findings ?? '',
      immediateAction: inv.immediateAction ?? '',
      lessonsLearned: inv.lessonsLearned ?? '',
      rootCause: inv.rootCause ?? '',
      riskLevel: inv.riskLevel ?? '',
      checklistCompleted: inv.checklistCompleted,
    });
    setDirty(false);
  }, [data?.reference, data?.investigation]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const onSave = async () => {
    try {
      await save.mutateAsync({
        notes: form.notes || null,
        findings: form.findings || null,
        immediateAction: form.immediateAction || null,
        lessonsLearned: form.lessonsLearned || null,
        rootCause: form.rootCause || null,
        riskLevel: form.riskLevel === '' ? null : (form.riskLevel as Severity),
        checklistCompleted: form.checklistCompleted,
      });
      pushToast({ tone: 'success', title: 'Investigation saved' });
      setDirty(false);
      setSavedAt(Date.now());
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSavedAt(null), 4000);
    } catch (err) {
      pushToast({ tone: 'error', title: `Save failed: ${(err as Error).message}` });
    }
  };

  if (error) {
    if (isForbidden(error)) {
      return (
        <Card>
          <CardBody>
            <AccessRestrictedState tabLabel="Investigation" />
          </CardBody>
        </Card>
      );
    }
    return (
      <Card>
        <CardBody>
          <ErrorState message={(error as Error).message || 'Failed to load assignment detail.'} />
        </CardBody>
      </Card>
    );
  }

  const activeStepIndex = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="space-y-4">
      {/* ---------------- Stepper (Figma 3-step layout) ---------------- */}
      <Card>
        <CardBody className="px-4 py-4">
          <ol className="grid grid-cols-1 gap-2 md:grid-cols-3">
            {STEPS.map((s, idx) => {
              const Icon = s.icon;
              const isActive = s.key === step;
              const isComplete = idx < activeStepIndex;
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => setStep(s.key)}
                    className={cn(
                      'group flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                      isActive
                        ? 'border-orange-300 bg-orange-50'
                        : isComplete
                          ? 'border-emerald-200 bg-emerald-50/60'
                          : 'border-slate-200 bg-white hover:border-slate-300',
                    )}
                    aria-current={isActive ? 'step' : undefined}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold',
                        isActive
                          ? 'bg-orange-500 text-white'
                          : isComplete
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {isComplete ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-slate-900">
                        Step {idx + 1} · {s.label}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-slate-500">
                        {s.description}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </CardBody>
      </Card>

      {/* ---------------- Active step body ---------------- */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            {(() => {
              const Icon = STEPS[activeStepIndex]?.icon ?? ClipboardList;
              return <Icon className="h-4 w-4 text-slate-500" />;
            })()}
            <h2 className="text-[14px] font-semibold text-slate-900">
              {STEPS[activeStepIndex]?.label}
            </h2>
            <Badge tone="info">
              Step {activeStepIndex + 1} of {STEPS.length}
            </Badge>
          </div>
          <Badge tone="neutral">PUT /api/v1/resolver/assignments/{ref}/investigation</Badge>
        </CardHeader>
        <CardBody className="space-y-4">
          {isLoading ? (
            <LoadingState label="Loading investigation…" />
          ) : (
            <>
              {step === 'details' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Risk level">
                      <select
                        value={form.riskLevel === '' ? '' : String(form.riskLevel)}
                        onChange={(e) =>
                          update(
                            'riskLevel',
                            e.target.value === '' ? '' : (Number(e.target.value) as Severity),
                          )
                        }
                        className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                      >
                        <option value="">— select —</option>
                        {Object.entries(SEVERITY_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Investigation notes">
                      <Textarea
                        rows={4}
                        value={form.notes}
                        onChange={(v) => update('notes', v)}
                        placeholder="Scope, parties interviewed, lines walked, machines inspected…"
                      />
                    </Field>
                  </div>
                  <Field label="Immediate action taken">
                    <Textarea
                      rows={3}
                      value={form.immediateAction}
                      onChange={(v) => update('immediateAction', v)}
                      placeholder="Containment or stabilization steps already performed on the floor."
                    />
                  </Field>
                </div>
              ) : null}

              {step === 'findings' ? (
                <div className="space-y-4">
                  <Field label="Findings">
                    <Textarea
                      rows={5}
                      value={form.findings}
                      onChange={(v) => update('findings', v)}
                      placeholder="What did the investigation uncover? What sequence of events led to the incident?"
                    />
                  </Field>
                  <Field label="Identified root cause">
                    <input
                      type="text"
                      value={form.rootCause}
                      onChange={(e) => update('rootCause', e.target.value)}
                      className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                      placeholder="e.g. sensor misalignment on line 3"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Use the Root Cause Analysis tab to capture structured 5-Why / Fishbone / narrative analysis.
                    </p>
                  </Field>
                  <Field label="Lessons learned">
                    <Textarea
                      rows={3}
                      value={form.lessonsLearned}
                      onChange={(v) => update('lessonsLearned', v)}
                      placeholder="What should the rest of the plant learn from this?"
                    />
                  </Field>
                </div>
              ) : null}

              {step === 'evidence' ? (
                <div className="space-y-4">
                  <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-[12px] text-sky-900">
                    Binary attachments (photos, sensor exports, witness statements) are managed in the
                    <span className="mx-1 font-semibold">Attachments</span> tab. This step records the
                    investigation checklist and an audit pointer.
                  </div>
                  <Field label="Investigation checklist">
                    <label className="mt-1 flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                        checked={form.checklistCompleted}
                        onChange={(e) => update('checklistCompleted', e.target.checked)}
                      />
                      <span>
                        All investigation checklist items completed
                        <span className="ml-1 text-[11px] text-slate-500">
                          (interviews, site walk, machine logs, SOP review)
                        </span>
                      </span>
                    </label>
                  </Field>
                  <Field label="Audit trail">
                    <ul className="space-y-1.5 text-[12px] text-slate-600">
                      <li className="flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        Saved snapshot stored against <span className="font-mono">{ref}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Each save writes an InvestigationUpdated timeline event
                      </li>
                    </ul>
                  </Field>
                </div>
              ) : null}

              {/* ---------------- Footer save bar ---------------- */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(STEPS[Math.max(0, activeStepIndex - 1)]!.key)}
                    disabled={activeStepIndex === 0}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(STEPS[Math.min(STEPS.length - 1, activeStepIndex + 1)]!.key)}
                    disabled={activeStepIndex === STEPS.length - 1}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
                <span
                  className={
                    savedAt
                      ? 'inline-flex items-center gap-1 text-xs font-medium text-emerald-600'
                      : 'text-xs text-slate-500'
                  }
                  role={savedAt ? 'status' : undefined}
                  aria-live="polite"
                >
                  {savedAt ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Saved successfully
                    </>
                  ) : dirty ? (
                    'Unsaved changes'
                  ) : (
                    'All changes saved'
                  )}
                </span>
                <Button
                  leftIcon={<Save className="h-4 w-4" />}
                  onClick={onSave}
                  disabled={!dirty || save.isPending}
                  isLoading={save.isPending}
                >
                  Save investigation
                </Button>
              </div>

              {(persona === 'Resolver' || persona === 'Administrator') &&
              data?.status === IncidentStatus.InInvestigation ? (
                <div className="flex flex-col gap-2 rounded-md border border-emerald-100 bg-emerald-50/60 px-3 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-700" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-medium text-emerald-900">Ready to resolve?</p>
                        <p className="text-xs text-emerald-800">
                          This will mark {data.reference} as <b>Resolved</b> and write an
                          <code className="mx-1 rounded bg-emerald-100 px-1">INCIDENT_RESOLVED</code>
                          audit event.
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={
                        resolve.isPending ? undefined : <CheckCircle2 className="h-4 w-4" />
                      }
                      isLoading={resolve.isPending}
                      disabled={resolve.isPending}
                      onClick={async () => {
                        try {
                          await resolve.mutateAsync({ resolutionNote: null });
                        } catch {
                          // mutation.onError already pushed a toast;
                          // IncidentDetailLayout's status pill re-renders
                          // automatically once ['incident', ref] refetches.
                        }
                      }}
                    >
                      Resolve Incident
                    </Button>
                  </div>
                  {resolve.isError ? (
                    <ErrorState
                      message={
                        (resolve.error as Error)?.message
                          ? `Resolve rejected: ${(resolve.error as Error).message}`
                          : 'The server rejected the resolve request.'
                      }
                      className="rounded-md"
                    />
                  ) : null}
                  {resolve.isSuccess ? (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Incident resolved successfully.
                    </span>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Textarea({
  rows,
  value,
  onChange,
  placeholder,
}: {
  rows: number;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
    />
  );
}