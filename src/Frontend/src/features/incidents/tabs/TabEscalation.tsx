import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowUp,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Triangle,
} from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, Button, LoadingState, ErrorState, cn } from '@/components/ui';
import {
  useAssignmentDetail,
  useEscalateAssignment,
} from '@/features/resolver/hooks/useResolver';
import { IncidentStatus, SEVERITY_LABELS } from '@/lib/enums';
import { useAppStore } from '@/store';
import { AccessRestrictedState, isForbidden } from '@/features/incidents/components/AccessRestrictedState';

type Tier = 'L1' | 'L2' | 'L3';

interface TierDef {
  key: Tier;
  label: string;
  description: string;
  audience: string;
  tone: string;
  ring: string;
  bg: string;
}

const TIERS: TierDef[] = [
  {
    key: 'L1',
    label: 'Tier 1 · Floor Resolver',
    description: 'Initial investigation and containment on the line.',
    audience: 'Factory Resolver',
    tone: 'text-emerald-700',
    ring: 'ring-emerald-300',
    bg: 'bg-emerald-50 border-emerald-200',
  },
  {
    key: 'L2',
    label: 'Tier 2 · Plant Engineer',
    description: 'Cross-line root cause analysis and corrective design.',
    audience: 'Senior Resolver / Engineer',
    tone: 'text-amber-700',
    ring: 'ring-amber-300',
    bg: 'bg-amber-50 border-amber-200',
  },
  {
    key: 'L3',
    label: 'Tier 3 · EHS / Governance',
    description: 'Plant-wide and regulatory escalation; full incident command.',
    audience: 'EHS Officer / Monitoring Governance',
    tone: 'text-rose-700',
    ring: 'ring-rose-300',
    bg: 'bg-rose-50 border-rose-200',
  },
];

/**
 * PRD RES-09 / §9.2 — Escalation tab.
 *
 * Renders the L1 / L2 / L3 escalation chain visually so the resolver can
 * see ownership history and the next available tier. The escalate form
 * round-trips through `POST /api/v1/resolver/assignments/{ref}/escalate`
 * with a mandatory `reason` (≥20 chars per RESOLVER.md §9.2).
 *
 * The escalation is locked once the incident reaches a terminal state.
 */
