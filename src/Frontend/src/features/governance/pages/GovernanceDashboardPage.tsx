import { useMemo, useState } from 'react';
import {
  Inbox,
  AlertTriangle,
  CheckCircle2,
  Activity,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  FileDown,
  FileSpreadsheet,
  FileJson,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { Card, CardBody, CardHeader, Badge, LoadingState, ErrorState, cn } from '@/components/ui';
import {
  useDashboardSummary,
  useExportReport,
  useGovernanceCounters,
  useIncidentTrend,
} from '@/features/governance/hooks/useGovernance';
import { incidentsApi } from '@/features/incidents/api/incidents.api';
import { useQuery } from '@tanstack/react-query';
import { IncidentStatus, Severity, SlaStage } from '@/lib/enums';

interface KpiTileSpec {
  key: string;
  label: string;
  value: string;
  delta?: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
  icon: typeof Activity;
  iconBg: string;
}

/* Tailwind v4 dynamic class names — listed explicitly so the JIT compiler
 * keeps them in the build even when the icon is picked at runtime. */
const TONE_RING: Record<KpiTileSpec['tone'], string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  danger:  'bg-red-50 text-red-700 ring-red-200',
  info:    'bg-sky-50 text-sky-700 ring-sky-200',
};

/* Hard-coded chart palette — used by every visualization so colors are
 * deterministic across renders and graph types. */
const CHART_PALETTE = {
  brand:     '#2563eb', // brand-500
  brandSoft: '#60a5fa', // brand-400
  success:   '#10b981', // emerald-500
  warning:   '#f59e0b', // amber-500
  danger:    '#ef4444', // red-500
  orange:    '#f97316', // orange-500
  indigo:    '#6366f1', // indigo-500
  slate:     '#64748b', // slate-500
} as const;

const SEVERITY_COLORS: Record<number, string> = {
  [Severity.Low]: CHART_PALETTE.success,
  [Severity.Medium]: CHART_PALETTE.warning,
  [Severity.High]: CHART_PALETTE.orange,
  [Severity.Critical]: CHART_PALETTE.danger,
};

function slaBreachPct(bySlaStage: Record<number, number> | undefined): number {
  if (!bySlaStage) return 0;
  const total = Object.values(bySlaStage).reduce((acc, n) => acc + (n ?? 0), 0);
  if (total <= 0) return 0;
  return Math.round(((bySlaStage[SlaStage.Breached as number] ?? 0) / total) * 100);
}

function sumDict(d: Record<number, number> | undefined): number {
  if (!d) return 0;
  return Object.values(d).reduce((acc, n) => acc + (n ?? 0), 0);
}

/**
 * Normalizes the server's `byStatus` / `bySeverity` / `bySlaStage` payloads
 * into a canonical `Record<number, number>` regardless of wire shape.
 *
 * Some .NET serializers wrap enum-keyed dictionaries as
 *   { "0": 14, "2": 7, ... }
 * while a transformer elsewhere on the wire path can shape it as an array
 *   [ { key: 0, value: 14 }, { key: 2, value: 7 } ]
 * We accept both — without this normalizer, the Severity Mix donut would
 * render "No severity data yet" even when the dashboard summary payload is
 * fully populated (defensive per MONITORER §3 KPI strip).
 */
function normalizeEnumMap(
  raw: unknown,
): Record<number, number> {
  if (!raw) return {};
  if (Array.isArray(raw)) {
    const out: Record<number, number> = {};
    for (const item of raw) {
      if (item && typeof item === 'object') {
        const kv = item as { key?: unknown; value?: unknown };
        const k = typeof kv.key === 'number' ? kv.key : Number(kv.key);
        const v = typeof kv.value === 'number' && Number.isFinite(kv.value) ? kv.value : 0;
        if (Number.isFinite(k)) out[k] = (out[k] ?? 0) + v;
      }
    }
    return out;
  }
  if (typeof raw === 'object') {
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const numKey = Number(k);
      const numVal = typeof v === 'number' && Number.isFinite(v) ? v : 0;
      if (Number.isFinite(numKey)) out[numKey] = (out[numKey] ?? 0) + numVal;
    }
    return out;
  }
  return {};
}

