// Pure text helpers shared by the detection engine and the UI.
// No browser APIs here so the engine can run in Node tests or a future backend.

const WORD_CHAR = '[\\p{L}\\p{N}]';

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Lowercase, unify quotes and collapse whitespace. */
export function normalizeText(value) {
  return String(value ?? '')
    .replace(/[‘’‚′`]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Turns a term into a regex source where any run of whitespace matches. */
function flexibleSpaces(term) {
  return escapeRegExp(term.trim()).replace(/\s+/g, '\\s+');
}

/**
 * Regex that matches a term only as a whole word (or whole phrase).
 * Uses Unicode-aware lookarounds so "tai" never matches inside "pantai".
 */
export function wholeWordRegex(term) {
  return new RegExp(`(?<!${WORD_CHAR})${flexibleSpaces(term)}(?!${WORD_CHAR})`, 'giu');
}

/** Word tokens with their character offsets. */
export function tokenize(text) {
  const tokens = [];
  const re = /[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu;
  let m;
  while ((m = re.exec(text)) !== null) {
    tokens.push({ text: m[0], norm: m[0].toLowerCase().replace(/’/g, "'"), start: m.index, end: m.index + m[0].length });
  }
  return tokens;
}

export function countWords(text) {
  return tokenize(text || '').length;
}

/** Returns a function mapping a character index to { line, col } (1-based). */
export function buildLineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '\n') starts.push(i + 1);
  }
  return (index) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, col: index - starts[lo] + 1 };
  };
}

/** Context around a span, trimmed to whole words where possible. */
export function snippetAround(text, start, end, radius = 48) {
  const from = Math.max(0, start - radius);
  const to = Math.min(text.length, end + radius);
  let before = text.slice(from, start);
  let after = text.slice(end, to);
  if (from > 0) before = '…' + before.replace(/^\S*\s/, '');
  if (to < text.length) after = after.replace(/\s\S*$/, '') + '…';
  return {
    before: before.replace(/\s+/g, ' '),
    match: text.slice(start, end).replace(/\s+/g, ' '),
    after: after.replace(/\s+/g, ' '),
  };
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array(b.length + 1);
  let curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

/** 1 for identical strings, 0 for completely different ones. */
export function similarity(a, b) {
  const max = Math.max(a.length, b.length);
  if (!max) return 1;
  return 1 - levenshtein(a, b) / max;
}

export function spansOverlap(a, b) {
  return a.start < b.end && b.start < a.end;
}

export function overlapsAny(span, spans) {
  for (const s of spans) if (spansOverlap(span, s)) return true;
  return false;
}

export function truncate(value, max = 120) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
