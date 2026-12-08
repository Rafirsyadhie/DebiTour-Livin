import { ChevronRight, FileText } from 'lucide-react';
import { Link } from 'react-router';
import { STATUS_META } from '../common/status.js';
import { STATUS } from '../../engine/constants.js';

function Count({ icon: Icon, label, value, iconClass }) {
  return (
    <div className="flex min-w-0 flex-col justify-center gap-1.5 px-4 py-3">
      <span className="flex items-center gap-1.5 text-xs font-medium text-subtle">
        <Icon className={`size-3.5 shrink-0 ${iconClass}`} aria-hidden="true" />
        {label}
      </span>
      <span className="num text-xl font-semibold leading-none tracking-tight text-ink">{value}</span>
    </div>
  );
}

/**
 * One compact panel: the checks that need revision lead and link to the
 * filtered history; the four counts sit beside it.
 */
export function SummaryStrip({ totals }) {
  return (
    <section aria-label="Summary" className="grid overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-[minmax(0,1.2fr)_minmax(0,3fr)]">
      <Link
        to={`/history?status=${STATUS.ISSUE}`}
        className="group flex flex-col justify-center bg-navy-800 px-5 py-3 text-white transition-colors hover:bg-navy-700 focus-visible:outline-gold-500 focus-visible:-outline-offset-4"
      >
        <div className="flex items-center gap-3">
          <span className="num text-[28px] font-semibold leading-none tracking-tight">{totals.total ? totals.issue : '–'}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white">
              {totals.total ? (totals.issue === 1 ? 'check needs revision' : 'checks need revision') : 'No checks saved yet'}
            </p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-white/70 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </div>
      </Link>
      <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4 [&>*]:bg-surface">
        <Count icon={FileText} label="Total checked" value={totals.total} iconClass="text-navy-800" />
        <Count icon={STATUS_META.PASS.icon} label="Pass" value={totals.pass} iconClass="text-pass" />
        <Count icon={STATUS_META.WARNING.icon} label="Warning" value={totals.warning} iconClass="text-warn-ink" />
        <Count icon={STATUS_META.ISSUE.icon} label="Issue" value={totals.issue} iconClass="text-issue" />
      </div>
    </section>
  );
}
