import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Filter,
  Hand,
  Inbox,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  cn,
  ErrorState,
  LoadingState,
} from '@/components/ui';
import { IncidentCard } from '@/features/approvals/components/IncidentCard';
import {
  MyPerformanceWidget,
  SlaHealthWidget,
  TodaysSummaryWidget,
} from '@/features/approvals/components/RightRailWidgets';
import { ApprovalDecisionModal } from '@/features/approvals/components/ApprovalDecisionModal';
import {
  useApproverSummary,
  useApproveIncident,
  useClaimApproval,
  usePendingApprovals,
  useRejectIncident,
  useReleaseApproval,
} from '@/features/approvals/hooks/useApprovals';
import {
  CATEGORY_LABELS,
  IncidentStatus,
  SEVERITY_LABELS,
  SLA_STAGE_LABELS,
  SlaStage,
  Severity,
} from '@/lib/enums';
import type { ApprovalQueueItem } from '@/features/approvals/api/approvals.api';
import { useAppStore } from '@/store';

const SEVERITY_RANK: Record<number, number> = { 3: 0, 2: 1, 1: 2, 0: 3 };

const SLA_RANK: Record<number, number> = {
  [SlaStage.Breached as number]: 0,
  [SlaStage.Critical as number]: 1,
  [SlaStage.Warning as number]: 2,
  [SlaStage.Paused as number]: 3,
  [SlaStage.Healthy as number]: 4,
  [SlaStage.OnTrack as number]: 5,
  [SlaStage.Exempt as number]: 6,
};

type DecisionModal = { kind: 'approve' | 'reject'; reference: string } | null;

interface QueueFilters {
  severity: Severity | null;
  status: IncidentStatus | null;
  slaStage: SlaStage | null;
  onlyMineClaimed: boolean;
}

const DEFAULT_FILTERS: QueueFilters = {
  severity: null,
  status: null,
  slaStage: null,
  onlyMineClaimed: false,
};

/**
 * Approver routed queue (PRD APR-01 / Figma `approver_01.png`).
 *
 * Card-based list replaces the prior data table. All claim / approve /
 * reject / release actions are preserved and dispatched through the
 * existing mutations so server-side state stays the single source of truth.
 */
