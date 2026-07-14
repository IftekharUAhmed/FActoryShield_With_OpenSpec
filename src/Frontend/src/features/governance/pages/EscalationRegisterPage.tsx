import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertOctagon, RefreshCw, ShieldCheck, ChevronRight } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  Badge,
  Button,
  LoadingState,
  ErrorState,
  cn,
} from '@/components/ui';
import { useIncidentsList } from '@/features/incidents/hooks/useIncidents';
import { useGovernanceCounters } from '@/features/governance/hooks/useGovernance';
import {
  CATEGORY_LABELS,
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_TONE,
  SEVERITY_LABELS,
  SEVERITY_TONE,
} from '@/lib/enums';
import { IncidentStatus } from '@/lib/enums';

/**
 * PRD §8.4 GOV-05 — Escalation Register.
 *
 * Admins / Approvers / Governance personas need a single, prominent view of
 * every currently-Escalated incident so they can step in when a Resolver
 * escalates work. The page wires directly to `GET /api/v1/incidents?status=Escalated`
 * so the data is always live. The header KPI strip reads
 * `GET /api/v1/governance/counters` for the "active escalations" count.
 */
export function EscalationRegisterPage() {
  const counters = useGovernanceCounters();
  const escalatedQuery = useIncidentsList({
    status: IncidentStatus.Escalated,
    take: 200,
  });

  const escalations = useMemo(() => escalatedQuery.data ?? [], [escalatedQuery.data]);
  const activeEscalations = counters.data?.byStatus?.[IncidentStatus.Escalated as number] ?? escalations.length;

  const ageFor = (iso: string | undefined): string => {
    if (!iso) return '—';
    const t = Date.parse(iso);
    if (Number.isNaN(t)) return '—';
    const diff = Date.now() - t;
    const days = Math.floor(diff / 86_400_000);
    const hours = Math.floor((diff % 86_400_000) / 3_600_000);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h`;
    return `${Math.floor(diff / 60_000)}m`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700">
            Governance · Active escalations
          </p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-slate-900">
            Escalation register
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Every incident currently in <Badge tone="danger">Escalated</Badge> state.
            Open one to review the audit timeline and step in to resolve it.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="warning" className="px-2.5 py-1 text-[12px]">
            <AlertOctagon className="mr-1 inline-block h-3 w-3" />
            {activeEscalations.toLocaleString()} active
          </Badge>
          <button
            onClick={() => {
              counters.refetch();
              escalatedQuery.refetch();
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            aria-label="Refresh escalation register"
          >
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5',
                (counters.isFetching || escalatedQuery.isFetching) && 'animate-spin',
              )}
            />
            Refresh
          </button>
        </div>
      </header>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Open escalations</h2>
          <Badge tone="info">{escalations.length} on screen</Badge>
        </CardHeader>
        <CardBody className="overflow-x-auto p-0">
          {counters.isLoading || escalatedQuery.isLoading ? (
            <LoadingState label="Loading escalations…" />
          ) : counters.error ? (
            <div className="p-4">
              <ErrorState message={(counters.error as Error).message} />
            </div>
          ) : escalatedQuery.error ? (
            <div className="p-4">
              <ErrorState message={(escalatedQuery.error as Error).message} />
            </div>
          ) : escalations.length === 0 ? (
            <EmptyEscalations />
          ) : (
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-2 font-semibold">Reference</th>
                  <th className="px-4 py-2 font-semibold">Severity</th>
                  <th className="px-4 py-2 font-semibold">Category</th>
                  <th className="px-4 py-2 font-semibold">Status</th>
                  <th className="px-4 py-2 font-semibold">Submitted</th>
                  <th className="px-4 py-2 font-semibold">Age</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {escalations.map((row) => {
                  const sev = SEVERITY_LABELS[row.severity as number] ?? '—';
                  const sevTone = SEVERITY_TONE[row.severity as number] ?? 'info';
                  const stat = INCIDENT_STATUS_LABELS[row.status as number] ?? '—';
                  const statTone = INCIDENT_STATUS_TONE[row.status as number] ?? 'neutral';
                  return (
                    <tr
                      key={row.reference}
                      className="border-b border-slate-100 last:border-0 transition-colors hover:bg-amber-50/40"
                    >
                      <td className="px-4 py-2.5">
                        <Link
                          to={`/incidents/${row.reference}/overview`}
                          className="font-mono text-[12px] font-semibold text-brand-700 hover:underline"
                        >
                          {row.reference}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge tone={sevTone}>{sev}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {CATEGORY_LABELS[row.category as number] ?? '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge tone={statTone}>{stat}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-[12px] text-slate-500">
                        {row.submittedAtUtc
                          ? new Date(row.submittedAtUtc).toLocaleString(undefined, {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })
                          : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-[12px] font-medium text-amber-700">
                        {ageFor(row.submittedAtUtc)}
                      </td>
                      <td className="px-2 py-2.5">
                        <Link
                          to={`/incidents/${row.reference}/overview`}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[12px] font-medium text-amber-800 transition-colors hover:bg-amber-100"
                          aria-label={`Step in for ${row.reference}`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Step in
                          <ChevronRight className="h-3 w-3" />
                        </Link>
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

function EmptyEscalations() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
        <ShieldCheck className="h-5 w-5" />
      </div>
      <p className="text-[13px] font-semibold text-slate-800">
        No active escalations
      </p>
      <p className="max-w-md text-[12px] text-slate-500">
        When a Resolver escalates an incident, it will appear here so an
        Administrator or Governance reviewer can step in to resolve it.
      </p>
      <Link to="/governance">
        <Button variant="secondary" size="sm">
          Open governance dashboard
        </Button>
      </Link>
    </div>
  );
}