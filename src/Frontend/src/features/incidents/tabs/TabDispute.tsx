import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Gavel,
  Loader2,
  MessageSquareWarning,
  RefreshCcw,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  LoadingState,
  Select,
  cn,
} from '@/components/ui';
import {
  useIncidentDisputes,
  useOpenDispute,
} from '@/features/incidents/hooks/useIncidents';
import {
  DisputeStatus,
  DisputeTarget,
  type DisputeStatusCode,
  type DisputeSummary,
  type DisputeTargetCode,
} from '@/features/incidents/api/incidents.api';
import { useAppStore } from '@/store';

/**
 * PRD §8.4 GOV-04 — Dispute tab.
 *
 * A fully dynamic, server-driven view that lets any authenticated participant
 * in the incident's workflow file a dispute against its outcome. The form
 * collects:
 *
 *   - **Target** — which decision is being challenged (Approval, Rejection,
 *     Resolution, Escalation).
 *   - **Reason** — free-form text (4000 char max), required.
 *
 * Submitted disputes render immediately via `useIncidentDisputes` with their
 * current `DisputeStatus` badge. Governance-driven Upheld / Rejected /
 * Reopened transitions are read-only here; the backend exposes them through
 * its own decide endpoint.
 */

const TARGET_OPTIONS: { value: string; label: string; helper: string }[] = [
  { value: String(DisputeTarget.Approval), label: 'Approval decision', helper: 'Challenge an approver\'s accept/reject decision.' },
  { value: String(DisputeTarget.Rejection), label: 'Rejection decision', helper: 'Challenge a rejection.' },
  { value: String(DisputeTarget.Resolution), label: 'Resolution decision', helper: 'Challenge a resolver\'s root cause / CAPA.' },
  { value: String(DisputeTarget.Escalation), label: 'Escalation decision', helper: 'Challenge a Governance escalation outcome.' },
];

const MAX_REASON = 4000;

function statusMeta(code: DisputeStatusCode) {
  switch (code) {
    case DisputeStatus.Opened:
      return { label: 'Opened', tone: 'info', Icon: MessageSquareWarning };
    case DisputeStatus.UnderReview:
      return { label: 'Under review', tone: 'warning', Icon: Clock };
    case DisputeStatus.Upheld:
      return { label: 'Upheld', tone: 'success', Icon: ShieldCheck };
    case DisputeStatus.Rejected:
      return { label: 'Rejected', tone: 'danger', Icon: X };
    case DisputeStatus.Reopened:
      return { label: 'Reopened', tone: 'warning', Icon: RefreshCcw };
    default:
      return { label: 'Unknown', tone: 'neutral', Icon: AlertCircle };
  }
}

function targetLabel(code: DisputeTargetCode): string {
  return TARGET_OPTIONS.find((o) => Number(o.value) === code)?.label ?? 'Unknown target';
}

function formatRelative(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return iso;
  const delta = Date.now() - ts;
  const sec = Math.max(0, Math.round(delta / 1000));
  if (sec < 5) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(iso).toLocaleString();
}

