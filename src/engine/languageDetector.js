import { escapeRegExp, overlapsAny } from '../utils/textUtils.js';
import { makeFinding } from './findings.js';
import { EN_FUNCTION_WORDS, EN_VOCAB, ID_COMMON_WORDS, ID_FUNCTION_WORDS, ROMAN_NUMERALS, isEnglishWord } from './lexicon.js';

/**
 * Heuristic language check.
 *  - Content dominated by English function words  -> ISSUE (full foreign language)
 *  - Runs of English words inside Indonesian text  -> one WARNING per distinct phrase
 * Allowed words (e.g. "Livin' by Mandiri", "cashback") are exempt.
 */
export function detectForeignLanguage(text, tokens, ctx) {
  const threshold = (ctx.params?.foreignDominanceThreshold ?? 70) / 100;
  const usable = tokens.filter((t) => t.norm.length >= 2 && !/^\d+$/.test(t.norm) && !overlapsAny(t, ctx.exemptSpans));
  let idCount = 0;
  let enCount = 0;
  for (const t of usable) {
    if (ID_FUNCTION_WORDS.has(t.norm)) idCount += 1;
    else if (EN_FUNCTION_WORDS.has(t.norm)) enCount += 1;
  }
  const functionTotal = idCount + enCount;

  if (functionTotal >= 5 && enCount / functionTotal >= threshold) {
    const share = Math.round((enCount / functionTotal) * 100);
    return [
      makeFinding({
        type: 'FOREIGN_LANGUAGE_DOMINANT',
        severity: 'ISSUE',
        title: 'Konten didominasi bahasa asing.',
        matchedText: '',
        reason: `Sekitar ${share}% kata fungsi (the, and, for, dan, yang, untuk, ...) berasal dari bahasa Inggris. Materi marketing wajib menggunakan Bahasa Indonesia dan tidak boleh sepenuhnya berbahasa asing.`,
        suggestion: 'Tulis ulang konten dalam Bahasa Indonesia. Istilah asing yang perlu dipertahankan sebaiknya diberi padanan atau penjelasan.',
        occurrences: [],
        meta: { share },
      }),
    ];
  }

  // Group consecutive English words into phrases ("Get your free bonus now").
  const runs = [];
  let current = null;
  for (let i = 0; i < usable.length; i += 1) {
    const t = usable[i];
    const english = isEnglishWord(t.norm);
    const gap = current ? text.slice(current.end, t.start) : '';
    const contiguous = current && /^[\s,'’&-]*$/.test(gap);
    if (english && contiguous) {
      current.end = t.end;
      current.words.push(t.norm);
    } else if (english) {
      if (current) runs.push(current);
      current = { start: t.start, end: t.end, words: [t.norm] };
    } else if (current) {
      runs.push(current);
      current = null;
    }
  }
  if (current) runs.push(current);

  const meaningful = runs.filter((r) => r.words.some((w) => EN_VOCAB.has(w)) || r.words.length >= 2);
  const byPhrase = new Map();
  for (const r of meaningful) {
    const phrase = text.slice(r.start, r.end);
    const key = phrase.toLowerCase().replace(/\s+/g, ' ');
    if (!byPhrase.has(key)) byPhrase.set(key, { phrase, occurrences: [] });
    byPhrase.get(key).occurrences.push({ start: r.start, end: r.end });
  }

  return [...byPhrase.values()].map(({ phrase, occurrences }) =>
    makeFinding({
      type: 'FOREIGN_TERM',
      severity: 'WARNING',
      title: `Istilah bahasa asing: "${phrase}"`,
      matchedText: phrase,
      reason: 'Ditemukan kata atau frasa bahasa Inggris yang belum termasuk daftar istilah yang diperbolehkan. Istilah asing yang tidak familiar dapat menyulitkan target audiens.',
      suggestion: 'Gunakan padanan Bahasa Indonesia, atau beri penjelasan. Bila istilah ini sudah disetujui, tambahkan ke Allowed Words.',
      occurrences,
    }),
  );
}

function isExplained(text, abbr) {
  const a = escapeRegExp(abbr);
  // "Kredit Tanpa Agunan (KTA)" or "KTA (Kredit Tanpa Agunan)"
  return new RegExp(`\\(\\s*${a}\\s*\\)`, 'u').test(text) || new RegExp(`(?<![\\p{L}])${a}\\s*\\([^)]{4,}\\)`, 'u').test(text);
}

function lineIsShouting(text, index) {
  const lineStart = text.lastIndexOf('\n', index) + 1;
  const lineEndRaw = text.indexOf('\n', index);
  const line = text.slice(lineStart, lineEndRaw === -1 ? text.length : lineEndRaw);
  const letters = line.match(/\p{L}/gu) || [];
  if (letters.length < 12) return false;
  const upper = line.match(/\p{Lu}/gu) || [];
  return upper.length / letters.length >= 0.7;
}

/**
 * Finds abbreviations that are not explained anywhere in the text and are not
 * listed as allowed (OJK, BI, LPS, ATM, ...). All-caps headline words such as
 * "GRATIS" or "PROMO" are recognised as words, not abbreviations.
 */
export function detectAbbreviations(text, ctx) {
  const re = /(?<![\p{L}\p{N}])[A-Z][A-Z0-9]{1,5}(?![\p{L}\p{N}])/gu;
  const groups = new Map();
  let m;
  while ((m = re.exec(text)) !== null) {
    const abbr = m[0];
    const span = { start: m.index, end: m.index + abbr.length };
    if (/^\d/.test(abbr) || !/[A-Z]{2}/.test(abbr)) continue;
    if (overlapsAny(span, ctx.exemptSpans)) continue;
    if (ctx.allowedUpper.has(abbr)) continue;
    if (ROMAN_NUMERALS.test(abbr)) continue;
    const lower = abbr.toLowerCase();
    if (ID_COMMON_WORDS.has(lower) || EN_FUNCTION_WORDS.has(lower) || EN_VOCAB.has(lower)) continue;
    if (abbr.length >= 5 && lineIsShouting(text, span.start)) continue;
    if (!groups.has(abbr)) groups.set(abbr, []);
    groups.get(abbr).push(span);
  }

  const findings = [];
  for (const [abbr, occurrences] of groups) {
    if (isExplained(text, abbr)) continue;
    findings.push(
      makeFinding({
        type: 'UNEXPLAINED_ABBREVIATION',
        severity: 'WARNING',
        title: `Singkatan "${abbr}" belum dijelaskan.`,
        matchedText: abbr,
        reason: `Singkatan "${abbr}" muncul ${occurrences.length}x tanpa kepanjangan, dan tidak terdaftar sebagai singkatan yang sudah familiar.`,
        suggestion: `Tulis kepanjangannya pada penyebutan pertama, mis. "Kepanjangan (${abbr})". Bila singkatan ini sudah umum, tambahkan ke Allowed Words.`,
        occurrences,
      }),
    );
  }
  return findings;
}
