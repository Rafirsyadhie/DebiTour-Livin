import { useMemo } from 'react';
import { EyeOff } from 'lucide-react';
import { buildSegments } from '../../utils/highlight.js';

export function markSelector(findingId) {
  return `[data-findings~="${findingId}"]`;
}

export function HighlightedText({ text, ruleResults, activeId, pulseKey, onSelect, findingTitles }) {
  const segments = useMemo(() => (text ? buildSegments(text, ruleResults) : []), [text, ruleResults]);
  const marked = segments.filter((s) => s.severity);
  const issueCount = marked.filter((s) => s.severity === 'ISSUE').length;
  const warnCount = marked.length - issueCount;

  if (!text) {
    return (
      <div className="flex items-start gap-3 rounded-lg bg-canvas p-4 text-sm text-muted">
        <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          The full text was not stored for this check because of the privacy setting. Each finding below still shows the matched text and the
          words around it.
        </p>
      </div>
    );
  }

  return (
    <div>
      {marked.length === 0 ? (
        <p className="mb-3 text-xs text-subtle">No passage in this text was flagged.</p>
      ) : (
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-subtle">
        <span className="inline-flex items-center gap-1.5">
          <span className="mark mark-issue inline-block h-3 w-5 cursor-default" aria-hidden="true" />
          Issue <span className="num text-ink-2">{issueCount}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="mark mark-warning inline-block h-3 w-5 cursor-default" aria-hidden="true" />
          Warning <span className="num text-ink-2">{warnCount}</span>
        </span>
        <span>Select a highlight to open its finding.</span>
      </div>
      )}
      <p className="text-[15px] leading-7 break-words whitespace-pre-wrap text-ink">
        {segments.map((s) => {
          const value = text.slice(s.start, s.end);
          if (!s.severity) return <span key={s.start}>{value}</span>;
          const active = activeId && s.ids.includes(activeId);
          const label = s.ids.map((id) => findingTitles[id]).filter(Boolean).join('; ');
          return (
            <mark
              key={active ? `${s.start}-${pulseKey}` : s.start}
              data-findings={s.ids.join(' ')}
              role="button"
              tabIndex={0}
              aria-label={`${value}: ${label}`}
              title={label}
              onClick={() => onSelect(s.ids[0])}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(s.ids[0]);
                }
              }}
              className={`mark text-ink ${s.severity === 'ISSUE' ? 'mark-issue' : 'mark-warning'} ${active ? 'mark-active' : ''}`}
            >
              {value}
            </mark>
          );
        })}
      </p>
    </div>
  );
}
