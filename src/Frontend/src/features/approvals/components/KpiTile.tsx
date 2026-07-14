import type { LucideIcon } from 'lucide-react';
import { cn } from '@/components/ui';

export type KpiTone = 'orange' | 'red' | 'amber' | 'green';

interface KpiTileProps {
  label: string;
  value: number | string;
  description: string;
  icon: LucideIcon;
  tone: KpiTone;
  isLoading?: boolean;
}

const TONE_STYLES: Record<
  KpiTone,
  { border: string; icon: string; value: string; accent: string }
> = {
  orange: {
    border: 'border-orange-100',
    icon: 'bg-orange-50 text-orange-600',
    value: 'text-slate-900',
    accent: 'bg-orange-500',
  },
  red: {
    border: 'border-red-100',
    icon: 'bg-red-50 text-red-600',
    value: 'text-slate-900',
    accent: 'bg-red-500',
  },
  amber: {
    border: 'border-amber-100',
    icon: 'bg-amber-50 text-amber-600',
    value: 'text-slate-900',
    accent: 'bg-amber-500',
  },
  green: {
    border: 'border-emerald-100',
    icon: 'bg-emerald-50 text-emerald-600',
    value: 'text-slate-900',
    accent: 'bg-emerald-500',
  },
};

/**
 * Figma-aligned Approver KPI tile.
 *
 * Values are supplied by the Approver summary projection; this component is
 * intentionally presentational so it cannot introduce static counters.
 */
export function KpiTile({
  label,
  value,
  description,
  icon: Icon,
  tone,
  isLoading = false,
}: KpiTileProps) {
  const styles = TONE_STYLES[tone];

  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-xl border bg-white px-4 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        styles.border,
      )}
    >
      <span className={cn('absolute inset-x-0 top-0 h-0.5', styles.accent)} aria-hidden="true" />
      <span
        className={cn(
          'mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg',
          styles.icon,
        )}
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" />
      </span>
      <p className={cn('text-[27px] font-bold leading-none tabular-nums', styles.value)}>
        {isLoading ? '—' : typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      <p className="mt-2 text-[12px] font-semibold text-slate-800">{label}</p>
      <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{description}</p>
    </article>
  );
}
