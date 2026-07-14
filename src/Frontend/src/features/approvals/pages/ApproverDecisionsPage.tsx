import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  ListChecks,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  LoadingState,
  ErrorState,
  cn,
} from '@/components/ui';
import { KpiTile } from '@/features/approvals/components/KpiTile';
import { useApprovalDecisions, useApproverSummary } from '@/features/approvals/hooks/useApprovals';
import {
  CATEGORY_LABELS,
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_TONE,
} from '@/lib/enums';

const PAGE_SIZE = 25;
type DecisionFilter = 'All' | 'Approve' | 'Reject' | 'RequestInfo' | 'Escalate';
const DECISION_OPTIONS: DecisionFilter[] = ['All', 'Approve', 'Reject', 'RequestInfo', 'Escalate'];

const DECISION_TONE: Record<string, string> = {
  Approve: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  Reject: 'bg-rose-100 text-rose-700 border border-rose-200',
  RequestInfo: 'bg-orange-100 text-orange-700 border border-orange-200',
  Escalate: 'bg-amber-100 text-amber-700 border border-amber-200',
  Reassign: 'bg-indigo-100 text-indigo-700 border border-indigo-200',
};

/**
 * Approver "My Decisions" page (Figma `approver_02.png` lower band).
 *
 * Renders a KPI strip (Approval / Rejection / Returned-for-info rates) and
 * a card list of the current Approver's historical decisions. Data is
 * sourced from `GET /api/v1/approvals/decisions` and
 * `GET /api/v1/approvals/summary` — no local constants.
 */
export function ApproverDecisionsPage() {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DecisionFilter>('All');

  const skip = page * PAGE_SIZE;
  const take = PAGE_SIZE;
  const { data, isLoading, error, refetch, isFetching } = useApprovalDecisions({ skip, take });
  const summaryQ = useApproverSummary();
  const summary = summaryQ.data;

  const rows = data ?? [];

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter !== 'All' && row.decision !== filter) return false;
      if (q) {
        const haystack = [
          row.reference,
          row.decision,
          row.handoffNote ?? '',
          row.rejectReason ?? '',
          row.reason ?? '',
          row.approverName ?? '',
          row.resolverName ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [rows, search, filter]);

  const hasNext = rows.length >= PAGE_SIZE;
  const hasPrev = page > 0;

  const approvalPct = percent(summary?.approvalRate ?? 0);
  const rejectionPct = percent(summary?.rejectionRate ?? 0);
  const returnedPct = percent(summary?.returnedForInfoRate ?? 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Approver
          </p>
          <h1 className="text-[26px] font-bold tracking-tight text-slate-900">My Decisions</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Read-only history of approve / reject decisions issued by you. Sorted most-recent first.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/approvals"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to queue
          </Link>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            aria-label="Refresh decisions"
          >
            <RefreshCw className={isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            Refresh
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <KpiTile
          label="Approval Rate"
          value={approvalPct}
          description={`${summary?.decisionsThisWeek ?? 0} decisions this week`}
          icon={TrendingUp}
          tone="green"
          isLoading={summaryQ.isLoading}
        />
        <KpiTile
          label="Rejection Rate"
          value={rejectionPct}
          description="Decisions returned to reporter"
          icon={TrendingDown}
          tone="red"
          isLoading={summaryQ.isLoading}
        />
        <KpiTile
          label="Returned for Info"
          value={returnedPct}
          description="Pending reporter clarification"
          icon={ListChecks}
          tone="amber"
          isLoading={summaryQ.isLoading}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-slate-500" />
              <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
                Past decisions
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {visible.length}
              </span>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by reference, decision, note…"
                className="w-72 rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-[12px] text-slate-700 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Decision:
            </span>
            {DECISION_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium',
                  filter === opt
                    ? 'border-orange-300 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                )}
              >
                {opt === 'Approve' ? <Check className="h-3 w-3" /> : null}
                {opt === 'Reject' ? <X className="h-3 w-3" /> : null}
                {opt}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardBody className="p-4">
          {error ? (
            <ErrorState message={(error as Error).message || 'Failed to load decisions.'} />
          ) : null}
          {isLoading ? (
            <LoadingState label="Loading decisions…" />
          ) : visible.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 px-4 py-10 text-center">
              <ListChecks className="mx-auto mb-2 h-5 w-5 text-slate-400" />
              <p className="text-[13px] font-medium text-slate-700">
                {rows.length === 0
                  ? 'No decisions yet. Approve or reject an incident to fill this log.'
                  : 'No decisions match the current filter.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((row, idx) => {
                const pillCls = DECISION_TONE[row.decision] ?? 'bg-slate-100 text-slate-700 border-slate-200';
                const note = row.handoffNote ?? row.rejectReason ?? row.reason ?? '';
                const categoryHint = row.reference?.split('-')[1];
                return (
                  <li
                    key={`${row.reference}-${row.decidedAtUtc}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-orange-300 hover:shadow-[0_1px_4px_rgba(15,23,42,0.06)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        to={`/incidents/${encodeURIComponent(row.reference)}/overview`}
                        className="flex min-w-0 flex-1 items-start gap-2 hover:underline"
                      >
                        <span className="font-mono text-[12px] font-semibold text-indigo-600">
                          {row.reference}
                        </span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                            pillCls,
                          )}
                        >
                          {row.decision}
                        </span>
                        <Badge
                          tone={INCIDENT_STATUS_TONE[row.currentStatus as number] ?? 'neutral'}
                          className="ml-1"
                        >
                          {INCIDENT_STATUS_LABELS[row.currentStatus as number] ?? '—'}
                        </Badge>
                      </Link>
                      <Link
                        to={`/incidents/${encodeURIComponent(row.reference)}/overview`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        aria-label={`Open ${row.reference}`}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <p className="mt-1 truncate text-[12px] text-slate-600" title={note}>
                      {note || <span className="text-slate-400">No note</span>}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>
                        {row.resolverName ?? 'Unassigned'}
                        {categoryHint ? ` · ${CATEGORY_LABELS[Number(categoryHint)] ?? ''}` : ''}
                      </span>
                      <span className="font-mono">
                        {new Date(row.decidedAtUtc).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardBody>
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[12px] text-slate-500">
          <span>
            Page <strong className="text-slate-700">{page + 1}</strong> ·{' '}
            {visible.length} of up to {PAGE_SIZE} rows shown
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              disabled={!hasPrev}
              leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={!hasNext}
              rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function percent(value: number): string {
  const v = value <= 1 ? value * 100 : value;
  return `${v.toFixed(0)}%`;
}

export default ApproverDecisionsPage;