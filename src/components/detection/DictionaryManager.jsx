import { useMemo, useState } from 'react';
import { Pencil, Plus, SearchX, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../common/Button.jsx';
import { FilterField, SearchInput, Select, Toggle } from '../common/Fields.jsx';
import { EmptyState, Pagination, SeverityTag } from '../common/ui.jsx';
import { ConfirmDialog } from '../common/ConfirmDialog.jsx';
import { useToast } from '../common/Toast.jsx';
import { EntryFormModal } from './EntryFormModal.jsx';

const PAGE_SIZE = 15;
const optionValue = (o) => (typeof o === 'string' ? o : o.value);
const optionLabel = (o) => (typeof o === 'string' ? o : o.label);

function Cell({ column, entry }) {
  const value = entry[column.key];
  if (column.type === 'severity') return <SeverityTag severity={value} />;
  const text = column.format ? column.format(value) : value;
  if (column.mono) {
    return (
      <span className={`inline-block rounded-md bg-canvas px-2 py-0.5 font-medium text-ink ${column.big ? 'min-w-8 text-center text-base' : ''}`}>
        {text}
      </span>
    );
  }
  return <span className={column.wide ? 'line-clamp-2' : ''}>{text || <span className="text-subtle">-</span>}</span>;
}

export function DictionaryManager({ schema, entries, usedByText, onSave, onDelete, children }) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (schema.filter && filter !== 'all' && e[schema.filter.field] !== filter) return false;
      if (status === 'active' && e.active === false) return false;
      if (status === 'inactive' && e.active !== false) return false;
      return !q || schema.searchFields.some((f) => String(e[f] || '').toLowerCase().includes(q));
    });
  }, [entries, query, filter, status, schema]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const label = (e) => e[schema.primary];
  const resetPage = (fn) => (v) => {
    fn(v);
    setPage(1);
  };

  return (
    <section
      id={`panel-${schema.key}`}
      role="tabpanel"
      aria-labelledby={`tab-${schema.key}`}
      className="rounded-xl border border-line bg-surface"
    >
      <div className="border-b border-line px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 max-w-3xl">
            <h2 className="text-[15px] font-semibold text-ink">{schema.tab}</h2>
            <p className="mt-1 text-sm leading-relaxed text-subtle">{schema.description}</p>
            <p className="num mt-1.5 text-xs text-muted">Used by: {usedByText}</p>
          </div>
          <Button variant="primary" icon={Plus} onClick={() => setEditing({})} className="self-start">
            Add {schema.singular}
          </Button>
        </div>
      </div>

      {children}

      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:px-5 xl:flex-row xl:items-end">
        <FilterField label={`Search ${schema.tab}`} className="xl:max-w-xs xl:flex-1">
          {(id) => <SearchInput id={id} value={query} onChange={resetPage(setQuery)} placeholder="Type to filter the list" />}
        </FilterField>
        <div className="grid grid-cols-2 gap-3 xl:flex">
          {schema.filter ? (
            <FilterField label={schema.filter.field.charAt(0).toUpperCase() + schema.filter.field.slice(1)} className="xl:w-52">
            {(id) => (
            <Select id={id} value={filter} onChange={(e) => resetPage(setFilter)(e.target.value)}>
              <option value="all">{schema.filter.label}</option>
              {schema.filter.options.map((o) => (
                <option key={optionValue(o)} value={optionValue(o)}>
                  {optionLabel(o)}
                </option>
              ))}
            </Select>
            )}
            </FilterField>
          ) : null}
          <FilterField label="Status" className="xl:w-40">
            {(id) => (
              <Select id={id} value={status} onChange={(e) => resetPage(setStatus)(e.target.value)}>
                <option value="all">All statuses</option>
                <option value="active">Enabled</option>
                <option value="inactive">Disabled</option>
              </Select>
            )}
          </FilterField>
        </div>
        <p className="num text-sm text-subtle xl:ml-auto xl:pb-3" aria-live="polite">
          {filtered.length === entries.length ? `${entries.length} entries` : `${filtered.length} of ${entries.length}`}
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={entries.length ? 'Nothing matches these filters' : `No ${schema.singular}s yet`}
          description={entries.length ? 'Try another keyword or clear the filters.' : `Add the first ${schema.singular} to start using this list.`}
          action={
            entries.length ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                  setStatus('all');
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button variant="primary" icon={Plus} onClick={() => setEditing({})}>
                Add {schema.singular}
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full text-sm">
              <caption className="sr-only">{schema.tab}</caption>
              <thead className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <tr>
                  {schema.columns.map((c) => (
                    <th key={c.key} scope="col" className="px-4 py-3 font-medium first:pl-5">
                      {c.label}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((e) => (
                  <tr key={e.id} className={`align-top ${e.active === false ? 'text-subtle' : 'text-ink-2'}`}>
                    {schema.columns.map((c) => (
                      <td key={c.key} className={`px-4 py-3 first:pl-5 ${c.wide ? 'min-w-56 max-w-sm' : 'whitespace-nowrap'}`}>
                        <Cell column={c} entry={e} />
                      </td>
                    ))}
                    <td className="px-4 py-1">
                      <Toggle
                        size="sm"
                        checked={e.active !== false}
                        label={`${label(e)} enabled`}
                        onChange={(v) => {
                          onSave({ ...e, active: v });
                          toast(`"${label(e)}" ${v ? 'enabled' : 'disabled'}.`, 'info');
                        }}
                      />
                    </td>
                    <td className="px-5 py-1.5">
                      <div className="flex justify-end gap-1">
                        <IconButton icon={Pencil} size="sm" label={`Edit ${label(e)}`} onClick={() => setEditing(e)} />
                        <IconButton icon={Trash2} size="sm" variant="danger-ghost" label={`Delete ${label(e)}`} onClick={() => setDeleting(e)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-line xl:hidden">
            {visible.map((e) => (
              <li key={e.id} className="px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <Cell column={schema.columns[0]} entry={e} />
                    <p className="flex flex-wrap items-center gap-2 text-xs text-subtle">
                      {schema.columns.slice(1).filter((c) => !c.wide).map((c) => (
                        <span key={c.key}>
                          <Cell column={c} entry={e} />
                        </span>
                      ))}
                    </p>
                    {e.description && <p className="text-sm text-ink-2">{e.description}</p>}
                  </div>
                  <Toggle size="sm" checked={e.active !== false} label={`${label(e)} enabled`} onChange={(v) => onSave({ ...e, active: v })} />
                </div>
                <div className="mt-1 flex justify-end gap-1">
                  <IconButton icon={Pencil} size="sm" label={`Edit ${label(e)}`} onClick={() => setEditing(e)} />
                  <IconButton icon={Trash2} size="sm" variant="danger-ghost" label={`Delete ${label(e)}`} onClick={() => setDeleting(e)} />
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={current} pageCount={pageCount} onChange={setPage} total={filtered.length} pageSize={PAGE_SIZE} />
        </>
      )}

      <EntryFormModal
        open={editing !== null}
        schema={schema}
        entry={editing}
        existing={entries}
        onClose={() => setEditing(null)}
        onSave={(entry) => {
          onSave(entry);
          toast(editing?.id ? `"${label(entry)}" updated.` : `"${label(entry)}" added.`);
          setEditing(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete "${deleting ? label(deleting) : ''}"?`}
        message={`The engine will stop using this ${schema.singular}. You can add it again later or reset all detection settings from Settings.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          onDelete(deleting.id);
          toast(`"${label(deleting)}" deleted.`);
          setDeleting(null);
        }}
      />
    </section>
  );
}