export function ApproverQueuePage() {
  const { data, isLoading, error, refetch, isFetching } = usePendingApprovals({ take: 200 });
  const approve = useApproveIncident();
  const reject = useRejectIncident();
  const claim = useClaimApproval();
  const release = useReleaseApproval();
  const summaryQ = useApproverSummary();

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<QueueFilters>(DEFAULT_FILTERS);
  const [modal, setModal] = useState<DecisionModal>(null);
  const pushToast = useAppStore((s) => s.ui.pushToast);

  const rows = useMemo(
    () => filterAndSort(data ?? [], { ...filters, search }),
    [data, filters, search],
  );
  const summary = summaryQ.data;

  const closeModal = () => setModal(null);

  const handleClaim = async (reference: string) => {
    try {
      await claim.mutateAsync(reference);
      pushToast({ tone: 'success', title: `Claimed ${reference}` });
    } catch (err) {
      pushToast({ tone: 'error', title: `Claim failed: ${(err as Error).message}` });
    }
  };

  const handleRelease = async (reference: string) => {
    try {
      await release.mutateAsync(reference);
      pushToast({ tone: 'info', title: `Released ${reference}` });
    } catch (err) {
      pushToast({ tone: 'error', title: `Release failed: ${(err as Error).message}` });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Approver
          </p>
          <h1 className="text-[26px] font-bold tracking-tight text-slate-900">
            Approver Queue
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            FactoryShield — Incident Review Workspace. Sorted by SLA criticality ▸ severity ▸ age.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="brand">
            <Inbox className="h-3 w-3" /> {rows.length} pending
          </Badge>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            aria-label="Refresh queue"
          >
            <RefreshCw className={isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            Refresh
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
                    Routed review queue
                  </h2>
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-medium text-orange-700">
                    {rows.length}
                  </span>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by reference, category, description…"
                    className="w-72 rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-[12px] text-slate-700 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <FilterChip
                  label="Severity"
                  current={filters.severity !== null ? SEVERITY_LABELS[filters.severity] ?? 'Any' : 'Any'}
                  open={filters.severity !== null}
                  onClear={() => setFilters((f) => ({ ...f, severity: null }))}
                >
                  <FilterListGrid
                    options={[
                      { value: null, label: 'Any' },
                      { value: Severity.Critical, label: SEVERITY_LABELS[Severity.Critical] ?? 'Critical' },
                      { value: Severity.High, label: SEVERITY_LABELS[Severity.High] ?? 'High' },
                      { value: Severity.Medium, label: SEVERITY_LABELS[Severity.Medium] ?? 'Medium' },
                      { value: Severity.Low, label: SEVERITY_LABELS[Severity.Low] ?? 'Low' },
                    ]}
                    onSelect={(v) => setFilters((f) => ({ ...f, severity: v as Severity | null }))}
                    isActive={(v) => filters.severity === v}
                  />
                </FilterChip>
                <FilterChip
                  label="Status"
                  current={
                    filters.status === IncidentStatus.Submitted
                      ? 'Submitted'
                      : filters.status === IncidentStatus.Claimed
                        ? 'Claimed'
                        : 'Any'
                  }
                  open={filters.status !== null}
                  onClear={() => setFilters((f) => ({ ...f, status: null }))}
                >
                  <FilterListGrid
                    options={[
                      { value: null, label: 'Any' },
                      { value: IncidentStatus.Submitted, label: 'Submitted' },
                      { value: IncidentStatus.Claimed, label: 'Claimed' },
                    ]}
                    onSelect={(v) => setFilters((f) => ({ ...f, status: v as IncidentStatus | null }))}
                    isActive={(v) => filters.status === v}
                  />
                </FilterChip>
                <FilterChip
                  label="SLA stage"
                  current={filters.slaStage !== null ? SLA_STAGE_LABELS[filters.slaStage] ?? 'Any' : 'Any'}
                  open={filters.slaStage !== null}
                  onClear={() => setFilters((f) => ({ ...f, slaStage: null }))}
                >
                  <FilterListGrid
                    options={[
                      { value: null, label: 'Any' },
                      { value: SlaStage.Breached, label: SLA_STAGE_LABELS[SlaStage.Breached] ?? 'Breached' },
                      { value: SlaStage.Critical, label: SLA_STAGE_LABELS[SlaStage.Critical] ?? 'Critical' },
                      { value: SlaStage.Warning, label: SLA_STAGE_LABELS[SlaStage.Warning] ?? 'Warning' },
                      { value: SlaStage.Healthy, label: SLA_STAGE_LABELS[SlaStage.Healthy] ?? 'Healthy' },
                      { value: SlaStage.OnTrack, label: SLA_STAGE_LABELS[SlaStage.OnTrack] ?? 'On Track' },
                    ]}
                    onSelect={(v) => setFilters((f) => ({ ...f, slaStage: v as SlaStage | null }))}
                    isActive={(v) => filters.slaStage === v}
                  />
                </FilterChip>
                <label className="ml-auto inline-flex cursor-pointer select-none items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={filters.onlyMineClaimed}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, onlyMineClaimed: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                  />
                  Only mine (claimed)
                </label>
              </div>
            </CardHeader>
            <CardBody className="space-y-3 p-4">
              {error ? (
                <ErrorState message={(error as Error).message || 'Failed to load approval queue.'} />
              ) : null}
              {isLoading ? (
                <LoadingState label="Loading queue…" />
              ) : rows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-10 text-center">
                  <Inbox className="mx-auto mb-2 h-5 w-5 text-slate-400" />
                  <p className="text-[13px] font-medium text-slate-700">
                    {data?.length === 0
                      ? 'No incidents routed to your role right now.'
                      : 'No matches for the current filters.'}
                  </p>
                </div>
              ) : (
                rows.map((row) => (
                  <div key={row.reference} className="space-y-2">
                    <IncidentCard
                      item={row}
                      action={
                        row.isClaimed
                          ? {
                              label: 'Open',
                              tone: 'ghost',
                            }
                          : {
                              label: 'Claim & Review',
                              tone: 'orange',
                              disabled: claim.isPending,
                              onClick: () => void handleClaim(row.reference),
                            }
                      }
                    />
                    {row.isClaimed ? (
                      <div className="flex flex-wrap items-center justify-end gap-2 pl-4">
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Hand className="h-3.5 w-3.5" />}
                          onClick={() => handleRelease(row.reference)}
                          disabled={release.isPending}
                        >
                          Release
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<Check className="h-3.5 w-3.5" />}
                          onClick={() => setModal({ kind: 'approve', reference: row.reference })}
                          disabled={approve.isPending || reject.isPending}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<X className="h-3.5 w-3.5" />}
                          onClick={() => setModal({ kind: 'reject', reference: row.reference })}
                          disabled={approve.isPending || reject.isPending}
                        >
                          Reject
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          <Link
            to="/incidents/all"
            className="flex items-center justify-between rounded-lg border border-dashed border-orange-200 bg-orange-50 px-4 py-3 text-[13px] font-medium text-orange-700 hover:border-orange-300"
          >
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Browse the full incident register
            </span>
            <span className="text-orange-700">Open All Incidents →</span>
          </Link>
        </div>

        <aside className="space-y-4">
          <TodaysSummaryWidget summary={summary!} isLoading={summaryQ.isLoading} />
          <SlaHealthWidget summary={summary!} isLoading={summaryQ.isLoading} />
          <MyPerformanceWidget summary={summary!} isLoading={summaryQ.isLoading} />
        </aside>
      </div>

      {modal ? (
        <ApprovalDecisionModal kind={modal.kind} reference={modal.reference} onClose={closeModal} />
      ) : null}
    </div>
  );
}

/* ====================================================================== *
 *  Filter chips (toolbar)
 * ====================================================================== */

function FilterChip({
  label,
  current,
  open,
  onClear,
  children,
}: {
  label: string;
  current: string;
  open: boolean;
  onClear: () => void;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium',
          open
            ? 'border-orange-300 bg-orange-50 text-orange-800'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
        )}
      >
        <Filter className="h-3 w-3" />
        <span>
          {label}: {current}
        </span>
        {open ? (
          <span
            role="button"
            aria-label={`Clear ${label} filter`}
            className="ml-1 cursor-pointer text-orange-600 hover:text-orange-800"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
          >
            <X className="h-3 w-3" />
          </span>
        ) : (
          <ChevronDown className="h-3 w-3 opacity-60" />
        )}
      </button>
      {expanded ? (
        <div className="absolute left-0 top-full z-20 mt-1 w-44 rounded-md border border-slate-200 bg-white p-2 shadow-lg">
          {children}
        </div>
      ) : null}
    </div>
  );
}

function FilterListGrid<T extends string | number | null>({
  options,
  onSelect,
  isActive,
}: {
  options: { value: T; label: string }[];
  onSelect: (v: T) => void;
  isActive: (v: T) => boolean;
}) {
  return (
    <ul className="space-y-1">
      {options.map((opt) => (
        <li key={String(opt.value ?? 'any')}>
          <button
            type="button"
            className={cn(
              'w-full rounded px-2 py-1.5 text-left text-[12px]',
              isActive(opt.value)
                ? 'bg-orange-100 font-semibold text-orange-800'
                : 'text-slate-700 hover:bg-slate-50',
            )}
            onClick={() => onSelect(opt.value)}
          >
            {opt.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ====================================================================== *
 *  Helpers
 * ====================================================================== */

function filterAndSort(
  rows: ApprovalQueueItem[],
  params: QueueFilters & { search: string },
): ApprovalQueueItem[] {
  const q = params.search.trim().toLowerCase();
  return [...rows]
    .filter((r) => {
      if (params.severity !== null && (r.severity as number) !== (params.severity as number))
        return false;
      if (params.status !== null && (r.status as number) !== (params.status as number))
        return false;
      if (params.slaStage !== null && (r.slaStage as number) !== (params.slaStage as number))
        return false;
      if (params.onlyMineClaimed && !r.isClaimed) return false;
      if (q) {
        const haystack = [
          r.reference,
          r.description,
          CATEGORY_LABELS[r.category as number] ?? '',
          r.factoryName ?? '',
          r.lineName ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const slaA = SLA_RANK[a.slaStage as number] ?? 99;
      const slaB = SLA_RANK[b.slaStage as number] ?? 99;
      if (slaA !== slaB) return slaA - slaB;
      const sevA = SEVERITY_RANK[a.severity as number] ?? 99;
      const sevB = SEVERITY_RANK[b.severity as number] ?? 99;
      if (sevA !== sevB) return sevA - sevB;
      return Date.parse(a.submittedAtUtc) - Date.parse(b.submittedAtUtc);
    });
}