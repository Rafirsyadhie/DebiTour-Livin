import { overlapsAny } from '../utils/textUtils.js';
import { makeFinding } from './findings.js';
import { classify, detectSymbols, runsOf } from './symbolDetector.js';

// Marketing checklist item 4: asterisk (*) usage.
//  4a  only for further information, with a specific reference where it can be read
//  4b  never to hide quality, performance, real price, prize availability or promo T&C
//  4c  easy to read

const ASTERISK = { id: 'asterisk', symbol: '*', name: 'Tanda asterisk', severity: 'WARNING', footnoteAware: true };

const REFERENCE =
  /https?:\/\/|www\.|[\p{L}\p{N}-]+\.(?:co\.id|com|id|net|org)(?![\p{L}])|bankmandiri|livin|mandiri call|(?<![\p{N}])14000(?![\p{N}])|kunjungi|selengkapnya|info(?:rmasi)?\s+(?:lebih\s+)?(?:lengkap|lanjut)|hubungi|kantor cabang|pindai|scan|(?:cek|lihat)\s+di/iu;

// A claim in the phrase a marker closes: "Gratis biaya admin*", "10%*", "Rp0*".
const KEY_CLAIM =
  /(?<![\p{L}])(?:gratis|free|hadiah|bonus|cashback|diskon|potongan|promo|bunga|imbal hasil|untung|hemat|murah|bebas[\s-]?\p{L}*|\d+(?:[.,]\d+)?\s?%|rp\.?\s?\d[\d.,]*(?:\s?(?:rb|ribu|jt|juta|miliar))?)/iu;

// Wording in a note that limits the claim it explains.
const LIMITING =
  /(?<![\p{L}])(hanya|tidak berlaku|kecuali|min(?:imal|imum)?|maks(?:imal|imum)?|terbatas|selama persediaan|berlaku (?:untuk|bagi)|dikenakan|biaya)(?![\p{L}])/iu;

const MAX_NOTE_LENGTH = 250;

/** Text of a footnote, from just after its asterisk to the end of the line. */
function noteOf(text, occ) {
  const lineEnd = text.indexOf('\n', occ.end);
  const end = lineEnd === -1 ? Math.min(text.length, occ.end + 400) : lineEnd;
  let start = occ.end;
  while (start < end && /[\s)]/.test(text[start])) start += 1;
  return { start, end, text: text.slice(start, end).trim() };
}

