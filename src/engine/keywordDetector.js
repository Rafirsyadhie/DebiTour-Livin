import { escapeRegExp, overlapsAny, wholeWordRegex } from '../utils/textUtils.js';
import { makeFinding } from './findings.js';

const MAX_MATCHES = 500;
const WORD_CHAR = /[\p{L}\p{N}]/u;

function collect(re, text) {
  const out = [];
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(text)) !== null && out.length < MAX_MATCHES) {
    if (m[0].length === 0) {
      re.lastIndex += 1;
      continue;
    }
    out.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  }
  return out;
}

/** Expands a span to the whole word it sits in. */
function expandToWord(text, start, end) {
  let s = start;
  let e = end;
  while (s > 0 && WORD_CHAR.test(text[s - 1])) s -= 1;
  while (e < text.length && WORD_CHAR.test(text[e])) e += 1;
  return { start: s, end: e, text: text.slice(s, e) };
}

/**
 * Finds a term in the text.
 *  - exact:   whole word / whole phrase only ("tai" does not match "pantai")
 *  - partial: the term may carry affixes; the whole word is reported
 *  - regex:   a user pattern; throws when the pattern is invalid
 */
export function findTermOccurrences(text, term, mode = 'exact') {
  const value = String(term ?? '').trim();
  if (!value) return [];
  if (mode === 'regex') {
    return collect(new RegExp(value, 'giu'), text);
  }
  if (mode === 'partial') {
    const raw = collect(new RegExp(escapeRegExp(value).replace(/\s+/g, '\\s+'), 'giu'), text);
    const seen = new Set();
    const out = [];
    for (const r of raw) {
      const w = expandToWord(text, r.start, r.end);
      const key = `${w.start}:${w.end}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(w);
      }
    }
    return out;
  }
  return collect(wholeWordRegex(value), text);
}

/** Character spans covered by allowed words, URLs and e-mail addresses. */
export function buildExemptSpans(text, allowedWords = []) {
  const spans = [];
  for (const entry of allowedWords) {
    if (entry.active === false || !entry.word) continue;
    for (const o of findTermOccurrences(text, entry.word, 'exact')) spans.push(o);
  }
  const technical = /(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w-]+\.[\w.]+|@[\w.]+/giu;
  for (const o of collect(technical, text)) spans.push(o);
  return spans;
}

const SEVERITY_ORDER = { ISSUE: 0, WARNING: 1 };

/**
 * Checks the Forbidden Words dictionary. One finding per dictionary entry, with
 * every occurrence attached, so a word used three times is one finding that
 * points at three places instead of three duplicate findings.
 */
export function detectForbiddenWords(text, entries, ctx) {
  const findings = [];
  const errors = [];
  const claimed = [];
  const active = entries
    .filter((e) => e.active !== false && e.word)
    .sort(
      (a, b) =>
        (SEVERITY_ORDER[a.severity] ?? 2) - (SEVERITY_ORDER[b.severity] ?? 2) || b.word.length - a.word.length,
    );

  for (const entry of active) {
    let occ;
    try {
      occ = findTermOccurrences(text, entry.word, entry.mode);
    } catch {
      errors.push(entry.word);
      continue;
    }
    occ = occ.filter((o) => !overlapsAny(o, ctx.exemptSpans) && !overlapsAny(o, claimed));
    if (!occ.length) continue;
    claimed.push(...occ);
    const label = entry.mode === 'regex' ? `pola "${entry.word}"` : `"${entry.word}"`;
    const matched = [...new Set(occ.map((o) => o.text.toLowerCase()))];
    findings.push(
      makeFinding({
        type: 'FORBIDDEN_WORD',
        severity: entry.severity,
        title: `Kata terlarang (${(entry.category || 'umum').toLowerCase()}): "${matched.join('", "')}"`,
        matchedText: occ[0].text,
        reason: `Cocok dengan ${label} pada daftar Forbidden Words kategori ${entry.category || 'umum'}.${
          entry.description ? ` ${entry.description}` : ''
        }`,
        suggestion:
          entry.severity === 'WARNING'
            ? 'Periksa konteks kalimat. Bila maknanya kasar atau merendahkan, ganti dengan kata yang netral.'
            : 'Hapus kata tersebut atau ganti dengan pilihan kata yang sopan dan netral.',
        occurrences: occ,
        meta: { dictionaryEntryId: entry.id },
      }),
    );
  }
  return { findings, errors };
}

/** Presence check used by Required Keyword rules and by custom keyword rules. */
export function findKeywordPresence(text, keywords) {
  const found = [];
  const missing = [];
  for (const kw of keywords) {
    const occ = findTermOccurrences(text, kw, 'exact');
    if (occ.length) found.push({ keyword: kw, occurrences: occ });
    else missing.push(kw);
  }
  return { found, missing };
}
