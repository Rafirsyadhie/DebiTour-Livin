import { makeFinding } from './findings.js';
import { detectForbiddenWords } from './keywordDetector.js';
import { detectForbiddenPhrases } from './phraseDetector.js';
import { detectSymbols } from './symbolDetector.js';
import { detectAbbreviations, detectForeignLanguage } from './languageDetector.js';
import { asteriskUsage } from './asteriskDetector.js';
import { superlativeClaims } from './superlativeDetector.js';

/**
 * Runs the dictionaries a rule subscribes to (condition.dictionaries).
 * Shared by Forbidden Keyword, Forbidden Symbol and the language validator.
 */
export function runDictionaries(ctx, dictionaries = []) {
  const findings = [];
  const notes = [];
  const errors = [];
  const d = ctx.settings;
  if (dictionaries.includes('forbiddenWords')) {
    const r = detectForbiddenWords(ctx.text, d.forbiddenWords || [], ctx);
    findings.push(...r.findings);
    errors.push(...r.errors.map((w) => `Pola Forbidden Words "${w}" tidak valid dan dilewati.`));
  }
  if (dictionaries.includes('forbiddenPhrases')) {
    const r = detectForbiddenPhrases(ctx.text, d.forbiddenPhrases || [], ctx);
    findings.push(...r.findings);
    notes.push(...r.notes);
  }
  if (dictionaries.includes('forbiddenSymbols')) {
    const r = detectSymbols(ctx.text, d.forbiddenSymbols || [], ctx);
    findings.push(...r.findings);
    notes.push(...r.notes);
  }
  return { findings, notes, errors };
}

function languageCommunication(ctx, rule) {
  const dictionaries = rule.condition?.dictionaries ?? ['forbiddenWords', 'forbiddenSymbols'];
  const { findings, notes, errors } = runDictionaries(ctx, dictionaries);
  if (ctx.params.detectForeignLanguage !== false) findings.push(...detectForeignLanguage(ctx.text, ctx.tokens, ctx));
  if (ctx.params.detectAbbreviations !== false) findings.push(...detectAbbreviations(ctx.text, ctx));
  if (ctx.inputType === 'image') {
    notes.push('Kejelasan visual huruf, diagram, dan simbol pada gambar tidak dinilai: OCR hanya membaca teks. Periksa tampilan visual secara manual.');
  } else if (ctx.inputType === 'pdf') {
    notes.push('Kejelasan visual huruf, diagram, dan simbol pada PDF tidak dinilai: hanya teksnya yang dibaca. Periksa tampilan visual secara manual.');
  }
  return {
    findings,
    notes,
    errors,
    passSummary: 'Bahasa mudah dipahami: tidak ditemukan kata terlarang, istilah asing, singkatan tanpa penjelasan, atau simbol yang perlu diperiksa.',
  };
}

const RATE_WORDS = /(?<![\p{L}])(suku bunga|bunga|imbal hasil|bagi hasil|nisbah|cicilan|return|yield)(?![\p{L}])/iu;
const PROMO_WORDS = /(?<![\p{L}])(cashback|diskon|potongan|discount)(?![\p{L}])/iu;
const PERIOD_WORDS = /(?<![\p{L}])(p\.?\s?a\.?|per\s?(tahun|bulan|annum|hari)|setahun|sebulan|tahunan|bulanan|flat|efektif|\d+\s?(bulan|tahun|hari))(?![\p{L}])|\/\s?(tahun|thn|bulan|bln)(?![\p{L}])/iu;
const CAP_WORDS = /(maks(?:imal|imum)?|max)\.?\s*(?:rp\.?|idr)\s?\d|s\.?d\.?\s*(?:rp\.?|idr)\s?\d|sampai dengan\s*(?:rp\.?|idr)\s?\d/iu;

function sentenceWindow(text, start, end) {
  const before = text.slice(Math.max(0, start - 90), start);
  const after = text.slice(end, end + 70);
  const cutBefore = Math.max(before.lastIndexOf('\n'), before.lastIndexOf('. '), before.lastIndexOf('!'), before.lastIndexOf('?'));
  const afterStop = after.search(/\n|\.\s|\.$|!|\?/);
  return `${cutBefore >= 0 ? before.slice(cutBefore + 1) : before}${text.slice(start, end)}${afterStop >= 0 ? after.slice(0, afterStop) : after}`;
}

