import { useMemo, useState } from 'react';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { Card, CardBody, CardHeader, ErrorState, LoadingState } from '@/components/ui';
import { IncidentCard } from '@/features/approvals/components/IncidentCard';
import { usePendingApprovals } from '@/features/approvals/hooks/useApprovals';
import { CATEGORY_LABELS, SEVERITY_LABELS, SLA_STAGE_LABELS } from '@/lib/enums';

/**
 * Approver read-only incident register.
 *
 * The backend's existing Approver pending projection is the authorized
 * source for this persona. Every row links to the incident detail route;
 * `IncidentDetailLayout` and `ALLOWED_INCIDENT_TABS` continue to enforce
 * Overview / Timeline / read-only Attachments / Comments / Dispute /
 * History visibility.
 */
export function AllIncidentsPage() {
  const [search, setSearch] = useState('');
  const { data, isLoading, error, refetch, isFetching } = usePendingApprovals({ take: 500 });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data ?? [];
    return (data ?? []).filter((row) =>
      [
        row.reference,
        row.description,
        CATEGORY_LABELS[row.category as number] ?? '',
        SEVERITY_LABELS[row.severity as number] ?? '',
        SLA_STAGE_LABELS[row.slaStage as number] ?? '',
        row.factoryName ?? '',
        row.departmentName ?? '',
        row.lineName ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [data, search]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Incidents
          </p>
          <h1 className="text-[26px] font-bold tracking-tight text-slate-900">All Incidents</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Read-only incident register available to your Approver role.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          aria-label="Refresh incidents"
        >
          <RefreshCw className={isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
          Refresh
        </button>
      </header>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-orange-500" />
            <h2 className="text-[14px] font-semibold text-slate-900">Incident register</h2>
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
              placeholder="Search incidents…"
              className="w-72 rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-[12px] text-slate-700 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
          </div>
        </CardHeader>
        <CardBody className="p-4">
          {error ? (
            <ErrorState message={(error as Error).message || 'Failed to load incidents.'} />
          ) : null}
          {isLoading ? (
            <LoadingState label="Loading incidents…" />
          ) : rows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 px-4 py-12 text-center">
              <ShieldCheck className="mx-auto mb-2 h-6 w-6 text-slate-400" />
              <p className="text-[13px] font-medium text-slate-700">
                {data?.length === 0
                  ? 'No incidents are currently available to your role.'
                  : 'No incidents match your search.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((item) => (
                <IncidentCard key={item.reference} item={item} readOnly />
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

export default AllIncidentsPage;
