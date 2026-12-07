import { useEffect, useMemo, useState } from 'react';
import { CircleX, TriangleAlert } from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { Button } from '../common/Button.jsx';
import { Checkbox, Field, Segmented, Select, TextArea, TextInput, Toggle } from '../common/Fields.jsx';
import { DETECTION_TYPES, PRODUCT_CONTEXTS } from '../../engine/constants.js';
import { CUSTOM_VALIDATOR_OPTIONS, CUSTOM_VALIDATORS } from '../../engine/validators.js';
import { EMPTY_RULE, formToRule, ruleToForm, validateRule } from './ruleForm.js';

function PatternTester({ pattern, caseInsensitive }) {
  const [sample, setSample] = useState('');
  let result = null;
  if (pattern && sample) {
    try {
      const matches = sample.match(new RegExp(pattern, `g${caseInsensitive ? 'i' : ''}u`)) || [];
      result = { ok: true, count: matches.length, first: matches[0] };
    } catch {
      result = { ok: false };
    }
  }
  return (
    <div className="mt-3 rounded-lg bg-canvas p-3">
      <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="pattern-tester">
        Try the pattern
      </label>
      <TextInput id="pattern-tester" value={sample} onChange={(e) => setSample(e.target.value)} placeholder="Type sample text" />
      {result && (
        <p className="mt-1.5 text-xs text-ink-2" aria-live="polite">
          {result.ok ? (result.count ? `${result.count} match(es), first: "${result.first}"` : 'No match.') : 'Pattern is invalid.'}
        </p>
      )}
    </div>
  );
}

