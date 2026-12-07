import { useMemo, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { TextInput } from '../common/Fields.jsx';
import { SeverityTag } from '../common/ui.jsx';
import { buildExemptSpans, detectForbiddenWords } from '../../engine/keywordDetector.js';
import { detectForbiddenPhrases } from '../../engine/phraseDetector.js';
import { buildLineIndex } from '../../utils/textUtils.js';

/**
 * Lets reviewers check how the current dictionary treats a word or sentence,
 * e.g. that "pantai" does not trigger "tai". Uses the real engine functions.
 */
export function MatchTester({ dictKey, detection }) {
  const [text, setText] = useState('');
  const result = useMemo(() => {
    if (!text.trim()) return null;
    const ctx = {
      text,
      exemptSpans: buildExemptSpans(text, (detection.allowedWords || []).filter((w) => w.active !== false)),
      params: detection.parameters || {},
      lineOf: buildLineIndex(text),
    };
    return dictKey === 'forbiddenPhrases'
      ? detectForbiddenPhrases(text, detection.forbiddenPhrases || [], ctx)
      : detectForbiddenWords(text, detection.forbiddenWords || [], ctx);
  }, [text, dictKey, detection]);

  return (
    <div className="border-b border-line bg-canvas/60 px-4 py-4 sm:px-5">
      <label htmlFor={`tester-${dictKey}`} className="mb-1.5 flex items-center gap-2 text-sm font-medium text-ink">
        <FlaskConical className="size-4 text-navy-800" aria-hidden="true" />
        Test matching
      </label>
      <TextInput
        id={`tester-${dictKey}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={dictKey === 'forbiddenPhrases' ? 'e.g. Produk ini tidak dijamin untung' : 'e.g. Liburan santai ke pantai dengan asuransi perjalanan'}
      />
      <div className="mt-2 min-h-6 text-sm" aria-live="polite">
        {result &&
          (result.findings.length ? (
            <ul className="flex flex-wrap gap-2">
              {result.findings.map((f) => (
                <li key={f.title} className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1">
                  <SeverityTag severity={f.severity} />
                  <span className="text-ink">{f.matchedText}</span>
                  {f.occurrences.length > 1 && <span className="num text-xs text-subtle">×{f.occurrences.length}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-pass-ink">No entry matches this text.</p>
          ))}
        {result?.notes?.map((n) => (
          <p key={n} className="mt-1 text-xs text-subtle">
            {n}
          </p>
        ))}
      </div>
    </div>
  );
}
