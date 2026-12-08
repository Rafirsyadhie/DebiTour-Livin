import { useState } from 'react';
import { CheckCheck, CircleSlash2 } from 'lucide-react';
import { Button } from '../common/Button.jsx';
import { Field, TextArea } from '../common/Fields.jsx';
import { formatDateTime } from '../../utils/format.js';
import { FINDING_VERDICT, FINDING_VERDICT_LABEL, MAX_NOTE_LENGTH, validateFindingVerdict } from '../../utils/review.js';

export const VERDICT_META = {
  [FINDING_VERDICT.VALID]: { icon: CheckCheck, tone: 'border-navy-200 bg-navy-50 text-navy-800' },
  [FINDING_VERDICT.FALSE_POSITIVE]: { icon: CircleSlash2, tone: 'border-line bg-na-bg text-na-ink' },
};

export function VerdictBadge({ verdict }) {
  const meta = VERDICT_META[verdict];
  if (!meta) return null;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-1.5 text-[11px] font-semibold ${meta.tone}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {FINDING_VERDICT_LABEL[verdict]}
    </span>
  );
}

function ChoiceButtons({ onChoose }) {
  return (
    <div className="flex flex-wrap gap-2">
      {[FINDING_VERDICT.VALID, FINDING_VERDICT.FALSE_POSITIVE].map((v) => (
        <Button key={v} size="sm" variant="secondary" icon={VERDICT_META[v].icon} onClick={() => onChoose(v)}>
          {FINDING_VERDICT_LABEL[v]}
        </Button>
      ))}
    </div>
  );
}

/**
 * The reviewer's verdict on one finding: Valid (a real problem) or False
 * positive (the engine was wrong). Shown only where the check can be reviewed.
 */
export function FindingVerdict({ current, onSave }) {
  const [verdict, setVerdict] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const falsePositive = verdict === FINDING_VERDICT.FALSE_POSITIVE;

  const close = () => {
    setVerdict(null);
    setNote('');
    setError('');
  };
  const submit = (e) => {
    e.preventDefault();
    const problem = validateFindingVerdict({ verdict, note });
    setError(problem);
    if (problem) return;
    onSave({ verdict, note });
    close();
  };

  return (
    <div className="no-print mt-3 border-t border-line pt-3">
      {verdict ? (
        <form onSubmit={submit} noValidate>
          <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
            Mark as <VerdictBadge verdict={verdict} />
          </p>
          <Field
            label={falsePositive ? 'Why is this not a problem?' : 'Note (optional)'}
            required={falsePositive}
            error={error}
          >
            {(p) => (
              <TextArea
                {...p}
                rows={2}
                value={note}
                maxLength={MAX_NOTE_LENGTH}
                autoFocus
                onChange={(e) => {
                  setNote(e.target.value);
                  setError('');
                }}
                placeholder={falsePositive ? 'Contoh: "Untung" di sini bagian dari nama program resmi.' : 'Contoh: Sudah diminta perbaikan ke tim kreatif.'}
              />
            )}
          </Field>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="submit" size="sm" variant="primary" disabled={falsePositive && !note.trim()}>
              Save assessment
            </Button>
            <Button size="sm" variant="ghost" onClick={close}>
              Cancel
            </Button>
          </div>
        </form>
      ) : current ? (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-subtle">
              <VerdictBadge verdict={current.verdict} />
              <span>
                {current.author} · <span className="num">{formatDateTime(current.at)}</span>
              </span>
            </p>
            {current.note && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">{current.note}</p>}
          </div>
          <Button size="sm" variant="ghost" onClick={() => setVerdict(current.verdict === FINDING_VERDICT.VALID ? FINDING_VERDICT.FALSE_POSITIVE : FINDING_VERDICT.VALID)}>
            Change to {FINDING_VERDICT_LABEL[current.verdict === FINDING_VERDICT.VALID ? FINDING_VERDICT.FALSE_POSITIVE : FINDING_VERDICT.VALID]}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted">Your assessment</span>
          <ChoiceButtons onChoose={setVerdict} />
        </div>
      )}
    </div>
  );
}