export function TabEscalation() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error } = useAssignmentDetail(ref);
  const escalate = useEscalateAssignment(ref ?? '');
  const pushToast = useAppStore((s) => s.ui.pushToast);

  const [targetTier, setTargetTier] = useState<Tier>('L2');
  const [reason, setReason] = useState('');
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const incidentStatus: number | undefined = data?.status;
  const terminalStates: number[] = [IncidentStatus.Resolved, IncidentStatus.Closed, IncidentStatus.Rejected];
  const isTerminal = terminalStates.includes(incidentStatus as number);

  const sevLabel = SEVERITY_LABELS[data?.severity as number] ?? '—';

  const reasonTrimmed = reason.trim();
  const reasonValid = reasonTrimmed.length >= 20;
  const reasonCharCount = reasonTrimmed.length;

  const clientErrors: string[] = [];
  if (!reasonValid) clientErrors.push(`Reason must be at least 20 characters (currently ${reasonCharCount}).`);
  if (escalate.isPending) clientErrors.push('Escalation request is in-flight.');
  if (isTerminal) clientErrors.push('Incident is in a terminal state and cannot be escalated.');

  const isFormValid = clientErrors.length === 0;

  const onEscalate = async () => {
    if (!isFormValid) {
      pushToast({ tone: 'warning', title: 'Cannot escalate yet', description: clientErrors.join(' ') });
      return;
    }
    try {
      await escalate.mutateAsync({ reason: reasonTrimmed });
      pushToast({
        tone: 'success',
        title: `Escalated to ${targetTier}`,
        description: 'The audit timeline and assignment queue have been updated.',
      });
      setReason('');
      setSavedAt(Date.now());
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSavedAt(null), 4000);
    } catch (err) {
      pushToast({ tone: 'error', title: `Escalate failed: ${(err as Error).message}` });
    }
  };

  if (error) {
    if (isForbidden(error)) {
      return (
        <Card>
          <CardBody>
            <AccessRestrictedState tabLabel="Escalation" />
          </CardBody>
        </Card>
      );
    }
    return (
      <Card>
        <CardBody>
          <ErrorState message={(error as Error).message || 'Failed to load escalation context.'} />
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* ---------------- Context strip ---------------- */}
      <Card>
        <CardBody className="grid grid-cols-1 gap-3 px-4 py-3 sm:grid-cols-3">
          <ContextTile label="Reference" value={ref ?? '—'} mono />
          <ContextTile label="Severity" value={sevLabel} tone="text-rose-700" />
          <ContextTile
            label="Status"
            value={
              isTerminal
                ? 'Terminal'
                : (incidentStatus === IncidentStatus.Escalated ? 'Escalated' : 'Active')
            }
            tone={isTerminal ? 'text-slate-500' : 'text-orange-700'}
          />
        </CardBody>
      </Card>

      {/* ---------------- Escalation chain ---------------- */}
      <Card>
        <CardHeader className="flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-slate-500" />
            <h2 className="text-[14px] font-semibold text-slate-900">Escalation chain</h2>
          </div>
          <Badge tone="info">3 tiers</Badge>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <LoadingState label="Loading escalation context…" />
          ) : (
            <div className="space-y-3">
              {TIERS.map((tier, idx) => {
                const isCurrent = tier.key === 'L1' && !isTerminal && incidentStatus !== IncidentStatus.Escalated;
                const isEscalatedTo = tier.key === targetTier;
                return (
                  <div
                    key={tier.key}
                    className={cn(
                      'relative flex items-start gap-3 rounded-lg border px-3 py-3',
                      tier.bg,
                      isEscalatedTo ? `ring-2 ${tier.ring}` : '',
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-white text-[12px] font-bold',
                        tier.tone,
                      )}
                    >
                      {tier.key}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-semibold text-slate-900">{tier.label}</p>
                        {isCurrent ? <Badge tone="success">Current</Badge> : null}
                        {tier.key === targetTier ? <Badge tone="warning">Escalation target</Badge> : null}
                      </div>
                      <p className="mt-1 text-[12px] text-slate-600">{tier.description}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-500">
                        Audience · {tier.audience}
                      </p>
                    </div>
                    {idx < TIERS.length - 1 ? (
                      <ArrowUp className="absolute -bottom-3 left-7 h-4 w-4 text-slate-400" aria-hidden="true" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      {/* ---------------- Lock notice ---------------- */}
      {isTerminal ? (
        <Card>
          <CardBody>
            <div className="flex items-start gap-3" role="alert" aria-live="polite">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Escalation locked</p>
                <p className="mt-1 text-sm text-slate-600">
                  This incident is in a terminal state (Resolved, Closed, or Rejected).
                  Escalation is no longer available; reopen the incident from the Approver queue if needed.
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {/* ---------------- Escalate form ---------------- */}
      <Card>
        <CardHeader className="flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-4 w-4 text-rose-500" />
            <h2 className="text-[14px] font-semibold text-slate-900">Escalate incident</h2>
          </div>
          <Badge tone="danger" className="text-rose-700">
            <Triangle className="h-3 w-3" /> Reason required (≥20 chars)
          </Badge>
        </CardHeader>
        <CardBody className="space-y-3">
          <fieldset
            disabled={isTerminal}
            aria-disabled={isTerminal}
            className={isTerminal ? 'pointer-events-none cursor-not-allowed select-none opacity-60' : ''}
          >
            <div className="grid grid-cols-3 gap-2">
              {TIERS.map((t) => {
                const isSelected = targetTier === t.key;
                const isDisabled = t.key === 'L1';
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTargetTier(t.key)}
                    disabled={isDisabled}
                    aria-pressed={isSelected}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-md border px-3 py-2 text-left transition-colors',
                      isSelected
                        ? 'border-orange-300 bg-orange-50 text-orange-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
                      isDisabled ? 'cursor-not-allowed opacity-50' : '',
                    )}
                  >
                    <span className="text-[13px] font-semibold">{t.label.split(' · ')[0]}</span>
                    <span className="text-[11px] text-slate-500">{t.audience}</span>
                  </button>
                );
              })}
            </div>

            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Reason for escalation
              </span>
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
                placeholder="Describe why this incident needs the next tier (≥20 characters). The reason will appear in the audit timeline."
                aria-invalid={!reasonValid && reasonTrimmed.length > 0}
              />
              <div className="mt-1 flex items-center justify-between text-[11px]">
                <span
                  className={cn(
                    reasonValid ? 'text-emerald-700' : 'text-slate-500',
                    !reasonValid && reasonTrimmed.length > 0 ? 'text-rose-700' : '',
                  )}
                >
                  {reasonTrimmed.length}/20+ characters
                </span>
                {reasonValid ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> Reason meets the audit requirement
                  </span>
                ) : null}
              </div>
            </label>

            {escalate.isError ? (
              <ErrorState
                message={
                  (escalate.error as Error)?.message
                    ? `Escalation rejected: ${(escalate.error as Error).message}`
                    : 'The escalation request was rejected by the server.'
                }
                className="rounded-md"
              />
            ) : null}

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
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
                    Escalation submitted successfully
                  </>
                ) : clientErrors.length > 0 ? (
                  clientErrors[0]
                ) : (
                  'Ready to escalate.'
                )}
              </span>
              <Button
                variant="primary"
                onClick={onEscalate}
                disabled={!isFormValid}
                isLoading={escalate.isPending}
                leftIcon={<ArrowUp className="h-4 w-4" />}
                className="bg-rose-600 hover:bg-rose-700 focus:ring-rose-500"
              >
                Escalate to {targetTier}
              </Button>
            </div>
          </fieldset>
        </CardBody>
      </Card>
    </div>
  );
}

function ContextTile({
  label,
  value,
  tone = 'text-slate-900',
  mono = false,
}: {
  label: string;
  value: string;
  tone?: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={cn('mt-0.5 text-[15px] font-semibold tabular-nums', tone, mono && 'font-mono')}>
        {value}
      </p>
    </div>
  );
}
