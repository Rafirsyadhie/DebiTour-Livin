import { useState } from 'react';
import { ArrowRight, Save } from 'lucide-react';
import { Button } from '../common/Button.jsx';
import { Field, Segmented, TextArea } from '../common/Fields.jsx';
import { formatDateTime } from '../../utils/format.js';
import { MAX_NOTE_LENGTH, REVIEW_LABEL, REVIEW_ORDER, reviewOf, reviewedOverall, validateReviewUpdate } from '../../utils/review.js';
import { Panel, StatusBadge } from '../common/ui.jsx';
import { REVIEW_META, ReviewBadge } from './ReviewBadge.jsx';

const OPTIONS = REVIEW_ORDER.map((value) => ({ value, label: REVIEW_LABEL[value], icon: REVIEW_META[value].icon }));

function LogItem({ item }) {
  const ruleChange = item.type === 'rule';
  const changed = !item.type && item.from !== item.to;
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-subtle">
        <span className="font-semibold text-ink">{item.author}</span>
        <span aria-hidden="true">·</span>
        <time className="num" dateTime={item.at}>
          {formatDateTime(item.at)}
        </time>
      </p>
      {ruleChange && (
        <div className="mt-1.5 text-sm text-ink">
          <p className="min-w-0">
            {item.ruleName} <span className="text-xs text-subtle">{item.ruleId}</span>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={item.from} size="sm" />
            <ArrowRight className="size-3.5 text-subtle" aria-label="changed to" />
            <StatusBadge status={item.to} size="sm" />
          </p>
        </div>
      )}
      {changed && (
        <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <ReviewBadge status={item.from} size="sm" />
          <ArrowRight className="size-3.5 text-subtle" aria-label="changed to" />
          <ReviewBadge status={item.to} size="sm" />
        </p>
      )}
      {item.note && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">{item.note}</p>}
    </li>
  );
}

/** Reviewer decision and follow-up notes for one stored check. */
export function ReviewPanel({ entry, author, onSave }) {
  const review = reviewOf(entry);
  const manualCount = Object.keys(review.rules).length;
  const [status, setStatus] = useState(review.status);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const canSave = Boolean(note.trim());

  const submit = (e) => {
    e.preventDefault();
    const problem = validateReviewUpdate(entry, { status, note });
    setError(problem);
    if (problem) return;
    onSave({ status, note, author });
    setNote('');
  };

  return (
    <Panel
      title="Manual review"
      description="Record your decision after checking the content yourself. The engine result below stays as it was."
      actions={
        <>
          {manualCount > 0 && (
            <span className="flex items-center gap-1.5 text-xs text-subtle">
              <span className="num">
                {manualCount} {manualCount === 1 ? 'rule' : 'rules'} set manually · after review
              </span>
              <StatusBadge status={reviewedOverall(entry)} size="sm" />
            </span>
          )}
          <ReviewBadge status={review.status} />
        </>
      }
      className="mb-6"
      bodyClassName="grid gap-6 p-5 lg:grid-cols-2"
    >
      <form onSubmit={submit} noValidate className="min-w-0">
        <p className="mb-1.5 text-sm font-medium text-ink">
          Review status
        </p>
        <Segmented
          name="review-status"
          label="Review status"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setError('');
          }}
          options={OPTIONS}
        />
        <Field
          label="Note"
          className="mt-4"
          hint={`Required. What you checked, what has to change, or the follow-up. Up to ${MAX_NOTE_LENGTH.toLocaleString('en-US')} characters.`}
          error={error}
        >
          {(p) => (
            <TextArea
              {...p}
              rows={4}
              value={note}
              maxLength={MAX_NOTE_LENGTH}
              onChange={(e) => {
                setNote(e.target.value);
                setError('');
              }}
              placeholder="Contoh: Visual asterisk sudah dicek, ukuran huruf cukup terbaca."
            />
          )}
        </Field>
        <Button type="submit" variant="primary" icon={Save} disabled={!canSave} className="mt-4">
          Save review
        </Button>
      </form>

      <div className="min-w-0 lg:border-l lg:border-line lg:pl-6">
        <h3 className="mb-3 text-sm font-medium text-ink">
          Review log <span className="num font-normal text-subtle">({review.log.length})</span>
        </h3>
        {review.log.length ? (
          <ol className="scroll-thin max-h-96 divide-y divide-line overflow-y-auto pr-1">
            {[...review.log].reverse().map((item) => (
              <LogItem key={item.id} item={item} />
            ))}
          </ol>
        ) : (
          <p className="text-sm leading-relaxed text-muted">No review yet. Decisions and notes appear here, newest first, and cannot be edited afterwards.</p>
        )}
      </div>
    </Panel>
  );
}
