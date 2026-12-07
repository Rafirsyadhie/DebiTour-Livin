import { escapeRegExp, overlapsAny, similarity, tokenize } from '../utils/textUtils.js';
import { KNOWN_EXPANSIONS } from './constants.js';
import { makeFinding } from './findings.js';
import { isNegated } from './contextDetector.js';

/**
 * Regex for a phrase that tolerates case, extra spaces, line breaks and
 * punctuation between words ("BI, serta" and "BI serta" both match), while
 * still requiring every word in the same order.
 */
export function phraseRegex(phrase) {
  const words = tokenize(phrase).map((t) => escapeRegExp(t.text));
  if (!words.length) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])${words.join('[^\\p{L}\\p{N}]+')}(?![\\p{L}\\p{N}])`, 'giu');
}

export function findPhraseOccurrences(text, phrase) {
  const re = phraseRegex(phrase);
  if (!re) return [];
  const out = [];
  let m;
  while ((m = re.exec(text)) !== null) out.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  return out;
}

/**
 * Checks the Forbidden Phrases dictionary. Occurrences preceded by a negation
 * ("tidak dijamin untung") are skipped and reported as a note instead.
 */
export function detectForbiddenPhrases(text, entries, ctx) {
  const findings = [];
  const notes = [];
  const claimed = [];
  const negationAware = ctx.params?.negationAware !== false;
  const active = entries
    .filter((e) => e.active !== false && e.phrase)
    .sort((a, b) => b.phrase.length - a.phrase.length);

  for (const entry of active) {
    let occ = findPhraseOccurrences(text, entry.phrase).filter(
      (o) => !overlapsAny(o, ctx.exemptSpans) && !overlapsAny(o, claimed),
    );
    if (negationAware) {
      const negated = occ.filter((o) => isNegated(text, o.start));
      if (negated.length) {
        notes.push(
          `"${entry.phrase}" muncul ${negated.length}x dalam kalimat negasi (mis. "tidak ${entry.phrase}") sehingga tidak dihitung sebagai klaim.`,
        );
      }
      occ = occ.filter((o) => !isNegated(text, o.start));
    }
    if (!occ.length) continue;
    claimed.push(...occ);
    findings.push(
      makeFinding({
        type: 'FORBIDDEN_PHRASE',
        severity: entry.severity,
        title: `${entry.category || 'Frasa terlarang'}: "${occ[0].text}"`,
        matchedText: occ[0].text,
        reason: `Frasa "${entry.phrase}" terdaftar di Forbidden Phrases (${entry.category || 'umum'}).${
          entry.description ? ` ${entry.description}` : ''
        }`,
        suggestion: entry.suggestion || 'Hapus frasa tersebut atau ganti dengan pernyataan yang faktual dan dapat dibuktikan.',
        occurrences: occ,
        meta: { dictionaryEntryId: entry.id },
      }),
    );
  }
  return { findings, notes };
}

function tokenSimilarity(a, b, tolerance) {
  if (a === b) return 1;
  if (a.length < 4 || b.length < 4) return 0;
  const s = similarity(a, b);
  return s >= tolerance ? s : 0;
}

/**
 * Local alignment (Smith-Waterman on words) of a mandatory phrase against the
 * text. Finds the region that best resembles the phrase even when words are
 * misspelled, missing, added, or written out in full ("Otoritas Jasa Keuangan"
 * for "OJK"). Returns the matched span and a word-level diff.
 */
export function alignPhrase(phrase, text, textTokens, tolerance = 0.8) {
  const P = tokenize(phrase);
  const T = textTokens;
  const L = P.length;
  const N = T.length;
  if (!L || !N) return null;

  const H = Array.from({ length: L + 1 }, () => new Float32Array(N + 1));
  const B = Array.from({ length: L + 1 }, () => new Int8Array(N + 1));
  // B codes: 0 stop, 1 match/typo, 2 substitution, 3 phrase word missing, 4 extra text word, 5+k expansion of k words
  let best = 0;
  let bi = 0;
  let bj = 0;

  for (let i = 1; i <= L; i += 1) {
    const p = P[i - 1].norm;
    const expansion = KNOWN_EXPANSIONS[p];
    for (let j = 1; j <= N; j += 1) {
      const sim = tokenSimilarity(p, T[j - 1].norm, tolerance);
      let score = 0;
      let code = 0;
      const diag = H[i - 1][j - 1] + (sim === 1 ? 2 : sim > 0 ? 1.4 : -1);
      if (diag > score) {
        score = diag;
        code = sim > 0 ? 1 : 2;
      }
      const up = H[i - 1][j] - 1;
      if (up > score) {
        score = up;
        code = 3;
      }
      const left = H[i][j - 1] - 1;
      if (left > score) {
        score = left;
        code = 4;
      }
      if (expansion && j >= expansion.length) {
        const k = expansion.length;
        let ok = true;
        for (let x = 0; x < k; x += 1) {
          if (T[j - k + x].norm !== expansion[x]) {
            ok = false;
            break;
          }
        }
        if (ok) {
          const exp = H[i - 1][j - k] + 1.8;
          if (exp > score) {
            score = exp;
            code = 5 + k;
          }
        }
      }
      H[i][j] = score;
      B[i][j] = code;
      if (score > best) {
        best = score;
        bi = i;
        bj = j;
      }
    }
  }
  if (best <= 0) return null;

  const ops = [];
  let i = bi;
  let j = bj;
  while (i > 0 && j > 0 && H[i][j] > 0) {
    const code = B[i][j];
    if (code === 1 || code === 2) {
      ops.push({ op: code === 1 ? 'match' : 'sub', p: i - 1, t: j - 1 });
      i -= 1;
      j -= 1;
    } else if (code === 3) {
      ops.push({ op: 'missing', p: i - 1 });
      i -= 1;
    } else if (code === 4) {
      ops.push({ op: 'extra', t: j - 1 });
      j -= 1;
    } else if (code >= 6) {
      const k = code - 5;
      ops.push({ op: 'expansion', p: i - 1, tFrom: j - k, tTo: j - 1 });
      i -= 1;
      j -= k;
    } else break;
  }
  ops.reverse();
  // Phrase words outside the aligned region are missing as well.
  const alignedP = new Set(ops.filter((o) => o.p !== undefined).map((o) => o.p));
  const missingIdx = [];
  for (let x = 0; x < L; x += 1) {
    if (!alignedP.has(x)) missingIdx.push(x);
  }
  for (const o of ops) if (o.op === 'missing' || o.op === 'sub') missingIdx.push(o.p);
  missingIdx.sort((a, b) => a - b);

  const textIdx = ops.flatMap((o) => (o.t !== undefined ? [o.t] : o.op === 'expansion' ? [o.tFrom, o.tTo] : []));
  if (!textIdx.length) return null;
  const first = Math.min(...textIdx);
  const last = Math.max(...textIdx);

  const matches = ops.filter((o) => o.op === 'match' || o.op === 'expansion');
  const typos = ops
    .filter((o) => o.op === 'match' && T[o.t].norm !== P[o.p].norm)
    .map((o) => ({ expected: P[o.p].text, found: T[o.t].text }));
  const expansions = ops
    .filter((o) => o.op === 'expansion')
    .map((o) => ({ short: P[o.p].text, found: text.slice(T[o.tFrom].start, T[o.tTo].end) }));
  const extras = ops.filter((o) => o.op === 'extra').map((o) => T[o.t].text);
  const substitutions = ops.filter((o) => o.op === 'sub').map((o) => ({ expected: P[o.p].text, found: T[o.t].text }));

  // Group missing phrase words into readable segments ("serta merupakan peserta penjaminan LPS").
  const segments = [];
  for (const idx of [...new Set(missingIdx)]) {
    const lastSeg = segments[segments.length - 1];
    if (lastSeg && lastSeg.to === idx - 1) {
      lastSeg.to = idx;
      lastSeg.words.push(P[idx].text);
    } else segments.push({ from: idx, to: idx, words: [P[idx].text] });
  }

  return {
    coverage: matches.length / L,
    matchedWords: matches.length,
    phraseWords: L,
    start: T[first].start,
    end: T[last].end,
    typos,
    expansions,
    extras,
    substitutions,
    missingSegments: segments.map((s) => s.words.join(' ')),
  };
}
