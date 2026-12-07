import { buildLineIndex, snippetAround, tokenize } from '../utils/textUtils.js';
import { ENGINE_KIND, ENGINE_VERSION, SEVERITY, STATUS, STATUS_RANK } from './constants.js';
import { dedupeFindings, makeFinding } from './findings.js';
import { buildExemptSpans, findKeywordPresence, findTermOccurrences } from './keywordDetector.js';
import { checkMandatoryPhrase } from './disclaimerDetector.js';
import { detectProductContexts, isNegated, resolveApplicability } from './contextDetector.js';
import { detectSymbols } from './symbolDetector.js';
import { CUSTOM_VALIDATORS, runDictionaries } from './validators.js';

/*
  Detection engine (rule-based).

  analyzeContent(text, { rules, settings }) runs every ACTIVE rule and returns a
  result object whose shape does not depend on how a finding was produced. To
  plug in an AI or backend service later, add a handler for a new detection type
  (or a new custom validator) that returns { findings, notes } in the same shape.
*/

const DEFAULT_PARAMS = {
  detectForeignLanguage: true,
  foreignDominanceThreshold: 70,
  detectAbbreviations: true,
  negationAware: true,
  disclaimerTolerance: 80,
};

const lines = (value) =>
  (Array.isArray(value) ? value : String(value ?? '').split('\n')).map((s) => String(s).trim()).filter(Boolean);

// ---------------------------------------------------------------------------
// Handlers, one per detection type. Each returns
// { findings, notes?, errors?, passSummary?, notApplicable? }
// ---------------------------------------------------------------------------

function handleMandatoryPhrase(rule, ctx, applicability) {
  const phrases = lines(rule.condition?.phrases);
  if (!phrases.length) return { errors: ['Rule belum memiliki kalimat wajib.'] };
  const findings = [];
  const notes = [];
  for (const phrase of phrases) {
    const r = checkMandatoryPhrase(ctx.text, ctx.tokens, phrase, {
      severity: rule.severity,
      suggestion: rule.suggestion,
      tolerance: ctx.params.disclaimerTolerance / 100,
      applicability,
    });
    if (r.finding) findings.push(r.finding);
    if (r.state === 'FOUND') {
      const { line } = ctx.lineOf(r.location.start);
      notes.push(`Ditemukan pada baris ${line}: "${phrase}".`);
    }
  }
  return {
    findings,
    notes,
    passSummary: phrases.length > 1 ? 'Semua pernyataan wajib sudah dicantumkan.' : 'Pernyataan wajib sudah dicantumkan dengan redaksi yang sesuai.',
  };
}

function handleForbiddenKeyword(rule, ctx) {
  const findings = [];
  const notes = [];
  const errors = [];
  const ignoreNegated = rule.condition?.ignoreNegated && ctx.params.negationAware !== false;
  for (const kw of lines(rule.condition?.keywords)) {
    let occ = findTermOccurrences(ctx.text, kw, 'exact');
    if (ignoreNegated) occ = occ.filter((o) => !isNegated(ctx.text, o.start));
    if (!occ.length) continue;
    findings.push(
      makeFinding({
        type: 'FORBIDDEN_KEYWORD',
        severity: rule.severity,
        title: `Kata/frasa terlarang: "${occ[0].text}"`,
        matchedText: occ[0].text,
        reason: `"${kw}" termasuk kata yang dilarang oleh rule ${rule.name}.`,
        suggestion: rule.suggestion,
        occurrences: occ,
      }),
    );
  }
  const dict = runDictionaries(ctx, rule.condition?.dictionaries || []);
  findings.push(...dict.findings);
  notes.push(...dict.notes);
  errors.push(...dict.errors);
  return { findings, notes, errors, passSummary: 'Tidak ditemukan kata atau frasa terlarang.' };
}

function handleForbiddenSymbol(rule, ctx) {
  const custom = lines(rule.condition?.symbols).map((symbol, i) => ({
    id: `${rule.id}-sym-${i}`,
    symbol,
    name: `Simbol "${symbol}"`,
    severity: rule.severity,
    footnoteAware: Boolean(rule.condition?.footnoteAware),
    suggestion: rule.suggestion,
    active: true,
  }));
  const own = detectSymbols(ctx.text, custom, ctx);
  const dict = runDictionaries(ctx, (rule.condition?.dictionaries || []).filter((d) => d === 'forbiddenSymbols'));
  return {
    findings: [...own.findings, ...dict.findings],
    notes: [...own.notes, ...dict.notes],
    passSummary: 'Tidak ditemukan simbol yang perlu diperiksa.',
  };
}

