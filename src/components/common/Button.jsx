import { forwardRef } from 'react';
import { LoaderCircle } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-navy-800 text-white hover:bg-navy-700 active:bg-navy-900 disabled:bg-navy-200 disabled:text-white',
  // The yellow accent is reserved for the single main action on the checker page.
  accent: 'bg-gold-500 text-navy-950 hover:bg-gold-600 active:bg-gold-600 disabled:bg-gold-100 disabled:text-subtle',
  secondary:
    'bg-surface text-ink border border-line-strong hover:bg-navy-50 hover:border-navy-200 active:bg-navy-100 disabled:text-subtle disabled:bg-surface',
  ghost: 'text-ink-2 hover:bg-navy-50 hover:text-navy-800 active:bg-navy-100 disabled:text-subtle disabled:bg-transparent',
  danger: 'bg-issue-ink text-white hover:bg-[#9F1717] active:bg-[#861313] disabled:bg-issue-line',
  'danger-ghost': 'text-issue-ink hover:bg-issue-bg active:bg-[#fde3e3] disabled:text-subtle disabled:bg-transparent',
};

const SIZES = {
  sm: 'h-9 px-3 text-sm gap-1.5 pointer-coarse:h-11',
  md: 'h-11 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-[15px] gap-2',
};

export const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, loading = false, className = '', children, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-strong)] active:scale-[0.97] disabled:active:scale-100 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
      {children}
      {IconRight && <IconRight className="size-4" aria-hidden="true" />}
    </button>
  );
});

export const IconButton = forwardRef(function IconButton(
  { icon: Icon, label, variant = 'ghost', size = 'md', className = '', type = 'button', ...props },
  ref,
) {
  const dims = size === 'sm' ? 'size-9 pointer-coarse:size-11' : 'size-11';
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-strong)] active:scale-[0.97] ${VARIANTS[variant]} ${dims} ${className}`}
      {...props}
    >
      <Icon className="size-[18px]" aria-hidden="true" />
    </button>
  );
});