function rateTransparency(ctx) {
  const { text } = ctx;
  const re = /\d+(?:[.,]\d+)?\s?%/g;
  const rateHits = [];
  const promoHits = [];
  let relevant = 0;
  const capped = CAP_WORDS.test(text);
  let m;
  while ((m = re.exec(text)) !== null) {
    const span = { start: m.index, end: m.index + m[0].length };
    const sentence = sentenceWindow(text, span.start, span.end);
    if (RATE_WORDS.test(sentence)) {
      relevant += 1;
      if (!PERIOD_WORDS.test(sentence)) rateHits.push(span);
    } else if (PROMO_WORDS.test(sentence)) {
      relevant += 1;
      if (!capped) promoHits.push(span);
    }
  }
  if (!relevant) {
    return { notApplicable: 'Tidak ditemukan angka persentase bunga, imbal hasil, cicilan, atau promo di konten.' };
  }
  const findings = [];
  if (rateHits.length) {
    findings.push(
      makeFinding({
        type: 'RATE_WITHOUT_PERIOD',
        severity: 'WARNING',
        title: 'Persentase bunga/imbal hasil tanpa keterangan periode.',
        matchedText: text.slice(rateHits[0].start, rateHits[0].end),
        reason: 'Angka persentase bunga atau imbal hasil ditulis tanpa periode (p.a., per tahun, per bulan, flat, atau efektif). Nasabah dapat salah memahami besaran sebenarnya.',
        suggestion: 'Lengkapi dengan periode dan jenis perhitungan, mis. "bunga 3% p.a." atau "cicilan 0% selama 12 bulan".',
        occurrences: rateHits,
      }),
    );
  }
  if (promoHits.length) {
    findings.push(
      makeFinding({
        type: 'PROMO_WITHOUT_CAP',
        severity: 'WARNING',
        title: 'Persentase promo tanpa batas maksimum.',
        matchedText: text.slice(promoHits[0].start, promoHits[0].end),
        reason: 'Persentase cashback atau diskon tidak disertai batas nominal maksimum di bagian mana pun dari konten.',
        suggestion: 'Cantumkan batas nominal, mis. "Cashback 20% maks. Rp50.000 per transaksi".',
        occurrences: promoHits,
      }),
    );
  }
  return {
    findings,
    passSummary: 'Semua persentase bunga atau promo sudah disertai periode atau batas maksimum.',
  };
}

/**
 * Registry of validators selectable as "Custom Validation" in Rule Management.
 * Add a new entry here to make it available in the rule form; nothing else in
 * the engine has to change.
 */
export const CUSTOM_VALIDATORS = {
  languageCommunication: {
    label: 'Bahasa & komunikasi',
    description: 'Kata terlarang, bahasa asing, singkatan tanpa penjelasan, dan simbol (memakai kamus Detection Settings).',
    usesDictionaries: true,
    run: languageCommunication,
  },
  rateTransparency: {
    label: 'Transparansi bunga & promo',
    description: 'Persentase bunga wajib disertai periode; persentase promo wajib disertai batas maksimum.',
    usesDictionaries: false,
    run: rateTransparency,
  },
  asteriskUsage: {
    label: 'Penggunaan tanda asterisk',
    description: 'Asterisk wajib punya keterangan dengan rujukan spesifik, tidak menyembunyikan batasan klaim, dan mudah dibaca.',
    usesDictionaries: false,
    run: asteriskUsage,
  },
  superlativeClaims: {
    label: 'Kata superlatif',
    description: 'Kata superlatif (paling, nomor satu, satu-satunya, top, ter-) tidak boleh dipakai.',
    usesDictionaries: false,
    run: superlativeClaims,
  },
};

export const CUSTOM_VALIDATOR_OPTIONS = Object.entries(CUSTOM_VALIDATORS).map(([id, v]) => ({
  id,
  label: v.label,
  description: v.description,
  usesDictionaries: v.usesDictionaries,
}));
