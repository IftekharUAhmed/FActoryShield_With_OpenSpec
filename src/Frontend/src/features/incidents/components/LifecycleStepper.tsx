import { Check, Circle, AlertOctagon, X as XIcon } from 'lucide-react';
import { cn } from '@/components/ui';
import { IncidentStatus, INCIDENT_STATUS_LABELS } from '@/lib/enums';

/**
 * "Pathao-style" delivery-app visual tracker for the Incident lifecycle.
 *
 * Aligned with PRD §9.1 — Incident Status Lifecycle:
 *   [Submitted] → [Claimed / Approved] → [Assigned] → [In Investigation]
 *      → [Resolved] → [Closed]
 *
 * Branches (Rejected / Escalated / Reopened) are surfaced as off-track
 * annotations on the active step without breaking the linear tracker so
 * Reporters can always see their report's journey end-to-end.
 *
 * Step state is derived purely from the server-emitted `incident.status`
 * integer; no client-side mock data is used. Layout works on mobile/tablet
 * (horizontal) and desktop (full width).
 */

interface StepDef {
  /** Short user-facing label rendered inside the step bubble. */
  label: string;
  /** Canonical IncidentStatus enum value that "completes" this step. */
  /** Optional description shown beneath the label on desktop. */
  description: string;
  /** Server-side IncidentStatus values that, if current, mark this step as the active one. */
  activeOn: number[];
}

const STEPS: StepDef[] = [
  {
    label: 'Submitted',
    description: 'Reporter created the incident',
    activeOn: [IncidentStatus.Submitted],
  },
  {
    label: 'Claimed & Approved',
    description: 'Approver reviewed and approved',
    activeOn: [IncidentStatus.Claimed, IncidentStatus.Approved, IncidentStatus.PendingReporterInput],
  },
  {
    label: 'Assigned',
    description: 'Resolver accepted the work',
    activeOn: [IncidentStatus.Assigned],
  },
  {
    label: 'In Investigation',
    description: 'Root cause & CAPA work',
    activeOn: [
      IncidentStatus.InInvestigation,
      IncidentStatus.RootCauseIdentified,
      IncidentStatus.CapaOpen,
      IncidentStatus.CapaInProgress,
      IncidentStatus.PendingCloseApproval,
      // When an incident is escalated, the lifecycle is paused on the
      // "In Investigation" stage pending higher-authority intervention.
      // Mapping it here keeps the active step aligned with the workflow
      // position and lets the branch annotation turn the bubble amber.
      IncidentStatus.Escalated,
    ],
  },
  {
    label: 'Resolved',
    description: 'Resolver signed off',
    activeOn: [IncidentStatus.Resolved],
  },
  {
    label: 'Closed',
    description: 'Lifecycle complete',
    activeOn: [IncidentStatus.Closed],
  },
];

/**
 * Branch annotations rendered next to the active step when the incident has
 * been diverted off the happy path (Rejected / Escalated / Reopened).
 */
function branchFor(status: number | null | undefined): {
  label: string;
  tone: 'danger' | 'warning';
  icon: typeof AlertOctagon;
} | null {
  if (status === IncidentStatus.Rejected) {
    return { label: 'Rejected', tone: 'danger', icon: XIcon };
  }
  if (status === IncidentStatus.Escalated) {
    return { label: 'Escalated', tone: 'warning', icon: AlertOctagon };
  }
  if (status === IncidentStatus.Reopened) {
    return { label: 'Reopened', tone: 'warning', icon: AlertOctagon };
  }
  return null;
}

/**
 * Computes which step index is currently active for a given server status.
 * Returns -1 when the status is unknown (e.g. Draft / OfflineQueued — the
 * tracker renders all-pending instead of crashing).
 */
function activeStepIndex(status: number | null | undefined): number {
  if (status === undefined || status === null) return -1;
  return STEPS.findIndex((s) => s.activeOn.includes(status));
}

export interface LifecycleStepperProps {
  /** Server-driven status integer from `GET /api/v1/incidents/{ref}`. */
  status: number | null | undefined;
  /** Optional reference code rendered as a leading pill. */
  reference?: string | null;
  /** Compact mode shrinks the bubble and hides descriptions. */
  compact?: boolean;
}

