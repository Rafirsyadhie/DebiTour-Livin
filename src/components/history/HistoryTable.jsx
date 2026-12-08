import { Link, useNavigate } from 'react-router';
import { FileText, ImageIcon, Trash2, Type } from 'lucide-react';
import { IconButton } from '../common/Button.jsx';
import { StatusBadge } from '../common/ui.jsx';
import { statusMeta } from '../common/status.js';
import { formatDate, formatDateTime, formatTime } from '../../utils/format.js';
import { reviewOf } from '../../utils/review.js';
import { ReviewBadge } from './ReviewBadge.jsx';

const INPUT_TYPES = {
  text: { icon: Type, label: 'Text' },
  image: { icon: ImageIcon, label: 'Image' },
  pdf: { icon: FileText, label: 'PDF' },
};

function InputType({ entry }) {
  const { icon: Icon, label } = INPUT_TYPES[entry.inputType] || INPUT_TYPES.text;
  return (
    <span className="inline-flex items-center gap-1.5 text-ink-2">
      <Icon className="size-4 text-subtle" aria-hidden="true" />
      {label}
    </span>
  );
}

function SampleTag({ className = '' }) {
  return <span className={`inline-flex h-5 items-center rounded-md bg-na-bg px-1.5 align-middle text-[11px] font-medium text-na-ink ${className}`}>Sample</span>;
}

function Counts({ summary }) {
  return (
    <span className="num inline-flex items-center gap-3 text-xs">
      <span className="text-pass-ink">
        <span className="sr-only">Passed </span>
        {summary.pass} pass
      </span>
      <span className="text-warn-ink">
        <span className="sr-only">Warning </span>
        {summary.warning} warn
      </span>
      <span className="text-issue-ink">
        <span className="sr-only">Issue </span>
        {summary.issue} issue
      </span>
    </span>
  );
}

function Preview({ entry }) {
  return (
    <>
      {entry.fileName && <span className="block truncate text-xs text-subtle">{entry.fileName}</span>}
      <span className="line-clamp-2 text-ink" title={entry.preview}>
        {entry.preview || <span className="text-subtle">(empty)</span>}
      </span>
    </>
  );
}

export function HistoryTable({ entries, onDelete }) {
  const navigate = useNavigate();
  return (
    <>
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Check history</caption>
          <thead className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Check ID</th>
              <th scope="col" className="px-3 py-3 font-medium">Content preview</th>
              <th scope="col" className="px-3 py-3 font-medium">Input</th>
              <th scope="col" className="px-3 py-3 font-medium">Date</th>
              <th scope="col" className="px-3 py-3 font-medium">Overall</th>
              <th scope="col" className="px-3 py-3 font-medium">Review</th>
              <th scope="col" className="px-2 py-3 text-right font-medium">Passed</th>
              <th scope="col" className="px-2 py-3 text-right font-medium">Warning</th>
              <th scope="col" className="px-2 py-3 text-right font-medium">Issue</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {entries.map((h) => (
              <tr
                key={h.id}
                onClick={() => navigate(`/history/${h.id}`)}
                className="cursor-pointer align-top transition-colors duration-150 hover:bg-navy-50/60"
              >
                <td className="whitespace-nowrap px-4 py-3.5">
                  <Link to={`/history/${h.id}`} onClick={(e) => e.stopPropagation()} className="num font-semibold text-navy-800 hover:underline">
                    {h.id}
                  </Link>
                  {h.sample && (
                    <span className="mt-1 block">
                      <SampleTag />
                    </span>
                  )}
                </td>
                <td className="max-w-sm min-w-44 px-3 py-3.5">
                  <Preview entry={h} />
                </td>
                <td className="whitespace-nowrap px-3 py-3.5">
                  <InputType entry={h} />
                </td>
                <td className="num whitespace-nowrap px-3 py-3.5 text-ink-2">
                  {formatDate(h.createdAt)}
                  <span className="block text-xs text-subtle">{formatTime(h.createdAt)}</span>
                </td>
                <td className="px-3 py-3">
                  <StatusBadge status={h.overallStatus} size="sm" />
                  {h.engineOverallStatus && h.engineOverallStatus !== h.overallStatus && (
                    <span className="mt-1 block whitespace-nowrap text-[11px] text-subtle">Engine: {statusMeta(h.engineOverallStatus).label}</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <ReviewBadge status={reviewOf(h).status} size="sm" />
                </td>
                <td className={`num px-2 py-3.5 text-right ${h.summary.pass ? 'text-pass-ink' : 'text-subtle'}`}>{h.summary.pass}</td>
                <td className={`num px-2 py-3.5 text-right ${h.summary.warning ? 'font-medium text-warn-ink' : 'text-subtle'}`}>{h.summary.warning}</td>
                <td className={`num px-2 py-3.5 text-right ${h.summary.issue ? 'font-semibold text-issue-ink' : 'text-subtle'}`}>{h.summary.issue}</td>
                <td className="px-3 py-2">
                  <div className="flex justify-end">
                    <IconButton
                      icon={Trash2}
                      label={`Delete ${h.id}`}
                      size="sm"
                      variant="danger-ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(h);
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line xl:hidden">
        {entries.map((h) => (
          <li key={h.id} className="flex items-start gap-3 px-4 py-4 sm:px-5">
            <Link to={`/history/${h.id}`} className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge status={h.overallStatus} size="sm" />
                <ReviewBadge status={reviewOf(h).status} size="sm" />
                <span className="num text-xs font-semibold text-navy-800">{h.id}</span>
                {h.sample && <SampleTag />}
              </span>
              <span className="mt-2 block text-sm">
                <Preview entry={h} />
              </span>
              <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-subtle">
                <InputType entry={h} />
                <span className="num">{formatDateTime(h.createdAt)}</span>
                <Counts summary={h.summary} />
              </span>
            </Link>
            <IconButton icon={Trash2} label={`Delete ${h.id}`} size="sm" variant="danger-ghost" onClick={() => onDelete(h)} />
          </li>
        ))}
      </ul>
    </>
  );
}