export function TabDispute() {
  const { ref } = useParams<{ ref: string }>();
  const reference = ref ?? '';
  const pushToast = useAppStore((s) => s.ui.pushToast);

  const { data, isLoading, isError, refetch } = useIncidentDisputes(reference);
  const openDispute = useOpenDispute(reference);

  const [target, setTarget] = useState<DisputeTargetCode>(DisputeTarget.Approval);
  const [reason, setReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const disputes = data?.disputes ?? [];
  const totalCount = disputes.length;
  const openCount = useMemo(
    () => disputes.filter((d) => d.status === DisputeStatus.Opened || d.status === DisputeStatus.UnderReview).length,
    [disputes],
  );
  const resolvedCount = useMemo(
    () => disputes.filter((d) => d.status === DisputeStatus.Upheld || d.status === DisputeStatus.Rejected).length,
    [disputes],
  );

  const canSubmit = reason.trim().length > 0 && reason.length <= MAX_REASON && !openDispute.isPending;

  const submit = async () => {
    if (!canSubmit) return;
    try {
      await openDispute.mutateAsync({
        target,
        reason: reason.trim(),
      });
      setReason('');
      setConfirmOpen(false);
      pushToast({
        tone: 'success',
        title: 'Dispute opened',
        description: 'Governance has been notified and will review your dispute.',
      });
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      pushToast({
        tone: 'error',
        title: 'Failed to open dispute',
        description: e?.response?.data?.error ?? e?.message ?? 'Unknown error',
      });
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Disputes</h2>
            {data ? (
              <>
                <Badge tone="neutral">{totalCount} total</Badge>
                {openCount > 0 ? <Badge tone="warning">{openCount} open</Badge> : null}
                {resolvedCount > 0 ? <Badge tone="success">{resolvedCount} resolved</Badge> : null}
              </>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="info">POST /api/v1/incidents/{ref}/disputes</Badge>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"
              aria-label="Refresh disputes"
            >
              <RefreshCcw className="h-3 w-3" />
              Refresh
            </button>
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          {isLoading ? (
            <LoadingState label="Loading disputes…" />
          ) : isError ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              Failed to load disputes.{' '}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => void refetch()}
              >
                Retry
              </button>
            </div>
          ) : disputes.length === 0 ? (
            <EmptyState
              icon={<Scale className="h-10 w-10" />}
              title="No disputes yet"
              description="Any participant in the workflow may file a dispute against this incident's outcome."
            />
          ) : (
            <DisputeList disputes={disputes} />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gavel className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Open a dispute</h2>
          </div>
          <Badge tone="info">POST /api/v1/incidents/{ref}/disputes</Badge>
        </CardHeader>
        <CardBody className="space-y-3">
          <p className="text-[12px] text-slate-600">
            Choose which decision you are challenging and describe the rationale. Governance will
            review and respond — they may uphold, reject, or reopen the incident based on the
            evidence you provide here.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_1fr]">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Target
              </span>
              <Select
                aria-label="Dispute target"
                value={String(target)}
                onChange={(e) => setTarget(Number(e.target.value) as DisputeTargetCode)}
                options={TARGET_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                placeholder="Select target"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Reason
              </span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value.slice(0, MAX_REASON))}
                placeholder="Describe the decision you are disputing and why. Include dates, witnesses, or evidence references."
                className={cn(
                  'block w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900',
                  'placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200',
                  'min-h-[120px]',
                )}
                aria-label="Dispute reason"
                maxLength={MAX_REASON}
              />
              <div className="flex justify-end">
                <span className="text-[11px] text-slate-500">
                  {reason.length}/{MAX_REASON}
                </span>
              </div>
            </label>
          </div>

          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                Filing a dispute is a formal action — it is recorded in the immutable incident
                timeline. Make sure your reason is factual and references any supporting evidence.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setReason('');
                setTarget(DisputeTarget.Approval);
              }}
              disabled={openDispute.isPending || (!reason && target === DisputeTarget.Approval)}
            >
              Clear
            </Button>
            <Button
              size="sm"
              leftIcon={
                openDispute.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )
              }
              onClick={() => setConfirmOpen(true)}
              disabled={!canSubmit}
              aria-label="Open dispute"
            >
              Open dispute
            </Button>
          </div>

          {openDispute.isError ? (
            <p role="alert" className="text-[12px] text-rose-600">
              {(openDispute.error as Error | null)?.message ?? 'Failed to open dispute.'}
            </p>
          ) : null}
        </CardBody>
      </Card>

      {confirmOpen ? (
        <ConfirmDisputeDialog
          target={target}
          reason={reason}
          isSubmitting={openDispute.isPending}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void submit()}
        />
      ) : null}
    </div>
  );
}

function DisputeList({ disputes }: { disputes: DisputeSummary[] }) {
  return (
    <ol className="space-y-3">
      {disputes.map((d) => (
        <li key={d.disputeId}>
          <DisputeRow dispute={d} />
        </li>
      ))}
    </ol>
  );
}

function DisputeRow({ dispute }: { dispute: DisputeSummary }) {
  const meta = statusMeta(dispute.status);
  const Icon = meta.Icon;
  const initials = (dispute.raisedByDisplayName ?? 'Unknown').slice(0, 2).toUpperCase();

  return (
    <article className="rounded-md border border-slate-200 bg-white p-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-700"
          >
            {initials}
          </span>
          <div className="flex flex-col">
            <span className="text-[12px] font-semibold text-slate-900">
              {dispute.raisedByDisplayName ?? 'Unknown raiser'}
            </span>
            <span className="text-[11px] text-slate-500">
              Filed {formatRelative(dispute.createdAtUtc)}
              {dispute.updatedAtUtc && dispute.updatedAtUtc !== dispute.createdAtUtc
                ? ` · updated ${formatRelative(dispute.updatedAtUtc)}`
                : null}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{targetLabel(dispute.target)}</Badge>
          <Badge tone={meta.tone as 'info' | 'warning' | 'success' | 'danger' | 'neutral'}>
            <Icon className="mr-1 inline h-3 w-3" />
            {meta.label}
          </Badge>
        </div>
      </header>

      <div className="mt-2 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Reason
        </p>
        <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-800">
          {dispute.reason}
        </p>
      </div>

      {dispute.decisionNote ? (
        <div className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
            Governance decision
            {dispute.decidedAtUtc ? ` · ${formatRelative(dispute.decidedAtUtc)}` : null}
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-[13px] text-emerald-900">
            {dispute.decisionNote}
          </p>
        </div>
      ) : null}
    </article>
  );
}

function ConfirmDisputeDialog({
  target,
  reason,
  isSubmitting,
  onCancel,
  onConfirm,
}: {
  target: DisputeTargetCode;
  reason: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dispute-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
      onClick={onCancel}
    >
      <div
        className="flex w-full max-w-md flex-col overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <h2 id="confirm-dispute-title" className="text-sm font-semibold text-slate-900">
              Confirm dispute
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-4 py-3">
          <p className="text-[12px] text-slate-600">
            You are about to formally challenge the{' '}
            <strong>{targetLabel(target).toLowerCase()}</strong> on this incident. This action
            cannot be undone and is logged in the immutable incident timeline.
          </p>

          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Reason
            </p>
            <p className="mt-1 whitespace-pre-wrap break-words text-[13px] text-slate-800">
              {reason}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3">
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={onConfirm}
            disabled={isSubmitting}
            leftIcon={
              isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )
            }
          >
            File dispute
          </Button>
        </div>
      </div>
    </div>
  );
}

export default TabDispute;