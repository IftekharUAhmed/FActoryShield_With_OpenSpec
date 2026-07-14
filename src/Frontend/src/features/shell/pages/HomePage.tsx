import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  QrCode,
  PlusCircle,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Activity,
  Hourglass,
  CircleSlash,
  Search,
  CloudOff,
  Lightbulb,
  ChevronRight,
  FileText,
  ListChecks,
  GitBranch,
  AlertOctagon,
  Inbox,
  Wrench,
  Clock,
  Zap,
  TrendingUp,
  BarChart3,
  CalendarClock,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { Card, CardBody, CardHeader, Badge, LoadingState, ErrorState, Button, cn } from '@/components/ui';
import { useGovernanceCounters } from '@/features/governance/hooks/useGovernance';
import { useIncidentsList } from '@/features/incidents/hooks/useIncidents';
import { useReporterSummary, summaryOrEmpty } from '@/features/incidents/hooks/useReporterSummary';
import { useResolverAssignments } from '@/features/resolver/hooks/useResolver';
import { LifecycleStepper } from '@/features/incidents/components/LifecycleStepper';
import { ApproverHome } from '@/features/approvals/pages/ApproverHome';
import { getAllDrafts, type PersistedDraft } from '@/lib/idb';
import {
  CATEGORY_LABELS,
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_TONE,
  IncidentStatus,
  SEVERITY_LABELS,
  SEVERITY_TONE,
  SLA_STAGE_LABELS,
  SLA_TONE,
  SlaStage,
} from '@/lib/enums';
import type { AssignmentSummary } from '@/features/resolver/api/resolver.api';

/**
 * Persona-aware landing page.
 *
 * Pixel-perfect Figma alignment for the Reporter branch
 * (`reporter_01.png` / `reporter_02.png`):
 *   - Blue gradient hero card with "Report an Incident Now" CTA.
 *   - 4-up KPI strip: Total Submitted / Under Review / In Progress / Closed.
 *   - "My Recent Reports" list with status badges + lifecycle stepper.
 *   - Right-rail: Track by Code, Offline Drafts, Reporting Tips.
 *
 * Other personas reuse the legacy summary cards (Approver / Resolver /
 * Governance / Admin).
 */
export function HomePage() {
  const active = useAppStore((s) => s.persona.active);
  const user = useAppStore((s) => s.auth.user);

  const hasApproverRole = user?.roles?.includes('Approver') === true;
  const hasResolverRole = user?.roles?.includes('Resolver') === true;
  const hasGovernanceRole = user?.roles?.includes('MonitoringGovernance') === true;

  const showApprover = active === 'Approver' || (active === 'Administrator' && hasApproverRole);
  const showResolver = active === 'Resolver' || (active === 'Administrator' && hasResolverRole);
  const showGovernance =
    active === 'MonitoringGovernance' ||
    (active === 'Administrator' && (hasGovernanceRole || (!hasApproverRole && !hasResolverRole)));

  return (
    <div className="space-y-6">
      {showApprover ? <ApproverHome displayName={user?.displayName ?? 'there'} /> : null}
      {showResolver ? <ResolverDashboard /> : null}
      {showGovernance ? <GovernanceSummary /> : null}
      {active === 'Administrator' && !hasApproverRole ? <AdminOverview /> : null}
      {(active === 'Reporter' || active === 'System' || !active) ? (
        <ReporterHome displayName={user?.displayName ?? 'there'} />
      ) : null}
    </div>
  );
}

/* ====================================================================== *
 *  REPORTER HOME — Figma reporter_01/02 alignment
 * ====================================================================== */

interface StatusBucket {
  key: string;
  label: string;
  icon: typeof Hourglass;
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  statusOrdinals: number[];
}

const REPORTER_STATUS_BUCKETS: StatusBucket[] = [
  { key: 'submitted', label: 'Submitted',       icon: Hourglass,     tone: 'info',    statusOrdinals: [IncidentStatus.Submitted] },
  { key: 'approved',  label: 'Approved',        icon: CheckCircle2,  tone: 'success', statusOrdinals: [IncidentStatus.Approved] },
  { key: 'in_inv',    label: 'In Investigation',icon: Activity,      tone: 'info',    statusOrdinals: [IncidentStatus.Assigned, IncidentStatus.InInvestigation, IncidentStatus.RootCauseIdentified, IncidentStatus.CapaOpen, IncidentStatus.CapaInProgress] },
  { key: 'resolved',  label: 'Resolved',        icon: ShieldCheck,   tone: 'success', statusOrdinals: [IncidentStatus.Resolved, IncidentStatus.Closed] },
  { key: 'rejected',  label: 'Rejected',        icon: XCircle,       tone: 'danger',  statusOrdinals: [IncidentStatus.Rejected] },
  { key: 'escalated', label: 'Escalated',       icon: AlertTriangle, tone: 'warning', statusOrdinals: [IncidentStatus.Escalated] },
];

