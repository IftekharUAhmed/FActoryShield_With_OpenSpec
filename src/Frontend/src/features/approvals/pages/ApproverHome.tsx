import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Hourglass,
  ListChecks,
} from 'lucide-react';
import { Card, CardBody, CardHeader, LoadingState, ErrorState, cn } from '@/components/ui';
import { KpiTile } from '@/features/approvals/components/KpiTile';
import {
  MyPerformanceWidget,
  QuickAccessWidget,
  SlaHealthWidget,
  TodaysSummaryWidget,
} from '@/features/approvals/components/RightRailWidgets';
import { IncidentCard } from '@/features/approvals/components/IncidentCard';
import {
  useApproverSummary,
  useClaimApproval,
  usePendingApprovals,
  useApprovalDecisions,
} from '@/features/approvals/hooks/useApprovals';
import type { ApprovalDecision, ApprovalQueueItem } from '@/features/approvals/api/approvals.api';

interface ApproverHomeProps {
  displayName: string;
}

type HomeTab = 'pending' | 'decisions';

/**
 * Approver Persona dashboard (Figma `approver_01.png` / `approver_02.png`).
 *
 * The screen is a single 12-col grid where the main column hosts a
 * tabbed card list (Pending Queue ↔ My Decisions) and the right column
 * hosts the four Figma summary widgets. KPIs come from the
 * `useApproverSummary` projection — never from local constants.
 */
export function ApproverHome({ displayName }: ApproverHomeProps) {
  const summaryQ = useApproverSummary();
  const queueQ = usePendingApprovals({ take: 50 });
  const decisionsQ = useApprovalDecisions({ take: 25 });

  const [tab, setTab] = useState<HomeTab>('pending');
  const claim = useClaimApproval();

  const summary = summaryQ.data;
  const queueItems = (queueQ.data ?? []) as ApprovalQueueItem[];
  const decisionItems = (decisionsQ.data ?? []) as ApprovalDecision[];

  const unclaimedCount = queueItems.filter((i) => !i.isClaimed).length;
  const approvedToday = decisionItems.filter(
    (d) => d.decision === 'Approve' && withinToday(d.decidedAtUtc),
  ).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-slate-900">
            Approver Workspace
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Review, claim and action your assigned incident queue.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:inline">
            {displayName}
          </span>
          <Link to="/approvals" className="btn-cta-orange" aria-label="Open Full Queue">
            <ArrowUpRight className="h-4 w-4" />
            Open Full Queue
          </Link>
        </div>
      </header>

      {summaryQ.error ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
          Couldn&apos;t load your KPI summary. Showing the latest cached values.
        </div>
      ) : null}

      {/* KPI strip (Figma `approver_01.png`) */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Pending Queue"
          value={summary?.pendingCount ?? 0}
          description={`${unclaimedCount} unclaimed`}
          icon={Hourglass}
          tone="orange"
          isLoading={summaryQ.isLoading}
        />
        <KpiTile
          label="SLA Critical"
          value={summary?.slaCriticalCount ?? 0}
          description="Needs immediate action"
          icon={AlertOctagon}
          tone="red"
          isLoading={summaryQ.isLoading}
        />
        <KpiTile
          label="SLA Warning"
          value={summary?.slaWarningCount ?? 0}
          description="Review soon"
          icon={Clock}
          tone="amber"
          isLoading={summaryQ.isLoading}
        />
        <KpiTile
          label="Decided Today"
          value={approvedToday || (summary?.reviewedToday ?? 0)}
          description="Actions on incidents"
          icon={CheckCircle2}
          tone="green"
          isLoading={summaryQ.isLoading && decisionsQ.isLoading}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
        {/* Tabbed card list */}
        <Card className="border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <CardHeader className="border-b border-slate-100 px-4 py-3">
            <div role="tablist" aria-label="Approver tabs" className="flex items-center gap-6">
              <TabButton
                active={tab === 'pending'}
                label="Pending Queue"
                count={queueItems.length}
                onClick={() => setTab('pending')}
              />
              <TabButton
                active={tab === 'decisions'}
                label="My Decisions"
                count={decisionItems.length}
                onClick={() => setTab('decisions')}
              />
            </div>
          </CardHeader>
          <CardBody className="p-4">
            {tab === 'pending' ? (
              <PendingTab
                items={queueItems}
                isLoading={queueQ.isLoading}
                error={queueQ.error as Error | null}
                onClaim={(ref) => claim.mutateAsync(ref)}
                isClaiming={claim.isPending}
              />
            ) : (
              <DecisionsTab items={decisionItems} isLoading={decisionsQ.isLoading} />
            )}
          </CardBody>
        </Card>

        {/* Right rail */}
        <aside className="space-y-4">
          <TodaysSummaryWidget summary={summary!} isLoading={summaryQ.isLoading} />
          <SlaHealthWidget summary={summary!} isLoading={summaryQ.isLoading} />
          <MyPerformanceWidget summary={summary!} isLoading={summaryQ.isLoading} />
          <QuickAccessWidget />
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function TabButton({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      role="tab"
      aria-selected={active}
      type="button"
      onClick={onClick}
      className={cn(
        'relative inline-flex items-center gap-2 py-2 text-[13px] font-semibold transition-colors',
        active ? 'text-orange-700' : 'text-slate-500 hover:text-slate-700',
      )}
    >
      {label}
      <span
        className={cn(
          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
          active ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600',
        )}
      >
        {count ?? 0}
      </span>
      {active ? (
        <span className="absolute inset-x-0 -bottom-px h-0.5 bg-orange-500" aria-hidden="true" />
      ) : null}
    </button>
  );
}

function PendingTab({
  items,
  isLoading,
  error,
  onClaim,
  isClaiming,
}: {
  items: ApprovalQueueItem[];
  isLoading: boolean;
  error: Error | null;
  onClaim: (reference: string) => Promise<unknown>;
  isClaiming: boolean;
}) {
  if (error) {
    return <ErrorState message={error.message} />;
  }
  if (isLoading) {
    return <LoadingState label="Loading queue…" />;
  }
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 px-4 py-10 text-center">
        <ListChecks className="mx-auto mb-2 h-5 w-5 text-slate-400" />
        <p className="text-[13px] font-medium text-slate-700">Queue is empty</p>
        <p className="text-[12px] text-slate-500">Nothing routed to you right now.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.slice(0, 10).map((item) => (
        <IncidentCard
          key={item.reference}
          item={item}
          action={
            item.isClaimed
              ? { label: 'Open', tone: 'ghost' }
              : {
                  label: 'Claim & Review',
                  tone: 'orange',
                  disabled: isClaiming,
                  onClick: () => void onClaim(item.reference),
                }
          }
        />
      ))}
    </div>
  );
}

