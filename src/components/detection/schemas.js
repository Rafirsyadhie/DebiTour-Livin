import { Asterisk, Ban, BookOpen, KeyRound, Quote, SlidersHorizontal } from 'lucide-react';
import { MATCH_MODES, PRODUCT_CONTEXTS, PRODUCT_CONTEXT_LABEL } from '../../engine/constants.js';
import { ALLOWED_WORD_TYPES, FORBIDDEN_PHRASE_CATEGORIES, FORBIDDEN_WORD_CATEGORIES } from '../../data/defaultDetectionSettings.js';

const MODE_LABEL = Object.fromEntries(MATCH_MODES.map((m) => [m.id, m.label]));

/*
  One schema per dictionary. The generic DictionaryManager renders the table,
  filters and the add/edit form from these definitions.
*/
export const DICTIONARIES = [
  {
    key: 'forbiddenWords',
    tab: 'Forbidden Words',
    icon: Ban,
    singular: 'word',
    description:
      'Kata kasar, tidak senonoh, penghinaan, dan diskriminatif. Exact Match hanya mencocokkan kata utuh, jadi "tai" tidak terdeteksi di "pantai".',
    primary: 'word',
    searchFields: ['word', 'category', 'description'],
    filter: { field: 'category', label: 'All categories', options: FORBIDDEN_WORD_CATEGORIES },
    columns: [
      { key: 'word', label: 'Word', mono: true },
      { key: 'category', label: 'Category' },
      { key: 'severity', label: 'Severity', type: 'severity' },
      { key: 'mode', label: 'Detection mode', format: (v) => MODE_LABEL[v] || v },
      { key: 'description', label: 'Description', wide: true },
    ],
    fields: [
      { key: 'word', label: 'Word', type: 'text', required: true, mono: true },
      { key: 'category', label: 'Category', type: 'select', options: FORBIDDEN_WORD_CATEGORIES, required: true },
      { key: 'severity', label: 'Severity', type: 'severity' },
      { key: 'mode', label: 'Detection mode', type: 'mode' },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
    defaults: { word: '', category: FORBIDDEN_WORD_CATEGORIES[0], severity: 'ISSUE', mode: 'exact', description: '', active: true },
    validate: (entry) => {
      if (entry.mode === 'regex') {
        try {
          new RegExp(entry.word, 'giu');
        } catch (e) {
          return { word: `Invalid regular expression: ${e.message.replace(/^Invalid regular expression: /, '')}` };
        }
      }
      return {};
    },
    warn: (entry) =>
      entry.mode === 'partial' && entry.word.trim().length > 0 && entry.word.trim().length < 4
        ? 'Partial match on a short word catches many unrelated words. Prefer Exact Match.'
        : '',
  },
  {
    key: 'forbiddenPhrases',
    tab: 'Forbidden Phrases',
    icon: Quote,
    singular: 'phrase',
    description:
      'Klaim absolut, pernyataan menyesatkan, superlatif tanpa dasar, dan frasa yang merendahkan. Frasa dalam kalimat negasi ("tidak dijamin untung") tidak dihitung.',
    primary: 'phrase',
    searchFields: ['phrase', 'category', 'description', 'suggestion'],
    filter: { field: 'category', label: 'All categories', options: FORBIDDEN_PHRASE_CATEGORIES },
    columns: [
      { key: 'phrase', label: 'Phrase', mono: true },
      { key: 'category', label: 'Category' },
      { key: 'severity', label: 'Severity', type: 'severity' },
      { key: 'description', label: 'Why it is flagged', wide: true },
      { key: 'suggestion', label: 'Suggestion', wide: true },
    ],
    fields: [
      { key: 'phrase', label: 'Phrase', type: 'text', required: true, mono: true },
      { key: 'category', label: 'Category', type: 'select', options: FORBIDDEN_PHRASE_CATEGORIES, required: true },
      { key: 'severity', label: 'Severity', type: 'severity' },
      { key: 'description', label: 'Why it is flagged', type: 'textarea' },
      { key: 'suggestion', label: 'Suggested correction', type: 'textarea' },
    ],
    defaults: { phrase: '', category: FORBIDDEN_PHRASE_CATEGORIES[0], severity: 'ISSUE', description: '', suggestion: '', active: true },
  },
  {
    key: 'forbiddenSymbols',
    tab: 'Forbidden Symbols',
    icon: Asterisk,
    singular: 'symbol',
    description:
      'Simbol yang perlu diperiksa. Penanda catatan kaki (mis. *) diterima bila ada keterangan yang diawali simbol yang sama; lokasi setiap simbol ditunjukkan di hasil.',
    primary: 'symbol',
    searchFields: ['symbol', 'name', 'description'],
    filter: null,
    columns: [
      { key: 'symbol', label: 'Symbol', mono: true, big: true },
      { key: 'name', label: 'Name' },
      { key: 'severity', label: 'Severity', type: 'severity' },
      { key: 'footnoteAware', label: 'Footnote marker', format: (v) => (v ? 'Yes, needs a note' : 'No') },
      { key: 'description', label: 'Description', wide: true },
    ],
    fields: [
      { key: 'symbol', label: 'Symbol', type: 'text', required: true, mono: true, maxLength: 6, hint: 'One symbol or a repeated run such as "!!".' },
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'severity', label: 'Severity', type: 'severity' },
      { key: 'footnoteAware', label: 'Footnote marker', type: 'checkbox', hint: 'Accept the symbol when a matching note exists ("*Syarat dan ketentuan berlaku").' },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
    defaults: { symbol: '', name: '', severity: 'WARNING', footnoteAware: false, description: '', active: true },
    validate: (entry) => (/[\p{L}\p{N}\s]/u.test(entry.symbol) ? { symbol: 'Use symbols only, without letters, digits or spaces.' } : {}),
  },
  {
    key: 'customKeywords',
    tab: 'Context Keywords',
    icon: KeyRound,
    singular: 'keyword',
    description:
      'Kata kunci yang menandai konteks produk. Contoh: kata "tabungan" menandai Penghimpunan Dana sehingga rule LPS Disclaimer ikut diperiksa. Rule tanpa konteks yang cocok ditandai N/A.',
    primary: 'keyword',
    searchFields: ['keyword', 'description'],
    filter: { field: 'context', label: 'All contexts', options: PRODUCT_CONTEXTS.map((c) => ({ value: c.id, label: c.label })) },
    columns: [
      { key: 'keyword', label: 'Keyword', mono: true },
      { key: 'context', label: 'Product context', format: (v) => PRODUCT_CONTEXT_LABEL[v] || v },
      { key: 'description', label: 'Description', wide: true },
    ],
    fields: [
      { key: 'keyword', label: 'Keyword', type: 'text', required: true, mono: true, hint: 'Also matches -nya, -mu and -ku ("tabunganmu").' },
      { key: 'context', label: 'Product context', type: 'select', options: PRODUCT_CONTEXTS.map((c) => ({ value: c.id, label: c.label })), required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
    defaults: { keyword: '', context: PRODUCT_CONTEXTS[0].id, description: '', active: true },
  },
  {
    key: 'allowedWords',
    tab: 'Allowed Words',
    icon: BookOpen,
    singular: 'allowed word',
    description:
      'Pengecualian untuk mengurangi false positive: nama produk resmi, nama perusahaan, istilah teknis yang disetujui, dan singkatan yang sudah familiar. Kata di daftar ini tidak dihitung sebagai bahasa asing, singkatan, atau kata terlarang.',
    primary: 'word',
    searchFields: ['word', 'type', 'description'],
    filter: { field: 'type', label: 'All types', options: ALLOWED_WORD_TYPES },
    columns: [
      { key: 'word', label: 'Word or term', mono: true },
      { key: 'type', label: 'Type' },
      { key: 'description', label: 'Description', wide: true },
    ],
    fields: [
      { key: 'word', label: 'Word or term', type: 'text', required: true, mono: true },
      { key: 'type', label: 'Type', type: 'select', options: ALLOWED_WORD_TYPES, required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
    defaults: { word: '', type: ALLOWED_WORD_TYPES[0], description: '', active: true },
  },
];

export const PARAMETERS_TAB = { key: 'parameters', tab: 'Parameters', icon: SlidersHorizontal };

/** Which rules consume a dictionary, for the "Used by" line. */
export function usedBy(dictKey, rules) {
  if (dictKey === 'allowedWords') return 'every rule (as exemptions)';
  if (dictKey === 'customKeywords') {
    const ids = rules.filter((r) => r.appliesTo?.length).map((r) => r.id);
    return ids.length ? ids.join(', ') : 'no rule yet';
  }
  const ids = rules.filter((r) => r.condition?.dictionaries?.includes(dictKey)).map((r) => r.id);
  return ids.length ? ids.join(', ') : 'no rule yet';
}