function handleRequiredKeyword(rule, ctx) {
  const keywords = lines(rule.condition?.keywords);
  if (!keywords.length) return { errors: ['Rule belum memiliki kata kunci wajib.'] };
  const mode = rule.condition?.matchMode === 'all' ? 'all' : 'any';
  const { found, missing } = findKeywordPresence(ctx.text, keywords);
  const ok = mode === 'all' ? missing.length === 0 : found.length > 0;
  if (ok) {
    return {
      findings: [],
      notes: found.map((f) => `"${f.keyword}" ditemukan ${f.occurrences.length}x.`),
      passSummary: 'Kata kunci wajib sudah dicantumkan.',
    };
  }
  const list = (mode === 'all' ? missing : keywords).map((k) => `"${k}"`).join(', ');
  return {
    findings: [
      makeFinding({
        type: 'REQUIRED_KEYWORD_MISSING',
        severity: rule.severity,
        title: mode === 'all' ? 'Kata kunci wajib belum lengkap.' : 'Kata kunci wajib tidak ditemukan.',
        matchedText: '',
        reason: `${mode === 'all' ? 'Kata kunci yang belum ada' : 'Konten harus memuat salah satu dari'}: ${list}.`,
        suggestion: rule.suggestion,
        occurrences: [],
      }),
    ],
  };
}

function handleTextPattern(rule, ctx) {
  const c = rule.condition || {};
  if (!c.pattern) return { errors: ['Rule belum memiliki pola regex.'] };
  const flags = [...new Set(`g${(c.flags ?? 'i').replace(/[^imsu]/g, '')}u`)].join('');
  let re;
  try {
    re = new RegExp(c.pattern, flags);
  } catch (e) {
    return { errors: [`Pola regex tidak valid: ${e.message}`] };
  }
  const occ = [];
  let m;
  while ((m = re.exec(ctx.text)) !== null && occ.length < 200) {
    if (!m[0].length) {
      re.lastIndex += 1;
      continue;
    }
    occ.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  }
  const ignoreNegated = c.ignoreNegated && ctx.params.negationAware !== false;
  const negated = ignoreNegated ? occ.filter((o) => isNegated(ctx.text, o.start)) : [];
  const hits = occ.filter((o) => !negated.includes(o));
  const notes = negated.length ? [`${negated.length} kecocokan diabaikan karena berada dalam kalimat negasi (mis. "jangan ...").`] : [];

  if (c.patternMode === 'require') {
    if (hits.length) return { findings: [], notes, passSummary: 'Pola wajib ditemukan di konten.' };
    return {
      notes,
      findings: [
        makeFinding({
          type: 'PATTERN_MISSING',
          severity: rule.severity,
          title: 'Pola teks wajib tidak ditemukan.',
          reason: rule.description,
          suggestion: rule.suggestion,
          occurrences: [],
        }),
      ],
    };
  }
  if (!hits.length) return { findings: [], notes, passSummary: 'Tidak ditemukan pola teks yang dilarang.' };
  const distinct = [...new Set(hits.map((h) => h.text.toLowerCase()))];
  return {
    notes,
    findings: [
      makeFinding({
        type: 'PATTERN_MATCH',
        severity: rule.severity,
        title: `Pola terlarang ditemukan: "${distinct.slice(0, 3).join('", "')}"${distinct.length > 3 ? ', …' : ''}`,
        matchedText: hits[0].text,
        reason: rule.description,
        suggestion: rule.suggestion,
        occurrences: hits,
      }),
    ],
  };
}

function handleCustomValidation(rule, ctx) {
  const validator = CUSTOM_VALIDATORS[rule.condition?.validator];
  if (!validator) return { errors: [`Validator "${rule.condition?.validator || '-'}" tidak dikenal oleh engine.`] };
  return validator.run(ctx, rule);
}

export const RULE_HANDLERS = {
  MANDATORY_PHRASE: handleMandatoryPhrase,
  FORBIDDEN_KEYWORD: handleForbiddenKeyword,
  FORBIDDEN_SYMBOL: handleForbiddenSymbol,
  REQUIRED_KEYWORD: handleRequiredKeyword,
  TEXT_PATTERN: handleTextPattern,
  CUSTOM_VALIDATION: handleCustomValidation,
};

// ---------------------------------------------------------------------------
// Pipeline stages
// ---------------------------------------------------------------------------

/** Stage 1: tokenise, map lines, find exempt spans and product contexts. */
export function prepareContent(text, settings = {}, options = {}) {
  const allowed = (settings.allowedWords || []).filter((w) => w.active !== false);
  return {
    text,
    inputType: options.inputType || 'text',
    settings,
    params: { ...DEFAULT_PARAMS, ...(settings.parameters || {}) },
    tokens: tokenize(text),
    lineOf: buildLineIndex(text),
    exemptSpans: buildExemptSpans(text, allowed),
    allowedUpper: new Set(allowed.map((w) => w.word.trim()).filter((w) => /^[A-Z0-9&-]+$/.test(w))),
    contexts: detectProductContexts(text, settings.customKeywords || []),
  };
}

function statusFromFindings(findings) {
  if (findings.some((f) => f.severity === SEVERITY.ISSUE)) return STATUS.ISSUE;
  if (findings.length) return STATUS.WARNING;
  return STATUS.PASS;
}

function decorate(finding, ctx, index, ruleId) {
  const occurrences = finding.occurrences.map((o) => ({ ...o, ...ctx.lineOf(o.start) }));
  return {
    ...finding,
    id: `${ruleId}-F${index + 1}`,
    occurrences,
    location: occurrences[0] ? { line: occurrences[0].line, col: occurrences[0].col } : null,
    snippet: occurrences[0] ? snippetAround(ctx.text, occurrences[0].start, occurrences[0].end) : null,
  };
}

