import { ChevronDown, CircleCheck, CircleMinus, Info, ScanText, Tag } from 'lucide-react';
import { STATUS } from '../../engine/constants.js';
import { SeverityTag, StatusBadge } from '../common/ui.jsx';
import { plural } from '../../utils/textUtils.js';
import { RuleStatusReview } from './RuleStatusReview.jsx';

function Location({ finding }) {
  const [first, ...rest] = finding.occurrences;
  if (!first) return null;
  const others = rest.slice(0, 4).map((o) => `line ${o.line}`);
  return (
    <>
      Line {first.line}, column {first.col}
      {rest.length > 0 && (
        <span className="text-subtle">
          {' '}
          · also {others.join(', ')}
          {rest.length > 4 ? ` and ${rest.length - 4} more` : ''}
        </span>
      )}
    </>
  );
}

function FindingItem({ finding: f, active, canLocate, onLocate }) {
  const issue = f.severity === 'ISSUE';
  return (
    <li
      id={`finding-${f.id}`}
      className={`scroll-mt-24 rounded-lg border p-4 transition-[border-color,box-shadow] duration-150 ${
        active ? 'border-navy-600 shadow-[0_0_0_3px_rgb(27_95_163/0.15)]' : 'border-line'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <SeverityTag severity={f.severity} />
        <p className="min-w-0 pt-0.5 text-sm font-semibold leading-snug text-ink">{f.title}</p>
      </div>
      <dl className="mt-3 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[104px_minmax(0,1fr)]">
        {f.snippet ? (
          <>
            <dt className="font-medium text-subtle">Problem text</dt>
            <dd className="rounded-md bg-canvas px-3 py-2 leading-relaxed break-words text-ink-2">
              {f.snippet.before}
              <mark className={`mark cursor-default font-medium text-ink ${issue ? 'mark-issue' : 'mark-warning'}`}>{f.snippet.match}</mark>
              {f.snippet.after}
            </dd>
          </>
        ) : (
          f.matchedText && (
            <>
              <dt className="font-medium text-subtle">Problem text</dt>
              <dd className="break-words text-ink">"{f.matchedText}"</dd>
            </>
          )
        )}
        {f.location && (
          <>
            <dt className="font-medium text-subtle">Location</dt>
            <dd className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="num text-ink">
                <Location finding={f} />
              </span>
              {canLocate && (
                <button
                  type="button"
                  onClick={() => onLocate(f.id)}
                  className="no-print -my-1.5 inline-flex h-8 items-center gap-1.5 rounded-md px-2 pointer-coarse:my-0 pointer-coarse:h-11 text-sm font-semibold text-navy-800 transition-colors duration-150 hover:bg-navy-50"
                >
                  <ScanText className="size-4" aria-hidden="true" />
                  Show in text
                </button>
              )}
            </dd>
          </>
        )}
        <dt className="font-medium text-subtle">Reason</dt>
        <dd className="leading-relaxed text-ink">{f.reason}</dd>
        {f.suggestion && (
          <>
            <dt className="font-medium text-subtle">Suggestion</dt>
            <dd className="leading-relaxed text-navy-800">{f.suggestion}</dd>
          </>
        )}
      </dl>
    </li>
  );
}

export function RuleResultCard({ result: r, expanded, onToggle, activeId, canLocate, onLocate, ruleReview }) {
  // r.status is the status shown (manual when the reviewer changed it); the
  // explanation below always follows what the engine found.
  const engineStatus = r.engineStatus ?? r.status;
  const panelId = `rule-panel-${r.ruleId}`;
  const count = r.findings.length;
  const triggerWords = [...new Set((r.applicability?.triggers || []).map((t) => t.keyword.toLowerCase()))];
  return (
    <article id={`rule-${r.ruleId}`} className="scroll-mt-24 rounded-xl border border-line bg-surface">
      <h3>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-15 w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors duration-150 hover:bg-canvas/70"
        >
          <StatusBadge status={r.status} size="sm" className="w-[84px] justify-center" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">{r.ruleName}</span>
            <span className="mt-0.5 block text-xs text-muted">
              {r.ruleId} · {r.category}
              {r.engineStatus && <span className="font-medium text-navy-800"> · Set manually</span>}
            </span>
          </span>
          {count > 0 && (
            <span className="num hidden shrink-0 text-xs font-medium text-ink-2 sm:inline">
              {plural(count, 'finding')}
            </span>
          )}
          <ChevronDown
            className={`size-4 shrink-0 text-subtle transition-transform duration-200 ease-[var(--ease-out-strong)] ${expanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </h3>
      {expanded && (
        <div id={panelId} className="border-t border-line px-4 pt-3.5 pb-4">
          <p className="text-sm leading-relaxed text-muted">{r.ruleDescription}</p>
          {engineStatus !== STATUS.NA && triggerWords.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-subtle">
              <Tag className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              <span>Applied because the content mentions: {triggerWords.join(', ')}</span>
            </p>
          )}

          {engineStatus === STATUS.NA && (
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-na-bg px-3 py-2.5 text-sm text-na-ink">
              <CircleMinus className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {r.summary}
            </p>
          )}
          {engineStatus === STATUS.PASS && (
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-pass-bg px-3 py-2.5 text-sm text-pass-ink">
              <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {r.summary}
            </p>
          )}
          {count > 0 && (
            <ul className="mt-3 space-y-3">
              {r.findings.map((f) => (
                <FindingItem
                  key={f.id}
                  finding={f}
                  active={activeId === f.id}
                  canLocate={canLocate}
                  onLocate={onLocate}
                />
              ))}
            </ul>
          )}
          {r.notes?.length > 0 && (
            <ul className="mt-3 space-y-1">
              {r.notes.map((n) => (
                <li key={n} className="flex items-start gap-1.5 text-xs leading-relaxed text-subtle">
                  <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                  {n}
                </li>
              ))}
            </ul>
          )}
          {ruleReview && <RuleStatusReview rule={r} manual={ruleReview.manual[r.ruleId]} onSave={(v) => ruleReview.onSave(r, v)} />}
        </div>
      )}
    </article>
  );
}
