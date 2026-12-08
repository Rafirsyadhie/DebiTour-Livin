// Initial compliance rules. They are seed data only: once loaded, rules live in
// LocalStorage and are managed from Rule Management. Nothing in the UI or the
// engine refers to a specific rule ID.

const SEED_DATE = '2026-12-01T09:00:00.000Z';
const SEED_DATE_V2 = '2026-12-08T09:00:00.000Z';

export const DEFAULT_RULE_CATEGORIES = [
  'Bahasa & Komunikasi',
  'Disclaimer',
  'Klaim & Pernyataan',
  'Transparansi Informasi',
  'Promo & Program',
  'Perlindungan Nasabah',
];

export const DEFAULT_RULES = [
  {
    id: 'RULE-001',
    name: 'Language & Communication',
    category: 'Bahasa & Komunikasi',
    description:
      'Menggunakan Bahasa Indonesia yang mudah dimengerti (tidak boleh full bahasa asing), tidak mengandung unsur menghina/SARA, dan sesuai karakteristik sasaran; huruf, tulisan, simbol, dan diagram dapat dibaca secara jelas; serta singkatan baru, bahasa baru, dan bahasa asing yang tidak familiar telah dijelaskan.',
    detectionType: 'CUSTOM_VALIDATION',
    condition: { validator: 'languageCommunication', dictionaries: ['forbiddenWords', 'forbiddenSymbols'] },
    appliesTo: [],
    severity: 'ISSUE',
    suggestion:
      'Gunakan Bahasa Indonesia yang sederhana, hindari kata kasar/SARA, jelaskan singkatan pada penyebutan pertama, dan beri keterangan pada setiap simbol.',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE,
  },
  {
    id: 'RULE-002',
    name: 'Bank Mandiri Disclaimer',
    category: 'Disclaimer',
    description: 'Mencantumkan pernyataan "Bank Mandiri berizin dan diawasi oleh OJK dan BI".',
    detectionType: 'MANDATORY_PHRASE',
    condition: { phrases: ['Bank Mandiri berizin dan diawasi oleh OJK dan BI'] },
    appliesTo: [],
    severity: 'ISSUE',
    suggestion: 'Tambahkan pernyataan: "Bank Mandiri berizin dan diawasi oleh OJK dan BI".',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE,
  },
  {
    id: 'RULE-003',
    name: 'LPS Disclaimer',
    category: 'Disclaimer',
    description:
      'Mencantumkan pernyataan "Bank Mandiri berizin dan diawasi oleh OJK dan BI, serta merupakan peserta penjaminan LPS". Berlaku untuk produk penghimpunan dana seperti tabungan, giro, dan deposito.',
    detectionType: 'MANDATORY_PHRASE',
    condition: { phrases: ['Bank Mandiri berizin dan diawasi oleh OJK dan BI, serta merupakan peserta penjaminan LPS'] },
    appliesTo: ['funding'],
    severity: 'ISSUE',
    suggestion:
      'Tambahkan pernyataan: "Bank Mandiri berizin dan diawasi oleh OJK dan BI, serta merupakan peserta penjaminan LPS".',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE,
  },
  {
    id: 'RULE-004',
    name: 'Forbidden Claims & Statements',
    category: 'Klaim & Pernyataan',
    description:
      'Tidak menggunakan klaim absolut atau kata bermakna berlebihan (mis. aman, pasti aman, tidak mengandung risiko, bebas risiko, dijamin untung), pernyataan menyesatkan, atau pernyataan yang merendahkan pihak lain. Memakai daftar Forbidden Phrases di Detection Settings.',
    detectionType: 'FORBIDDEN_KEYWORD',
    condition: { keywords: [], dictionaries: ['forbiddenPhrases'], ignoreNegated: true },
    appliesTo: [],
    severity: 'ISSUE',
    suggestion: 'Ganti dengan pernyataan faktual yang dapat dibuktikan dan sertakan sumber data bila memakai perbandingan.',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE,
  },
  {
    id: 'RULE-005',
    name: 'Rate & Promo Transparency',
    category: 'Transparansi Informasi',
    description:
      'Setiap persentase suku bunga, imbal hasil, atau cicilan disertai periode (p.a., per bulan, flat/efektif); setiap persentase cashback atau diskon disertai batas nominal maksimum.',
    detectionType: 'CUSTOM_VALIDATION',
    condition: { validator: 'rateTransparency' },
    appliesTo: [],
    severity: 'WARNING',
    suggestion: 'Lengkapi angka persentase dengan periode perhitungan atau batas nominal maksimum.',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE,
  },
  {
    id: 'RULE-006',
    name: 'Promo Terms & Conditions',
    category: 'Promo & Program',
    description:
      'Materi promo, cashback, diskon, hadiah, atau undian wajib mencantumkan keterangan bahwa syarat dan ketentuan berlaku.',
    detectionType: 'REQUIRED_KEYWORD',
    condition: {
      keywords: ['syarat dan ketentuan berlaku', 'syarat & ketentuan berlaku', 'S&K berlaku', 'syarat dan ketentuan'],
      matchMode: 'any',
    },
    appliesTo: ['promotion'],
    severity: 'ISSUE',
    suggestion: 'Tambahkan keterangan "Syarat dan ketentuan berlaku." beserta tautan atau lokasi informasi lengkapnya.',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE,
  },
  {
    id: 'RULE-007',
    name: 'Investment Risk Disclaimer',
    category: 'Disclaimer',
    description:
      'Materi produk investasi (reksa dana, obligasi, SBN) wajib menyatakan bahwa investasi mengandung risiko dan calon investor wajib membaca prospektus.',
    detectionType: 'REQUIRED_KEYWORD',
    condition: { keywords: ['mengandung risiko', 'prospektus'], matchMode: 'all' },
    appliesTo: ['investment'],
    severity: 'ISSUE',
    suggestion:
      'Tambahkan pernyataan: "Investasi melalui reksa dana mengandung risiko. Calon investor wajib membaca dan memahami prospektus sebelum memutuskan untuk berinvestasi."',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE,
  },
  {
    id: 'RULE-008',
    name: 'Sensitive Data Request',
    category: 'Perlindungan Nasabah',
    description:
      'Materi marketing tidak boleh meminta nasabah mengirim atau membagikan PIN, OTP, password, CVV, atau kode verifikasi. Kalimat larangan seperti "jangan berikan PIN" tidak dihitung.',
    detectionType: 'TEXT_PATTERN',
    condition: {
      pattern:
        '(?<![\\p{L}])(kirim(?:kan)?|bagikan|berikan|sebutkan|informasikan|share)\\s+(?:[\\p{L}]+\\s+){0,3}?(pin|otp|password|kata sandi|cvv|kode verifikasi)(?![\\p{L}])',
      flags: 'i',
      patternMode: 'forbid',
      ignoreNegated: true,
    },
    appliesTo: [],
    severity: 'ISSUE',
    suggestion:
      'Hapus permintaan data rahasia. Tambahkan edukasi: "Bank Mandiri tidak pernah meminta PIN, OTP, atau password Anda."',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE,
  },
  {
    id: 'RULE-009',
    name: 'Asterisk Usage',
    category: 'Transparansi Informasi',
    description:
      'Tanda asterisk (*) hanya dipakai untuk memberi informasi lebih lanjut disertai rujukan spesifik tempat konsumen dapat melihat informasi tersebut; tidak dipakai untuk menyembunyikan atau mengesankan kualitas, kinerja, harga sebenarnya, ketidaktersediaan hadiah, dan/atau S&K promo; serta mudah dibaca.',
    detectionType: 'CUSTOM_VALIDATION',
    condition: { validator: 'asteriskUsage' },
    appliesTo: [],
    severity: 'WARNING',
    suggestion:
      'Beri setiap asterisk keterangan yang diawali simbol yang sama beserta rujukan spesifik (situs web, aplikasi, atau call center), dan tulis batasan utama klaim langsung di kalimat klaimnya.',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE_V2,
  },
  {
    id: 'RULE-010',
    name: 'Superlative Claims',
    category: 'Klaim & Pernyataan',
    description:
      'Kata superlatif (mis. paling, nomor satu, satu-satunya, top, ter-) hanya boleh dipakai bila disertai sumber data yang sah.',
    detectionType: 'CUSTOM_VALIDATION',
    condition: { validator: 'superlativeClaims' },
    appliesTo: [],
    severity: 'WARNING',
    suggestion: 'Sertakan sumber data atau penghargaan beserta periodenya, atau ganti dengan pernyataan faktual yang dapat dibuktikan.',
    active: true,
    builtIn: true,
    updatedAt: SEED_DATE_V2,
  },
];

export function defaultRules() {
  return structuredClone(DEFAULT_RULES);
}
