import { Check } from 'lucide-react';
import { cn } from '@/components/ui';

/* --------------------------------------------------------------------------
 * WizardStepIndicator — horizontal 8-segment stepper rendered above the
 * Reporter wizard body (REPORTER.md §4 / Figma `reporter_04.png`).
 *
 * Each segment shows:
 *   - a green check when complete,
 *   - a red filled circle (with the step number) when active,
 *   - a hollow outlined circle when pending.
 *
 * Lines between segments are coloured green once the segment to the left
 * is complete, otherwise muted grey.
 * -------------------------------------------------------------------------- */

export interface WizardStep {
  id: number;
  label: string;
}

export interface WizardStepIndicatorProps {
  steps: readonly WizardStep[];
  currentStep: number;
  onStepClick?: (stepId: number) => void;
}

export function WizardStepIndicator({
  steps,
  currentStep,
  onStepClick,
}: WizardStepIndicatorProps) {
  return (
    <ol
      aria-label="Wizard progress"
      className="flex w-full items-start gap-0 overflow-x-auto"
    >
      {steps.map((s, idx) => {
        const isComplete = currentStep > s.id;
        const isActive = currentStep === s.id;
        const isLast = idx === steps.length - 1;
        const clickable = Boolean(onStepClick) && (isComplete || isActive);

        const circle = isComplete ? (
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm"
          >
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
        ) : isActive ? (
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white text-[12px] font-semibold shadow-sm"
          >
            {s.id}
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white text-[12px] font-semibold text-slate-500"
          >
            {s.id}
          </span>
        );

        return (
          <li
            key={s.id}
            className={cn('flex flex-1 items-start', isLast ? 'flex-none' : '')}
            aria-current={isActive ? 'step' : undefined}
          >
            <button
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onStepClick?.(s.id)}
              className={cn(
                'group flex flex-col items-center gap-1.5 px-1 py-1 text-center',
                clickable ? 'cursor-pointer' : 'cursor-default',
              )}
            >
              {circle}
              <span
                className={cn(
                  'whitespace-nowrap text-[11.5px] font-medium',
                  isActive
                    ? 'text-red-600'
                    : isComplete
                      ? 'text-emerald-700'
                      : 'text-slate-500',
                  clickable ? 'group-hover:underline' : '',
                )}
              >
                {s.label}
              </span>
            </button>
            {!isLast ? (
              <div
                aria-hidden="true"
                className={cn(
                  'mx-1 mt-4 h-px flex-1',
                  currentStep > s.id ? 'bg-emerald-400' : 'bg-slate-200',
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export default WizardStepIndicator;