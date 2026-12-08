import { useState } from 'react';
import { ArrowRight, PenLine } from 'lucide-react';
import { STATUS } from '../../engine/constants.js';
import { Button } from '../common/Button.jsx';
import { Field, Segmented, TextArea } from '../common/Fields.jsx';
import { StatusBadge } from '../common/ui.jsx';
import { statusMeta } from '../common/status.js';
import { formatDateTime } from '../../utils/format.js';
import { MAX_NOTE_LENGTH, RULE_STATUS_ORDER } from '../../utils/review.js';

const OPTIONS = RULE_STATUS_ORDER.map((value) => {
  const meta = statusMeta(value);
  return { value, label: value === STATUS.NA ? 'N/A' : meta.long, icon: meta.icon, activeClass: `${meta.bg} ${meta.text} ring-1 ring-inset ring-current/30` };
});

/**
 * Lets the reviewer set a rule's status by hand (ISSUE, WARNING, PASS, N/A),
 * with a required note. `rule.status` is the status shown now and
 * `rule.engineStatus` the engine's, when they differ.
 */
export function RuleStatusReview({ rule, manual, onSave }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(rule.status);
  const [note, setNote] = useState('');
  const engineStatus = rule.engineStatus ?? rule.status;
  const canSave = status !== rule.status && Boolean(note.trim());

  const start = () => {
    setStatus(rule.status);
    setNote('');
    setOpen(true);
  };
  const submit = (e) => {
    e.preventDefault();
    if (!canSave) return;
    onSave({ status, note });
    setOpen(false);
  };

  if (open) {
    return (
      <form onSubmit={submit} noValidate className="no-print mt-4 rounded-lg border border-line bg-canvas/60 p-4">
        <p className="mb-1.5 text-sm font-medium text-ink">Manual status</p>
        <Segmented name={`rule-status-${rule.ruleId}`} label="Manual status" value={status} onChange={setStatus} options={OPTIONS} />
        {status === engineStatus && status !== rule.status && (
          <p className="mt-2 text-xs text-subtle">This is the engine's own status, so the manual change is removed.</p>
        )}
        <Field label="Note" required className="mt-3" hint={`Why the status changes. Up to ${MAX_NOTE_LENGTH.toLocaleString('en-US')} characters.`}>
          {(p) => (
            <TextArea
              {...p}
              rows={2}
              value={note}
              maxLength={MAX_NOTE_LENGTH}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Disclaimer lengkap ada di halaman belakang brosur."
            />
          )}
        </Field>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="submit" size="sm" variant="primary" disabled={!canSave}>
            Save status
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="no-print mt-4 flex flex-wrap items-start justify-between gap-2 border-t border-line pt-3">
      {manual ? (
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-subtle">
            <span>Engine</span>
            <StatusBadge status={engineStatus} size="sm" />
            <ArrowRight className="size-3.5" aria-label="changed to" />
            <StatusBadge status={manual.status} size="sm" />
            <span>
              by {manual.author} · <span className="num">{formatDateTime(manual.at)}</span>
            </span>
          </p>
          {manual.note && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">{manual.note}</p>}
        </div>
      ) : (
        <p className="pt-1.5 text-sm text-muted">Status set by the engine.</p>
      )}
      <Button size="sm" variant="ghost" icon={PenLine} onClick={start}>
        Change status
      </Button>
    </div>
  );
}
