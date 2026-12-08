import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { History, ScanText, SearchX, Trash2 } from 'lucide-react';
import { useAppData } from '../context/AppDataContext.jsx';
import { STATUS } from '../engine/constants.js';
import { Button } from '../components/common/Button.jsx';
import { FilterField, SearchInput, Select, TextInput } from '../components/common/Fields.jsx';
import { EmptyState, PageHeader, Pagination } from '../components/common/ui.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { HistoryTable } from '../components/history/HistoryTable.jsx';
import { localDateKey } from '../utils/format.js';
import { REVIEW_LABEL, REVIEW_ORDER, reviewOf } from '../utils/review.js';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: STATUS.ISSUE, label: 'Issue' },
  { value: STATUS.WARNING, label: 'Warning' },
  { value: STATUS.PASS, label: 'Pass' },
  { value: STATUS.NA, label: 'Not applicable' },
];

export default function CheckHistory() {
  const { history, deleteHistory, clearHistory, app } = useAppData();
  const toast = useToast();
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(() => (STATUS_OPTIONS.some((o) => o.value === params.get('status')) ? params.get('status') : 'all'));
  const [inputType, setInputType] = useState('all');
  const [review, setReview] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((h) => {
      if (status !== 'all' && h.overallStatus !== status) return false;
      if (inputType !== 'all' && h.inputType !== inputType) return false;
      if (review !== 'all' && reviewOf(h).status !== review) return false;
      const day = localDateKey(h.createdAt);
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (!q) return true;
      return [h.id, h.preview, h.fileName].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [history, query, status, inputType, review, from, to]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filtering = query || status !== 'all' || inputType !== 'all' || review !== 'all' || from || to;
  const dateError = from && to && from > to ? 'The start date is after the end date.' : '';

  const update = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const resetFilters = () => {
    setQuery('');
    setStatus('all');
    setInputType('all');
    setReview('all');
    setFrom('');
    setTo('');
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Check History"
        description={`Every check is stored in this browser, newest first. Up to ${app.historyLimit} checks are kept; older ones are removed automatically.`}
        actions={
          history.length > 0 && (
            <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirmClear(true)}>
              Clear all history
            </Button>
          )
        }
      />

      <section className="rounded-xl border border-line bg-surface">
        {history.length === 0 ? (
          <EmptyState
            icon={History}
            title="No checks yet"
            description="Results appear here after you check content. Nothing has been stored in this browser so far."
            action={
              <Link
                to="/checker"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-navy-800 px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-navy-700"
              >
                <ScanText className="size-4" aria-hidden="true" />
                Check content
              </Link>
            }
          />
        ) : (
          <>
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5 min-[1360px]:flex-row min-[1360px]:items-end">
              <FilterField label="Search history" className="min-[1360px]:max-w-sm min-[1360px]:flex-1">
                {(id) => <SearchInput id={id} value={query} onChange={update(setQuery)} placeholder="Check ID, content or file name" />}
              </FilterField>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5 min-[1360px]:flex">
                <FilterField label="Overall status" className="min-[1360px]:w-40">
                  {(id) => (
                    <Select id={id} value={status} onChange={(e) => update(setStatus)(e.target.value)}>
                      {STATUS_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  )}
                </FilterField>
                <FilterField label="Input type" className="min-[1360px]:w-36">
                  {(id) => (
                    <Select id={id} value={inputType} onChange={(e) => update(setInputType)(e.target.value)}>
                      <option value="all">All inputs</option>
                      <option value="text">Text</option>
                      <option value="image">Image</option>
                      <option value="pdf">PDF</option>
                    </Select>
                  )}
                </FilterField>
                <FilterField label="Review" className="min-[1360px]:w-44">
                  {(id) => (
                    <Select id={id} value={review} onChange={(e) => update(setReview)(e.target.value)}>
                      <option value="all">All reviews</option>
                      {REVIEW_ORDER.map((v) => (
                        <option key={v} value={v}>
                          {REVIEW_LABEL[v]}
                        </option>
                      ))}
                    </Select>
                  )}
                </FilterField>
                <FilterField label="From date" className="min-[1360px]:w-40">
                  {(id) => (
                    <TextInput id={id} type="date" value={from} max={to || undefined} onChange={(e) => update(setFrom)(e.target.value)} invalid={Boolean(dateError)} />
                  )}
                </FilterField>
                <FilterField label="To date" className="min-[1360px]:w-40">
                  {(id) => (
                    <TextInput id={id} type="date" value={to} min={from || undefined} onChange={(e) => update(setTo)(e.target.value)} invalid={Boolean(dateError)} />
                  )}
                </FilterField>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5 text-sm sm:px-5">
              <p className={dateError ? 'font-medium text-issue-ink' : 'num text-subtle'} role={dateError ? 'alert' : undefined}>
                {dateError || (filtering ? `${filtered.length} of ${history.length} checks match` : `${history.length} checks`)}
              </p>
              {filtering && (
                <button type="button" onClick={resetFilters} className="inline-flex h-9 items-center rounded-md px-2 text-sm font-medium text-navy-800 hover:bg-navy-50 pointer-coarse:h-11">
                  Clear filters
                </button>
              )}
            </div>
            {rows.length ? (
              <HistoryTable entries={rows} onDelete={setDeleting} />
            ) : (
              <EmptyState
                icon={SearchX}
                title="No check matches these filters"
                description="Try another search term, status or date range."
                action={<Button onClick={resetFilters}>Clear filters</Button>}
              />
            )}
            <Pagination page={current} pageCount={pageCount} onChange={setPage} total={filtered.length} pageSize={PAGE_SIZE} />
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleting)}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          deleteHistory(deleting.id);
          toast(`${deleting.id} deleted.`);
          setDeleting(null);
        }}
        title="Delete this check?"
        message={deleting ? `${deleting.id} and its results will be removed from this browser. This cannot be undone.` : ''}
      />
      <ConfirmDialog
        open={confirmClear}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearHistory();
          setConfirmClear(false);
          resetFilters();
          toast('Check history cleared.');
        }}
        title="Clear all check history?"
        message={`All ${history.length} checks and their results will be removed from this browser. Rules and detection settings are not affected. This cannot be undone.`}
        confirmLabel="Clear history"
      />
    </>
  );
}
