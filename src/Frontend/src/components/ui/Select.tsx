import { forwardRef, type SelectHTMLAttributes, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';

export interface SelectOption {
  value: string;
  label: string;
  /** Render the option greyed-out and unselectable. */
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  /** Visible options rendered in the dropdown. */
  options: SelectOption[];
  /** Placeholder text shown as a disabled, unselectable first option. */
  placeholder?: string;
  /** Optional content rendered inside the control, to the left of the label. */
  leftAdornment?: ReactNode;
  /** Optional content rendered to the right of the chevron (e.g. a loader). */
  rightAdornment?: ReactNode;
}

/**
 * Worker-friendly styled native `<select>`.
 *
 * Rationale: native `<select>` is the most accessible form of dropdown on
 * every platform, including factory-floor tablets and low-end phones that
 * factory workers use to submit incidents (PRD §5.1). Custom popovers add
 * touch-target ambiguity and break keyboard navigation.
 *
 * Usage:
 *   <Select
 *     value={form.factoryId}
 *     onChange={(e) => onChange('factoryId', e.target.value)}
 *     options={factories.map((f) => ({ value: f.id, label: f.name }))}
 *     placeholder="Select a factory"
 *     aria-label="Factory"
 *   />
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    options,
    placeholder,
    value,
    onChange,
    disabled,
    className,
    leftAdornment,
    rightAdornment,
    ...rest
  },
  ref,
) {
  // Stringify so empty-string placeholder renders as `value=""` instead of
  // React warning about controlled/uncontrolled mismatch.
  const stringValue = value == null ? '' : String(value);

  return (
    <div className={cn('relative', className)}>
      {leftAdornment ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center"
        >
          {leftAdornment}
        </span>
      ) : null}
      <select
        ref={ref}
        value={stringValue}
        onChange={onChange}
        disabled={disabled}
        className={cn(
          'block w-full appearance-none rounded-md border border-slate-300 bg-white',
          'px-3 py-2 pr-9 text-[13px] text-slate-900',
          'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200',
          'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
          // Reserve room for adornments on either side.
          leftAdornment ? 'pl-12' : '',
          rightAdornment ? 'pr-16' : 'pr-9',
        )}
        {...rest}
      >
        {placeholder ? (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        ) : null}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400"
      >
        {rightAdornment ?? <ChevronDown className="h-4 w-4" />}
      </span>
    </div>
  );
});