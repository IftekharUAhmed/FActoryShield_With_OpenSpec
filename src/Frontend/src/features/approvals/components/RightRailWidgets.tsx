import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Gauge,
  ListTree,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import { Card, CardBody, CardHeader, LoadingState, cn } from '@/components/ui';
import type { ApproverSummary } from '@/features/approvals/api/approvals.api';

interface SummaryWidgetProps {
  summary: ApproverSummary;
  isLoading?: boolean;
}

/** Figma right-rail "Today's Summary" widget. */
export function TodaysSummaryWidget({ summary, isLoading = false }: SummaryWidgetProps) {
  return (
    <Card className="border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <CardHeader className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
        <Sparkles className="h-4 w-4 text-orange-500" />
        <h2 className="text-[14px] font-semibold text-slate-900">Today&apos;s Summary</h2>
      </CardHeader>
      <CardBody className="px-4 py-3">
        {isLoading ? (
          <LoadingState label="Loading summary…" />
        ) : (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Stat label="Reviewed" value={summary.reviewedToday.toLocaleString()} tone="green" />
            <Stat label="Pending" value={summary.pendingCount.toLocaleString()} tone="orange" />
            <Stat label="Avg review" value={`${summary.avgReviewTimeMinutes.toFixed(0)} min`} />
            <Stat label="SLA compliance" value={formatRate(summary.slaCompliancePercent)} tone="green" />
            <Stat label="Overdue" value={summary.slaBreachedCount.toLocaleString()} tone="red" />
          </dl>
        )}
      </CardBody>
    </Card>
  );
}

/** Figma right-rail "SLA Health" / "SLA Breakdown" widget. */
export function SlaHealthWidget({ summary, isLoading = false }: SummaryWidgetProps) {
  const buckets = [
    { label: 'Healthy', value: summary.slaHealthyCount, color: 'bg-emerald-500', text: 'text-emerald-700' },
    { label: 'Warning', value: summary.slaWarningCount, color: 'bg-amber-500', text: 'text-amber-700' },
    { label: 'Critical', value: summary.slaCriticalCount, color: 'bg-red-500', text: 'text-red-700' },
    { label: 'Breached', value: summary.slaBreachedCount, color: 'bg-slate-400', text: 'text-slate-700' },
  ];
  const total = Math.max(1, buckets.reduce((sum, bucket) => sum + bucket.value, 0));

  return (
    <Card className="border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <CardHeader className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
        <Gauge className="h-4 w-4 text-orange-500" />
        <h2 className="text-[14px] font-semibold text-slate-900">SLA Health</h2>
      </CardHeader>
      <CardBody className="px-4 py-3">
        {isLoading ? (
          <LoadingState label="Loading SLA health…" />
        ) : (
          <ul className="space-y-3">
            {buckets.map((bucket) => (
              <li key={bucket.label} className="grid grid-cols-[64px_1fr_24px] items-center gap-2">
                <span className={cn('text-[11px] font-medium', bucket.text)}>{bucket.label}</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <span
                    className={cn('block h-full rounded-full transition-all', bucket.color)}
                    style={{ width: `${Math.max(4, (bucket.value / total) * 100)}%` }}
                  />
                </div>
                <span className="text-right text-[12px] font-semibold tabular-nums text-slate-700">
                  {bucket.value.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

/** Figma right-rail "My Performance" widget. */
export function MyPerformanceWidget({ summary, isLoading = false }: SummaryWidgetProps) {
  return (
    <Card className="border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <CardHeader className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
        <TrendingUp className="h-4 w-4 text-emerald-500" />
        <h2 className="text-[14px] font-semibold text-slate-900">My Performance</h2>
      </CardHeader>
      <CardBody className="px-4 py-3">
        {isLoading ? (
          <LoadingState label="Loading performance…" />
        ) : (
          <dl className="space-y-3">
            <MetricRow label="Decisions this week" value={summary.decisionsThisWeek.toLocaleString()} />
            <MetricRow label="Avg time to claim" value={`${summary.avgTimeToClaimMinutes.toFixed(0)} min`} />
            <MetricRow label="Approval rate" value={formatRate(summary.approvalRate)} />
            <MetricRow label="Escalation rate" value={formatRate(summary.escalationRate)} />
          </dl>
        )}
      </CardBody>
    </Card>
  );
}

/** Figma right-rail cream "Quick Access" widget. */
export function QuickAccessWidget() {
  const links = [
    { to: '/approvals', label: 'Full Pending Queue', icon: ClipboardList },
    { to: '/decisions', label: 'My Decisions Log', icon: Star },
    { to: '/incidents/all', label: 'All Incidents', icon: ListTree },
  ];

  return (
    <section className="app-quick-access overflow-hidden">
      <header className="flex items-center gap-2 border-b border-amber-200 px-4 py-3">
        <Activity className="h-4 w-4 text-orange-600" />
        <h2 className="text-[12px] font-bold uppercase tracking-[0.08em] text-orange-800">
          Quick Access
        </h2>
      </header>
      <ul className="space-y-2 p-3">
        {links.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex items-center justify-between rounded-lg border border-amber-100 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 transition hover:border-orange-200 hover:text-orange-700"
            >
              <span className="inline-flex items-center gap-2">
                <Icon className="h-3.5 w-3.5 text-orange-500" />
                {label}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

function Stat({
  label,
  value,
  tone = 'slate',
}: {
  label: string;
  value: string;
  tone?: 'slate' | 'green' | 'orange' | 'red';
}) {
  const color = {
    slate: 'text-slate-900',
    green: 'text-emerald-700',
    orange: 'text-orange-700',
    red: 'text-red-700',
  }[tone];

  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className={cn('mt-0.5 text-[17px] font-bold tabular-nums', color)}>{value}</dd>
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-[12px]">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold tabular-nums text-slate-900">{value}</dd>
    </div>
  );
}

function formatRate(value: number): string {
  // Summary contract documents rate fields as 0..1, but earlier backends may
  // return already-normalised 0..100 values. Support both without fixtures.
  const percent = value <= 1 ? value * 100 : value;
  return `${percent.toFixed(0)}%`;
}
