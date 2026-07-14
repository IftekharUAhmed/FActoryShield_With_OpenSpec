import { CircleDot } from 'lucide-react';
import type { Persona } from '@/store';
import { cn } from '@/components/ui';

const PERSONA_LABEL: Record<Persona, string> = {
  Reporter: 'Reporter',
  Approver: 'Approver',
  Resolver: 'Resolver',
  MonitoringGovernance: 'Monitoring Governance',
  SystemAdmin: 'System Admin',
  Administrator: 'Administrator',
  System: 'System',
};

const PERSONA_DOT_COLOR: Record<Persona, string> = {
  Reporter: 'text-sky-500',
  Approver: 'text-amber-500',
  Resolver: 'text-emerald-500',
  MonitoringGovernance: 'text-violet-500',
  SystemAdmin: 'text-slate-700',
  Administrator: 'text-rose-500',
  System: 'text-slate-400',
};

interface PersonaPillProps {
  persona: Persona;
  label?: string;
  className?: string;
}

/**
 * Compact persona badge used across topbar, cards, and the persona-aware
 * home pages. Visually consistent with the topbar pill (zinc border on
 * slate-50 background) but accepts an explicit label override so cards
 * can render "Persona · X" instead of the bare label.
 */
export function PersonaPill({ persona, label, className }: PersonaPillProps) {
  const text = label ?? PERSONA_LABEL[persona];
  const dot = PERSONA_DOT_COLOR[persona];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-700',
        className,
      )}
    >
      <CircleDot className={cn('h-3 w-3', dot)} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

export function personaLabel(p: Persona): string {
  return PERSONA_LABEL[p] ?? p;
}

