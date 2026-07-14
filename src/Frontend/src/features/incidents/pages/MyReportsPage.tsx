import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Filter,
  RefreshCw,
  Search,
  X,
  FilePlus2,
  MessageSquareWarning,
} from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, LoadingState, ErrorState, Button, Select } from '@/components/ui';
import { useIncidentsList } from '@/features/incidents/hooks/useIncidents';
import { LifecycleStepper } from '@/features/incidents/components/LifecycleStepper';
import {
  CATEGORY_LABELS,
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_TONE,
  SEVERITY_LABELS,
  SEVERITY_TONE,
  IncidentStatus,
  type Severity,
} from '@/lib/enums';

/**
 * My Reports — Reporter-scoped list of incidents the authenticated user has
 * submitted (PRD §15.2 — server-side RBAC; Reporters are always locked to
 * their own submissions regardless of query params).
 *
 * Filters are applied client-side so the page never needs a dedicated
 * `/my-reports` endpoint and the worker's data is filtered instantly as
 * they type. The list pulls up to 200 rows (Reporter history rarely
 * exceeds that) so the filter experience stays responsive.
 */
export function MyReportsPage() {
  const { data, isLoading, error, refetch, isFetching } = useIncidentsList({ take: 200 });

  const [expandedRef, setExpandedRef] = useState<string | null>(null);

  const [query, setQuery] = useState<string>('');
  const [severity, setSeverity] = useState<'all' | Severity>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const rows = data ?? [];
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (severity !== 'all' && (r.severity as number) !== severity) return false;
      if (statusFilter !== 'all' && String(r.status) !== statusFilter) return false;
      if (q.length > 0) {
        const haystack = `${r.reference} ${r.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [data, query, severity, statusFilter]);

  const statusOptions = useMemo(() => {
    const seen = new Set<number>();
    const opts: Array<{ value: string; label: string }> = [{ value: 'all', label: 'All statuses' }];
    for (const r of data ?? []) {
      const s = r.status as number;
      if (!seen.has(s)) {
        seen.add(s);
        opts.push({
          value: String(s),
          label: INCIDENT_STATUS_LABELS[s] ?? `Status ${s}`,
        });
      }
    }
    return opts.sort((a, b) => Number(a.value) - Number(b.value));
  }, [data]);

  const hasActiveFilters =
    query.trim().length > 0 || severity !== 'all' || statusFilter !== 'all';

  function clearFilters() {
    setQuery('');
    setSeverity('all');
    setStatusFilter('all');
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Reporter · My Reports
          </p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-slate-900">
            My reports
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            All incidents you have submitted across factories. Server-side filtering keeps every
            row scoped to your account.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="brand" className="px-2.5 py-1 text-[11px]">
            {filtered.length} of {data?.length ?? 0}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
            leftIcon={
              <RefreshCw className={isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            }
          >
            Refresh
          </Button>
          <Link to="/new">
            <Button size="sm" variant="primary" leftIcon={<FilePlus2 className="h-3.5 w-3.5" />}>
              New report
            </Button>
          </Link>
        </div>
      </header>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-2 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                <X className="h-3 w-3" /> Clear
              </button>
            ) : null}
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative sm:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Reference or description…"
                aria-label="Search reports"
                className="block w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
            </div>
            <Select
              value={String(severity)}
              onChange={(e) =>
                setSeverity(e.target.value === 'all' ? 'all' : (Number(e.target.value) as Severity))
              }
              options={[
                { value: 'all', label: 'All severities' },
                { value: '0', label: 'Low' },
                { value: '1', label: 'Medium' },
                { value: '2', label: 'High' },
                { value: '3', label: 'Critical' },
              ]}
              aria-label="Severity filter"
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={statusOptions}
              aria-label="Status filter"
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Reports</h2>
        </CardHeader>
        <CardBody className="p-0">
          {error ? (
            <div className="p-4">
              <ErrorState message={(error as Error).message || 'Failed to load incidents.'} />
            </div>
          ) : isLoading ? (
            <LoadingState label="Loading reports…" />
          ) : !data || data.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <FilePlus2 className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium text-slate-700">No reports yet</p>
              <p className="max-w-sm text-[12px] text-slate-500">
                You haven't submitted any incidents. Use the wizard to start your first report.
              </p>
              <Link to="/new" className="mt-2">
                <Button size="sm" variant="primary">
                  Start your first report
                </Button>
              </Link>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
              <p className="text-[13px] font-medium text-slate-700">
                No reports match the current filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="text-[12px] font-medium text-brand-700 hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((row) => {
                const sev = SEVERITY_LABELS[row.severity as number] ?? '—';
                const sevTone = SEVERITY_TONE[row.severity as number] ?? 'info';
                const stat = INCIDENT_STATUS_LABELS[row.status as number] ?? '—';
                const statTone = INCIDENT_STATUS_TONE[row.status as number] ?? 'neutral';
                const submitted = new Date(row.submittedAtUtc);
                const statusOrdinal = row.status as number;
                const needsResponse = statusOrdinal === IncidentStatus.PendingReporterInput;
                const isExpanded = expandedRef === row.reference;
                return (
                  <li key={row.reference} className="px-4 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/incidents/${row.reference}/overview`}
                            className="font-mono text-[12.5px] font-semibold text-brand-700 hover:underline"
                          >
                            {row.reference}
                          </Link>
                          <Badge tone={sevTone}>{sev}</Badge>
                          <Badge tone={statTone}>{stat}</Badge>
                          {needsResponse ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              <MessageSquareWarning className="h-3 w-3" />
                              Needs more info from you
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[14px] font-semibold text-slate-900" title={row.description}>
                          {row.description || CATEGORY_LABELS[row.category as number] || 'Incident'}
                        </p>
                        <p className="text-[12px] text-slate-500">
                          {CATEGORY_LABELS[row.category as number] ?? '—'} · Submitted{' '}
                          <time dateTime={row.submittedAtUtc}>
                            {submitted.toLocaleString(undefined, {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </time>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {needsResponse ? (
                          <Link to={`/incidents/${row.reference}/comments`}>
                            <Button size="sm" variant="primary">
                              Respond now
                            </Button>
                          </Link>
                        ) : null}
                        <Link to={`/incidents/${row.reference}/overview`}>
                          <Button size="sm" variant="secondary">
                            View details
                          </Button>
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRef((cur) => (cur === row.reference ? null : row.reference))
                          }
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                          aria-label={isExpanded ? 'Hide timeline' : 'Show timeline'}
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    {isExpanded ? (
                      <div className="mt-4 rounded-md border border-slate-100 bg-slate-50 px-3 py-3">
                        <LifecycleStepper status={statusOrdinal} reference={row.reference} compact />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}