export function LifecycleStepper({ status, reference, compact }: LifecycleStepperProps) {
  const idx = activeStepIndex(status);
  const branch = branchFor(status);
  const statusLabel = status === null || status === undefined
    ? '—'
    : INCIDENT_STATUS_LABELS[status] ?? 'Unknown';

  return (
    <div
      className={cn(
        'w-full rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm',
        compact ? 'py-3' : 'py-4',
      )}
      role="group"
      aria-label="Incident lifecycle progress"
    >
      {/* Header — server-driven status with branch annotation */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {reference ? (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
            {reference}
          </span>
        ) : null}
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Current status
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
            branch
              ? branch.tone === 'danger'
                ? 'bg-red-50 text-red-700 ring-red-200'
                : 'bg-amber-50 text-amber-700 ring-amber-200'
              : 'bg-sky-50 text-sky-700 ring-sky-200',
          )}
        >
          {branch ? <branch.icon className="h-3 w-3" /> : null}
          {statusLabel}
        </span>
      </div>

      {/* The horizontal stepper. Each step is a bubble + connector line. */}
      <ol className="flex w-full items-start gap-0 overflow-x-auto">
        {STEPS.map((step, i) => {
          const isCompleted = idx > i;
          const isActive = idx === i;
          // Branching: if the current status is Rejected/Escalated/Reopened
          // AND the active step is *before* "Resolved", render the active
          // step in the branch tone to flag the detour.
          const isOffTrack = !!branch && isActive;

          return (
            <li
              key={step.label}
              className="flex flex-1 min-w-[110px] items-start"
              aria-current={isActive ? 'step' : undefined}
            >
              <div className="flex w-full flex-col items-center">
                <div className="flex w-full items-center">
                  {/* Left connector (skipped for first step). */}
                  <div
                    className={cn(
                      'h-0.5 flex-1 transition-colors',
                      i === 0
                        ? 'opacity-0'
                        : isCompleted || isActive
                          ? 'bg-emerald-500'
                          : 'bg-slate-200',
                    )}
                    aria-hidden
                  />
                  {/* The step bubble. */}
                  <div
                    className={cn(
                      'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all',
                      isCompleted && !isOffTrack
                        ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                        : isActive && !isOffTrack
                          ? 'border-blue-600 bg-blue-600 text-white shadow ring-4 ring-blue-100'
                          : isOffTrack
                            ? branch?.tone === 'danger'
                              ? 'border-red-500 bg-red-500 text-white shadow ring-4 ring-red-100'
                              : 'border-amber-500 bg-amber-500 text-white shadow ring-4 ring-amber-100'
                            : 'border-slate-300 bg-white text-slate-400',
                    )}
                    aria-label={`${step.label}: ${
                      isCompleted ? 'completed' : isActive ? 'current' : 'pending'
                    }`}
                  >
                    {isCompleted && !isOffTrack ? (
                      <Check className="h-4 w-4" aria-hidden />
                    ) : isActive && !isOffTrack ? (
                      <Circle className="h-3 w-3 fill-current" aria-hidden />
                    ) : isOffTrack ? (
                      <branch.icon className="h-4 w-4" aria-hidden />
                    ) : (
                      <span aria-hidden>{i + 1}</span>
                    )}
                  </div>
                  {/* Right connector (skipped for last step). */}
                  <div
                    className={cn(
                      'h-0.5 flex-1 transition-colors',
                      i === STEPS.length - 1
                        ? 'opacity-0'
                        : isCompleted
                          ? 'bg-emerald-500'
                          : 'bg-slate-200',
                    )}
                    aria-hidden
                  />
                </div>
                <div
                  className={cn(
                    'mt-2 px-1 text-center',
                    compact ? 'hidden' : 'block',
                  )}
                >
                  <p
                    className={cn(
                      'text-[11px] font-semibold uppercase tracking-wide',
                      isCompleted
                        ? 'text-emerald-700'
                        : isActive
                          ? isOffTrack
                            ? branch?.tone === 'danger'
                              ? 'text-red-700'
                              : 'text-amber-700'
                            : 'text-blue-700'
                          : 'text-slate-400',
                    )}
                  >
                    {step.label}
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 text-[10px]',
                      isActive ? 'text-slate-600' : 'text-slate-400',
                    )}
                  >
                    {step.description}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Branch banner — only rendered when off the happy path. */}
      {branch ? (
        <div
          role="status"
          className={cn(
            'mt-4 flex items-start gap-2 rounded-md px-3 py-2 text-xs',
            branch.tone === 'danger'
              ? 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200'
              : 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
          )}
        >
          <branch.icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            <span className="font-semibold">{statusLabel}.</span>{' '}
            {branch.tone === 'danger'
              ? 'This report was rejected. The Reporter will see the reason and permitted next actions on the overview tab.'
              : branch.label === 'Escalated'
                ? 'This incident has been escalated to a higher tier. The lifecycle will resume from the escalation target once acknowledged.'
                : 'This incident was reopened after closure. The investigation cycle has restarted.'}
          </p>
        </div>
      ) : null}
    </div>
  );
}