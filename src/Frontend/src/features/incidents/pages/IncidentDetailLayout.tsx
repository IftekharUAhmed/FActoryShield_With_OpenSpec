import { useState } from 'react';
import { NavLink, Outlet, useParams } from 'react-router-dom';
import { Card, CardBody, Badge, Button, cn, LoadingState, ErrorState } from '@/components/ui';
import {
  Check,
  Clock,
  Hand,
  RefreshCw,
  CheckCircle2,
  X,
  AlertOctagon,
  Lock,
} from 'lucide-react';
import { useIncident, useCloseIncident } from '@/features/incidents/hooks/useIncidents';
import { LifecycleStepper } from '@/features/incidents/components/LifecycleStepper';
import { useResolveIncident, useEscalateAssignment } from '@/features/resolver/hooks/useResolver';
import {
  useClaimApproval,
  usePendingApprovals,
  useReleaseApproval,
} from '@/features/approvals/hooks/useApprovals';
import { ApprovalDecisionModal } from '@/features/approvals/components/ApprovalDecisionModal';
import { useAppStore, selectAllowedIncidentTabs, type IncidentTab } from '@/store';
import {
  IncidentStatus,
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_TONE,
  SEVERITY_LABELS,
  SEVERITY_TONE,
  SlaStage,
  SLA_STAGE_LABELS,
} from '@/lib/enums';

const TABS: { to: IncidentTab; label: string }[] = [
  { to: 'overview', label: 'Overview' },
  { to: 'timeline', label: 'Timeline' },
  { to: 'investigation', label: 'Investigation' },
  { to: 'rca', label: 'RCA' },
  { to: 'capa', label: 'CAPA' },
  { to: 'attachments', label: 'Attachments' },
  { to: 'comments', label: 'Comments' },
  { to: 'dispute', label: 'Dispute' },
  { to: 'history', label: 'History' },
  { to: 'audit', label: 'Audit' },
  { to: 'linked', label: 'Linked' },
  { to: 'resolution-progress', label: 'Resolution Progress' },
  { to: 'escalation', label: 'Escalation' },
];

function slaRemainingMs(dueUtc: string | null | undefined): number | null {
  if (!dueUtc) return null;
  const t = Date.parse(dueUtc);
  if (Number.isNaN(t)) return null;
  return t - Date.now();
}

