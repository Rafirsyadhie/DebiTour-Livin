import { useEffect, useMemo, useState } from 'react';
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { STATUS, STATUS_RANK } from '../../engine/constants.js';
import { Button } from '../common/Button.jsx';
import { statusMeta } from '../common/status.js';
import { HighlightedText, markSelector } from './HighlightedText.jsx';
import { ResultSummary } from './ResultSummary.jsx';
import { RuleResultCard } from './RuleResultCard.jsx';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: STATUS.ISSUE, label: 'Issue' },
  { id: STATUS.WARNING, label: 'Warning' },
  { id: STATUS.PASS, label: 'Pass' },
  { id: STATUS.NA, label: 'N/A' },
];

// Status rank used for ordering: problems first, then passes, then N/A.
const ORDER = { [STATUS.ISSUE]: 0, [STATUS.WARNING]: 1, [STATUS.PASS]: 2, [STATUS.NA]: 3 };
const ruleIdOf = (findingId) => findingId.replace(/-F\d+$/, '');
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Full result: overall status, summary, highlighted text and rule-by-rule
 * results. Shared by the Content Checker and the Check History detail page.
 * Remount it (key) when the entry changes. Pass ruleReview
 * ({ manual: { [ruleId]: { status, ... } }, onSave(rule, { status, note }) })
 * to let the reviewer set rule statuses by hand.
 */
export function ResultView({ entry, text = entry.text, onCheckAgain, checkAgainDisabled, checkAgainTitle, ruleReview }) {
  const manual = ruleReview?.manual;
  const rules = useMemo(
    () =>
      entry.ruleResults
        .map((r) => (manual?.[r.ruleId] && !r.engineStatus ? { ...r, status: manual[r.ruleId].status, engineStatus: r.status } : r))
        .sort((a, b) => ORDER[a.status] - ORDER[b.status] || STATUS_RANK[b.severity] - STATUS_RANK[a.severity]),
    [entry.ruleResults, manual],
  );
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(() => new Set(rules.filter((r) => r.findings.length).map((r) => r.ruleId)));
  const [focus, setFocus] = useState({ id: null, from: null, n: 0 });

  const findingTitles = useMemo(() => {
    const map = {};
    for (const r of entry.ruleResults) for (const f of r.findings) map[f.id] = `${r.ruleName}: ${f.title}`;
    return map;
  }, [entry.ruleResults]);

  const counts = useMemo(() => {
    const c = { all: rules.length };
    for (const r of rules) c[r.status] = (c[r.status] || 0) + 1;
    return c;
  }, [rules]);
  const visible = filter === 'all' ? rules : rules.filter((r) => r.status === filter);
  const allOpen = visible.length > 0 && visible.every((r) => expanded.has(r.ruleId));

  useEffect(() => {
    if (!focus.id) return;
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    const target = focus.from === 'finding' ? document.querySelector(markSelector(focus.id)) : document.getElementById(`finding-${focus.id}`);
    target?.scrollIntoView({ block: 'center', behavior });
    if (focus.from === 'finding') target?.focus({ preventScroll: true });
  }, [focus]);

  const toggle = (ruleId) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(ruleId)) next.delete(ruleId);
      else next.add(ruleId);
      return next;
    });

  const selectFromText = (findingId) => {
    const ruleId = ruleIdOf(findingId);
    const rule = rules.find((r) => r.ruleId === ruleId);
    if (rule && filter !== 'all' && rule.status !== filter) setFilter('all');
    setExpanded((prev) => new Set(prev).add(ruleId));
    setFocus((f) => ({ id: findingId, from: 'mark', n: f.n + 1 }));
  };

  const locateInText = (findingId) => setFocus((f) => ({ id: findingId, from: 'finding', n: f.n + 1 }));

  return (
    <div className="space-y-4">
      <ResultSummary entry={entry} text={text} onCheckAgain={onCheckAgain} checkAgainDisabled={checkAgainDisabled} checkAgainTitle={checkAgainTitle} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-labelledby="checked-content-heading" className="rounded-xl border border-line bg-surface xl:sticky xl:top-20">
          <div className="border-b border-line px-5 py-4">
            <h2 id="checked-content-heading" className="text-[15px] font-semibold text-ink">
              Checked content
            </h2>
          </div>
          <div className="scroll-thin max-h-[28rem] overflow-y-auto px-5 py-4 xl:max-h-[calc(100vh-11rem)]">
            <HighlightedText
              text={text}
              ruleResults={entry.ruleResults}
              activeId={focus.id}
              pulseKey={focus.n}
              onSelect={selectFromText}
              findingTitles={findingTitles}
            />
          </div>
        </section>

        <section aria-labelledby="rule-results-heading" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="rule-results-heading" className="text-[15px] font-semibold text-ink">
              Rule results
            </h2>
            <Button
              size="sm"
              variant="ghost"
              icon={allOpen ? ChevronsDownUp : ChevronsUpDown}
              onClick={() => setExpanded(allOpen ? new Set() : new Set(rules.map((r) => r.ruleId)))}
              className="no-print"
            >
              {allOpen ? 'Collapse all' : 'Expand all'}
            </Button>
          </div>
          <div role="group" aria-label="Filter rule results by status" className="no-print mb-3 flex flex-wrap gap-1.5">
            {FILTERS.map((f) => {
              const n = counts[f.id] || 0;
              const active = filter === f.id;
              const meta = f.id === 'all' ? null : statusMeta(f.id);
              const Icon = meta?.icon;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  disabled={!n && f.id !== 'all'}
                  onClick={() => setFilter(f.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-sm font-medium transition-colors pointer-coarse:h-11 duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
                    active ? 'border-navy-800 bg-navy-800 text-white' : 'border-line-strong bg-surface text-ink-2 hover:bg-navy-50'
                  }`}
                >
                  {Icon && <Icon className={`size-3.5 ${active ? 'text-white' : meta.text}`} aria-hidden="true" />}
                  {f.label}
                  <span className={`num text-xs ${active ? 'text-white/80' : 'text-subtle'}`}>{n}</span>
                </button>
              );
            })}
          </div>
          <div className="space-y-2.5">
            {visible.map((r) => (
              <RuleResultCard
                key={r.ruleId}
                result={r}
                expanded={expanded.has(r.ruleId)}
                onToggle={() => toggle(r.ruleId)}
                activeId={focus.id}
                canLocate={Boolean(text)}
                onLocate={locateInText}
                ruleReview={ruleReview}
              />
            ))}
            {!visible.length && <p className="rounded-xl border border-dashed border-line-strong px-4 py-8 text-center text-sm text-subtle">No rule has this status.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
