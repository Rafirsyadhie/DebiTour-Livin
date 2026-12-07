import { CUSTOM_VALIDATORS } from '../../engine/validators.js';

export const EMPTY_RULE = {
  name: '',
  category: '',
  description: '',
  detectionType: 'MANDATORY_PHRASE',
  condition: {},
  appliesTo: [],
  severity: 'ISSUE',
  suggestion: '',
  active: true,
};

const toLines = (v) => (Array.isArray(v) ? v.join('\n') : v || '');
const fromLines = (v) => String(v || '').split('\n').map((s) => s.trim()).filter(Boolean);

/** Flattens a stored rule into editable form state (lists become textarea text). */
export function ruleToForm(rule) {
  const c = rule.condition || {};
  return {
    ...EMPTY_RULE,
    ...rule,
    appliesTo: rule.appliesTo || [],
    form: {
      phrases: toLines(c.phrases),
      keywords: toLines(c.keywords),
      symbols: toLines(c.symbols),
      dictionaries: c.dictionaries || [],
      matchMode: c.matchMode || 'any',
      ignoreNegated: Boolean(c.ignoreNegated),
      footnoteAware: Boolean(c.footnoteAware),
      pattern: c.pattern || '',
      caseInsensitive: (c.flags ?? 'i').includes('i'),
      patternMode: c.patternMode || 'forbid',
      validator: c.validator || '',
    },
  };
}

/** Builds the condition object stored for the chosen detection type. */
export function buildCondition(type, f) {
  switch (type) {
    case 'MANDATORY_PHRASE':
      return { phrases: fromLines(f.phrases) };
    case 'FORBIDDEN_KEYWORD':
      return {
        keywords: fromLines(f.keywords),
        dictionaries: f.dictionaries.filter((d) => d === 'forbiddenWords' || d === 'forbiddenPhrases'),
        ignoreNegated: f.ignoreNegated,
      };
    case 'FORBIDDEN_SYMBOL':
      return {
        symbols: fromLines(f.symbols),
        footnoteAware: f.footnoteAware,
        dictionaries: f.dictionaries.filter((d) => d === 'forbiddenSymbols'),
      };
    case 'REQUIRED_KEYWORD':
      return { keywords: fromLines(f.keywords), matchMode: f.matchMode };
    case 'TEXT_PATTERN':
      return { pattern: f.pattern.trim(), flags: f.caseInsensitive ? 'i' : '', patternMode: f.patternMode, ignoreNegated: f.ignoreNegated };
    case 'CUSTOM_VALIDATION':
      return {
        validator: f.validator,
        ...(CUSTOM_VALIDATORS[f.validator]?.usesDictionaries ? { dictionaries: f.dictionaries } : {}),
      };
    default:
      return {};
  }
}

/** Returns { field: message } for every invalid field. */
export function validateRule(state) {
  const e = {};
  const f = state.form;
  if (!state.name.trim()) e.name = 'Rule name is required.';
  if (!state.category.trim()) e.category = 'Choose or type a category.';
  if (!state.description.trim()) e.description = 'Describe what this rule checks.';
  if (!state.suggestion.trim()) e.suggestion = 'Write the correction reviewers should apply.';
  switch (state.detectionType) {
    case 'MANDATORY_PHRASE':
      if (!fromLines(f.phrases).length) e.condition = 'Enter at least one mandatory statement.';
      break;
    case 'FORBIDDEN_KEYWORD':
      if (!fromLines(f.keywords).length && !f.dictionaries.some((d) => d === 'forbiddenWords' || d === 'forbiddenPhrases'))
        e.condition = 'Enter at least one keyword or use a dictionary.';
      break;
    case 'FORBIDDEN_SYMBOL':
      if (!fromLines(f.symbols).length && !f.dictionaries.includes('forbiddenSymbols'))
        e.condition = 'Enter at least one symbol or use the Forbidden Symbols dictionary.';
      break;
    case 'REQUIRED_KEYWORD':
      if (!fromLines(f.keywords).length) e.condition = 'Enter at least one required keyword.';
      break;
    case 'TEXT_PATTERN':
      if (!f.pattern.trim()) e.condition = 'Enter a regular expression.';
      else {
        try {
          new RegExp(f.pattern, 'giu');
        } catch (err) {
          e.condition = `Invalid regular expression: ${err.message.replace(/^Invalid regular expression: /, '')}`;
        }
      }
      break;
    case 'CUSTOM_VALIDATION':
      if (!CUSTOM_VALIDATORS[f.validator]) e.condition = 'Choose a validator.';
      break;
    default:
      e.detectionType = 'Choose a detection type.';
  }
  return e;
}

export function formToRule(state) {
  return {
    name: state.name.trim(),
    category: state.category.trim(),
    description: state.description.trim(),
    detectionType: state.detectionType,
    condition: buildCondition(state.detectionType, state.form),
    appliesTo: state.appliesTo,
    severity: state.severity,
    suggestion: state.suggestion.trim(),
    active: state.active,
  };
}

/** Short human summary of a rule's condition, for tables. */
export function describeCondition(rule) {
  const c = rule.condition || {};
  switch (rule.detectionType) {
    case 'MANDATORY_PHRASE':
      return `${(c.phrases || []).length} mandatory statement(s)`;
    case 'FORBIDDEN_KEYWORD':
      return [c.keywords?.length ? `${c.keywords.length} keyword(s)` : null, ...(c.dictionaries || []).map((d) => (d === 'forbiddenWords' ? 'Forbidden Words' : 'Forbidden Phrases'))]
        .filter(Boolean)
        .join(' + ');
    case 'FORBIDDEN_SYMBOL':
      return [c.symbols?.length ? `${c.symbols.length} symbol(s)` : null, c.dictionaries?.length ? 'Forbidden Symbols' : null].filter(Boolean).join(' + ');
    case 'REQUIRED_KEYWORD':
      return `${c.matchMode === 'all' ? 'All' : 'Any'} of ${(c.keywords || []).length} keyword(s)`;
    case 'TEXT_PATTERN':
      return c.patternMode === 'require' ? 'Pattern must appear' : 'Pattern must not appear';
    case 'CUSTOM_VALIDATION':
      return CUSTOM_VALIDATORS[c.validator]?.label || 'Unknown validator';
    default:
      return '';
  }
}
