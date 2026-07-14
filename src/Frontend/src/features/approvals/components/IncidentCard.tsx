import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Hourglass,
  MapPin,
  User2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, cn } from '@/components/ui';
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SLA_STAGE_LABELS,
  SLA_TONE,
  SlaStage,
} from '@/lib/enums';
import type { ApprovalQueueItem } from '@/features/approvals/api/approvals.api';

interface IncidentCardProps {
  item: ApprovalQueueItem;
  /** Optional CTA shown on the right edge of the card. */
  action?: { label: string; onClick?: () => void; tone?: 'orange' | 'ghost'; disabled?: boolean };
  /** When true the card hides all actions (used for read-only lists). */
  readOnly?: boolean;
}

const SEVERITY_PILL: Record<number, string> = {
  3: 'bg-red-100 text-red-700 border border-red-200',
  2: 'bg-orange-100 text-orange-700 border border-orange-200',
  1: 'bg-amber-100 text-amber-700 border border-amber-200',
  0: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
};

const SLA_STRIP_COLOR: Record<number, string> = {
  [SlaStage.Breached]: 'border-l-red-500',
  [SlaStage.Critical]: 'border-l-red-500',
  [SlaStage.Warning]: 'border-l-amber-500',
  [SlaStage.Healthy]: 'border-l-transparent',
  [SlaStage.OnTrack]: 'border-l-transparent',
  [SlaStage.Paused]: 'border-l-slate-300',
  [SlaStage.Exempt]: 'border-l-slate-300',
};

const SLA_BAR_COLOR: Record<number, string> = {
  [SlaStage.Breached]: 'bg-rose-500',
  [SlaStage.Critical]: 'bg-red-500',
  [SlaStage.Warning]: 'bg-amber-500',
  [SlaStage.Healthy]: 'bg-emerald-500',
  [SlaStage.OnTrack]: 'bg-emerald-500',
  [SlaStage.Paused]: 'bg-slate-300',
  [SlaStage.Exempt]: 'bg-slate-300',
};

/**
 * Pixel-perfect Approver incident card (Figma `approver_01.png` /
 * `approver_02.png` / `approver_03.png`).
 *
 * Row layout:
 *   [Reference · Severity pill · SLA pill · claimed tag]                  [CTA]
 *   Title in slate-900
 *   meta line (icon · text · text · text)
 *   [SLA progress bar                                          ]      {percent}
 *
 * The optional left-edge 4px strip turns red when SLA is Critical /
 * Breached.
 */