export function asteriskUsage(ctx, rule) {
  const { text } = ctx;
  const occ = runsOf(text, '*').filter((o) => !overlapsAny(o, ctx.exemptSpans));
  if (!occ.length) return { notApplicable: 'Konten tidak memakai tanda asterisk (*).' };

  // Censored words, markers without a note and stray asterisks.
  const { findings, notes } = detectSymbols(text, [ASTERISK], ctx);

  const markers = occ.filter((o) => classify(text, o) === 'marker');
  const explanations = occ.filter((o) => classify(text, o) === 'explanation').map((o) => ({ ...o, note: noteOf(text, o) }));

  // 4a: every note points to a specific place with the full information.
  const withoutReference = explanations.filter((e) => !REFERENCE.test(e.note.text));
  if (withoutReference.length) {
    if (REFERENCE.test(text)) {
      notes.push('Keterangan asterisk tidak memuat rujukan sendiri, tetapi konten memiliki rujukan informasi di bagian lain. Pastikan rujukan itu memang terkait dengan keterangan asterisk.');
    } else {
      findings.push(
        makeFinding({
          type: 'FOOTNOTE_NO_REFERENCE',
          severity: rule.severity || 'WARNING',
          title: 'Keterangan asterisk tanpa rujukan informasi lanjutan.',
          matchedText: withoutReference[0].note.text,
          reason:
            'Tanda asterisk hanya boleh dipakai untuk memberi informasi lebih lanjut disertai rujukan spesifik tempat konsumen dapat melihat informasi tersebut, mis. situs web, aplikasi, atau call center. Keterangan ini tidak memuat rujukan seperti itu.',
          suggestion: 'Tambahkan rujukan spesifik, mis. "*Info lengkap di bankmandiri.co.id atau Mandiri Call 14000."',
          occurrences: withoutReference.map((e) => e.note),
        }),
      );
    }
  }

  // 4b: a main claim with its limits tucked away in the footnote.
  const hidden = [];
  for (const m of markers) {
    const window = text.slice(Math.max(0, m.start - 40), m.start);
    const cut = Math.max(0, ...['\n', '. ', '!', '?', ','].map((s) => {
      const i = window.lastIndexOf(s);
      return i === -1 ? 0 : i + s.length;
    }));
    const phrase = window.slice(cut);
    const claim = phrase.match(KEY_CLAIM);
    if (!claim) continue;
    const note = explanations.find((e) => e.text.length === m.text.length);
    if (!note || !LIMITING.test(note.note.text)) continue;
    const start = m.start - phrase.length + claim.index;
    hidden.push({ start, end: m.end, claim: text.slice(start, m.start).trim() });
  }
  if (hidden.length) {
    const claims = [...new Set(hidden.map((h) => h.claim))];
    findings.push(
      makeFinding({
        type: 'FOOTNOTE_HIDES_TERMS',
        severity: rule.severity || 'WARNING',
        title: `Batasan penting atas klaim ${claims.map((c) => `"${c}"`).join(', ')} hanya ada di catatan kaki.`,
        matchedText: text.slice(hidden[0].start, hidden[0].end),
        reason:
          'Klaim utama (harga, persentase, hadiah, atau "gratis") diberi tanda asterisk, sementara batasannya (mis. "hanya", "minimal", "kecuali", "biaya") hanya dijelaskan di catatan kaki. Asterisk tidak boleh dipakai untuk menyembunyikan atau mengaburkan kualitas, kinerja, harga sebenarnya, ketidaktersediaan hadiah, atau S&K promo.',
        suggestion:
          'Pindahkan batasan utama ke kalimat klaimnya, mis. "Cashback 10% maks. Rp50.000 untuk transaksi min. Rp200.000", dan pakai catatan kaki hanya untuk rujukan informasi lengkap.',
        occurrences: hidden,
      }),
    );
  }

  // 4c: a long footnote is hard to read in small print.
  const long = explanations.filter((e) => e.note.text.length > MAX_NOTE_LENGTH);
  if (long.length) {
    findings.push(
      makeFinding({
        type: 'FOOTNOTE_TOO_LONG',
        severity: 'WARNING',
        title: 'Keterangan asterisk terlalu panjang.',
        matchedText: long[0].text,
        reason: `Keterangan asterisk lebih dari ${MAX_NOTE_LENGTH} karakter. Catatan kaki yang panjang biasanya dicetak kecil dan sulit dibaca.`,
        suggestion: 'Ringkas keterangan dan pindahkan rincian ke halaman rujukan (situs web atau aplikasi).',
        occurrences: long.map(({ start, end }) => ({ start, end })),
      }),
    );
  }

  notes.push(
    ctx.inputType === 'image' || ctx.inputType === 'pdf'
      ? `Keterbacaan tanda asterisk dan keterangannya (ukuran huruf, kontras, posisi) tidak dapat dinilai dari teks ${ctx.inputType === 'pdf' ? 'yang diambil dari PDF' : 'OCR'}. Periksa tampilan visual secara manual.`
      : 'Pastikan tanda asterisk dan keterangannya tampil dengan ukuran huruf dan kontras yang mudah dibaca pada materi akhir.',
  );

  return {
    findings,
    notes,
    passSummary: 'Tanda asterisk memiliki keterangan dengan rujukan yang jelas dan tidak menyembunyikan informasi penting.',
  };
}
