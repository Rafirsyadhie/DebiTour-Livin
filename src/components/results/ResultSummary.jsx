import { useState } from 'react';
import { Check, Copy, Download, RotateCcw, ShieldCheck } from 'lucide-react';
import { PRODUCT_CONTEXT_LABEL, STATUS } from '../../engine/constants.js';
import { Button } from '../common/Button.jsx';
import { useToast } from '../common/Toast.jsx';
import { statusMeta } from '../common/status.js';
import { formatDateTime } from '../../utils/format.js';
import { plural } from '../../utils/textUtils.js';
import { REVIEW_NOTE, buildTextReport, copyText, downloadPdfReport, inputLabel } from '../../utils/reportUtils.js';

function headline(status, s) {
  if (status === STATUS.ISSUE) {
    const more = s.warning ? ` ${s.warning} more ${s.warning === 1 ? 'rule needs' : 'rules need'} a review.` : '';
    return `${plural(s.issue, 'rule')} must be fixed before this content is published.${more}`;
  }
  if (status === STATUS.WARNING) {
    return `No blocking issue. ${plural(s.warning, 'rule')} should be reviewed before publishing.`;
  }
  if (status === STATUS.PASS) return `All ${s.checked} applicable ${s.checked === 1 ? 'rule' : 'rules'} passed.`;
  return 'None of the active rules applied to this content.';
}

const COUNTS = [
  { key: 'pass', label: 'Passed', status: STATUS.PASS },
  { key: 'warning', label: 'Warning', status: STATUS.WARNING },
  { key: 'issue', label: 'Issue', status: STATUS.ISSUE },
];

export function ResultSummary({ entry, text, onCheckAgain, checkAgainDisabled, checkAgainTitle }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const s = entry.summary;
  const meta = statusMeta(entry.overallStatus);
  const Icon = meta.icon;
  const contexts = Object.entries(entry.contexts || {}).filter(([, hits]) => hits.length);

  const onCopy = async () => {
    const ok = await copyText(buildTextReport(entry, text));
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast('Report copied to the clipboard.');
    } else {
      toast('The browser blocked clipboard access. Download the PDF instead.', 'error');
    }
  };

  const onPdf = async () => {
    setPdfBusy(true);
    try {
      await downloadPdfReport(entry, text);
      toast(`PDF report for ${entry.id} downloaded.`);
    } catch (err) {
      toast(`The PDF could not be created: ${err?.message || err}`, 'error');
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <section aria-labelledby="result-heading" className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className={`flex flex-col justify-center gap-2 px-5 py-5 ${meta.bg}`}>
          <h2 id="result-heading" className="text-xs font-semibold tracking-wide text-muted uppercase">
            Overall status
          </h2>
          <p className={`flex items-center gap-2.5 text-[28px] leading-none font-bold tracking-tight ${meta.text}`}>
            <Icon className="size-8 shrink-0" aria-hidden="true" />
            {meta.label}
          </p>
          <p className="max-w-md text-sm leading-relaxed text-ink">{headline(entry.overallStatus, s)}</p>
          {entry.manualRuleCount > 0 && (
            <p className="max-w-md text-xs leading-relaxed text-muted">
              After review: {plural(entry.manualRuleCount, 'rule')} set manually. Engine result was {statusMeta(entry.engineOverallStatus).label}.
            </p>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4 [&>div]:bg-surface">
          <div className="px-4 py-4">
            <dt className="text-xs font-medium text-subtle">Total rules checked</dt>
            <dd className="num mt-1.5 text-2xl font-semibold text-navy-900">{s.checked}</dd>
            <dd className="num mt-0.5 text-xs text-subtle">
              of {s.total} active · {s.na} N/A
            </dd>
          </div>
          {COUNTS.map((c) => {
            const m = statusMeta(c.status);
            const CIcon = m.icon;
            return (
              <div key={c.key} className="px-4 py-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-subtle">
                  <CIcon className={`size-3.5 ${m.text}`} aria-hidden="true" />
                  {c.label}
                </dt>
                <dd className={`num mt-1.5 text-2xl font-semibold ${s[c.key] ? m.text : 'text-ink'}`}>{s[c.key]}</dd>
                <dd className="mt-0.5 text-xs text-subtle">{s[c.key] === 1 ? 'rule' : 'rules'}</dd>
              </div>
            );
          })}
        </dl>
      </div>

      <div className="flex flex-col gap-4 border-t border-line px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
        <dl className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm sm:flex sm:flex-wrap sm:gap-x-5">
          <div className="contents sm:flex sm:gap-1.5">
            <dt className="text-subtle">Check ID</dt>
            <dd className="num font-medium text-ink">{entry.id}</dd>
          </div>
          <div className="contents sm:flex sm:gap-1.5">
            <dt className="text-subtle">Checked</dt>
            <dd className="text-ink">{formatDateTime(entry.createdAt)}</dd>
          </div>
          <div className="contents sm:flex sm:gap-1.5">
            <dt className="text-subtle">Input</dt>
            <dd className="min-w-0 break-words text-ink">{inputLabel(entry)}</dd>
          </div>
          <div className="contents sm:flex sm:gap-1.5">
            <dt className="text-subtle">Engine</dt>
            <dd className="text-ink">
              Rule-based v{entry.engine?.version}
              {entry.durationMs ? <span className="num text-subtle"> · {entry.durationMs} ms</span> : null}
            </dd>
          </div>
        </dl>
        <div className="no-print flex shrink-0 flex-wrap gap-2 xl:flex-nowrap">
          {onCheckAgain && (
            <Button icon={RotateCcw} onClick={onCheckAgain} disabled={checkAgainDisabled} title={checkAgainTitle}>
              Check Again
            </Button>
          )}
          <Button icon={copied ? Check : Copy} onClick={onCopy}>
            {copied ? 'Copied' : 'Copy Report'}
          </Button>
          <Button variant="primary" icon={Download} loading={pdfBusy} onClick={onPdf}>
            Download Report (PDF)
          </Button>
        </div>
      </div>

      {contexts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3 text-sm">
          <span className="text-subtle">Product context detected</span>
          {contexts.map(([id, hits]) => (
            <span key={id} className="inline-flex items-center gap-1.5 rounded-md bg-navy-50 px-2 py-1 text-xs text-navy-800">
              <span className="font-semibold">{PRODUCT_CONTEXT_LABEL[id] || id}</span>
              <span className="text-ink-2">{hits.map((h) => h.keyword.toLowerCase()).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(', ')}</span>
            </span>
          ))}
        </div>
      )}

      <p className="flex items-start gap-2.5 border-t border-line bg-canvas px-5 py-3 text-sm leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-navy-800" aria-hidden="true" />
        {REVIEW_NOTE}
      </p>
    </section>
  );
}
