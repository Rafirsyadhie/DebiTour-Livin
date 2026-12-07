// Shared vocabulary of the detection engine. The UI reads labels from here so a
// new detection type or validator only needs to be registered in one place.

export const STATUS = Object.freeze({
  PASS: 'PASS',
  WARNING: 'WARNING',
  ISSUE: 'ISSUE',
  NA: 'NOT_APPLICABLE',
});

export const SEVERITY = Object.freeze({
  WARNING: 'WARNING',
  ISSUE: 'ISSUE',
});

export const STATUS_RANK = { [STATUS.NA]: -1, [STATUS.PASS]: 0, [STATUS.WARNING]: 1, [STATUS.ISSUE]: 2 };

export const DETECTION_TYPES = [
  {
    id: 'MANDATORY_PHRASE',
    label: 'Mandatory Phrase',
    hint: 'Kalimat wajib dicantumkan. Toleran terhadap kapitalisasi, spasi, dan tanda baca, tetapi isi kalimat tetap divalidasi.',
  },
  {
    id: 'FORBIDDEN_KEYWORD',
    label: 'Forbidden Keyword',
    hint: 'Kata atau frasa yang tidak boleh muncul. Dicocokkan per kata utuh (word boundary).',
  },
  {
    id: 'FORBIDDEN_SYMBOL',
    label: 'Forbidden Symbol',
    hint: 'Simbol atau karakter yang perlu diperiksa. Lokasi setiap kemunculan ditampilkan.',
  },
  {
    id: 'REQUIRED_KEYWORD',
    label: 'Required Keyword',
    hint: 'Kata kunci yang harus ada di konten (salah satu atau semuanya).',
  },
  {
    id: 'TEXT_PATTERN',
    label: 'Text Pattern',
    hint: 'Regular expression yang dilarang muncul, atau wajib muncul.',
  },
  {
    id: 'CUSTOM_VALIDATION',
    label: 'Custom Validation',
    hint: 'Validator bawaan engine untuk pemeriksaan yang butuh logika khusus.',
  },
];

export const DETECTION_TYPE_LABEL = Object.fromEntries(DETECTION_TYPES.map((t) => [t.id, t.label]));

export const DICTIONARY_LABEL = {
  forbiddenWords: 'Forbidden Words',
  forbiddenPhrases: 'Forbidden Phrases',
  forbiddenSymbols: 'Forbidden Symbols',
};

export const MATCH_MODES = [
  { id: 'exact', label: 'Exact Match', hint: 'Hanya kata utuh. "tai" tidak cocok dengan "pantai".' },
  { id: 'partial', label: 'Partial Match', hint: 'Cocok juga bila kata menempel imbuhan, mis. "bangsatnya". Hindari untuk kata pendek.' },
  { id: 'regex', label: 'Regex', hint: 'Pola regular expression, tidak peka huruf besar/kecil.' },
];

export const NEGATION_WORDS = new Set([
  'tidak', 'tak', 'bukan', 'jangan', 'belum', 'tanpa', 'tiada', 'never', 'not', 'no', 'non', 'hindari',
]);

// Acronyms whose full form may legitimately replace the short form inside a
// mandatory statement. The match is then reported as a wording variant.
export const KNOWN_EXPANSIONS = {
  ojk: ['otoritas', 'jasa', 'keuangan'],
  bi: ['bank', 'indonesia'],
  lps: ['lembaga', 'penjamin', 'simpanan'],
};

export const ENGINE_VERSION = '1.0.0';
export const ENGINE_KIND = 'Rule-based (no AI model)';
export const MAX_CONTENT_LENGTH = 20000;

// Product contexts. Context keywords (Detection Settings) are assigned to one of
// these, and a rule can be limited to content that mentions a context.
export const PRODUCT_CONTEXTS = [
  { id: 'funding', label: 'Penghimpunan Dana', hint: 'Tabungan, giro, deposito' },
  { id: 'lending', label: 'Kredit & Pembiayaan', hint: 'Pinjaman, KPR, KTA' },
  { id: 'card', label: 'Kartu Kredit', hint: 'Kartu kredit, limit, tagihan' },
  { id: 'investment', label: 'Investasi', hint: 'Reksa dana, obligasi, SBN' },
  { id: 'promotion', label: 'Promo & Program', hint: 'Cashback, diskon, undian' },
];

export const PRODUCT_CONTEXT_LABEL = Object.fromEntries(PRODUCT_CONTEXTS.map((c) => [c.id, c.label]));
