import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Plus,
  QrCode,
  FileText,
  ShieldCheck,
  Hourglass,
  Activity,
  CircleSlash,
  Search,
  CloudOff,
  Lightbulb,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '@/store';
import {
  Card,
  CardBody,
  CardHeader,
  Badge,
  LoadingState,
  ErrorState,
  Button,
  cn,
} from '@/components/ui';
import { useIncidentsList } from '@/features/incidents/hooks/useIncidents';
import { useReporterSummary, summaryOrEmpty } from '@/features/incidents/hooks/useReporterSummary';
import { LifecycleStepper } from '@/features/incidents/components/LifecycleStepper';
import { getAllDrafts, type PersistedDraft } from '@/lib/idb';
import {
  CATEGORY_LABELS,
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_TONE,
  SEVERITY_LABELS,
  SEVERITY_TONE,
} from '@/lib/enums';

/**
 * Reporter Portal — Figma `reporter_02.png`.
 *
 * A second, hub-style Reporter landing page that complements the
 * data-dense HomePage. Provides:
 *   - Hero "Report an Incident Now" CTA (Start Report + Use QR Code).
 *   - 4-tile KPI strip (Total Submitted, Under Review, In Progress, Closed).
 *   - "My Recent Reports" list with status badges and the full lifecycle
 *     stepper.
 *   - Side rail with Track by Code, Offline Drafts, and Reporting Tips.
 */
export function ReporterPortalPage() {
  const user = useAppStore((s) => s.auth.user);
  const navigate = useNavigate();
  const { data, isLoading, error } = useIncidentsList({ take: 50 });
  const { data: summaryData, isLoading: summaryLoading } = useReporterSummary();

  const summary = summaryOrEmpty(summaryData);
  const myReports = data ?? [];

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

  const recent = useMemo(() => {
    return [...myReports]
      .sort((a, b) => b.submittedAtUtc.localeCompare(a.submittedAtUtc))
      .slice(0, 4);
  }, [myReports]);

  // KPI tile numbers — match the Figma 4-up counters (12 / 1 / 1 / 10).
  const tiles = [
    {
      key: 'total',
      label: 'Total Submitted',
      value: myReports.length,
      icon: FileText,
      tone: 'brand' as const,
    },
    {
      key: 'review',
      label: 'Under Review',
      value: summary.awaitingReview,
      icon: Hourglass,
      tone: 'warning' as const,
    },
    {
      key: 'progress',
      label: 'In Progress',
      value:
        summary.byStatus?.[0 /* Submitted (keep type loose here) */ as never] ?? 0,
      icon: Activity,
      tone: 'info' as const,
    },
    {
      key: 'closed',
      label: 'Closed',
      value: summary.resolvedThisMonth,
      icon: ShieldCheck,
      tone: 'success' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            My Reporter Portal
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Submit and track your incident reports — Factory Shield
          </p>
        </div>
        <Badge tone="info" className="px-2.5 py-1 text-[11px]">
          <CircleSlash className="h-3 w-3" />
          Reporter Portal
        </Badge>
      </header>

      {/* Hero CTA (matches Figma gradient block) */}
      <section className="relative overflow-hidden rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 px-6 py-7 text-white shadow-sm">
        <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-36 w-36 rounded-full bg-blue-900/20" />
        <div className="relative max-w-2xl">
          <p className="text-[12px] font-medium text-blue-100">Seen something unsafe?</p>
          <h2 className="mt-1 text-[26px] font-semibold tracking-tight">Report an Incident Now</h2>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link to="/new">
              <Button variant="secondary" size="md" leftIcon={<Plus className="h-4 w-4" />}>
                Start Report
              </Button>
            </Link>
            <Link to="/new?entry=qr">
              <Button
                variant="ghost"
                size="md"
                leftIcon={<QrCode className="h-4 w-4" />}
                className="border border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                Use QR Code
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 4-up KPI strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <PortalKpiTile
            key={t.key}
            label={t.label}
            value={t.value}
            icon={t.icon}
            tone={t.tone}
            isLoading={summaryLoading}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent reports */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
              My Recent Reports
            </h2>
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
            ) : recent.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <p className="text-[13px] font-medium text-slate-700">No reports yet</p>
                <p className="max-w-sm text-[12px] text-slate-500">
                  {user?.displayName ?? 'You'} haven't submitted any incidents. Use the
                  wizard to start your first report.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recent.map((row) => {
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
                          <p
                            className="truncate text-[13px] font-medium text-slate-900"
                            title={row.description}
                          >
                            {row.description || CATEGORY_LABELS[row.category as number] || 'Incident'}
                          </p>
                        </Link>
                        <div className="flex items-center gap-2 text-[12px] text-slate-500">
                          <span>
                            {new Date(row.submittedAtUtc).toLocaleDateString(undefined, {
                              dateStyle: 'medium',
                            })}
                          </span>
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

        {/* Side rail */}
        <aside className="space-y-4">
          <TrackByCodeCard />
          <PortalOfflineDraftsCard drafts={draftRows} onResume={(id) => navigate(`/new?resume=${encodeURIComponent(id)}`)} />
          <PortalReportingTipsCard />
        </aside>
      </div>
    </div>
  );
}

function PortalKpiTile({
  label,
  value,
  icon: Icon,
  tone,
  isLoading,
}: {
  label: string;
  value: number;
  icon: typeof FileText;
  tone: 'brand' | 'info' | 'warning' | 'success';
  isLoading?: boolean;
}) {
  const toneRing: Record<typeof tone, string> = {
    brand: 'border-blue-200 bg-blue-50 text-blue-900',
    info: 'border-sky-200 bg-sky-50 text-sky-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  };
  const iconBg: Record<typeof tone, string> = {
    brand: 'bg-blue-600 text-white',
    info: 'bg-sky-600 text-white',
    warning: 'bg-amber-500 text-white',
    success: 'bg-emerald-600 text-white',
  };
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border px-4 py-4',
        toneRing[tone],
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
        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
          {label}
        </p>
        <p className="mt-1 text-[22px] font-semibold leading-none tabular-nums">
          {isLoading ? '—' : value.toLocaleString()}
        </p>
      </div>
    </div>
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
        <h2 className="text-[14px] font-semibold text-slate-900">Track by Code</h2>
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
            placeholder="INC-2024-XXXX"
            aria-label="Report reference code"
            aria-invalid={Boolean(error)}
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          {error ? <p className="text-[11px] text-rose-700">{error}</p> : null}
          <Button type="submit" size="sm" variant="primary" className="w-full bg-blue-600 hover:bg-blue-700">
            Track Report
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function PortalOfflineDraftsCard({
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
          <h2 className="text-[14px] font-semibold text-slate-900">Offline Drafts</h2>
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
        <Link
          to="/drafts"
          className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-700 hover:underline"
        >
          Manage Drafts <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardBody>
    </Card>
  );
}

function PortalReportingTipsCard() {
  const tips = [
    'Include exact location (floor, line, section)',
    'Attach photos if safe to do so',
    'Note the time the incident occurred',
    'Anonymous reporting is available',
  ];
  return (
    <Card className="border-sky-200 bg-sky-50">
      <CardHeader className="flex items-center gap-2">
        <Lightbulb className="h-4 w-4 text-sky-700" />
        <h2 className="text-[14px] font-semibold text-sky-900">Reporting Tips</h2>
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

export default ReporterPortalPage;
