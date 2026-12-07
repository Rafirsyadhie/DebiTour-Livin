import { useMemo, useState } from 'react';
import { ListChecks, Plus, SearchX } from 'lucide-react';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { Button } from '../components/common/Button.jsx';
import { FilterField, SearchInput, Select } from '../components/common/Fields.jsx';
import { EmptyState, PageHeader } from '../components/common/ui.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { RuleTable } from '../components/rules/RuleTable.jsx';
import { RuleFormModal } from '../components/rules/RuleFormModal.jsx';
import { DEFAULT_RULE_CATEGORIES } from '../data/defaultRules.js';

export default function RuleManagement() {
  const { rules, addRule, updateRule, deleteRule, resetRules } = useAppData();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState(null); // null closed, {} new, rule edit
  const [deleting, setDeleting] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const categories = useMemo(
    () => [...new Set([...DEFAULT_RULE_CATEGORIES, ...rules.map((r) => r.category).filter(Boolean)])].sort(),
    [rules],
  );
  const usedCategories = useMemo(() => [...new Set(rules.map((r) => r.category).filter(Boolean))].sort(), [rules]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rules.filter((r) => {
      if (category !== 'all' && r.category !== category) return false;
      if (status === 'active' && r.active === false) return false;
      if (status === 'inactive' && r.active !== false) return false;
      if (!q) return true;
      return [r.id, r.name, r.category, r.description].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [rules, query, category, status]);

  const activeCount = rules.filter((r) => r.active !== false).length;
  const filtering = query || category !== 'all' || status !== 'all';

  const save = (data) => {
    if (editing?.id) {
      updateRule(editing.id, data);
      toast(`${editing.id} updated.`);
    } else {
      const created = addRule(data);
      toast(`${created.id} created.`);
    }
    setEditing(null);
  };

  return (
    <>
      <PageHeader
        title="Rule Management"
        description="Compliance rules checked by the Content Checker. Changes are saved in this browser immediately."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setEditing({})}>
            Add new rule
          </Button>
        }
      />

      <section className="rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5 xl:flex-row xl:items-end">
          <FilterField label="Search rules" className="xl:max-w-sm xl:flex-1">
            {(id) => <SearchInput id={id} value={query} onChange={setQuery} placeholder="ID, name or description" />}
          </FilterField>
          <div className="grid grid-cols-2 gap-3 xl:flex">
            <FilterField label="Category" className="xl:w-52">
            {(id) => (
            <Select id={id} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {usedCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            )}
            </FilterField>
            <FilterField label="Status" className="xl:w-40">
              {(id) => (
                <Select id={id} value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </Select>
              )}
            </FilterField>
          </div>
          <p className="num text-sm text-subtle xl:ml-auto xl:pb-3" aria-live="polite">
            {filtering ? `${filtered.length} of ${rules.length} rules` : `${rules.length} rules · ${activeCount} active`}
          </p>
        </div>

        {rules.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No rules yet"
            description="Without active rules the checker cannot validate content. Add a rule or restore the default set."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="primary" icon={Plus} onClick={() => setEditing({})}>
                  Add new rule
                </Button>
                <Button variant="secondary" onClick={() => setConfirmReset(true)}>
                  Restore default rules
                </Button>
              </div>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No rules match these filters"
            description="Try another keyword or clear the filters."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setStatus('all');
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <RuleTable
            rules={filtered}
            onEdit={(r) => setEditing(r)}
            onDelete={(r) => setDeleting(r)}
            onToggle={(r, active) => {
              updateRule(r.id, { active });
              toast(`${r.id} ${active ? 'enabled' : 'disabled'}.`, 'info');
            }}
          />
        )}
      </section>

      <RuleFormModal open={editing !== null} rule={editing} categories={categories} onClose={() => setEditing(null)} onSave={save} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.id}?`}
        message={
          <>
            <strong className="font-semibold text-ink">{deleting?.name}</strong> will no longer be checked. Past results in
            Check History are kept. Default rules can be restored from Settings.
          </>
        }
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          deleteRule(deleting.id);
          toast(`${deleting.id} deleted.`);
          setDeleting(null);
        }}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Restore default rules?"
        message="The eight default compliance rules will be added back."
        confirmLabel="Restore defaults"
        tone="primary"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetRules();
          setConfirmReset(false);
          toast('Default rules restored.');
        }}
      />
    </>
  );
}
