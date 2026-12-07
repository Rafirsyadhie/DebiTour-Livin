import { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { statusMeta } from './status.js';

export function StatusBadge({ status, size = 'md', className = '' }) {
  const meta = statusMeta(status);
  const Icon = meta.icon;
  const dims = size === 'sm' ? 'h-6 gap-1 px-1.5 text-[11px]' : size === 'lg' ? 'h-8 gap-1.5 px-2.5 text-sm' : 'h-7 gap-1.5 px-2 text-xs';
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border font-semibold tracking-wide ${meta.bg} ${meta.text} ${meta.border} ${dims} ${className}`}
    >
      <Icon className={size === 'lg' ? 'size-4' : 'size-3.5'} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function SeverityTag({ severity }) {
  const issue = severity === 'ISSUE';
  return (
    <span
      className={`inline-flex h-6 items-center rounded-md px-1.5 text-[11px] font-semibold tracking-wide ${
        issue ? 'bg-issue-bg text-issue-ink' : 'bg-warn-bg text-warn-ink'
      }`}
    >
      {issue ? 'Issue' : 'Warning'}
    </span>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-navy-900 sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, description, actions, children, className = '', bodyClassName = 'p-5' }) {
  return (
    <section className={`rounded-xl border border-line bg-surface ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-subtle">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center px-6 py-12 text-center ${className}`}>
      {Icon && (
        <span className="mb-4 flex size-12 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm leading-relaxed text-subtle">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Tabs following the WAI-ARIA pattern (arrow keys move between tabs). */
export function Tabs({ tabs, value, onChange, label, className = '' }) {
  const refs = useRef([]);
  const onKeyDown = (e, index) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    let next = index + dir;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = tabs.length - 1;
    next = (next + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={`scroll-thin flex gap-1 overflow-x-auto ${className}`}>
      {tabs.map((tab, i) => {
        const active = tab.id === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={active}
            aria-controls={`panel-${tab.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`relative inline-flex h-11 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors duration-150 ${
              active ? 'bg-navy-800 text-white' : 'text-ink-2 hover:bg-navy-50 hover:text-navy-800'
            }`}
          >
            {Icon && <Icon className="size-4" aria-hidden="true" />}
            {tab.label}
            {typeof tab.count === 'number' && (
              <span
                className={`num rounded px-1.5 text-xs ${active ? 'bg-white/15 text-white' : 'bg-navy-50 text-navy-800'}`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Pagination({ page, pageCount, onChange, total, pageSize }) {
  if (pageCount <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-subtle">
      <span className="num">
        {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-navy-50 disabled:text-line-strong disabled:hover:bg-transparent pointer-coarse:size-11"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <span className="num px-2 text-ink">
          {page} / {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
          className="flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-navy-50 disabled:text-line-strong disabled:hover:bg-transparent pointer-coarse:size-11"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

/** Small anchored menu: closes on outside click and Escape, returns focus to the trigger. */
export function Popover({ trigger, children, align = 'right', width = 'w-80', label }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      {trigger({
        ref: triggerRef,
        onClick: () => setOpen((o) => !o),
        'aria-expanded': open,
        'aria-controls': id,
        'aria-haspopup': 'dialog',
      })}
      {open && (
        <div
          id={id}
          role="dialog"
          aria-label={label}
          className={`absolute top-full z-40 mt-2 ${width} max-w-[calc(100vw-2rem)] origin-top animate-pop-in rounded-xl border border-line bg-surface shadow-[0_16px_40px_-12px_rgb(0_31_62/0.28)] ${
            align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
          }`}
        >
          {typeof children === 'function' ? children({ close: () => setOpen(false) }) : children}
        </div>
      )}
    </div>
  );
}