export function IncidentCard({ item, action, readOnly = false }: IncidentCardProps) {
  const sev = SEVERITY_LABELS[item.severity as number] ?? '—';
  const sla = SLA_STAGE_LABELS[item.slaStage as number] ?? '—';
  const slaTone = SLA_TONE[item.slaStage as number] ?? 'neutral';
  const strip = SLA_STRIP_COLOR[item.slaStage as number] ?? 'border-l-transparent';
  const barColor = SLA_BAR_COLOR[item.slaStage as number] ?? 'bg-slate-300';
  const elapsed = typeof item.slaElapsedPercent === 'number' ? item.slaElapsedPercent : null;
  const remaining =
    typeof item.slaRemainingMinutes === 'number' ? item.slaRemainingMinutes : null;
  const age = item.ageMinutes ?? computeAgeMinutes(item.submittedAtUtc);

  const detailPath = `/incidents/${encodeURIComponent(item.reference)}/overview`;

  return (
    <article
      className={cn(
        'relative flex flex-col gap-2 rounded-xl border border-slate-200 border-l-4 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-orange-300',
        strip,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={detailPath}
            className="font-mono text-[12px] font-semibold text-indigo-600 hover:underline"
          >
            {item.reference}
          </Link>
          <SeverityPill severity={item.severity as number} label={sev} />
          <SlaPill sla={item.slaStage as number} label={sla} />
          {item.isClaimed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
              <User2 className="h-3 w-3" />
              Claimed by me
            </span>
          ) : null}
        </div>
        {!readOnly ? (
          action ? (
            <ActionButton
              action={action}
              reference={item.reference}
            />
          ) : null
        ) : (
          <Link
            to={detailPath}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
            aria-label={`View ${item.reference}`}
          >
            View <ChevronRight className="h-3 w-3" />
          </Link>
        )}
      </header>

      <Link to={detailPath} className="block">
        <h3 className="text-[14px] font-semibold leading-tight text-slate-900 hover:text-orange-600">
          {item.description?.trim() || CATEGORY_LABELS[item.category as number] || 'Incident'}
        </h3>
      </Link>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Briefcase className="h-3 w-3 text-slate-400" />
          {CATEGORY_LABELS[item.category as number] ?? '—'}
        </span>
        {item.factoryName ? (
          <span className="inline-flex items-center gap-1">
            <Building2 className="h-3 w-3 text-slate-400" />
            {item.factoryName}
            {item.lineName ? ` · ${item.lineName}` : ''}
          </span>
        ) : null}
        {item.lineName && !item.factoryName ? (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 text-slate-400" />
            {item.lineName}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3 text-slate-400" />
          {age !== null ? `${age}m ago` : '—'}
        </span>
      </div>

      <SlaProgress
        elapsed={elapsed}
        remaining={remaining}
        barColor={barColor}
        slaLabel={sla}
        slaTone={slaTone}
      />
    </article>
  );
}

/* -------------------------------------------------------------------------- */

function SeverityPill({ severity, label }: { severity: number; label: string }) {
  const cls = SEVERITY_PILL[severity] ?? 'bg-slate-100 text-slate-700 border border-slate-200';
  return (
    <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase', cls)}>
      {label}
    </span>
  );
}

function SlaPill({ sla, label }: { sla: number; label: string }) {
  const color =
    sla === SlaStage.Breached
      ? 'bg-slate-200 text-slate-700 border border-slate-300'
      : sla === SlaStage.Critical
        ? 'bg-red-100 text-red-700 border border-red-200'
        : sla === SlaStage.Warning
          ? 'bg-amber-100 text-amber-700 border border-amber-200'
          : sla === SlaStage.Healthy
            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
            : 'bg-slate-100 text-slate-700 border border-slate-200';
  return (
    <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase', color)}>
      {label}
    </span>
  );
}

function ActionButton({
  action,
  reference,
}: {
  action: NonNullable<IncidentCardProps['action']>;
  reference: string;
}) {
  const tone = action.tone ?? 'orange';
  if (tone === 'orange') {
    return (
      <button
        type="button"
        onClick={action.onClick}
        disabled={action.disabled}
        className="btn-cta-orange-outline"
        aria-label={`${action.label} ${reference}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        {action.label}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={action.onClick}
      disabled={action.disabled}
      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      <Hourglass className="h-3 w-3" />
      {action.label}
    </button>
  );
}

function SlaProgress({
  elapsed,
  remaining,
  barColor,
  slaLabel,
  slaTone,
}: {
  elapsed: number | null;
  remaining: number | null;
  barColor: string;
  slaLabel: string;
  slaTone: string;
}) {
  const pct = elapsed == null ? null : Math.max(0, Math.min(100, elapsed));
  return (
    <div className="flex flex-col gap-1 pt-1">
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <AlertTriangle className="h-3 w-3" />
          <span className="font-medium uppercase tracking-wide">SLA:</span>{' '}
          <Badge tone={slaTone as never}>{slaLabel}</Badge>
          {remaining != null ? (
            <span className="font-mono text-slate-400">{formatRemaining(remaining)}</span>
          ) : null}
        </span>
        <span className="font-mono tabular-nums text-slate-500">
          {pct != null ? `${pct.toFixed(0)}% elapsed` : '—'}
        </span>
      </div>
      <div
        className="h-1 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={pct ?? 0}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span
          className={cn('block h-full transition-all', barColor)}
          style={{ width: pct != null ? `${pct}%` : '0%' }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function computeAgeMinutes(submittedAtUtc: string): number | null {
  const t = Date.parse(submittedAtUtc);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.round((Date.now() - t) / 60000));
}

function formatRemaining(minutes: number): string {
  const sign = minutes < 0 ? '-' : '';
  const abs = Math.abs(minutes);
  if (abs < 60) return `${sign}${abs}m left`;
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h ${String(m).padStart(2, '0')}m left`;
}

export function IncidentCardList({ children }: { children: ReactNode }) {
  return <div className="space-y-3">{children}</div>;
}