/** Stage 2: evaluate a single rule. */
export function evaluateRule(rule, ctx) {
  const base = {
    ruleId: rule.id,
    ruleName: rule.name,
    ruleDescription: rule.description,
    category: rule.category,
    detectionType: rule.detectionType,
    severity: rule.severity,
  };
  const applicability = resolveApplicability(rule, ctx.contexts);
  if (!applicability.applicable) {
    return { ...base, status: STATUS.NA, findings: [], notes: [], summary: applicability.reason, applicability };
  }
  const handler = RULE_HANDLERS[rule.detectionType];
  let out;
  try {
    out = handler ? handler(rule, ctx, applicability) : { errors: [`Detection type "${rule.detectionType}" belum didukung.`] };
  } catch (e) {
    out = { errors: [`Rule gagal dijalankan: ${e.message}`] };
  }
  if (out.notApplicable) {
    return { ...base, status: STATUS.NA, findings: [], notes: [], summary: out.notApplicable, applicability };
  }
  const findings = dedupeFindings(out.findings || []);
  // A rule that could not run is never reported as PASS.
  for (const err of out.errors || []) {
    findings.push(
      makeFinding({
        type: 'RULE_CONFIG_ERROR',
        severity: SEVERITY.WARNING,
        title: 'Rule tidak dapat dijalankan sepenuhnya.',
        reason: err,
        suggestion: 'Perbaiki konfigurasi rule di Rule Management atau Detection Settings.',
      }),
    );
  }
  const decorated = findings
    .sort((a, b) => STATUS_RANK[b.severity] - STATUS_RANK[a.severity] || (a.startIndex ?? -1) - (b.startIndex ?? -1))
    .map((f, i) => decorate(f, ctx, i, rule.id));
  const status = statusFromFindings(decorated);
  return {
    ...base,
    status,
    findings: decorated,
    notes: out.notes || [],
    summary: status === STATUS.PASS ? out.passSummary || 'Tidak ditemukan masalah.' : '',
    applicability,
  };
}

export function overallStatus(ruleResults) {
  const applicable = ruleResults.filter((r) => r.status !== STATUS.NA);
  if (!applicable.length) return STATUS.NA;
  if (applicable.some((r) => r.status === STATUS.ISSUE)) return STATUS.ISSUE;
  if (applicable.some((r) => r.status === STATUS.WARNING)) return STATUS.WARNING;
  return STATUS.PASS;
}

/** Stage 3: aggregate rule results into the overall verdict. */
export function finalizeResults(ruleResults, ctx, meta = {}) {
  const count = (s) => ruleResults.filter((r) => r.status === s).length;
  const findings = ruleResults.flatMap((r) => r.findings);
  return {
    overallStatus: overallStatus(ruleResults),
    summary: {
      total: ruleResults.length,
      checked: ruleResults.length - count(STATUS.NA),
      pass: count(STATUS.PASS),
      warning: count(STATUS.WARNING),
      issue: count(STATUS.ISSUE),
      na: count(STATUS.NA),
      findings: findings.length,
      issueFindings: findings.filter((f) => f.severity === SEVERITY.ISSUE).length,
      warningFindings: findings.filter((f) => f.severity === SEVERITY.WARNING).length,
    },
    ruleResults,
    contexts: Object.fromEntries(
      Object.entries(ctx.contexts).map(([id, hits]) => [id, hits.map((h) => ({ keyword: h.keyword, count: h.count }))]),
    ),
    textLength: ctx.text.length,
    engine: { version: ENGINE_VERSION, kind: ENGINE_KIND },
    ...meta,
  };
}

function activeRules(rules) {
  return (rules || []).filter((r) => r.active !== false);
}

/** Synchronous full analysis. Used by tests, sample data and the async runner. */
export function analyzeContent(text, { rules, settings, inputType } = {}) {
  const started = Date.now();
  const ctx = prepareContent(text, settings, { inputType });
  const results = activeRules(rules).map((rule) => evaluateRule(rule, ctx));
  return finalizeResults(results, ctx, { durationMs: Date.now() - started });
}

const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Same analysis split into the three real stages, yielding to the browser in
 * between so the UI can show which stage is running.
 */
export async function analyzeContentStaged(text, { rules, settings, inputType } = {}, onStage = () => {}) {
  let elapsed = 0;
  const timed = (fn) => {
    const t = performance.now();
    const value = fn();
    elapsed += performance.now() - t;
    return value;
  };
  await onStage('prepare');
  await nextFrame();
  const ctx = timed(() => prepareContent(text, settings, { inputType }));
  await onStage('rules');
  await nextFrame();
  const results = timed(() => activeRules(rules).map((rule) => evaluateRule(rule, ctx)));
  await onStage('finalize');
  await nextFrame();
  return timed(() => finalizeResults(results, ctx, { durationMs: Math.max(1, Math.round(elapsed)) }));
}
