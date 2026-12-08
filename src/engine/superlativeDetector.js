import { overlapsAny } from '../utils/textUtils.js';
import { makeFinding } from './findings.js';
import { isNegated } from './contextDetector.js';

// Marketing checklist item 5: superlatives (paling, nomor satu, satu-satunya, top, ter-).

// Only "ter-" words that rank quality or price; "terima", "tersedia" or
// "terdaftar" share the prefix but are not superlatives.
const TER_ROOTS = [
  'baik', 'besar', 'murah', 'tinggi', 'rendah', 'lengkap', 'cepat', 'mudah', 'aman', 'luas', 'banyak', 'unggul',
  'depan', 'populer', 'hemat', 'kuat', 'mewah', 'favorit', 'laris', 'canggih', 'modern', 'nyaman', 'praktis',
  'untung', 'top', 'hebat', 'ringan', 'menarik',
];

const PATTERNS = [
  /(?<![\p{L}])paling\s+[\p{L}-]+/giu,
  new RegExp(`(?<![\\p{L}])ter(?:${TER_ROOTS.join('|')})(?![\\p{L}])`, 'giu'),
  /(?<![\p{L}\p{N}])(?:nomor|no\.?)\s?(?:satu|1)(?![\p{L}\p{N}])|#1(?![\p{N}])/giu,
  /(?<![\p{L}])satu[\s-]satunya(?![\p{L}])/giu,
  /(?<![\p{L}])top(?![\p{L}])(?!\s?-?\s?up(?![\p{L}]))/giu,
  /(?<![\p{L}])(?:the best|best|number one|the only)(?![\p{L}])/giu,
];

// "Jl. Sudirman No. 1" is an address, not a ranking.
const ADDRESS_BEFORE = /(?<![\p{L}])(?:jl|jln|jalan|gedung|gd|blok|kav|lantai|lt|rt|rw)\.?[^\n]{0,30}$/iu;

const EVIDENCE =
  /sumber\s*:|sumber data|berdasarkan\s+(?:survei|survey|data|riset|penelitian|laporan|hasil)|(?<![\p{L}])survei|(?<![\p{L}])survey|penghargaan|award|menurut\s+(?:data|survei|lembaga|laporan)/iu;

function findSuperlatives(text, ctx) {
  const hits = [];
  for (const re of PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      const hit = { start: m.index, end: m.index + m[0].length, text: m[0] };
      if (/^no/i.test(hit.text) && ADDRESS_BEFORE.test(text.slice(Math.max(0, hit.start - 40), hit.start))) continue;
      if (overlapsAny(hit, ctx.exemptSpans) || overlapsAny(hit, hits)) continue;
      hits.push(hit);
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

export function superlativeClaims(ctx, rule) {
  const { text } = ctx;
  const negationAware = ctx.params?.negationAware !== false;
  const all = findSuperlatives(text, ctx);
  const hits = negationAware ? all.filter((h) => !isNegated(text, h.start)) : all;
  const notes = [];
  if (hits.length < all.length) notes.push(`${all.length - hits.length} kata superlatif diabaikan karena berada dalam kalimat negasi.`);
  if (!hits.length) return { findings: [], notes, passSummary: 'Tidak ditemukan kata superlatif.' };

  const words = [...new Set(hits.map((h) => h.text.toLowerCase()))];
  const listed = `${words.slice(0, 5).map((w) => `"${w}"`).join(', ')}${words.length > 5 ? ', …' : ''}`;
  const evidence = text.match(EVIDENCE);
  if (evidence) {
    notes.push(`Ditemukan kata superlatif (${listed}) dan konten memuat rujukan sumber ("${evidence[0]}"). Pastikan sumber tersebut sah dan benar-benar mendukung klaimnya.`);
    return { findings: [], notes, passSummary: 'Kata superlatif disertai rujukan sumber data.' };
  }
  return {
    notes,
    findings: [
      makeFinding({
        type: 'SUPERLATIVE_CLAIM',
        severity: rule.severity || 'WARNING',
        title: `Kata superlatif tanpa sumber: ${listed}`,
        matchedText: hits[0].text,
        reason:
          'Iklan menggunakan kata superlatif (mis. paling, nomor satu, satu-satunya, top, ter-) tanpa menyebutkan sumber data yang mendukung. Klaim superlatif wajib dapat dibuktikan.',
        suggestion: 'Sertakan sumber data atau penghargaan beserta periodenya (mis. "Sumber: Survei X, 2026"), atau ganti dengan pernyataan faktual.',
        occurrences: hits,
      }),
    ],
  };
}
