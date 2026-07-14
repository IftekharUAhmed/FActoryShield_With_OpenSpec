import { Link } from 'react-router-dom';
import { Wrench, RefreshCw } from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, LoadingState, ErrorState } from '@/components/ui';
import { useResolverAssignments } from '@/features/resolver/hooks/useResolver';
import {
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_TONE,
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_TONE,
  SLA_STAGE_LABELS,
  SLA_TONE,
} from '@/lib/enums';

function slaRemaining(dueUtc: string | null): string {
  if (!dueUtc) return '—';
  const t = Date.parse(dueUtc);
  if (Number.isNaN(t)) return '—';
  const diff = t - Date.now();
  const sign = diff < 0 ? '-' : '';
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 3_600_000);
  const m = Math.floor((abs % 3_600_000) / 60_000);
  return `${sign}${h}h ${m}m`;
}

const slaRowClass: Record<number, string> = {
  4: 'bg-red-50 ring-1 ring-inset ring-red-200',
  3: 'bg-orange-50 ring-1 ring-inset ring-orange-200',
  2: 'bg-amber-50 ring-1 ring-inset ring-amber-200',
};

/**
 * PRD RES-01 — Resolver assignment queue.
 * Pulled live from `GET /api/v1/resolver/assignments`. Sorted by SLA stage
 * (server-side) so the table renders the highest-risk work first.
 */
export function ResolverWorkspacePage() {
  const { data, isLoading, error, refetch, isFetching } = useResolverAssignments({ take: 100 });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Resolver workspace</h1>
          <p className="mt-1 text-sm text-slate-500">
            Approved incidents assigned to you, sorted by SLA stage.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="brand">{data?.length ?? 0} assigned</Badge>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            aria-label="Refresh assignments"
          >
            <RefreshCw className={isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} /> Refresh
          </button>
        </div>
      </header>

      <Card>
        <CardHeader className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">My assignments</h2>
        </CardHeader>
        <CardBody className="overflow-x-auto p-0">
          {error ? (
            <div className="p-4">
              <ErrorState message={(error as Error).message || 'Failed to load assignments.'} />
            </div>
          ) : isLoading ? (
            <LoadingState label="Loading assignments…" />
          ) : !data || data.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-500">
              No incidents are currently assigned to you.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="px-3 py-2">Severity</th>
                  <th className="px-3 py-2">Reference</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">SLA</th>
                  <th className="px-3 py-2">Due in</th>
                  <th className="px-3 py-2">Description</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row) => {
                  const sla = SLA_STAGE_LABELS[row.slaStage as number] ?? '—';
                  const slaTone = SLA_TONE[row.slaStage as number] ?? 'neutral';
                  const sev = SEVERITY_LABELS[row.severity as number] ?? '—';
                  const sevTone = SEVERITY_TONE[row.severity as number] ?? 'info';
                  const stat = INCIDENT_STATUS_LABELS[row.status as number] ?? '—';
                  const statTone = INCIDENT_STATUS_TONE[row.status as number] ?? 'neutral';
                  const rowClass = slaRowClass[row.slaStage as number] ?? 'border-b border-slate-100 hover:bg-slate-50';
                  return (
                    <tr key={row.reference} className={rowClass}>
                      <td className="px-3 py-2"><Badge tone={sevTone}>{sev}</Badge></td>
                      <td className="px-3 py-2">
                        <Link
                          to={`/incidents/${row.reference}/overview`}
                          className="font-mono text-xs text-brand-700 hover:underline"
                        >
                          {row.reference}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-slate-700">
                        {CATEGORY_LABELS[row.category as number] ?? '—'}
                      </td>
                      <td className="px-3 py-2"><Badge tone={statTone}>{stat}</Badge></td>
                      <td className="px-3 py-2"><Badge tone={slaTone}>{sla}</Badge></td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-600">{slaRemaining(row.slaDueAtUtc)}</td>
                      <td className="max-w-md truncate px-3 py-2 text-slate-600" title={row.description}>
                        {row.description}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}