function formatRemaining(ms: number): string {
  const sign = ms < 0 ? '-' : '';
  const abs = Math.abs(ms);
  const h = Math.floor(abs / 3_600_000);
  const m = Math.floor((abs % 3_600_000) / 60_000);
  const s = Math.floor((abs % 60_000) / 1_000);
  return `${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function slaToneFor(stage: number | undefined): string {
  if (stage === undefined) return 'bg-slate-50 text-slate-700 ring-slate-200';
  const label = SLA_STAGE_LABELS[stage] ?? '';
  switch (label) {
    case 'Healthy':
    case 'On Track':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    case 'Warning':
      return 'bg-amber-50 text-amber-700 ring-amber-200';
    case 'Critical':
      return 'bg-orange-50 text-orange-700 ring-orange-200';
    case 'Breached':
      return 'bg-red-50 text-red-700 ring-red-200';
    default:
      return 'bg-slate-50 text-slate-700 ring-slate-200';
  }
}

/**
 * Detail page shell — header pulls live data from `GET /api/v1/incidents/{ref}`.
 * The 10 tab routes (Overview, Timeline, …, Audit) render through <Outlet/>.
 * Per FRONTEND_ARCHITECTURE §3.3 the layout is the persistent shell; status,
 * severity, and SLA badges are always server-driven.
 */
export function IncidentDetailLayout() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error, refetch, isFetching } = useIncident(ref);
  const persona = useAppStore((s) => s.persona.active);
  const user = useAppStore((s) => s.auth.user);
  const resolveMutation = useResolveIncident(ref ?? '');
  const escalateMutation = useEscalateAssignment(ref ?? '');
  const closeMutation = useCloseIncident();

  // PRD §8.2 APR-03 / APR-05 / APR-06 — Approver actions surfaced in the
  // detail header so the user can claim/approve/reject without bouncing
  // back to /approvals. Backend authorization is the source of truth: the
  // claim button is disabled when the row is already claimed by another
  // approver, and the approve/reject buttons are disabled until the
  // current user holds the claim.
  const queueQ = usePendingApprovals({ take: 200 });
  const claimMutation = useClaimApproval();
  const releaseMutation = useReleaseApproval();
  const queueRow = (queueQ.data ?? []).find((r) => r.reference === data?.reference) ?? null;
  const myUserId = user?.id ?? null;
  const isClaimedByAnyone = !!queueRow?.isClaimed;
  const isClaimedByMe =
    isClaimedByAnyone &&
    queueRow?.claimedByApproverId != null &&
    myUserId != null &&
    queueRow.claimedByApproverId === myUserId;
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [escalateModalOpen, setEscalateModalOpen] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closureNote, setClosureNote] = useState('');
  const [decisionModal, setDecisionModal] = useState<
    { kind: 'approve' | 'reject'; reference: string } | null
  >(null);

  // FRONTEND_ARCHITECTURE §3.3.2 / §8.4 — the per-persona tab allow-list
  // is the SSOT for who sees what. The same allow-list guards the routes
  // in app/routes.tsx. By filtering here we make sure denied tabs never
  // enter the DOM (defense in depth vs. the role-guard fallback).
  const allowedTabs = selectAllowedIncidentTabs(persona);
  const visibleTabs = TABS.filter((t) => allowedTabs.has(t.to));

  const statusLabel = data ? (INCIDENT_STATUS_LABELS[data.status as number] ?? 'Unknown') : '—';
  const statusTone = data ? (INCIDENT_STATUS_TONE[data.status as number] ?? 'neutral') : 'neutral';
  const severityLabel = data ? (SEVERITY_LABELS[data.severity as number] ?? '—') : '—';
  const severityTone = data ? (SEVERITY_TONE[data.severity as number] ?? 'info') : 'info';
  const slaStageLabel = data?.slaStage !== undefined ? (SLA_STAGE_LABELS[data.slaStage as number] ?? '—') : 'On Track';
  const slaRemainingMsValue = slaRemainingMs(data?.slaDueAtUtc ?? null);
  const slaText = slaRemainingMsValue !== null ? formatRemaining(slaRemainingMsValue) : '—';
  const slaColor = slaRemainingMsValue !== null && slaRemainingMsValue < 0
    ? 'text-red-600'
    : slaRemainingMsValue !== null && slaRemainingMsValue < 3_600_000
      ? 'text-amber-600'
      : 'text-emerald-600';

  // PRD §8.3 RES-07 — Resolver Resolve flow.
  //
  // Visibility:
  //  - Resolver persona may resolve when status === InInvestigation.
  //  - Administrator persona may ALSO resolve when status === Escalated
  //    (higher-authority intervention per PRD §8.4 GOV-05). The backend
  //    enforces the matching ownership / role override; the UI mirrors it
  //    so Resolvers don't see a Resolve button on an incident that has
  //    already been escalated away from them, and so Administrators get
  //    an obvious "step in" action in the Escalation Register.
  //
  // Explicitly HIDDEN when status is one of the terminal states
  // (Resolved / Closed / Rejected / Reopened) — the lifecycle stepper
  // already shows the incident has reached a state where Resolve no
  // longer makes sense. This fixes the previous bug where a Resolver who
  // had escalated an incident could still click "Resolve Incident".
  const isResolver = persona === 'Resolver';
  const isAdmin = persona === 'Administrator';
  const statusNow = data?.status;
  const canResolveIncident =
    !!data &&
    ((isResolver && statusNow === IncidentStatus.InInvestigation) ||
      (isAdmin &&
        (statusNow === IncidentStatus.InInvestigation ||
          statusNow === IncidentStatus.Escalated)));

  // PRD RES-08 — Escalate is only meaningful from the Resolver's
  // ownership states (Assigned or InInvestigation). Once the incident has
  // been escalated (status === Escalated) the workflow is waiting on a
  // higher tier and the Escalate button must disappear so the Resolver
  // cannot re-escalate accidentally.
  const canEscalateIncident =
    !!data &&
    isResolver &&
    (statusNow === IncidentStatus.Assigned ||
      statusNow === IncidentStatus.InInvestigation);

  // PRD §9.1 / §8.4 — Close Incident is the lifecycle-completion action.
  // Per the PRD, only authorized personnel (Administrator / Operations
  // Staff) may close a Resolved incident. The Close button is rendered
  // prominently in the Incident Detail header so the lifecycle can be
  // formally completed from the workspace (previously the only way to
  // close was an undocumented direct API call).
  const canCloseIncident =
    !!data &&
    statusNow === IncidentStatus.Resolved &&
    (isAdmin || user?.roles?.includes('MonitoringGovernance') === true);

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          {isLoading ? (
            <LoadingState className="py-2" label="Loading incident…" />
          ) : error ? (
            <ErrorState message={(error as Error).message || 'Failed to load incident.'} />
          ) : data ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-xl font-semibold text-slate-900">Incident {data.reference}</h1>
                <Badge tone={statusTone}>{statusLabel}</Badge>
                <Badge tone={severityTone}>{severityLabel}</Badge>
                {data.isConfidential ? <Badge tone="warning">Confidential</Badge> : null}
                <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', slaToneFor(SlaStage.OnTrack))}>
                  SLA · {slaStageLabel}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>Remaining:&nbsp;</span>
                  <span className={cn('font-mono', slaColor)}>{slaText}</span>
                </div>
                {canEscalateIncident ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      escalateMutation.isPending ? undefined : <AlertOctagon className="h-4 w-4" />
                    }
                    isLoading={escalateMutation.isPending}
                    disabled={escalateMutation.isPending}
                    onClick={() => setEscalateModalOpen(true)}
                    aria-label="Escalate Incident"
                  >
                    Escalate
                  </Button>
                ) : null}
                {canResolveIncident ? (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={
                      resolveMutation.isPending ? undefined : <CheckCircle2 className="h-4 w-4" />
                    }
                    isLoading={resolveMutation.isPending}
                    disabled={resolveMutation.isPending}
                    onClick={() => setResolveModalOpen(true)}
                    aria-label="Resolve Incident"
                  >
                    {statusNow === IncidentStatus.Escalated
                      ? 'Step in & Resolve'
                      : 'Resolve Incident'}
                  </Button>
                ) : null}
                {canCloseIncident ? (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={
                      closeMutation.isPending ? undefined : <Lock className="h-4 w-4" />
                    }
                    isLoading={closeMutation.isPending}
                    disabled={closeMutation.isPending}
                    onClick={() => setCloseModalOpen(true)}
                    aria-label="Close Incident"
                  >
                    Close Incident
                  </Button>
                ) : null}
                {persona === 'Approver' && data?.status === IncidentStatus.Submitted ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      claimMutation.isPending ? undefined : <Hand className="h-4 w-4" />
                    }
                    isLoading={claimMutation.isPending}
                    disabled={claimMutation.isPending || isClaimedByAnyone}
                    title={
                      isClaimedByAnyone
                        ? 'Already claimed by another approver'
                        : 'Claim this incident for review'
                    }
                    onClick={() => {
                      if (!data?.reference) return;
                      void claimMutation
                        .mutateAsync(data.reference)
                        .then(() => {
                          useAppStore.getState().ui.pushToast({
                            tone: 'success',
                            title: `Claimed ${data.reference}`,
                          });
                        })
                        .catch((err: Error) =>
                          useAppStore.getState().ui.pushToast({
                            tone: 'error',
                            title: `Claim failed: ${err.message}`,
                          }),
                        );
                    }}
                    aria-label="Claim Incident"
                  >
                    {isClaimedByAnyone ? 'Claimed' : 'Claim'}
                  </Button>
                ) : null}
                {persona === 'Approver' && data?.status === IncidentStatus.Claimed && isClaimedByMe ? (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Hand className="h-4 w-4" />}
                      onClick={() => {
                        if (!data?.reference) return;
                        void releaseMutation.mutateAsync(data.reference);
                      }}
                      aria-label="Release Claim"
                    >
                      Release
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Check className="h-4 w-4" />}
                      onClick={() =>
                        data?.reference
                          ? setDecisionModal({ kind: 'approve', reference: data.reference })
                          : null
                      }
                      aria-label="Approve Incident"
                    >
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      leftIcon={<X className="h-4 w-4" />}
                      onClick={() =>
                        data?.reference
                          ? setDecisionModal({ kind: 'reject', reference: data.reference })
                          : null
                      }
                      aria-label="Reject Incident"
                    >
                      Reject
                    </Button>
                  </>
                ) : null}
                <button
                  onClick={() => refetch()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  aria-label="Refresh incident"
                >
                  <RefreshCw className={isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
                </button>
              </div>
            </>
          ) : null}
        </CardBody>
      </Card>

      {/* PRD §9.1 / §12 — "Pathao-style" lifecycle tracker. Renders below the
          persistent header so Reporters see the journey at-a-glance from any
          tab. Driven entirely by `incident.status`; no client-side mock data. */}
      <LifecycleStepper
        status={data?.status ?? null}
        reference={data?.reference ?? null}
      />

      <nav className="border-b border-slate-200">
        <ul className="-mb-px flex flex-wrap gap-1">
          {visibleTabs.map((t) => (
            <li key={t.to}>
              <NavLink
                to={t.to}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'border-brand-600 text-brand-700'
                      : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700',
                  )
                }
              >
                {t.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* PRD RES-07 / §9.3 — Resolve Incident confirmation modal.
          Rendered as an inline overlay so it works regardless of which
          tab is active. The user is asked for an optional `resolutionNote`
          (RESOLVER.md §9). On confirm we trigger the TanStack mutation
          bound to `POST /api/v1/resolver/assignments/{ref}/resolve`,
          which transitions the workflow to `Resolved` and emits the
          `INCIDENT_RESOLVED` timeline event. The button is disabled
          while the request is in flight so a double-click cannot
          produce a duplicate POST. */}
      {resolveModalOpen && data ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="resolve-incident-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl ring-1 ring-slate-200">
            <div className="flex items-start justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <h2
                  id="resolve-incident-title"
                  className="text-sm font-semibold text-slate-900"
                >
                  Resolve incident {data.reference}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Mark this incident as Resolved. The status update is
                  atomic with the timeline audit event.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (resolveMutation.isPending) return;
                  setResolveModalOpen(false);
                }}
                aria-label="Close resolve dialog"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 px-4 py-4">
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Resolution note <span className="text-[10px] text-slate-400">(optional)</span>
                </span>
                <textarea
                  rows={3}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Short summary of how the incident was closed…"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </label>
              {resolveMutation.isError ? (
                <ErrorState
                  message={
                    (resolveMutation.error as Error)?.message
                      ? `Resolve rejected: ${(resolveMutation.error as Error).message}`
                      : 'The server rejected the resolve request. The incident was NOT marked Resolved.'
                  }
                />
              ) : null}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setResolveModalOpen(false)}
                disabled={resolveMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                isLoading={resolveMutation.isPending}
                disabled={resolveMutation.isPending}
                onClick={async () => {
                  try {
                    await resolveMutation.mutateAsync({
                      resolutionNote: resolutionNote.trim() === '' ? null : resolutionNote.trim(),
                    });
                    setResolveModalOpen(false);
                    setResolutionNote('');
                    // Belt-and-braces explicit refetch so the status badge
                    // re-renders as `Resolved` immediately even before the
                    // cache invalidation propagates.
                    void refetch();
                  } catch {
                    // The mutation's onError already pushed a toast and the
                    // ErrorState banner above is bound to `mutation.error`,
                    // so nothing more to do — the dialog stays open so the
                    // user can correct and retry.
                  }
                }}
              >
                Confirm Resolve
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Compact post-mutation confirmation strip. Mirrors the transient
          "Saved successfully" pattern in TabInvestigation / TabCapa so the
          resolver gets an immediate, local visual signal that the
          workflow transition landed (PRD §12). */}
      {resolveMutation.isSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Incident resolved successfully.
        </div>
      ) : null}

      {/* PRD RES-08 — Escalate Incident confirmation modal.
          Mirrors the Resolve modal UX: shown from any tab, requires a
          mandatory `reason` (≥20 chars, matching backend validator),
          disabled while in flight. On success the incident transitions
          to `Escalated` and an `INCIDENT_ESCALATED` timeline event is
          written (RESOLVER.md §9). */}
      {escalateModalOpen && data ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="escalate-incident-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl ring-1 ring-slate-200">
            <div className="flex items-start justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <h2
                  id="escalate-incident-title"
                  className="text-sm font-semibold text-slate-900"
                >
                  Escalate incident {data.reference}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Move this incident to a higher tier. A reason (≥20 characters) is required and recorded in the audit timeline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (escalateMutation.isPending) return;
                  setEscalateModalOpen(false);
                }}
                aria-label="Close escalate dialog"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 px-4 py-4">
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Reason <span className="text-red-600">*</span>
                </span>
                <textarea
                  rows={3}
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  placeholder="Describe why this work is blocked or requires a higher tier…"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <span className="mt-1 block text-[11px] text-slate-500">
                  {escalateReason.trim().length} / 20 characters minimum
                </span>
              </label>
              {escalateMutation.isError ? (
                <ErrorState
                  message={
                    (escalateMutation.error as Error)?.message
                      ? `Escalate rejected: ${(escalateMutation.error as Error).message}`
                      : 'The server rejected the escalate request. The incident was NOT escalated.'
                  }
                />
              ) : null}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEscalateModalOpen(false)}
                disabled={escalateMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<AlertOctagon className="h-4 w-4" />}
                isLoading={escalateMutation.isPending}
                disabled={escalateMutation.isPending || escalateReason.trim().length < 20}
                onClick={async () => {
                  try {
                    await escalateMutation.mutateAsync({ reason: escalateReason.trim() });
                    setEscalateModalOpen(false);
                    setEscalateReason('');
                    void refetch();
                  } catch {
                    // mutation.onError already pushed a toast; ErrorState
                    // banner above surfaces the detail. Dialog stays open.
                  }
                }}
              >
                Confirm Escalate
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {escalateMutation.isSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700"
        >
          <AlertOctagon className="h-4 w-4" aria-hidden="true" />
          Incident escalated successfully.
        </div>
      ) : null}

      {/* PRD §9.1 / §8.4 — Close Incident confirmation modal.
          Rendered as an inline overlay so it works regardless of which
          tab is active. The Close button itself is only rendered when
          status === Resolved AND the caller is an authorized persona
          (Administrator or MonitoringGovernance). On confirm we trigger
          the TanStack mutation bound to
          `POST /api/v1/incidents/{reference}/close`, which transitions
          the workflow to `Closed` and emits the `INCIDENT_CLOSED`
          timeline event. The button is disabled while the request is
          in flight so a double-click cannot produce a duplicate POST. */}
      {closeModalOpen && data ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="close-incident-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl ring-1 ring-slate-200">
            <div className="flex items-start justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <h2
                  id="close-incident-title"
                  className="text-sm font-semibold text-slate-900"
                >
                  Close incident {data.reference}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Formally close the lifecycle. After closing, the incident
                  cannot be reopened from this workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (closeMutation.isPending) return;
                  setCloseModalOpen(false);
                }}
                aria-label="Close dialog"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 px-4 py-4">
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Closure note <span className="text-[10px] text-slate-400">(optional)</span>
                </span>
                <textarea
                  rows={3}
                  value={closureNote}
                  onChange={(e) => setClosureNote(e.target.value)}
                  placeholder="Final closure rationale, audit context, or sign-off…"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </label>
              {closeMutation.isError ? (
                <ErrorState
                  message={
                    (closeMutation.error as Error)?.message
                      ? `Close rejected: ${(closeMutation.error as Error).message}`
                      : 'The server rejected the close request. The incident was NOT closed.'
                  }
                />
              ) : null}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCloseModalOpen(false)}
                disabled={closeMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Lock className="h-4 w-4" />}
                isLoading={closeMutation.isPending}
                disabled={closeMutation.isPending}
                onClick={async () => {
                  try {
                    await closeMutation.mutateAsync({
                      reference: data.reference,
                      closureNote: closureNote.trim() === '' ? null : closureNote.trim(),
                    });
                    setCloseModalOpen(false);
                    setClosureNote('');
                    void refetch();
                  } catch {
                    // mutation.onError already pushed a toast; ErrorState
                    // banner above surfaces the detail. Dialog stays open.
                  }
                }}
              >
                Confirm Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {closeMutation.isSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-700"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          Incident closed successfully.
        </div>
      ) : null}

      <Outlet context={{ reference: ref ?? '' }} />

      {decisionModal ? (
        <ApprovalDecisionModal
          kind={decisionModal.kind}
          reference={decisionModal.reference}
          onClose={() => setDecisionModal(null)}
        />
      ) : null}
    </div>
  );
}