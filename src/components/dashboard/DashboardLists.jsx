import { Link } from 'react-router';
import { ChevronRight, FileImage, FileText, ListChecks, ScanText, SlidersHorizontal, Type } from 'lucide-react';
import { Panel, StatusBadge } from '../common/ui.jsx';
import { relativeTime } from '../../utils/format.js';

const INPUT_TYPES = {
  text: { icon: Type, label: 'Text' },
  image: { icon: FileImage, label: 'Image' },
  pdf: { icon: FileText, label: 'PDF' },
};

export function RecentActivity({ history }) {
  const recent = history.slice(0, 6);
  return (
    <Panel
      title="Recent activity"
      description="Latest checks saved in this browser"
      bodyClassName="p-0"
      actions={
        <Link to="/history" className="inline-flex h-9 items-center rounded-md px-2 text-sm font-medium text-navy-800 hover:bg-navy-50 pointer-coarse:h-11">
          View all history
        </Link>
      }
    >
      <ul className="divide-y divide-line">
        {recent.map((h) => {
          const { icon: TypeIcon, label: typeLabel } = INPUT_TYPES[h.inputType] || INPUT_TYPES.text;
          return (
            <li key={h.id}>
              <Link to={`/history/${h.id}`} className="group flex items-center gap-4 px-5 py-3.5 hover:bg-navy-50/60">
                <StatusBadge status={h.overallStatus} className="hidden sm:inline-flex" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{h.preview}</span>
                  <span className="num mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-subtle sm:mt-0.5">
                    <StatusBadge status={h.overallStatus} size="sm" className="sm:hidden" />
                    <span>{h.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <TypeIcon className="size-3.5" aria-hidden="true" />
                      {typeLabel}
                    </span>
                    {h.sample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Sample</span>
                      </>
                    )}
                  </span>
                </span>
                <span className="hidden shrink-0 text-xs text-subtle sm:block">{relativeTime(h.createdAt)}</span>
                <ChevronRight className="size-4 shrink-0 text-line-strong group-hover:text-navy-800" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function QuickActions({ rules, detection }) {
  const activeRules = rules.filter((r) => r.active !== false).length;
  const dictTotal = ['forbiddenWords', 'forbiddenPhrases', 'forbiddenSymbols'].reduce(
    (s, k) => s + (detection[k] || []).filter((e) => e.active !== false).length,
    0,
  );
  const items = [
    { to: '/checker', icon: ScanText, title: 'Check new content', detail: 'Paste copy, or upload an image or PDF' },
    { to: '/rules', icon: ListChecks, title: 'Manage rules', detail: `${activeRules} of ${rules.length} rules active` },
    { to: '/detection', icon: SlidersHorizontal, title: 'Detection settings', detail: `${dictTotal} active words, phrases and symbols` },
  ];
  return (
    <Panel title="Quick actions" bodyClassName="p-2">
      <ul>
        {items.map((item) => (
          <li key={item.to}>
            <Link to={item.to} className="group flex items-center gap-3 rounded-lg px-3 py-3 hover:bg-navy-50">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800 group-hover:bg-white">
                <item.icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{item.title}</span>
                <span className="num block truncate text-xs text-subtle">{item.detail}</span>
              </span>
              <ChevronRight className="size-4 text-line-strong group-hover:text-navy-800" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** Meter list: one row per rule, bar length relative to the most flagged rule. */
export function TopRules({ rows, totalChecks }) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <Panel title="Most flagged rules" description="Rules with a warning or issue across saved checks">
      {rows.length ? (
        <ul className="space-y-3.5">
          {rows.map((r) => (
            <li key={r.ruleId}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="num mr-1.5 text-xs font-semibold text-navy-800">{r.ruleId}</span>
                  <span className="text-ink">{r.name}</span>
                </span>
                <span className="num shrink-0 text-xs text-subtle" title={`${r.issue} issue, ${r.warning} warning`}>
                  {r.total} of {totalChecks}
                </span>
              </div>
              <div className="h-2 rounded-full bg-navy-50" aria-hidden="true">
                <div className="h-2 rounded-full bg-navy-800" style={{ width: `${(r.total / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-center text-sm text-subtle">No rule has flagged a check yet.</p>
      )}
    </Panel>
  );
}
