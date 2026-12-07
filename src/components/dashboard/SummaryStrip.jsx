import { FileText } from 'lucide-react';
import { STATUS_META } from '../common/status.js';

function Count({ icon: Icon, label, value, iconClass }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-3 px-5 py-4">
      <span className="flex items-center gap-2 text-sm font-medium text-subtle">
        <Icon className={`size-4 shrink-0 ${iconClass}`} aria-hidden="true" />
        {label}
      </span>
      <span className="num text-[28px] font-semibold leading-none tracking-tight text-ink">{value}</span>
    </div>
  );
}

/**
 * One panel instead of five floating cards: the compliance rate is the focal
 * figure, the four counts sit beside it as supporting numbers.
 */
export function SummaryStrip({ totals }) {
  const rate = totals.complianceRate;
  return (
    <section aria-label="Summary" className="grid overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-[minmax(0,1.35fr)_minmax(0,3fr)]">
      <div className="flex flex-col justify-between gap-4 border-b border-line bg-navy-800 px-6 py-5 text-white lg:border-b-0">
        <span className="text-sm font-medium text-white/80">Compliance rate</span>
        <div>
          <span className="num text-5xl font-semibold leading-none tracking-tight">{rate === null ? '–' : `${rate}%`}</span>
          <p className="mt-2 text-sm leading-snug text-white/80">
            {totals.total
              ? `${totals.pass} of ${totals.total} checks passed every applicable rule.`
              : 'No checks saved yet.'}
          </p>
        </div>
        {/* Thin segmented bar: the same split as the counts, with no text of its own. */}
        {totals.total > 0 && (
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            {['pass', 'warning', 'issue'].map((k) => {
              const value = totals[k];
              if (!value) return null;
              const meta = STATUS_META[k === 'pass' ? 'PASS' : k === 'warning' ? 'WARNING' : 'ISSUE'];
              return <span key={k} className={`${meta.fill} h-full`} style={{ width: `${(value / totals.total) * 100}%` }} />;
            })}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4 [&>*]:bg-surface">
        <Count icon={FileText} label="Total checked" value={totals.total} iconClass="text-navy-800" />
        <Count icon={STATUS_META.PASS.icon} label="Pass" value={totals.pass} iconClass="text-pass" />
        <Count icon={STATUS_META.WARNING.icon} label="Warning" value={totals.warning} iconClass="text-warn-ink" />
        <Count icon={STATUS_META.ISSUE.icon} label="Issue" value={totals.issue} iconClass="text-issue" />
      </div>
    </section>
  );
}
