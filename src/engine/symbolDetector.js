import { escapeRegExp, overlapsAny } from '../utils/textUtils.js';
import { makeFinding } from './findings.js';

const LETTER = /[\p{L}]/u;
const WORD = /[\p{L}\p{N}]/u;

export function runsOf(text, symbol) {
  const chars = [...symbol];
  const sameChar = chars.length > 1 && chars.every((c) => c === chars[0]);
  // "!!" means "two or more !" so "!!!" is one occurrence, not two overlapping ones.
  const source = sameChar
    ? `${escapeRegExp(chars[0])}{${chars.length},}`
    : `(?:${escapeRegExp(symbol)})+`;
  const re = new RegExp(source, 'gu');
  const out = [];
  let m;
  while ((m = re.exec(text)) !== null) out.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  return out;
}

function wordAround(text, start, end) {
  let s = start;
  let e = end;
  while (s > 0 && (WORD.test(text[s - 1]) || text[s - 1] === text[start])) s -= 1;
  while (e < text.length && (WORD.test(text[e]) || text[e] === text[start])) e += 1;
  return { start: s, end: e, text: text.slice(s, e) };
}

/**
 * Classifies footnote-style symbols (* and ^):
 *  - censor:      inside a word ("b*ngsat"), usually hides an offensive word
 *  - explanation: starts a note ("*Syarat dan ketentuan berlaku", "*) S&K berlaku")
 *  - marker:      attached to the end of a word or number ("50%*", "Gratis*")
 *  - standalone:  floating between spaces with no clear meaning
 */
export function classify(text, occ) {
  const prev = occ.start > 0 ? text[occ.start - 1] : '';
  const next = occ.end < text.length ? text[occ.end] : '';
  if (LETTER.test(prev) && LETTER.test(next)) return 'censor';
  const prevIsBoundary = !prev || /\s|\(|\[/.test(prev);
  if (prevIsBoundary && next) {
    const rest = text.slice(occ.end, occ.end + 3);
    const attached = /^\)?[\p{L}\p{N}]/u.test(rest) || /^\)\s[\p{L}\p{N}]/u.test(rest);
    const spaced = /^\s[\p{L}\p{N}]/u.test(rest);
    // "* Syarat berlaku" counts as a note only at the start of a line or sentence.
    const before = text.slice(0, occ.start).replace(/[ \t]+$/, '');
    const sentenceStart = !before || /[\n.!?:;)]$/.test(before);
    if (attached || (spaced && sentenceStart)) return 'explanation';
  }
  if (prev && !/\s/.test(prev)) return 'marker';
  return 'standalone';
}

export function detectSymbols(text, entries, ctx) {
  const findings = [];
  const notes = [];

  for (const entry of entries) {
    if (entry.active === false || !entry.symbol) continue;
    const occ = runsOf(text, entry.symbol).filter((o) => !overlapsAny(o, ctx.exemptSpans));
    if (!occ.length) continue;
    const name = entry.name || `simbol "${entry.symbol}"`;

    if (!entry.footnoteAware) {
      const where = occ
        .slice(0, 6)
        .map((o) => {
          const { line, col } = ctx.lineOf(o.start);
          return `baris ${line} kolom ${col}`;
        })
        .join(', ');
      findings.push(
        makeFinding({
          type: 'SYMBOL_USAGE',
          severity: entry.severity,
          title: `${name} ditemukan ${occ.length}x.`,
          matchedText: occ[0].text,
          reason: `Simbol "${entry.symbol}" terdaftar di Forbidden Symbols. Lokasi: ${where}${occ.length > 6 ? ', …' : ''}.${
            entry.description ? ` ${entry.description}` : ''
          }`,
          suggestion: entry.suggestion || 'Hapus simbol atau ganti dengan kata yang jelas maknanya.',
          occurrences: occ,
          meta: { dictionaryEntryId: entry.id, symbol: entry.symbol },
        }),
      );
      continue;
    }

    const groups = { censor: [], explanation: [], marker: [], standalone: [] };
    for (const o of occ) groups[classify(text, o)].push(o);

    if (groups.censor.length) {
      const words = groups.censor.map((o) => wordAround(text, o.start, o.end));
      findings.push(
        makeFinding({
          type: 'CENSORED_WORD',
          severity: 'WARNING',
          title: `Kata disamarkan dengan "${entry.symbol}": "${words.map((w) => w.text).join('", "')}"`,
          matchedText: words[0].text,
          reason: 'Simbol di tengah kata biasanya dipakai untuk menyensor kata kasar atau tidak pantas. Kata yang disamarkan tetap dapat dibaca maknanya oleh audiens.',
          suggestion: 'Hindari kata tersebut sepenuhnya, jangan hanya disamarkan.',
          occurrences: words,
          meta: { dictionaryEntryId: entry.id, symbol: entry.symbol },
        }),
      );
    }

    // A marker is explained when a note starting with the same run exists ("**" needs "**").
    const explainedRuns = new Set(groups.explanation.map((o) => o.text.length));
    const unexplained = groups.marker.filter((o) => !explainedRuns.has(o.text.length));
    const explained = groups.marker.length - unexplained.length;
    if (explained) {
      notes.push(`${explained} penanda "${entry.symbol}" memiliki keterangan catatan kaki yang sesuai.`);
    }
    if (unexplained.length) {
      const sample = unexplained.map((o) => wordAround(text, o.start, o.end).text);
      findings.push(
        makeFinding({
          type: 'UNEXPLAINED_FOOTNOTE',
          severity: entry.severity,
          title: `Penanda "${entry.symbol}" tanpa keterangan catatan kaki.`,
          matchedText: sample[0],
          reason: `${name} dipakai sebagai penanda catatan kaki pada ${[...new Set(sample)].map((s) => `"${s}"`).join(', ')}, tetapi tidak ditemukan keterangan yang diawali "${unexplained[0].text}".${
            entry.description ? ` ${entry.description}` : ''
          }`,
          suggestion: `Tambahkan keterangan yang diawali simbol yang sama, mis. "${unexplained[0].text}Syarat dan ketentuan berlaku.", dan pastikan mudah terbaca.`,
          occurrences: unexplained,
          meta: { dictionaryEntryId: entry.id, symbol: entry.symbol },
        }),
      );
    }
    if (groups.standalone.length) {
      findings.push(
        makeFinding({
          type: 'UNCLEAR_SYMBOL',
          severity: 'WARNING',
          title: `${name} berdiri sendiri tanpa makna yang jelas.`,
          matchedText: groups.standalone[0].text,
          reason: `Simbol "${entry.symbol}" muncul terpisah dari kata dan bukan bagian dari catatan kaki, sehingga maknanya ambigu bagi pembaca.`,
          suggestion: 'Hapus simbol atau tempelkan pada kata yang dirujuk lalu beri keterangan.',
          occurrences: groups.standalone,
          meta: { dictionaryEntryId: entry.id, symbol: entry.symbol },
        }),
      );
    }
  }
  return { findings, notes };
}
