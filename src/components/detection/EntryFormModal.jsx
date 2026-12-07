import { useEffect, useState } from 'react';
import { CircleX, TriangleAlert } from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { Button } from '../common/Button.jsx';
import { Checkbox, Field, Segmented, Select, TextArea, TextInput, Toggle } from '../common/Fields.jsx';
import { MATCH_MODES } from '../../engine/constants.js';

const optionValue = (o) => (typeof o === 'string' ? o : o.value);
const optionLabel = (o) => (typeof o === 'string' ? o : o.label);

/** Add/edit form generated from a dictionary schema. */
export function EntryFormModal({ open, schema, entry, existing, onClose, onSave }) {
  const isEdit = Boolean(entry?.id);
  const [state, setState] = useState(schema.defaults);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setState({ ...schema.defaults, ...(entry || {}) });
      setErrors({});
    }
  }, [open, entry, schema]);

  const validate = (s) => {
    const e = {};
    for (const f of schema.fields) {
      if (f.required && !String(s[f.key] ?? '').trim()) e[f.key] = `${f.label} is required.`;
    }
    const primary = String(s[schema.primary] || '').trim().toLowerCase();
    if (primary && existing.some((x) => x.id !== s.id && String(x[schema.primary]).trim().toLowerCase() === primary)) {
      e[schema.primary] = `This ${schema.singular} is already in the list.`;
    }
    return { ...e, ...(schema.validate && !e[schema.primary] ? schema.validate(s) : {}) };
  };

  const set = (patch) => {
    const next = { ...state, ...patch };
    setState(next);
    if (Object.keys(errors).length) setErrors(validate(next));
  };

  const submit = (ev) => {
    ev.preventDefault();
    const found = validate(state);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => document.querySelector('#entry-form [aria-invalid="true"]')?.focus());
      return;
    }
    const clean = { ...state };
    for (const f of schema.fields) if (typeof clean[f.key] === 'string') clean[f.key] = clean[f.key].trim();
    onSave(clean);
  };

  const warning = schema.warn?.(state);
  const modeHint = MATCH_MODES.find((m) => m.id === state.mode)?.hint;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${schema.singular}` : `Add ${schema.singular}`}
      description={schema.tab}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="entry-form">
            {isEdit ? 'Save changes' : `Add ${schema.singular}`}
          </Button>
        </>
      }
    >
      <form id="entry-form" onSubmit={submit} noValidate className="space-y-5">
        {schema.fields.map((f) => {
          if (f.type === 'severity') {
            return (
              <div key={f.key}>
                <p className="mb-1.5 text-sm font-medium text-ink">{f.label}</p>
                <Segmented
                  name={f.key}
                  label={f.label}
                  value={state[f.key]}
                  onChange={(v) => set({ [f.key]: v })}
                  options={[
                    { value: 'WARNING', label: 'Warning', icon: TriangleAlert, activeClass: 'bg-warn-bg text-warn-ink ring-1 ring-warn-line' },
                    { value: 'ISSUE', label: 'Issue', icon: CircleX, activeClass: 'bg-issue-bg text-issue-ink ring-1 ring-issue-line' },
                  ]}
                />
              </div>
            );
          }
          if (f.type === 'mode') {
            return (
              <div key={f.key}>
                <p className="mb-1.5 text-sm font-medium text-ink">{f.label}</p>
                <Segmented
                  name={f.key}
                  label={f.label}
                  value={state[f.key]}
                  onChange={(v) => set({ [f.key]: v })}
                  options={MATCH_MODES.map((m) => ({ value: m.id, label: m.label }))}
                />
                {modeHint && <p className="mt-1.5 text-xs text-subtle">{modeHint}</p>}
              </div>
            );
          }
          if (f.type === 'checkbox') {
            return <Checkbox key={f.key} label={f.label} hint={f.hint} checked={Boolean(state[f.key])} onChange={(v) => set({ [f.key]: v })} />;
          }
          return (
            <Field key={f.key} label={f.label} required={f.required} hint={f.hint} error={errors[f.key]}>
              {(p) =>
                f.type === 'select' ? (
                  <Select {...p} value={state[f.key]} onChange={(e) => set({ [f.key]: e.target.value })}>
                    {f.options.map((o) => (
                      <option key={optionValue(o)} value={optionValue(o)}>
                        {optionLabel(o)}
                      </option>
                    ))}
                  </Select>
                ) : f.type === 'textarea' ? (
                  <TextArea {...p} rows={2} value={state[f.key]} onChange={(e) => set({ [f.key]: e.target.value })} />
                ) : (
                  <TextInput
                    {...p}
                    className={f.mono ? 'font-medium' : ''}
                    maxLength={f.maxLength || 120}
                    value={state[f.key]}
                    onChange={(e) => set({ [f.key]: e.target.value })}
                    spellCheck={false}
                  />
                )
              }
            </Field>
          );
        })}

        {warning && (
          <p className="flex items-start gap-2 rounded-lg bg-warn-bg px-3 py-2 text-xs text-warn-ink">
            <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            {warning}
          </p>
        )}

        <div className="flex items-center justify-between gap-4 rounded-lg bg-canvas px-4 py-2">
          <div>
            <p className="text-sm font-medium text-ink">Enabled</p>
            <p className="text-xs text-subtle">Disabled entries are ignored by the engine.</p>
          </div>
          <Toggle checked={state.active !== false} onChange={(v) => set({ active: v })} label="Entry enabled" />
        </div>
      </form>
    </Modal>
  );
}