function DecisionsTab({
  items,
  isLoading,
}: {
  items: ApprovalDecision[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return <LoadingState label="Loading decisions…" />;
  }
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 px-4 py-10 text-center">
        <ListChecks className="mx-auto mb-2 h-5 w-5 text-slate-400" />
        <p className="text-[13px] font-medium text-slate-700">No decisions yet</p>
        <p className="text-[12px] text-slate-500">
          As you approve or reject, your decisions appear here for audit.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {items.slice(0, 10).map((row, idx) => (
        <DecisionRow key={`${row.reference}-${row.decidedAtUtc}-${idx}`} decision={row} />
      ))}
    </div>
  );
}

function DecisionRow({ decision }: { decision: ApprovalDecision }) {
  const tone =
    decision.decision === 'Approve'
      ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
      : decision.decision === 'Reject'
        ? 'bg-rose-100 text-rose-700 border-rose-200'
        : decision.decision === 'RequestInfo'
          ? 'bg-orange-100 text-orange-700 border-orange-200'
          : 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <Link
      to={`/incidents/${encodeURIComponent(decision.reference)}/overview`}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-orange-300 hover:shadow-[0_1px_4px_rgba(15,23,42,0.06)]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[12px] font-semibold text-indigo-600">
            {decision.reference}
          </span>
          <span
            className={cn(
              'rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase border',
              tone,
            )}
          >
            {decision.decision}
          </span>
        </div>
        {decision.handoffNote ?? decision.rejectReason ?? decision.reason ? (
          <p className="mt-1 truncate text-[12px] text-slate-600">
            {decision.handoffNote ?? decision.rejectReason ?? decision.reason}
          </p>
        ) : null}
      </div>
      <span className="text-[11px] text-slate-500">
        {new Date(decision.decidedAtUtc).toLocaleString(undefined, {
          dateStyle: 'medium',
          timeStyle: 'short',
        })}
      </span>
    </Link>
  );
}

function withinToday(iso: string): boolean {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return false;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return t >= start.getTime();
}