function ConditionFields({ type, form, setForm, error }) {
  const set = (patch) => setForm({ ...form, ...patch });
  const toggleDict = (key, on) =>
    set({ dictionaries: on ? [...new Set([...form.dictionaries, key])] : form.dictionaries.filter((d) => d !== key) });
  const hint = DETECTION_TYPES.find((t) => t.id === type)?.hint;

  return (
    <fieldset className="rounded-lg border border-line p-4">
      <legend className="px-1 text-sm font-medium text-ink">
        Detection condition<span className="ml-0.5 text-issue-ink" aria-hidden="true">*</span>
      </legend>
      {hint && <p className="mb-3 text-xs leading-relaxed text-subtle">{hint}</p>}

      {type === 'MANDATORY_PHRASE' && (
        <Field label="Mandatory statement(s), one per line" error={error}>
          {(p) => <TextArea {...p} rows={3} value={form.phrases} onChange={(e) => set({ phrases: e.target.value })} placeholder="Bank Mandiri berizin dan diawasi oleh OJK dan BI" />}
        </Field>
      )}

      {(type === 'FORBIDDEN_KEYWORD' || type === 'REQUIRED_KEYWORD') && (
        <Field
          label={type === 'REQUIRED_KEYWORD' ? 'Required keywords, one per line' : 'Forbidden keywords or phrases, one per line'}
          hint="Matched as whole words, ignoring letter case."
          error={error}
        >
          {(p) => <TextArea {...p} rows={4} value={form.keywords} onChange={(e) => set({ keywords: e.target.value })} />}
        </Field>
      )}
      {type === 'REQUIRED_KEYWORD' && (
        <div className="mt-3">
          <p className="mb-1.5 text-sm font-medium text-ink">Content must contain</p>
          <Segmented
            name="matchMode"
            label="Match mode"
            value={form.matchMode}
            onChange={(v) => set({ matchMode: v })}
            options={[
              { value: 'any', label: 'Any keyword' },
              { value: 'all', label: 'All keywords' },
            ]}
          />
        </div>
      )}
      {type === 'FORBIDDEN_KEYWORD' && (
        <div className="mt-2 grid gap-x-4 sm:grid-cols-2">
          <Checkbox label="Also use Forbidden Words" checked={form.dictionaries.includes('forbiddenWords')} onChange={(v) => toggleDict('forbiddenWords', v)} />
          <Checkbox label="Also use Forbidden Phrases" checked={form.dictionaries.includes('forbiddenPhrases')} onChange={(v) => toggleDict('forbiddenPhrases', v)} />
          <Checkbox
            label="Ignore negated sentences"
            hint={'e.g. "tidak dijamin untung" is not a claim'}
            checked={form.ignoreNegated}
            onChange={(v) => set({ ignoreNegated: v })}
          />
        </div>
      )}

      {type === 'FORBIDDEN_SYMBOL' && (
        <>
          <Field label="Symbols, one per line" hint={'A repeated symbol such as "!!" also matches longer runs ("!!!").'} error={error}>
            {(p) => <TextArea {...p} rows={3} value={form.symbols} onChange={(e) => set({ symbols: e.target.value })} />}
          </Field>
          <div className="mt-2 grid gap-x-4 sm:grid-cols-2">
            <Checkbox
              label="Footnote marker"
              hint="Accepted when a matching note exists"
              checked={form.footnoteAware}
              onChange={(v) => set({ footnoteAware: v })}
            />
            <Checkbox label="Also use Forbidden Symbols" checked={form.dictionaries.includes('forbiddenSymbols')} onChange={(v) => toggleDict('forbiddenSymbols', v)} />
          </div>
        </>
      )}

      {type === 'TEXT_PATTERN' && (
        <>
          <Field label="Regular expression" hint="Written without slashes, e.g. (kirim|bagikan)\s+(pin|otp)" error={error}>
            {(p) => <TextInput {...p} className="font-mono" value={form.pattern} onChange={(e) => set({ pattern: e.target.value })} spellCheck={false} />}
          </Field>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Segmented
              name="patternMode"
              label="Pattern mode"
              value={form.patternMode}
              onChange={(v) => set({ patternMode: v })}
              options={[
                { value: 'forbid', label: 'Must not appear' },
                { value: 'require', label: 'Must appear' },
              ]}
            />
            <Checkbox label="Ignore letter case" checked={form.caseInsensitive} onChange={(v) => set({ caseInsensitive: v })} />
            <Checkbox label="Ignore negated sentences" checked={form.ignoreNegated} onChange={(v) => set({ ignoreNegated: v })} />
          </div>
          <PatternTester pattern={form.pattern} caseInsensitive={form.caseInsensitive} />
        </>
      )}

      {type === 'CUSTOM_VALIDATION' && (
        <>
          <Field label="Validator" error={error} hint={CUSTOM_VALIDATORS[form.validator]?.description}>
            {(p) => (
              <Select {...p} value={form.validator} onChange={(e) => set({ validator: e.target.value })}>
                <option value="">Choose a validator</option>
                {CUSTOM_VALIDATOR_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {CUSTOM_VALIDATORS[form.validator]?.usesDictionaries && (
            <div className="mt-2 grid gap-x-4 sm:grid-cols-3">
              <Checkbox label="Forbidden Words" checked={form.dictionaries.includes('forbiddenWords')} onChange={(v) => toggleDict('forbiddenWords', v)} />
              <Checkbox label="Forbidden Phrases" checked={form.dictionaries.includes('forbiddenPhrases')} onChange={(v) => toggleDict('forbiddenPhrases', v)} />
              <Checkbox label="Forbidden Symbols" checked={form.dictionaries.includes('forbiddenSymbols')} onChange={(v) => toggleDict('forbiddenSymbols', v)} />
            </div>
          )}
        </>
      )}
    </fieldset>
  );
}

export function RuleFormModal({ open, rule, categories, onClose, onSave }) {
  const isEdit = Boolean(rule?.id);
  const initial = useMemo(() => ruleToForm(rule || EMPTY_RULE), [rule]);
  const [state, setState] = useState(initial);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      setState(initial);
      setErrors({});
      setSubmitted(false);
    }
  }, [open, initial]);

  const set = (patch) => {
    const next = { ...state, ...patch };
    setState(next);
    if (submitted) setErrors(validateRule(next));
  };

  const submit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validateRule(state);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => document.querySelector('#rule-form [aria-invalid="true"]')?.focus());
      return;
    }
    onSave(formToRule(state));
  };

  const errorCount = Object.keys(errors).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEdit ? `Edit ${rule.id}` : 'Add new rule'}
      description={isEdit ? rule.name : 'Rules are checked against every piece of content while they are active.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="rule-form">
            {isEdit ? 'Save changes' : 'Create rule'}
          </Button>
        </>
      }
    >
      <form id="rule-form" onSubmit={submit} noValidate className="space-y-5">
        {errorCount > 0 && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-issue-line bg-issue-bg px-3 py-2.5 text-sm text-issue-ink">
            <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {errorCount === 1 ? 'One required field needs attention.' : `${errorCount} required fields need attention.`}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Rule name" required error={errors.name}>
            {(p) => <TextInput {...p} value={state.name} onChange={(e) => set({ name: e.target.value })} maxLength={80} />}
          </Field>
          <Field label="Category" required error={errors.category} hint="Pick an existing category or type a new one.">
            {(p) => (
              <>
                <TextInput {...p} list="rule-categories" value={state.category} onChange={(e) => set({ category: e.target.value })} maxLength={50} />
                <datalist id="rule-categories">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </>
            )}
          </Field>
        </div>

        <Field label="Description" required error={errors.description}>
          {(p) => <TextArea {...p} rows={3} value={state.description} onChange={(e) => set({ description: e.target.value })} />}
        </Field>

        <Field label="Detection type" required error={errors.detectionType}>
          {(p) => (
            <Select {...p} value={state.detectionType} onChange={(e) => set({ detectionType: e.target.value })}>
              {DETECTION_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <ConditionFields type={state.detectionType} form={state.form} setForm={(form) => set({ form })} error={errors.condition} />

        <fieldset>
          <legend className="mb-1 text-sm font-medium text-ink">Applies to product context</legend>
          <p className="mb-1 text-xs text-subtle">
            Leave empty to check all content. When set, the rule is marked N/A for content without these context keywords.
          </p>
          <div className="grid gap-x-4 sm:grid-cols-3">
            {PRODUCT_CONTEXTS.map((c) => (
              <Checkbox
                key={c.id}
                label={c.label}
                hint={c.hint}
                checked={state.appliesTo.includes(c.id)}
                onChange={(on) => set({ appliesTo: on ? [...state.appliesTo, c.id] : state.appliesTo.filter((x) => x !== c.id) })}
              />
            ))}
          </div>
        </fieldset>

        <div>
          <p className="mb-1.5 text-sm font-medium text-ink">
            Severity<span className="ml-0.5 text-issue-ink" aria-hidden="true">*</span>
          </p>
          <Segmented
            name="severity"
            label="Severity"
            value={state.severity}
            onChange={(v) => set({ severity: v })}
            options={[
              { value: 'WARNING', label: 'Warning', icon: TriangleAlert, activeClass: 'bg-warn-bg text-warn-ink ring-1 ring-warn-line' },
              { value: 'ISSUE', label: 'Issue', icon: CircleX, activeClass: 'bg-issue-bg text-issue-ink ring-1 ring-issue-line' },
            ]}
          />
          <p className="mt-1.5 text-xs text-subtle">Severity of findings from this rule. Dictionary entries keep their own severity.</p>
        </div>

        <Field label="Suggested correction" required error={errors.suggestion}>
          {(p) => <TextArea {...p} rows={2} value={state.suggestion} onChange={(e) => set({ suggestion: e.target.value })} />}
        </Field>

        <div className="flex items-center justify-between gap-4 rounded-lg bg-canvas px-4 py-2">
          <div>
            <p className="text-sm font-medium text-ink">Active</p>
            <p className="text-xs text-subtle">Inactive rules are skipped during checks.</p>
          </div>
          <Toggle checked={state.active} onChange={(v) => set({ active: v })} label="Rule active" />
        </div>
      </form>
    </Modal>
  );
}