function ReporterHome({ displayName }: { displayName: string }) {
  const { data, isLoading, error } = useIncidentsList({ take: 100 });
  const { data: summaryData, isLoading: summaryLoading, error: summaryError } = useReporterSummary();
  const navigate = useNavigate();

  const greeting = useGreeting();
  const myReports = data ?? [];
  const summary = summaryOrEmpty(summaryData);
  const thisWeek = summary.totalThisWeek;
  const awaiting = summary.awaitingReview;

  // Local offline drafts summary — read straight from IndexedDB.
  const [draftRows, setDraftRows] = useState<PersistedDraft[]>([]);
  useEffect(() => {
    let cancelled = false;
    void getAllDrafts()
      .then((rows) => {
        if (!cancelled) setDraftRows(rows);
      })
      .catch(() => {
        if (!cancelled) setDraftRows([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Figma-aligned 4-up counters (Total Submitted, Under Review, In Progress, Closed)
  const inProgressCount = useMemo(() => {
    return myReports.filter((r) => {
      const s = r.status as number;
      return (
        s === IncidentStatus.Assigned ||
        s === IncidentStatus.InInvestigation ||
        s === IncidentStatus.RootCauseIdentified ||
        s === IncidentStatus.CapaOpen ||
        s === IncidentStatus.CapaInProgress
      );
    }).length;
  }, [myReports]);

  const closedCount = useMemo(() => {
    return myReports.filter((r) => {
      const s = r.status as number;
      return s === IncidentStatus.Resolved || s === IncidentStatus.Closed;
    }).length;
  }, [myReports]);

  const tiles = [
    { key: 'total', label: 'Total Submitted', value: myReports.length, icon: FileText, tone: 'brand' as const },
    { key: 'review', label: 'Under Review', value: awaiting, icon: Hourglass, tone: 'warning' as const },
    { key: 'progress', label: 'In Progress', value: inProgressCount, icon: Activity, tone: 'info' as const },
    { key: 'closed', label: 'Closed', value: closedCount, icon: ShieldCheck, tone: 'success' as const },
  ];

  return (
    <div className="space-y-6">
      {/* ---------------- Greeting strip ---------------- */}
      <Card className="overflow-hidden border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-4">
            <Avatar name={displayName} />
            <div className="space-y-1">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                {greeting}
              </p>
              <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-slate-900">
                {displayName}
              </h1>
              <p className="text-[13px] text-slate-500">
                {thisWeek} report{thisWeek === 1 ? '' : 's'} submitted this week
                <span className="mx-2 text-slate-300">·</span>
                <span className="font-medium text-slate-700">{awaiting}</span> awaiting review or action
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="info" className="px-2.5 py-1 text-[11px]">
              <CircleSlash className="h-3 w-3" />
              Persona · Reporter
            </Badge>
          </div>
        </div>
      </Card>

      {/* ---------------- Hero CTA (Figma reporter_01) ---------------- */}
      <HeroCta />

      {summaryError ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          Couldn't load your KPI summary. Showing the latest cached values.
        </div>
      ) : null}

      {/* ---------------- KPI strip (4-up, Figma reporter_01) ---------------- */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <KpiTile
            key={t.key}
            label={t.label}
            value={t.value}
            tone={t.tone}
            icon={t.icon}
            isLoading={summaryLoading}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* ---------------- Recent reports ---------------- */}
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-500" />
                <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
                  My Recent Reports
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {myReports.length}
                </span>
              </div>
              <Link
                to="/reports"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-700 hover:underline"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardBody className="p-0">
              {error ? (
                <div className="p-4">
                  <ErrorState message={(error as Error).message} />
                </div>
              ) : isLoading ? (
                <LoadingState label="Loading reports…" />
              ) : myReports.length === 0 ? (
                <EmptyReporterState />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {myReports.slice(0, 5).map((row) => {
                    const sev = SEVERITY_LABELS[row.severity as number] ?? '—';
                    const sevTone = SEVERITY_TONE[row.severity as number] ?? 'info';
                    const stat = INCIDENT_STATUS_LABELS[row.status as number] ?? '—';
                    const statTone = INCIDENT_STATUS_TONE[row.status as number] ?? 'neutral';
                    return (
                      <li key={row.reference} className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <Link
                            to={`/incidents/${row.reference}/overview`}
                            className="min-w-0 flex-1 space-y-1 hover:underline"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[12px] font-semibold text-blue-700">
                                {row.reference}
                              </span>
                              <Badge tone={sevTone}>{sev}</Badge>
                              <Badge tone={statTone}>{stat}</Badge>
                            </div>
                            <p className="truncate text-[13px] font-medium text-slate-900" title={row.description}>
                              {row.description || CATEGORY_LABELS[row.category as number] || 'Incident'}
                            </p>
                          </Link>
                          <div className="flex items-center gap-2 text-[12px] text-slate-500">
                            <span>
                              {new Date(row.submittedAtUtc).toLocaleDateString(undefined, {
                                dateStyle: 'medium',
                              })}
                            </span>
                            <Link
                              to={`/incidents/${row.reference}/overview`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                              aria-label="Open incident"
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                        <div className="mt-2">
                          <LifecycleStepper status={row.status as number} reference={row.reference} compact />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* ---------------- Where my reports stand ---------------- */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
                  Where my reports stand
                </h2>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  Live counts across the lifecycle of every report you have submitted.
                </p>
              </div>
              <Badge tone="info" className="px-2 py-0.5 text-[11px]">
                {myReports.length} total
              </Badge>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                {REPORTER_STATUS_BUCKETS.map((b) => {
                  const count = myReports.filter((r) => b.statusOrdinals.includes(r.status as number)).length;
                  return (
                    <StatusTile
                      key={b.key}
                      label={b.label}
                      count={count}
                      icon={b.icon}
                      tone={b.tone}
                    />
                  );
                })}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* ---------------- Side rail (Figma reporter_01) ---------------- */}
        <aside className="space-y-4">
          <TrackByCodeCard />
          <OfflineDraftsSummaryCard drafts={draftRows} onResume={(id) => navigate(`/new?resume=${encodeURIComponent(id)}`)} />
          <ReportingTipsCard />
        </aside>
      </div>
    </div>
  );
}

function HeroCta() {
  return (
    <section className="relative overflow-hidden rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 px-6 py-6 text-white shadow-sm">
      <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-16 right-24 h-36 w-36 rounded-full bg-blue-900/20" />
      <div className="relative max-w-2xl">
        <p className="text-[12px] font-medium text-blue-100">Seen something unsafe?</p>
        <h2 className="mt-1 text-[24px] font-semibold tracking-tight">Report an Incident Now</h2>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-blue-100">
          Submit a safety, quality, maintenance, environmental, or compliance concern. Your
          draft saves automatically and can be resumed offline.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link to="/new">
            <Button variant="secondary" size="sm" leftIcon={<PlusCircle className="h-3.5 w-3.5" />}>
              Start report
            </Button>
          </Link>
          <Link to="/new?entry=qr">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<QrCode className="h-3.5 w-3.5" />}
              className="border border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              Use QR code
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

function TrackByCodeCard() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const reference = value.trim().toUpperCase();
    if (!reference) {
      setError('Enter a report reference.');
      return;
    }
    if (!/^[A-Z0-9][A-Z0-9-]{4,63}$/.test(reference)) {
      setError('Enter a valid report reference.');
      return;
    }
    setError(null);
    navigate(`/incidents/${encodeURIComponent(reference)}/overview`);
  }

  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        <Search className="h-4 w-4 text-blue-600" />
        <h2 className="text-[14px] font-semibold text-slate-900">Track by code</h2>
      </CardHeader>
      <CardBody>
        <form className="space-y-2" onSubmit={submit} noValidate>
          <input
            type="text"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            placeholder="INC-2026-XXXX"
            aria-label="Report reference code"
            aria-invalid={Boolean(error)}
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          {error ? <p className="text-[11px] text-rose-700">{error}</p> : null}
          <Button type="submit" size="sm" variant="primary" className="w-full bg-blue-600 hover:bg-blue-700">
            Track report
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function OfflineDraftsSummaryCard({
  drafts,
  onResume,
}: {
  drafts: PersistedDraft[];
  onResume: (id: string) => void;
}) {
  const visible = useMemo(
    () => [...drafts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 2),
    [drafts],
  );

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CloudOff className="h-4 w-4 text-amber-600" />
          <h2 className="text-[14px] font-semibold text-slate-900">Offline drafts</h2>
        </div>
        <Badge tone={drafts.length > 0 ? 'warning' : 'neutral'}>{drafts.length}</Badge>
      </CardHeader>
      <CardBody className="space-y-3">
        {visible.length === 0 ? (
          <p className="text-[12px] text-slate-500">No drafts saved on this device.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((draft) => (
              <li key={draft.id} className="flex items-center justify-between gap-2 py-2 first:pt-0">
                <button
                  type="button"
                  onClick={() => onResume(draft.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-[12.5px] font-medium text-slate-900">
                    {draft.preview || draft.stepLabel || `Draft ${draft.id.slice(0, 8)}`}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Step {draft.step ?? 1} of {draft.totalSteps ?? 8}
                  </p>
                </button>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </li>
            ))}
          </ul>
        )}
        <Link to="/drafts" className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-700 hover:underline">
          Manage drafts <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardBody>
    </Card>
  );
}

function ReportingTipsCard() {
  const tips = [
    'Include the exact location, line, or machine.',
    'Attach photos or documents when it is safe to do so.',
    'Record the time the incident was observed.',
  ];
  return (
    <Card className="border-sky-200 bg-sky-50">
      <CardHeader className="flex items-center gap-2">
        <Lightbulb className="h-4 w-4 text-sky-700" />
        <h2 className="text-[14px] font-semibold text-sky-900">Reporting tips</h2>
      </CardHeader>
      <CardBody>
        <ul className="space-y-1.5 text-[12px] leading-relaxed text-sky-900">
          {tips.map((tip) => (
            <li key={tip} className="flex gap-2">
              <span aria-hidden="true">•</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

function StatusTile({
  label,
  count,
  icon: Icon,
  tone,
}: {
  label: string;
  count: number;
  icon: typeof Hourglass;
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}) {
  const toneClasses: Record<typeof tone, string> = {
    neutral: 'border-slate-200 bg-slate-50 text-slate-700',
    info: 'border-sky-200 bg-sky-50 text-sky-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    danger: 'border-rose-200 bg-rose-50 text-rose-800',
  } as const;
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border px-3 py-2.5',
        toneClasses[tone],
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wider opacity-80">
          {label}
        </p>
        <p className="mt-0.5 text-[18px] font-semibold leading-none">
          {count.toLocaleString()}
        </p>
      </div>
    </div>
  );
}

function KpiTile({
  label,
  value,
  icon: Icon,
  tone,
  isLoading,
}: {
  label: string;
  value: number;
  icon: typeof Hourglass;
  tone: 'brand' | 'info' | 'success' | 'warning' | 'neutral' | 'danger';
  isLoading?: boolean;
}) {
  const toneClasses: Record<typeof tone, string> = {
    brand: 'border-blue-200 bg-blue-50 text-blue-900',
    info: 'border-sky-200 bg-sky-50 text-sky-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    danger: 'border-rose-200 bg-rose-50 text-rose-900',
    neutral: 'border-slate-200 bg-slate-50 text-slate-900',
  } as const;
  const iconBg: Record<typeof tone, string> = {
    brand: 'bg-blue-600 text-white',
    info: 'bg-sky-600 text-white',
    success: 'bg-emerald-600 text-white',
    warning: 'bg-amber-500 text-white',
    danger: 'bg-rose-600 text-white',
    neutral: 'bg-slate-600 text-white',
  } as const;
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border px-4 py-3.5',
        toneClasses[tone],
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg shadow-sm',
          iconBg[tone],
        )}
        aria-hidden="true"
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wider opacity-80">
          {label}
        </p>
        <p className="mt-1 text-[22px] font-semibold leading-none tabular-nums">
          {isLoading ? '—' : value.toLocaleString()}
        </p>
      </div>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-800 text-[14px] font-semibold text-white shadow-sm ring-2 ring-white">
      {initials || 'U'}
    </div>
  );
}

function EmptyReporterState() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <FileText className="h-5 w-5" />
      </div>
      <p className="text-[13px] font-medium text-slate-700">No reports yet</p>
      <p className="max-w-sm text-[12px] text-slate-500">
        You haven't submitted any incidents. Use the wizard or scan a machine QR to start your first report.
      </p>
      <Button
        size="sm"
        variant="primary"
        leftIcon={<PlusCircle className="h-4 w-4" />}
        className="mt-2 bg-blue-600 hover:bg-blue-700"
        onClick={() => {
          if (typeof window !== 'undefined') window.location.assign('/new');
        }}
      >
        Start your first report
      </Button>
    </div>
  );
}

function useGreeting(): string {
  if (typeof window === 'undefined') return 'Welcome';
  const h = new Date().getHours();
  if (h < 5) return 'Good evening';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/* ====================================================================== *
 *  Legacy / non-Reporter personas — kept for parity until each gets its
 *  own premium dashboard in a follow-up iteration.
 * ====================================================================== */

/* ====================================================================== *
 *  RESOLVER DASHBOARD — Figma resolver_01 / resolver_02 alignment
 *
 *  Builds the persona-aware landing tile for the Resolver role:
 *    - Greeting strip with persona pill
 *    - 4-up KPI strip (Active, In Investigation, CAPA Pending, Overdue)
 *    - My Active Assignments list (assigned/working incidents)
 *    - Right rail: CAPA Due, Phase Breakdown, Quick Access, Recently Closed
 * ====================================================================== */

const RESOLVER_STATUS_ACTIVE: number[] = [
  IncidentStatus.Assigned,
  IncidentStatus.InInvestigation,
  IncidentStatus.RootCauseIdentified,
  IncidentStatus.CapaOpen,
  IncidentStatus.CapaInProgress,
];
const RESOLVER_STATUS_INVESTIGATION: number[] = [IncidentStatus.InInvestigation];
const RESOLVER_STATUS_CAPA_PENDING: number[] = [
  IncidentStatus.CapaOpen,
  IncidentStatus.CapaInProgress,
];
const RESOLVER_STATUS_OVERDUE: number[] = [IncidentStatus.Escalated];
const RESOLVER_STATUS_RECENTLY_CLOSED: number[] = [
  IncidentStatus.Resolved,
  IncidentStatus.Closed,
];

function ResolverDashboard() {
  const user = useAppStore((s) => s.auth.user);
  const greeting = useGreeting();
  const displayName = user?.displayName ?? 'Resolver';

  const { data, isLoading, error } = useResolverAssignments({ take: 100 });
  const assignments = data ?? [];

  const activeCount = useMemo(
    () => assignments.filter((r) => RESOLVER_STATUS_ACTIVE.includes(r.status as number)).length,
    [assignments],
  );
  const investigationCount = useMemo(
    () => assignments.filter((r) => RESOLVER_STATUS_INVESTIGATION.includes(r.status as number)).length,
    [assignments],
  );
  const capaPendingCount = useMemo(
    () => assignments.filter((r) => RESOLVER_STATUS_CAPA_PENDING.includes(r.status as number)).length,
    [assignments],
  );
  const overdueCount = useMemo(
    () => assignments.filter((r) => RESOLVER_STATUS_OVERDUE.includes(r.status as number)).length,
    [assignments],
  );

  const activeAssignments = useMemo(
    () =>
      assignments
        .filter((r) => RESOLVER_STATUS_ACTIVE.includes(r.status as number))
        .slice(0, 6),
    [assignments],
  );

  const capaDue = useMemo(
    () =>
      assignments
        .filter((r) => RESOLVER_STATUS_CAPA_PENDING.includes(r.status as number))
        .slice(0, 5),
    [assignments],
  );

  const recentlyClosed = useMemo(
    () =>
      assignments
        .filter((r) => RESOLVER_STATUS_RECENTLY_CLOSED.includes(r.status as number))
        .slice(0, 4),
    [assignments],
  );

  const latestRef = activeAssignments[0]?.reference ?? assignments[0]?.reference ?? null;

  const tiles = [
    {
      key: 'active',
      label: 'My Assignments',
      value: activeCount,
      icon: Inbox,
      tone: 'brand' as const,
    },
    {
      key: 'inv',
      label: 'In Investigation',
      value: investigationCount,
      icon: Search,
      tone: 'info' as const,
    },
    {
      key: 'capa',
      label: 'CAPA Pending',
      value: capaPendingCount,
      icon: ListChecks,
      tone: 'warning' as const,
    },
    {
      key: 'overdue',
      label: 'Overdue',
      value: overdueCount,
      icon: AlertOctagon,
      tone: overdueCount > 0 ? ('danger' as const) : ('neutral' as const),
    },
  ];

  return (
    <div className="space-y-6">
      {/* ---------------- Greeting strip ---------------- */}
      <Card className="overflow-hidden border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-4">
            <ResolverAvatar name={displayName} />
            <div className="space-y-1">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                {greeting}
              </p>
              <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-slate-900">
                {displayName}
              </h1>
              <p className="text-[13px] text-slate-500">
                Resolver Workspace
                <span className="mx-2 text-slate-300">·</span>
                <span className="font-medium text-slate-700">{activeCount}</span> active incident
                {activeCount === 1 ? '' : 's'} on your queue
                <span className="mx-2 text-slate-300">·</span>
                <span className="font-medium text-slate-700">{capaPendingCount}</span> CAPA pending
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="brand" className="px-2.5 py-1 text-[11px]">
              <Wrench className="h-3 w-3" />
              Persona · Resolver
            </Badge>
          </div>
        </div>
      </Card>

      {error ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          Couldn't load your assignment queue. Showing the latest cached values.
        </div>
      ) : null}

      {/* ---------------- KPI strip (4-up) ---------------- */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <KpiTile
            key={t.key}
            label={t.label}
            value={t.value}
            tone={t.tone}
            icon={t.icon}
            isLoading={isLoading}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* ---------------- My Active Assignments ---------------- */}
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-slate-500" />
                <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
                  My Active Assignments
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {activeAssignments.length}
                </span>
              </div>
              <Link
                to="/incidents/all"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-700 hover:underline"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardBody className="p-0">
              {isLoading ? (
                <LoadingState label="Loading assignments…" />
              ) : activeAssignments.length === 0 ? (
                <EmptyResolverState />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {activeAssignments.map((row) => (
                    <ResolverAssignmentRow key={row.reference} row={row} />
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* ---------------- Phase Breakdown ---------------- */}
          <Card>
            <CardHeader className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-slate-500" />
              <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
                Phase Breakdown
              </h2>
            </CardHeader>
            <CardBody>
              <PhaseBreakdownBars assignments={assignments} total={activeCount} />
            </CardBody>
          </Card>
        </div>

        {/* ---------------- Side rail ---------------- */}
        <aside className="space-y-4">
          <CapaDueCard items={capaDue} latestRef={latestRef} />
          <QuickAccessCard latestRef={latestRef} />
          <RecentlyClosedCard items={recentlyClosed} />
        </aside>
      </div>
    </div>
  );
}

function ResolverAssignmentRow({ row }: { row: AssignmentSummary }) {
  const sev = SEVERITY_LABELS[row.severity as number] ?? '—';
  const sevTone = SEVERITY_TONE[row.severity as number] ?? 'info';
  const stat = INCIDENT_STATUS_LABELS[row.status as number] ?? '—';
  const statTone = INCIDENT_STATUS_TONE[row.status as number] ?? 'neutral';
  const slaLabel = SLA_STAGE_LABELS[row.slaStage as number] ?? '';
  const slaTone = SLA_TONE[row.slaStage as number] ?? 'neutral';

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/incidents/${row.reference}/investigation`}
          className="min-w-0 flex-1 space-y-1 hover:underline"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12px] font-semibold text-blue-700">
              {row.reference}
            </span>
            <Badge tone={sevTone}>{sev}</Badge>
            <Badge tone={statTone}>{stat}</Badge>
            {slaLabel ? <Badge tone={slaTone}>SLA · {slaLabel}</Badge> : null}
          </div>
          <p className="truncate text-[13px] font-medium text-slate-900" title={row.description}>
            {row.description || CATEGORY_LABELS[row.category as number] || 'Incident'}
          </p>
        </Link>
        <div className="flex items-center gap-2 text-[12px] text-slate-500">
          {row.slaDueAtUtc ? (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5" />
              {new Date(row.slaDueAtUtc).toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </span>
          ) : null}
          <Link
            to={`/incidents/${row.reference}/investigation`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Open incident"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </li>
  );
}

function ResolverAvatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-700 text-[14px] font-semibold text-white shadow-sm ring-2 ring-white">
      {initials || 'R'}
    </div>
  );
}

function PhaseBreakdownBars({
  assignments,
  total,
}: {
  assignments: AssignmentSummary[];
  total: number;
}) {
  const safeTotal = total > 0 ? total : 1;
  const phases = [
    {
      key: 'investigation',
      label: 'Investigation',
      icon: Search,
      tone: 'bg-sky-500',
      count: assignments.filter((r) => (r.status as number) === IncidentStatus.InInvestigation).length,
    },
    {
      key: 'rca',
      label: 'Root Cause',
      icon: GitBranch,
      tone: 'bg-violet-500',
      count: assignments.filter((r) => (r.status as number) === IncidentStatus.RootCauseIdentified).length,
    },
    {
      key: 'capa',
      label: 'CAPA',
      icon: ListChecks,
      tone: 'bg-amber-500',
      count: assignments.filter((r) =>
        (r.status as number) === IncidentStatus.CapaOpen ||
        (r.status as number) === IncidentStatus.CapaInProgress,
      ).length,
    },
    {
      key: 'verification',
      label: 'Verification',
      icon: ShieldCheck,
      tone: 'bg-emerald-500',
      count: assignments.filter((r) => (r.status as number) === IncidentStatus.Resolved).length,
    },
  ];
  return (
    <div className="space-y-3">
      {phases.map((p) => {
        const pct = Math.round((p.count / safeTotal) * 100);
        const Icon = p.icon;
        return (
          <div key={p.key} className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px] text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Icon className="h-3.5 w-3.5 text-slate-500" />
                {p.label}
              </span>
              <span className="tabular-nums font-semibold text-slate-900">{p.count}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${p.tone}`} style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CapaDueCard({
  items,
  latestRef,
}: {
  items: AssignmentSummary[];
  latestRef: string | null;
}) {
  const total = items.length;
  return (
    <Card className="border-amber-200 bg-amber-50">
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-amber-700" />
          <h2 className="text-[14px] font-semibold text-amber-900">CAPA Due</h2>
        </div>
        <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
          {total} open
        </span>
      </CardHeader>
      <CardBody className="space-y-2">
        {items.length === 0 ? (
          <p className="text-[12px] text-amber-900/70">No CAPA is currently pending your attention.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((row) => {
              const sev = SEVERITY_LABELS[row.severity as number] ?? '—';
              const due = row.slaDueAtUtc
                ? new Date(row.slaDueAtUtc).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })
                : '—';
              return (
                <li key={row.reference}>
                  <Link
                    to={`/incidents/${row.reference}/capa`}
                    className="flex items-start gap-2 rounded-md border border-amber-200 bg-white px-2.5 py-2 hover:border-amber-300"
                  >
                    <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-amber-900">
                          {row.reference}
                        </span>
                        <span className="text-[11px] font-medium text-amber-700">{sev}</span>
                      </div>
                      <p className="truncate text-[12px] text-amber-900" title={row.description}>
                        {row.description || CATEGORY_LABELS[row.category as number] || 'Incident'}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] text-amber-700">
                        <Clock className="h-3 w-3" /> Due {due}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Link
          to={latestRef ? `/incidents/${latestRef}/capa` : '/incidents/all'}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-amber-800 hover:underline"
        >
          Open CAPA Board <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardBody>
    </Card>
  );
}

function QuickAccessCard({ latestRef }: { latestRef: string | null }) {
  const items = [
    {
      key: 'inv',
      label: 'Investigation',
      tab: 'investigation',
      icon: Search,
      tone: 'text-sky-700',
    },
    {
      key: 'rca',
      label: 'Root Cause Analysis',
      tab: 'rca',
      icon: GitBranch,
      tone: 'text-violet-700',
    },
    {
      key: 'capa',
      label: 'CAPA Board',
      tab: 'capa',
      icon: ListChecks,
      tone: 'text-amber-700',
    },
    {
      key: 'esc',
      label: 'Escalation',
      tab: 'escalation',
      icon: AlertOctagon,
      tone: 'text-rose-700',
    },
  ];
  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-slate-500" />
        <h2 className="text-[14px] font-semibold text-slate-900">Quick Access</h2>
      </CardHeader>
      <CardBody>
        <div className="grid grid-cols-2 gap-2">
          {items.map((it) => {
            const Icon = it.icon;
            const to = latestRef
              ? `/incidents/${latestRef}/${it.tab}`
              : '/incidents/all';
            return (
              <Link
                key={it.key}
                to={to}
                className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-[12px] font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              >
                <Icon className={`h-3.5 w-3.5 ${it.tone}`} />
                <span className="truncate">{it.label}</span>
              </Link>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}

function RecentlyClosedCard({ items }: { items: AssignmentSummary[] }) {
  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <h2 className="text-[14px] font-semibold text-slate-900">Recently Closed</h2>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
          {items.length}
        </span>
      </CardHeader>
      <CardBody>
        {items.length === 0 ? (
          <p className="text-[12px] text-slate-500">No recently closed incidents on your queue.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((row) => {
              const stat = INCIDENT_STATUS_LABELS[row.status as number] ?? '—';
              return (
                <li key={row.reference}>
                  <Link
                    to={`/incidents/${row.reference}/overview`}
                    className="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-slate-50"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-900">
                          {row.reference}
                        </span>
                        <span className="text-[11px] font-medium text-emerald-700">{stat}</span>
                      </div>
                      <p className="truncate text-[12px] text-slate-600" title={row.description}>
                        {row.description || CATEGORY_LABELS[row.category as number] || 'Incident'}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

function EmptyResolverState() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Inbox className="h-5 w-5" />
      </div>
      <p className="text-[13px] font-medium text-slate-700">No active assignments</p>
      <p className="max-w-sm text-[12px] text-slate-500">
        You're all caught up. New incidents assigned to you will appear here automatically.
      </p>
    </div>
  );
}

function GovernanceSummary() {
  const { data: counters, isLoading, error } = useGovernanceCounters();
  const escalated = counters?.byStatus?.[IncidentStatus.Escalated as number] ?? 0;
  const open = counters?.openIncidents ?? 0;
  const total = counters?.totalIncidents ?? 0;
  const closureRate =
    typeof counters?.closureRate === 'number'
      ? Math.round((counters.closureRate as number) * 100)
      : 0;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Governance overview</h2>
          <Link to="/governance" className="text-xs font-medium text-blue-700 hover:underline">
            Open dashboard
          </Link>
        </CardHeader>
        <CardBody>
          {error ? (
            <ErrorState message={(error as Error).message} />
          ) : isLoading ? (
            <LoadingState label="Loading counters…" />
          ) : counters ? (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Total incidents" value={total.toLocaleString()} />
              <Stat label="Open" value={open.toLocaleString()} />
              <Stat label="Closure rate" value={`${closureRate}%`} />
              <Stat label="Active escalations" value={escalated.toLocaleString()} tone={escalated > 0 ? 'warning' : 'neutral'} />
            </dl>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}

function AdminOverview() {
  const { data: counters, isLoading, error } = useGovernanceCounters();
  const user = useAppStore((s) => s.auth.user);
  const greeting = useGreeting();
  const displayName = user?.displayName ?? 'Administrator';

  const total = counters?.totalIncidents ?? 0;
  const open = counters?.openIncidents ?? 0;
  const closureRate =
    typeof counters?.closureRate === 'number'
      ? Math.round((counters.closureRate as number) * 100)
      : 0;
  const escalated = counters?.byStatus?.[IncidentStatus.Escalated as number] ?? 0;
  const breached =
    counters?.bySlaStage?.[SlaStage.Breached as number] ?? 0;

  return (
    <Card className="overflow-hidden border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div className="space-y-1">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            {greeting}
          </p>
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-slate-900">
            {displayName}
          </h1>
          <p className="text-[13px] text-slate-500">
            Administrator · Operations overview
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="brand" className="px-2.5 py-1 text-[11px]">
            Persona · Administrator
          </Badge>
        </div>
      </div>
      <CardBody>
        {error ? (
          <ErrorState message={(error as Error).message} />
        ) : isLoading ? (
          <LoadingState label="Loading counters…" />
        ) : counters ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Total incidents" value={total.toLocaleString()} />
              <Stat label="Open incidents" value={open.toLocaleString()} />
              <Stat label="SLA breaches" value={breached.toLocaleString()} tone={breached > 0 ? 'danger' : 'neutral'} />
              <Stat label="Closure rate" value={`${closureRate}%`} />
            </dl>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/governance">
                <Button variant="secondary" size="sm">
                  Governance dashboard
                </Button>
              </Link>
              <Link to="/escalations">
                <Button variant="primary" size="sm" className="bg-blue-600 hover:bg-blue-700">
                  Escalation register · {escalated.toLocaleString()}
                </Button>
              </Link>
            </div>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

function Stat({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'warning' | 'danger';
}) {
  const toneClasses: Record<typeof tone, string> = {
    neutral: 'border-slate-100 bg-slate-50 text-slate-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    danger: 'border-rose-200 bg-rose-50 text-rose-900',
  } as const;
  return (
    <div
      className={cn(
        'rounded-md border px-3 py-2',
        toneClasses[tone],
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wide opacity-80">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}