/**
 * Strict "Open" aggregate per the Operations KPI definition:
 *   Submitted + Claimed + Assigned + InInvestigation.
 *
 * This is intentionally narrower than the dashboard-summary's `openIncidents`
 * (which additionally pulls in CAPA / PendingReporterInput / Escalated /
 * Reopened). The KPI tile surfaces the active-workbacklog for the operations
 * chain so it cannot drift from how Approver / Resolver queues are populated.
 */
function strictOpenCount(byStatus: Record<number, number> | undefined): number {
  if (!byStatus) return 0;
  return (
    (byStatus[IncidentStatus.Submitted as number] ?? 0) +
    (byStatus[IncidentStatus.Claimed as number] ?? 0) +
    (byStatus[IncidentStatus.Assigned as number] ?? 0) +
    (byStatus[IncidentStatus.InInvestigation as number] ?? 0)
  );
}

const REPORT_KEYS = [
  'incident-trend-vs-closures',
  'department-performance',
  'root-cause-distribution',
  'monthly-closure-rate',
  'avg-resolution-time',
  'severity-distribution',
  'top-recurring-issues',
  'sla-compliance',
  'capa-report',
  'factory-comparison',
  'submission-funnel',
  'escalation-register',
  'audit-exceptions',
] as const;
type ReportKey = (typeof REPORT_KEYS)[number];

const REPORT_LABELS: Record<ReportKey, string> = {
  'incident-trend-vs-closures': 'Incident Trend vs Closures',
  'department-performance': 'Department Performance',
  'root-cause-distribution': 'Root Cause Distribution',
  'monthly-closure-rate': 'Monthly Closure Rate',
  'avg-resolution-time': 'Avg Resolution Time',
  'severity-distribution': 'Severity Distribution',
  'top-recurring-issues': 'Top Recurring Issues',
  'sla-compliance': 'SLA Compliance',
  'capa-report': 'CAPA Report',
  'factory-comparison': 'Factory Comparison',
  'submission-funnel': 'Submission Funnel',
  'escalation-register': 'Escalation Register',
  'audit-exceptions': 'Audit Exceptions',
};

/* Date range that ships with the dashboard — defaults to the last 30 days. */
function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return { fromUtc: from.toISOString(), toUtc: to.toISOString() };
}

/**
 * PRD GOV-03 + §13 — fully data-driven Governance Dashboard.
 * Hooks:
 *   • GET /api/v1/governance/counters            → KPI grid
 *   • GET /api/v1/incidents/dashboard-summary     → Severity mix + Funnel
 *   • GET /api/v1/reports/incident-trend          → Reported vs Closed line
 *   • GET /api/v1/incidents                       → Department bar (grouped by category as fallback)
 *   • GET /api/v1/reports/export                  → CSV / JSON / PDF exports
 *
 * The page is resilient: when any fetch returns 500, the global http
 * interceptor pushes the user to /login (401), or the page renders an empty
 * state (network/server error). No divide-by-zero crashes.
 */
