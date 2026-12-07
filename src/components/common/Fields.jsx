import { forwardRef, useId } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

const control =
  'w-full rounded-lg border bg-surface px-3 text-sm text-ink placeholder:text-subtle transition-[border-color,box-shadow] duration-150 focus:outline-none focus-visible:outline-none focus:border-navy-600 focus:shadow-[0_0_0_3px_rgb(27_95_163/0.18)] focus-within:border-navy-600 focus-within:shadow-[0_0_0_3px_rgb(27_95_163/0.18)] disabled:bg-canvas disabled:text-subtle';

/** Label + control + helper/error, with ids wired for screen readers. */
export function Field({ label, required, hint, error, children, className = '' }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
          {required && (
            <span className="ml-0.5 text-issue-ink" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-issue-ink">
          {error}
        </p>
      )}
    </div>
  );
}

export const TextInput = forwardRef(function TextInput({ className = '', invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`${control} h-11 ${props['aria-invalid'] || invalid ? 'border-issue' : 'border-line-strong'} ${className}`}
      {...props}
    />
  );
});

export const TextArea = forwardRef(function TextArea({ className = '', ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={`${control} py-2.5 leading-relaxed ${props['aria-invalid'] ? 'border-issue' : 'border-line-strong'} ${className}`}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ className = '', children, ...props }, ref) {
  return (
    <div className={`relative ${className}`}>
      <select
        ref={ref}
        className={`${control} h-11 appearance-none pr-9 ${props['aria-invalid'] ? 'border-issue' : 'border-line-strong'}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
    </div>
  );
});

/** Compact visible label above a filter control. children receives the control id. */
export function FilterField({ label, className = '', children }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-muted">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

export function SearchInput({ id, value, onChange, placeholder = 'Search', label = 'Search', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={id ? undefined : label}
        className={`${control} h-11 border-line-strong pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-subtle hover:bg-navy-50 hover:text-ink"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Switch control (role="switch"). */
export function Toggle({ checked, onChange, label, showLabel = false, disabled = false, size = 'md' }) {
  const track = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
  const knob = size === 'sm' ? 'size-4' : 'size-5';
  const shift = size === 'sm' ? 'translate-x-4' : 'translate-x-5';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={showLabel ? undefined : label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group inline-flex min-h-11 min-w-11 items-center gap-2.5 rounded-md disabled:opacity-60"
    >
      <span
        className={`relative inline-flex ${track} shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 ${
          checked ? 'bg-navy-800 group-hover:bg-navy-700' : 'bg-line-strong group-hover:bg-[#c3ccd8]'
        }`}
      >
        <span
          className={`${knob} rounded-full bg-white shadow-[0_1px_2px_rgb(0_31_62/0.3)] transition-transform duration-150 ease-[var(--ease-out-strong)] ${
            checked ? shift : 'translate-x-0'
          }`}
        />
      </span>
      {showLabel && <span className="text-sm text-ink">{label}</span>}
    </button>
  );
}

export function Checkbox({ checked, onChange, label, hint, disabled }) {
  return (
    <label className={`flex min-h-11 items-start gap-3 rounded-lg py-2 ${disabled ? 'opacity-60' : ''}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-[18px] shrink-0 rounded border-line-strong accent-navy-800"
      />
      <span className="text-sm leading-snug text-ink">
        {label}
        {hint && <span className="mt-0.5 block text-xs text-subtle">{hint}</span>}
      </span>
    </label>
  );
}

/** Segmented single choice built on native radio inputs (keyboard arrows work natively). */
export function Segmented({ name, value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg border border-line-strong bg-surface p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <label
            key={o.value}
            className={`relative flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium pointer-coarse:h-11 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-600 ${
              active ? (o.activeClass || 'bg-navy-800 text-white') : 'text-ink-2 hover:bg-navy-50'
            }`}
          >
            <input type="radio" name={name} value={o.value} checked={active} onChange={() => onChange(o.value)} className="sr-only" />
            {o.icon && <o.icon className="size-4" aria-hidden="true" />}
            {o.label}
          </label>
        );
      })}
    </div>
  );
}
