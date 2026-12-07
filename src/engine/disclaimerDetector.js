import { alignPhrase, findPhraseOccurrences } from './phraseDetector.js';
import { makeFinding } from './findings.js';

const MIN_COVERAGE = 0.5;

/**
 * Validates one mandatory statement (disclaimer).
 *
 *  FOUND       exact wording present (case, spacing and punctuation tolerated)  -> no finding
 *  VARIANT     every word present, but with typos, extra words or acronyms
 *              written in full                                                  -> WARNING
 *  INCOMPLETE  a recognisable attempt with words missing or replaced, which
 *              changes the meaning                                              -> rule severity
 *  MISSING     nothing resembling the statement                                 -> rule severity
 */
export function checkMandatoryPhrase(text, tokens, phrase, { severity, suggestion, tolerance, applicability }) {
  const exact = findPhraseOccurrences(text, phrase);
  if (exact.length) {
    return { state: 'FOUND', location: exact[0], finding: null };
  }

  const fix = suggestion || `Cantumkan pernyataan: "${phrase}"`;
  const alignment = alignPhrase(phrase, text, tokens, tolerance);

  if (alignment && alignment.coverage >= MIN_COVERAGE && alignment.matchedWords >= 3) {
    const span = { start: alignment.start, end: alignment.end };
    const found = text.slice(span.start, span.end);
    const meaningChanged = alignment.missingSegments.length > 0;

    if (!meaningChanged) {
      const details = [
        ...alignment.typos.map((t) => `"${t.found}" seharusnya "${t.expected}"`),
        ...alignment.expansions.map((e) => `"${e.found}" ditulis panjang, redaksi baku memakai "${e.short}"`),
        ...(alignment.extras.length ? [`ada tambahan kata "${alignment.extras.join(' ')}"`] : []),
      ];
      return {
        state: 'VARIANT',
        location: span,
        finding: makeFinding({
          type: 'DISCLAIMER_VARIANT',
          severity: 'WARNING',
          title: 'Disclaimer ditemukan, tetapi redaksinya berbeda dari teks baku.',
          matchedText: found,
          reason: `Kalimat wajib terdeteksi dengan perbedaan penulisan: ${details.join('; ')}. Makna masih sama, namun redaksi resmi sebaiknya tidak diubah.`,
          suggestion: `Gunakan redaksi baku: "${phrase}"`,
          occurrences: [span],
        }),
      };
    }

    const missing = alignment.missingSegments.map((s) => `"${s}"`).join(', ');
    const replaced = alignment.substitutions.map((s) => `"${s.expected}" diganti "${s.found}"`);
    return {
      state: 'INCOMPLETE',
      location: span,
      finding: makeFinding({
        type: 'DISCLAIMER_INCOMPLETE',
        severity,
        title: 'Disclaimer tidak lengkap atau isinya berubah.',
        matchedText: found,
        reason: `Bagian kalimat wajib yang tidak ditemukan: ${missing}.${
          replaced.length ? ` Perubahan kata: ${replaced.join('; ')}.` : ''
        } Perubahan ini mengubah isi pernyataan wajib.`,
        suggestion: fix,
        occurrences: [span],
      }),
    };
  }

  const contextNote = applicability?.applicable && applicability.triggers?.length ? ` ${applicability.reason}` : '';
  return {
    state: 'MISSING',
    location: null,
    finding: makeFinding({
      type: 'DISCLAIMER_MISSING',
      severity,
      title: 'Pernyataan wajib tidak ditemukan.',
      matchedText: '',
      reason: `Tidak ditemukan kalimat "${phrase}" atau variasinya di dalam konten.${contextNote}`,
      suggestion: fix,
      occurrences: [],
    }),
  };
}