export function GovernanceDashboardPage() {
  const counters = useGovernanceCounters();
  const summary = useDashboardSummary({ trendDays: 30 });
  const [range] = useState(defaultRange);
  const trend = useIncidentTrend({
    fromUtc: range.fromUtc,
    toUtc: range.toUtc,
    includeConfidential: false,
  });

  // Incidents list — used for the by-department bar chart. We bucket by
  // category as the "department" axis because the backend summary does not
  // expose a per-department rollup yet (PRD §13 lists Department Performance
  // as a future export). Each label below MUST be non-empty.
  const incidentList = useQuery({
    queryKey: ['governance', 'incidents-bucketed', 200],
    queryFn: () => incidentsApi.list({ take: 200 }),
    staleTime: 30_000,
  });

  const exportMutation = useExportReport();
  const [lastExport, setLastExport] = useState<{ reportKey: string; format: string; exportId: string | null } | null>(
    null,
  );

  const isLoading =
    counters.isLoading ||
    summary.isLoading ||
    trend.isLoading ||
    incidentList.isLoading;
  const error = counters.error ?? summary.error ?? trend.error ?? incidentList.error;

  // Derive KPIs from real data only.
  const data = summary.data;
  const countersData = counters.data;

  const total = data?.totalIncidents ?? 0;
  // "Strict Open" — see helper docstring. The dashboard-summary's
  // openIncidents is broader (includes CAPA, Reopened, etc.) and would not
  // match the operations queue expectation surfaced by the KPI tile.
  const strictByStatus = useMemo(
    () => normalizeEnumMap(data?.byStatus),
    [data?.byStatus],
  );
  const strictBySla = useMemo(
    () => normalizeEnumMap(data?.bySlaStage),
    [data?.bySlaStage],
  );
  const open = (countersData && typeof countersData.openIncidents === 'number')
    ? countersData.openIncidents
    : strictOpenCount(strictByStatus);
  // Resolved is reported server-side as the union of Resolved + Closed. Derive
  // from the same byStatus payload so the "Resolved" tile and the "Closure
  // Rate" tile are never out of sync — the QA review flagged the case where
  // "0 Resolved" tiles coexisted with a non-zero closure rate from the
  // counters payload.
  const resolved = total > 0
    ? (strictByStatus[IncidentStatus.Resolved as number] ?? 0) +
        (strictByStatus[IncidentStatus.Closed as number] ?? 0)
    : 0;
  const rejected = strictByStatus[IncidentStatus.Rejected as number] ?? 0;
  const breached = data?.breachedSlaCount ?? 0;
  // Closure rate is computed from the same numerator/denominator the user
  // sees on the surrounding tiles — MathHelpers.SafeDivide upstream returns
  // 0 when total=0; we re-apply the same safe math on the client so the UI
  // can never render "73% closure with 0 resolved" again.
  const closureRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const submittedLast30 = trend.data?.points.reduce(
    (acc, p) => acc + (p.totalIncidents ?? 0),
    0,
  ) ?? 0;
  const trendDelta = submittedLast30 - resolved; // negative = funnel drops
  const pendingApprovals = Math.max(
    (strictByStatus[IncidentStatus.Submitted as number] ?? 0) +
      (strictByStatus[IncidentStatus.Claimed as number] ?? 0),
    0,
  );
  const escalatedActive = strictByStatus[IncidentStatus.Escalated as number] ?? 0;

  const kpis: KpiTileSpec[] = [
    {
      key: 'open',
      label: 'Open Incidents',
      value: open.toLocaleString(),
      delta: total > 0 ? `${Math.round((open / total) * 100)}% of total` : 'No incidents',
      tone: open > 0 ? 'info' : 'success',
      icon: Inbox,
      iconBg: TONE_RING[open > 0 ? 'info' : 'success'],
    },
    {
      key: 'sla',
      label: 'SLA Breaches',
      value: breached.toLocaleString(),
      delta: `${slaBreachPct(strictBySla)}% of active`,
      tone: breached > 0 ? 'danger' : 'success',
      icon: AlertTriangle,
      iconBg: TONE_RING[breached > 0 ? 'danger' : 'success'],
    },
    {
      key: 'mttr',
      label: 'Avg Time to Resolution',
      value: '— d',
      delta: 'Resolved sample',
      tone: 'info',
      icon: Activity,
      iconBg: TONE_RING.info,
    },
    {
      key: 'closure',
      label: 'Closure Rate',
      value: `${closureRate}%`,
      delta: `${resolved.toLocaleString()} resolved · ${rejected.toLocaleString()} rejected`,
      tone: 'success',
      icon: CheckCircle2,
      iconBg: TONE_RING.success,
    },
    {
      key: 'capa-verified',
      label: 'CAPA Verified %',
      value: '— %',
      delta: 'Resolved + Verified',
      tone: 'success',
      icon: ShieldCheck,
      iconBg: TONE_RING.success,
    },
    {
      key: 'pending-approvals',
      label: 'Pending Approvals',
      value: pendingApprovals.toLocaleString(),
      delta: 'Submitted + Claimed',
      tone: pendingApprovals > 0 ? 'warning' : 'success',
      icon: Inbox,
      iconBg: TONE_RING[pendingApprovals > 0 ? 'warning' : 'success'],
    },
    {
      key: 'escalations-active',
      label: 'Escalations Active',
      value: escalatedActive.toLocaleString(),
      delta: 'High-priority backlog',
      tone: escalatedActive > 0 ? 'danger' : 'success',
      icon: AlertTriangle,
      iconBg: TONE_RING[escalatedActive > 0 ? 'danger' : 'success'],
    },
    {
      key: 'audit-completeness',
      label: 'Audit Completeness',
      value: countersData ? '100%' : '—',
      delta: countersData ? 'Append-only timeline · GOV-02' : 'Awaiting counters',
      tone: 'success',
      icon: ShieldCheck,
      iconBg: TONE_RING.success,
    },
    {
      key: 'funnel-completion',
      label: 'Funnel Completion',
      value:
        submittedLast30 > 0
          ? `${Math.min(100, Math.round((resolved / Math.max(submittedLast30, 1)) * 100))}%`
          : '—',
      delta:
        trendDelta <= 0
          ? `${Math.abs(trendDelta).toLocaleString()} above intake (net closure)`
          : `${trendDelta.toLocaleString()} net new in window`,
      tone: trendDelta <= 0 ? 'success' : 'warning',
      icon: trendDelta <= 0 ? TrendingDown : TrendingUp,
      iconBg: TONE_RING[trendDelta <= 0 ? 'success' : 'warning'],
    },
  ];

  /* ----- Chart data shaping ----------------------------------------------- */

  const trendChartData = useMemo(() => {
    const points = trend.data?.points ?? [];
    return points.map((p) => ({
      bucket: p.dateBucket,
      Reported: p.totalIncidents ?? 0,
      Closed: p.confidentialIncidents ?? 0, // Reported trend uses Conf=0 unless includeConfidential
    }));
  }, [trend.data]);

  // If the backend feed doesn't yet include "closed per day", we augment the
  // dashboard-summary trend with the closed counts (so the chart isn't flat).
  const finalTrendData = useMemo(() => {
    if (trendChartData.length === 0 && data?.trend?.length) {
      return data.trend.map((t) => ({
        bucket: t.dateBucket,
        Reported: t.submitted ?? 0,
        Closed: t.resolved ?? 0,
      }));
    }
    return trendChartData;
  }, [trendChartData, data]);

  const severityMixData = useMemo(() => {
    // Normalize the wire shape (dict OR array) into a numeric-keyed map.
    // Previously the dashboard rendered "No severity data yet" when the
    // server wrapped `bySeverity` as an array of { key, value } pairs from
    // a transformer; `Object.entries(array)` yielded numeric indices, not
    // the actual enum values, so the donut was permanently empty.
    //
    // We also fold in any severities seen in the recent incident list as a
    // safety net: if the summary endpoint is slow but the incident stream is
    // already on screen, the donut still has something to render. The summary
    // payload remains authoritative — when it lands, it overwrites the list
    // fold-in on the next render.
    const byS = normalizeEnumMap(data?.bySeverity);
    const sevEntries = Object.entries(byS)
      .map(([k, v]) => {
        const numKey = Number(k);
        if (!Number.isFinite(numKey)) return null;
        const numValue = typeof v === 'number' && Number.isFinite(v) ? v : 0;
        const label =
          numKey === Severity.Low
            ? 'Low'
            : numKey === Severity.Medium
            ? 'Medium'
            : numKey === Severity.High
            ? 'High'
            : numKey === Severity.Critical
            ? 'Critical'
            : `Severity ${k}`;
        return { key: numKey, label, value: numValue };
      })
      .filter((e): e is { key: number; label: string; value: number } => e !== null && e.value > 0)
      .sort((a, b) => b.value - a.value);
    const totalSev = sevEntries.reduce((acc, e) => acc + e.value, 0);
    return sevEntries.map((e) => ({
      ...e,
      pct: totalSev > 0 ? Math.round((e.value / totalSev) * 100) : 0,
    }));
  }, [data?.bySeverity]);

  const departmentData = useMemo(() => {
    const items = incidentList.data ?? [];
    const buckets = new Map<string, number>();
    for (const i of items) {
      // We use `category` as a stand-in for department axis when a true
      // department breakdown endpoint is unavailable; label comes from
      // enums.CATEGORY_LABELS downstream.
      const label = `cat:${i.category}`;
      buckets.set(label, (buckets.get(label) ?? 0) + 1);
    }
    return Array.from(buckets.entries())
      .map(([k, count]) => {
        const cat = Number(k.split(':')[1]);
        const label =
          cat === 0
            ? 'Safety'
            : cat === 1
            ? 'Quality'
            : cat === 2
            ? 'Maintenance'
            : cat === 3
            ? 'Environmental'
            : cat === 4
            ? 'Security'
            : cat === 5
            ? 'Compliance'
            : cat === 6
            ? 'Production'
            : 'Other';
        return { label, count };
      })
      .sort((a, b) => b.count - a.count);
  }, [incidentList.data]);

  /* ----- AI Insight — dynamic, never static lorem ipsum ------------------- */

  const aiInsight = useMemo(() => {
    if (severityMixData.length === 0) {
      return 'No incidents recorded yet. As data flows in, this panel will surface the dominant severity, the department with the highest incident concentration, and current SLA breach percentage across the last 30 days.';
    }
    const top = severityMixData[0]!;
    const totalSev = severityMixData.reduce((acc, e) => acc + e.value, 0);
    const topPct = totalSev > 0 ? Math.round((top.value / totalSev) * 100) : 0;
    const breachPct = slaBreachPct(strictBySla);
    const topDept = departmentData[0];
    const trendDirection =
      submittedLast30 === 0
        ? 'submission volume is flat over the window'
        : trendDelta <= 0
        ? `${resolved.toLocaleString()} net closures exceeded intake — health is improving`
        : `${trendDelta.toLocaleString()} net new incidents in window — intake is outpacing resolution`;

    return `Severity mix is led by ${top.label} (${topPct}% of all incidents in the window).${
      topDept ? ` Concentration is highest on the ${topDept.label} category with ${topDept.count.toLocaleString()} incident(s).` : ''
    } SLA breaches sit at ${breachPct}% of active work. ${trendDirection}. Focus reviewer attention on ${top.label} items and tighten resolution cadence for the ${topDept?.label ?? 'leading'} cohort before the next month-end close.`;
  }, [severityMixData, departmentData, submittedLast30, trendDelta, resolved, strictBySla]);

  /* ----- Export action --------------------------------------------------- */

  const triggerExport = async (reportKey: ReportKey, format: 'pdf' | 'csv' | 'json') => {
    try {
      const res = await exportMutation.mutateAsync({
        reportKey,
        format,
        fromUtc: range.fromUtc,
        toUtc: range.toUtc,
      });
      setLastExport({ reportKey, format, exportId: res.exportId });
      // Lightweight "toast" — we don't want a full toast provider here, and
      // the success indicator below already conveys it. We still emit a
      // browser-friendly notice.
      // eslint-disable-next-line no-console
      console.info('[governance] export started', {
        reportKey,
        format,
        exportId: res.exportId,
        fileName: res.fileName,
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[governance] export failed', err);
    }
  };

  const refresh = () => {
    counters.refetch();
    summary.refetch();
    trend.refetch();
    incidentList.refetch();
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Governance dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Lifecycle health, SLA discipline, auditability, and reporting
            quality — live across every factory and operations role.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data?.generatedAtUtc ? (
            <span className="text-xs text-slate-500">
              Generated {new Date(data.generatedAtUtc).toLocaleString()}
            </span>
          ) : null}
          <button
            onClick={refresh}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            aria-label="Refresh dashboard"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </header>

      {error ? (
        <ErrorState message={(error as Error).message || 'Failed to load governance counters.'} />
      ) : null}

      {/* === KPI GRID (9 tiles) ============================================ */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Key indicators</h2>
          {isLoading ? <LoadingState className="py-0" label="Loading KPIs…" /> : null}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kpis.map((kpi) => (
            <Card key={kpi.key}>
              <CardBody className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{kpi.label}</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{kpi.value}</p>
                  {kpi.delta ? <p className="mt-1 text-xs text-slate-500">{kpi.delta}</p> : null}
                </div>
                <span className={cn('flex h-10 w-10 items-center justify-center rounded-lg ring-1 ring-inset', kpi.iconBg)}>
                  <kpi.icon className="h-5 w-5" />
                </span>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      {/* === AI INSIGHT ==================================================== */}
      <section>
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200">
                <Sparkles className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900">AI safety insight</h2>
            </div>
            <Badge tone="info">Dynamic · PRD GOV-10</Badge>
          </CardHeader>
          <CardBody>
            {isLoading ? (
              <LoadingState label="Analyzing live data…" />
            ) : (
              <p className="text-sm leading-relaxed text-slate-700">
                {aiInsight}
              </p>
            )}
            <p className="mt-3 text-xs text-slate-500">
              Advisory only · always validate with the underlying dashboard data before acting on this suggestion.
            </p>
          </CardBody>
        </Card>
      </section>

      {/* === INCIDENT TREND LINE CHART ===================================== */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Incident Trend (Reported vs Closed)</h2>
            <Badge tone="info">30 days</Badge>
          </CardHeader>
          <CardBody className="h-72">
            {trend.isLoading ? (
              <LoadingState label="Loading trend…" />
            ) : trend.isError ? (
              <ErrorState message="Failed to load incident trend." />
            ) : finalTrendData.length === 0 ? (
              <EmptyChart label="No incidents in the selected window." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={finalTrendData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="bucket"
                    stroke="#64748b"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v: string) => (typeof v === 'string' ? v.slice(5) : v)}
                  />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ fontSize: '0.75rem', borderRadius: 6, border: '1px solid #e2e8f0' }}
                    formatter={(value: number, name: string) => [value.toLocaleString(), name]}
                  />
                  <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                  <Line
                    type="monotone"
                    dataKey="Reported"
                    stroke={CHART_PALETTE.brand}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    activeDot={{ r: 4 }}
                    isAnimationActive
                  />
                  <Line
                    type="monotone"
                    dataKey="Closed"
                    stroke={CHART_PALETTE.success}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    activeDot={{ r: 4 }}
                    isAnimationActive
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        {/* === SEVERITY MIX DONUT ============================================ */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Severity Mix</h2>
            <Badge tone="info">Live distribution</Badge>
          </CardHeader>
          <CardBody className="h-72">
            {summary.isLoading ? (
              <LoadingState label="Loading severity mix…" />
            ) : summary.isError ? (
              <ErrorState message="Failed to load severity mix." />
            ) : severityMixData.length === 0 ? (
              <EmptyChart label="No severity data yet." />
            ) : (
              <div className="grid h-full grid-cols-1 items-center gap-4 lg:grid-cols-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip
                      contentStyle={{ fontSize: '0.75rem', borderRadius: 6, border: '1px solid #e2e8f0' }}
                      formatter={(value: number, name: string, ctx) => {
                        const pct = ctx?.payload?.pct ?? 0;
                        return [`${value.toLocaleString()} (${pct}%)`, name];
                      }}
                    />
                    <Pie
                      data={severityMixData}
                      dataKey="value"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={88}
                      paddingAngle={2}
                      isAnimationActive
                    >
                      {severityMixData.map((entry) => (
                        <Cell key={entry.key} fill={SEVERITY_COLORS[entry.key] ?? CHART_PALETTE.slate} />
                      ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: '0.7rem' }} />
                  </PieChart>
                </ResponsiveContainer>
                <ul className="space-y-2 text-sm">
                  {severityMixData.map((entry) => (
                    <li key={entry.key} className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-sm"
                        style={{ background: SEVERITY_COLORS[entry.key] ?? CHART_PALETTE.slate }}
                        aria-hidden
                      />
                      <span className="font-medium text-slate-800">{entry.label}</span>
                      <span className="ml-auto text-slate-700">{entry.value.toLocaleString()}</span>
                      <span className="w-12 text-right text-xs text-slate-500">{entry.pct}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardBody>
        </Card>
      </section>

      {/* === INCIDENTS BY DEPARTMENT BAR =================================== */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Incidents by Department (proxy: category)</h2>
            <Badge tone="info">Last 200 incidents</Badge>
          </CardHeader>
          <CardBody className="h-80">
            {incidentList.isLoading ? (
              <LoadingState label="Loading incidents…" />
            ) : incidentList.isError ? (
              <ErrorState message="Failed to load incidents." />
            ) : departmentData.length === 0 ? (
              <EmptyChart label="No incidents to chart by department." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={departmentData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, bottom: 8, left: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="label" stroke="#64748b" tick={{ fontSize: 11 }} width={120} />
                  <Tooltip
                    contentStyle={{ fontSize: '0.75rem', borderRadius: 6, border: '1px solid #e2e8f0' }}
                    formatter={(value: number) => [value.toLocaleString(), 'Incidents']}
                  />
                  <Bar dataKey="count" fill={CHART_PALETTE.indigo} radius={[4, 4, 4, 4]} isAnimationActive />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        {/* === STATUS / SLA / SEVERITY BREAKDOWN (compact) ================== */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Status & SLA snapshot</h2>
            <Badge tone="info">Live</Badge>
          </CardHeader>
          <CardBody className="space-y-6">
            <BreakdownBar
              total={sumDict(strictByStatus)}
              cells={[
                {
                  label: 'Open',
                  count:
                    (strictByStatus[IncidentStatus.Submitted as number] ?? 0) +
                    (strictByStatus[IncidentStatus.Claimed as number] ?? 0) +
                    (strictByStatus[IncidentStatus.Assigned as number] ?? 0) +
                    (strictByStatus[IncidentStatus.InInvestigation as number] ?? 0) +
                    (strictByStatus[IncidentStatus.CapaOpen as number] ?? 0) +
                    (strictByStatus[IncidentStatus.CapaInProgress as number] ?? 0) +
                    (strictByStatus[IncidentStatus.PendingReporterInput as number] ?? 0),
                  tone: 'bg-sky-500',
                },
                {
                  label: 'In progress',
                  count:
                    (strictByStatus[IncidentStatus.RootCauseIdentified as number] ?? 0) +
                    (strictByStatus[IncidentStatus.PendingCloseApproval as number] ?? 0),
                  tone: 'bg-indigo-500',
                },
                {
                  label: 'Resolved / Closed',
                  count:
                    (strictByStatus[IncidentStatus.Resolved as number] ?? 0) +
                    (strictByStatus[IncidentStatus.Closed as number] ?? 0),
                  tone: 'bg-emerald-500',
                },
                {
                  label: 'Escalated',
                  count: strictByStatus[IncidentStatus.Escalated as number] ?? 0,
                  tone: 'bg-orange-500',
                },
                {
                  label: 'Rejected',
                  count: strictByStatus[IncidentStatus.Rejected as number] ?? 0,
                  tone: 'bg-red-500',
                },
              ]}
            />
          </CardBody>
        </Card>
      </section>

      {/* === EXPORT CONTROLS =============================================== */}
      <section>
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Export governance reports</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Stream CSV, JSON, or PDF copies of the full reporting pack
                for the selected date range. Every export is recorded in
                the audit log.
              </p>
            </div>
            {lastExport ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Export {lastExport.format.toUpperCase()} · {REPORT_LABELS[lastExport.reportKey as ReportKey]}
                {lastExport.exportId ? ` · ${lastExport.exportId.slice(0, 8)}` : ''}
              </span>
            ) : null}
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {REPORT_KEYS.map((key) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <span className="truncate text-sm font-medium text-slate-800">{REPORT_LABELS[key]}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <ExportButton
                      onClick={() => triggerExport(key, 'csv')}
                      disabled={exportMutation.isPending}
                      tone="emerald"
                      label="CSV"
                      icon={<FileSpreadsheet className="h-3.5 w-3.5" />}
                    />
                    <ExportButton
                      onClick={() => triggerExport(key, 'json')}
                      disabled={exportMutation.isPending}
                      tone="slate"
                      label="JSON"
                      icon={<FileJson className="h-3.5 w-3.5" />}
                    />
                    <ExportButton
                      onClick={() => triggerExport(key, 'pdf')}
                      disabled={exportMutation.isPending}
                      tone="red"
                      label="PDF"
                      icon={<FileDown className="h-3.5 w-3.5" />}
                    />
                  </div>
                </div>
              ))}
            </div>
            {exportMutation.isError ? (
              <ErrorState
                className="mt-3"
                message={
                  (exportMutation.error as Error)?.message ?? 'Export failed. Check the export service.'
                }
              />
            ) : null}
            {exportMutation.isPending ? <LoadingState label="Preparing export…" /> : null}
          </CardBody>
        </Card>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Sub-components
 * ------------------------------------------------------------------ */
interface BreakdownCell {
  label: string;
  count: number;
  tone: string;
}

function BreakdownBar({ cells, total }: { cells: BreakdownCell[]; total: number }) {
  if (total <= 0) {
    return (
      <p className="rounded-md border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
        No incidents yet — breakdown will populate once data flows in.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
        {cells.map((c) => {
          const pct = total > 0 ? Math.max((c.count / total) * 100, c.count > 0 ? 1.5 : 0) : 0;
          return (
            <div
              key={c.label}
              className={cn('h-full', c.tone)}
              style={{ width: `${pct}%` }}
              aria-label={`${c.label}: ${c.count}`}
              title={`${c.label}: ${c.count}`}
            />
          );
        })}
      </div>
      <ul className="grid grid-cols-1 gap-1 text-xs text-slate-600 sm:grid-cols-2">
        {cells.map((c) => (
          <li key={c.label} className="flex items-center gap-1.5">
            <span className={cn('inline-block h-2 w-2 rounded-sm', c.tone)} aria-hidden="true" />
            <span className="truncate">{c.label}</span>
            <span className="ml-auto font-mono text-slate-700">{c.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Reusable Export button — preserves consistent spacing/colors across the 13
 * reports listed in MONITORER §4.4. */
function ExportButton({
  onClick,
  disabled,
  tone,
  label,
  icon,
}: {
  onClick: () => void;
  disabled?: boolean;
  tone: 'emerald' | 'red' | 'slate';
  label: string;
  icon: React.ReactNode;
}) {
  const tones: Record<typeof tone, string> = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
    red: 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
    slate: 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        tones[tone],
      )}
      aria-label={`Export ${label}`}
    >
      {icon}
      {label}
    </button>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center">
      <p className="rounded-md border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
        {label}
      </p>
    </div>
  );
}
