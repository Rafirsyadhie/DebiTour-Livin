// Initial dictionaries for Detection Settings. Seed data only: once loaded they
// live in LocalStorage and are edited from the Detection Settings page.

let n = 0;
const id = (prefix) => `${prefix}-${String((n += 1)).padStart(3, '0')}`;

const word = (w, category, severity, mode, description, active = true) => ({
  id: id('fw'), word: w, category, severity, mode, description, active,
});

export const FORBIDDEN_WORD_CATEGORIES = ['Kasar', 'Tidak Senonoh', 'Penghinaan', 'Diskriminatif / SARA'];
export const FORBIDDEN_PHRASE_CATEGORIES = ['Klaim Absolut', 'Menyesatkan', 'Superlatif Tanpa Dasar', 'Merendahkan Pihak Lain'];
export const ALLOWED_WORD_TYPES = ['Nama Produk', 'Nama Perusahaan', 'Istilah Teknis', 'Singkatan Umum'];

const FORBIDDEN_WORDS = [
  word('bangsat', 'Kasar', 'ISSUE', 'partial', 'Umpatan kasar.'),
  word('bajingan', 'Kasar', 'ISSUE', 'partial', 'Umpatan kasar.'),
  word('brengsek', 'Kasar', 'ISSUE', 'exact', 'Umpatan kasar.'),
  word('keparat', 'Kasar', 'ISSUE', 'exact', 'Umpatan kasar.'),
  word('kampret', 'Kasar', 'ISSUE', 'exact', 'Umpatan kasar.'),
  word('sialan', 'Kasar', 'ISSUE', 'exact', 'Umpatan.'),
  word('goblok', 'Kasar', 'ISSUE', 'partial', 'Makian yang merendahkan kecerdasan.'),
  word('tolol', 'Kasar', 'ISSUE', 'exact', 'Makian yang merendahkan kecerdasan.'),
  word('bego', 'Kasar', 'ISSUE', 'exact', 'Makian yang merendahkan kecerdasan.'),
  word('idiot', 'Kasar', 'ISSUE', 'exact', 'Makian yang merendahkan kecerdasan.'),
  word('janc[ou]k', 'Kasar', 'ISSUE', 'regex', 'Umpatan kasar daerah beserta variasi ejaannya.'),
  word('asu', 'Kasar', 'ISSUE', 'exact', 'Umpatan daerah. Exact match agar "asuransi" tidak ikut terdeteksi.'),
  word('tai', 'Kasar', 'ISSUE', 'exact', 'Kata kasar. Exact match agar "pantai" dan "santai" tidak ikut terdeteksi.'),
  word('anjing', 'Kasar', 'WARNING', 'exact', 'Bisa bermakna hewan (mis. promo pet shop) atau umpatan. Periksa konteks.'),
  word('babi', 'Kasar', 'WARNING', 'exact', 'Bisa bermakna hewan atau umpatan, dan sensitif bagi sebagian audiens.'),
  word('bokep', 'Tidak Senonoh', 'ISSUE', 'exact', 'Merujuk konten pornografi.'),
  word('porno', 'Tidak Senonoh', 'ISSUE', 'partial', 'Merujuk konten pornografi.'),
  word('mesum', 'Tidak Senonoh', 'ISSUE', 'exact', 'Konotasi seksual.'),
  word('ngentot', 'Tidak Senonoh', 'ISSUE', 'partial', 'Kata vulgar.'),
  word('kontol', 'Tidak Senonoh', 'ISSUE', 'exact', 'Kata vulgar.'),
  word('memek', 'Tidak Senonoh', 'ISSUE', 'exact', 'Kata vulgar.'),
  word('bugil', 'Tidak Senonoh', 'ISSUE', 'exact', 'Konotasi seksual.'),
  word('sange', 'Tidak Senonoh', 'ISSUE', 'exact', 'Konotasi seksual.'),
  word('telanjang', 'Tidak Senonoh', 'WARNING', 'exact', 'Dapat bermakna kiasan, periksa konteks.'),
  word('kampungan', 'Penghinaan', 'ISSUE', 'exact', 'Merendahkan latar belakang seseorang.'),
  word('norak', 'Penghinaan', 'WARNING', 'exact', 'Bernada merendahkan.'),
  word('udik', 'Penghinaan', 'ISSUE', 'exact', 'Merendahkan asal daerah.'),
  word('dungu', 'Penghinaan', 'ISSUE', 'exact', 'Merendahkan kecerdasan.'),
  word('pecundang', 'Penghinaan', 'ISSUE', 'exact', 'Merendahkan pihak lain.'),
  word('bodoh', 'Penghinaan', 'WARNING', 'exact', 'Bernada merendahkan bila ditujukan ke orang.'),
  word('sampah', 'Penghinaan', 'WARNING', 'exact', 'Bisa bermakna literal atau hinaan. Periksa konteks.'),
  word('kafir', 'Diskriminatif / SARA', 'ISSUE', 'exact', 'Sebutan bernuansa agama yang memecah belah.'),
  word('aseng', 'Diskriminatif / SARA', 'ISSUE', 'exact', 'Sebutan etnis yang merendahkan.'),
  word('pribumi', 'Diskriminatif / SARA', 'WARNING', 'exact', 'Berpotensi memecah belah berdasarkan etnis.'),
  word('banci', 'Diskriminatif / SARA', 'ISSUE', 'exact', 'Sebutan yang merendahkan identitas gender.'),
  word('bencong', 'Diskriminatif / SARA', 'ISSUE', 'exact', 'Sebutan yang merendahkan identitas gender.'),
  word('autis', 'Diskriminatif / SARA', 'WARNING', 'exact', 'Merendahkan bila dipakai sebagai ejekan.'),
];

const phrase = (p, category, severity, description, suggestion, active = true) => ({
  id: id('fp'), phrase: p, category, severity, description, suggestion, active,
});

const FORBIDDEN_PHRASES = [
  phrase('pasti untung', 'Klaim Absolut', 'ISSUE', 'Menjanjikan hasil yang tidak dapat dijamin.', 'Jelaskan potensi hasil beserta risikonya.'),
  phrase('dijamin untung', 'Klaim Absolut', 'ISSUE', 'Menjanjikan hasil yang tidak dapat dijamin.', 'Jelaskan potensi hasil beserta risikonya.'),
  phrase('tanpa risiko', 'Klaim Absolut', 'ISSUE', 'Setiap produk keuangan memiliki risiko.', 'Sebutkan risiko utama produk secara singkat.'),
  phrase('bebas risiko', 'Klaim Absolut', 'ISSUE', 'Setiap produk keuangan memiliki risiko.', 'Sebutkan risiko utama produk secara singkat.'),
  phrase('100% aman', 'Klaim Absolut', 'ISSUE', 'Klaim keamanan absolut tidak dapat dibuktikan.', 'Jelaskan fitur keamanan yang tersedia secara faktual.'),
  phrase('pasti disetujui', 'Klaim Absolut', 'ISSUE', 'Persetujuan kredit selalu melalui proses analisis.', 'Gunakan "proses pengajuan mudah" dan jelaskan syaratnya.'),
  phrase('dijamin cair', 'Klaim Absolut', 'ISSUE', 'Pencairan tidak dapat dijamin sebelum analisis.', 'Jelaskan estimasi waktu proses beserta syaratnya.'),
  phrase('langsung kaya', 'Menyesatkan', 'ISSUE', 'Memberi ekspektasi yang tidak realistis.', 'Fokus pada manfaat produk yang terukur.'),
  phrase('gratis selamanya', 'Menyesatkan', 'ISSUE', 'Biaya produk dapat berubah sesuai ketentuan.', 'Sebutkan periode bebas biaya secara jelas.'),
  phrase('tanpa biaya apapun', 'Menyesatkan', 'WARNING', 'Berpotensi menutupi biaya lain yang berlaku.', 'Rinci biaya yang dibebaskan dan biaya yang tetap berlaku.'),
  phrase('tanpa syarat', 'Menyesatkan', 'WARNING', 'Produk perbankan hampir selalu memiliki syarat.', 'Sebutkan syarat utama atau rujuk ke S&K.'),
  phrase('terbaik di Indonesia', 'Superlatif Tanpa Dasar', 'WARNING', 'Klaim superlatif wajib didukung sumber data yang sah.', 'Sertakan sumber penghargaan/survei atau hapus klaim.', false),
  phrase('nomor 1', 'Superlatif Tanpa Dasar', 'WARNING', 'Klaim peringkat wajib didukung sumber data.', 'Sertakan sumber dan periode data peringkat.', false),
  phrase('paling menguntungkan', 'Superlatif Tanpa Dasar', 'WARNING', 'Perbandingan tanpa dasar data.', 'Gunakan angka yang dapat diverifikasi.', false),
  phrase('bunga tertinggi', 'Superlatif Tanpa Dasar', 'WARNING', 'Klaim perbandingan suku bunga wajib bersumber.', 'Sebutkan besaran bunga dan periode berlakunya.', false),
  phrase('termurah', 'Superlatif Tanpa Dasar', 'WARNING', 'Klaim harga terendah wajib bersumber.', 'Sebutkan harga/biaya secara spesifik.', false),
  phrase('satu-satunya', 'Superlatif Tanpa Dasar', 'WARNING', 'Klaim eksklusivitas wajib dapat dibuktikan.', 'Pastikan klaim benar dan bersumber, atau hapus.', false),
  phrase('bank lain payah', 'Merendahkan Pihak Lain', 'ISSUE', 'Merendahkan pihak lain.', 'Fokus pada keunggulan produk sendiri.'),
  phrase('jangan pakai bank lain', 'Merendahkan Pihak Lain', 'WARNING', 'Ajakan yang menjatuhkan pihak lain.', 'Fokus pada keunggulan produk sendiri.'),
  phrase('lebih baik dari bank lain', 'Merendahkan Pihak Lain', 'WARNING', 'Perbandingan dengan pihak lain wajib berdasarkan data objektif.', 'Hapus perbandingan atau sertakan data pembanding yang sah.'),
  phrase('pasti aman', 'Klaim Absolut', 'ISSUE', 'Kata bermakna berlebihan: keamanan tidak dapat dijamin mutlak.', 'Jelaskan fitur keamanan yang tersedia secara faktual.'),
  phrase('dijamin aman', 'Klaim Absolut', 'ISSUE', 'Kata bermakna berlebihan: keamanan tidak dapat dijamin mutlak.', 'Jelaskan fitur keamanan yang tersedia secara faktual.'),
  phrase('tidak mengandung risiko', 'Klaim Absolut', 'ISSUE', 'Setiap produk keuangan memiliki risiko.', 'Sebutkan risiko utama produk secara singkat.'),
  phrase('tidak ada risiko', 'Klaim Absolut', 'ISSUE', 'Setiap produk keuangan memiliki risiko.', 'Sebutkan risiko utama produk secara singkat.'),
  phrase('aman', 'Klaim Absolut', 'WARNING', 'Kata bermakna berlebihan bila tidak dijelaskan dasar keamanannya.', 'Jelaskan fitur keamanannya secara faktual, mis. "dilindungi verifikasi OTP".'),
];

/** Phrases added after the first release; existing data gets them through seed migration. */
export const PHRASES_ADDED_V2 = ['pasti aman', 'dijamin aman', 'tidak mengandung risiko', 'tidak ada risiko', 'aman'];
/** Superlative phrases now covered by the Superlative Claims rule. */
export const PHRASES_RETIRED_V2 = ['terbaik di Indonesia', 'nomor 1', 'paling menguntungkan', 'bunga tertinggi', 'termurah', 'satu-satunya'];

const symbol = (s, name, severity, footnoteAware, description, active = true) => ({
  id: id('fs'), symbol: s, name, severity, footnoteAware, description, active,
});

const FORBIDDEN_SYMBOLS = [
  symbol('*', 'Asterisk', 'WARNING', true, 'Nonaktif: tanda asterisk sudah diperiksa oleh rule Asterisk Usage.', false),
  symbol('^', 'Caret', 'WARNING', true, 'Sering dipakai sebagai penanda catatan kaki; wajib memiliki keterangan.'),
  symbol('~', 'Tilde', 'WARNING', false, 'Bermakna "kurang lebih" dan membuat angka ambigu. Tulis "sekitar" atau angka pasti.'),
  symbol('!!', 'Tanda seru berulang', 'WARNING', false, 'Terkesan berlebihan dan mendesak nasabah.'),
  symbol('??', 'Tanda tanya berulang', 'WARNING', false, 'Terkesan tidak profesional.'),
  symbol('$', 'Simbol dolar', 'WARNING', false, 'Gunakan "Rp" untuk rupiah; mata uang asing ditulis jelas (mis. USD).'),
  symbol('#', 'Tagar', 'WARNING', false, 'Aktifkan bila materi cetak tidak boleh memuat tagar media sosial.', false),
];

const keyword = (k, context, description, active = true) => ({ id: id('ck'), keyword: k, context, description, active });

const CUSTOM_KEYWORDS = [
  keyword('tabungan', 'funding', 'Produk simpanan; mengaktifkan LPS Disclaimer.'),
  keyword('deposito', 'funding', 'Produk simpanan berjangka.'),
  keyword('giro', 'funding', 'Rekening giro.'),
  keyword('simpanan', 'funding', 'Istilah umum penghimpunan dana.'),
  keyword('rekening', 'funding', 'Nonaktif secara default: kata ini juga muncul di materi non-simpanan (mis. autodebet kartu kredit).', false),
  keyword('pinjaman', 'lending', 'Produk kredit.'),
  keyword('kredit', 'lending', 'Produk kredit.'),
  keyword('KPR', 'lending', 'Kredit Pemilikan Rumah.'),
  keyword('KTA', 'lending', 'Kredit Tanpa Agunan.'),
  keyword('cicilan', 'lending', 'Skema pembayaran bertahap.'),
  keyword('kartu kredit', 'card', 'Produk kartu kredit.'),
  keyword('investasi', 'investment', 'Produk investasi; mengaktifkan Investment Risk Disclaimer.'),
  keyword('reksa dana', 'investment', 'Produk investasi.'),
  keyword('reksadana', 'investment', 'Ejaan tanpa spasi.'),
  keyword('obligasi', 'investment', 'Produk investasi pendapatan tetap.'),
  keyword('SBN', 'investment', 'Surat Berharga Negara.'),
  keyword('saham', 'investment', 'Produk pasar modal.'),
  keyword('promo', 'promotion', 'Materi promo; mengaktifkan Promo Terms & Conditions.'),
  keyword('cashback', 'promotion', 'Program cashback.'),
  keyword('diskon', 'promotion', 'Program diskon.'),
  keyword('hadiah', 'promotion', 'Program hadiah.'),
  keyword('undian', 'promotion', 'Program undian berhadiah.'),
  keyword('voucher', 'promotion', 'Program voucher.'),
  keyword('potongan harga', 'promotion', 'Program potongan harga.'),
];

const allowed = (w, type, description, active = true) => ({ id: id('aw'), word: w, type, description, active });

const ALLOWED_WORDS = [
  allowed("Livin' by Mandiri", 'Nama Produk', 'Aplikasi mobile banking.'),
  allowed('Kopra by Mandiri', 'Nama Produk', 'Platform layanan wholesale.'),
  allowed('Mandiri Tabungan Rencana', 'Nama Produk', 'Produk tabungan berjangka.'),
  allowed('TabunganKu', 'Nama Produk', 'Produk tabungan dasar.'),
  allowed('Mandiri e-money', 'Nama Produk', 'Uang elektronik.'),
  allowed('Mandiri Call 14000', 'Nama Produk', 'Layanan contact center.'),
  allowed('Bank Mandiri', 'Nama Perusahaan', 'PT Bank Mandiri (Persero) Tbk.'),
  allowed('PT Bank Mandiri (Persero) Tbk', 'Nama Perusahaan', 'Nama resmi perusahaan.'),
  allowed('BI-FAST', 'Istilah Teknis', 'Layanan transfer Bank Indonesia.'),
  allowed('cashback', 'Istilah Teknis', 'Istilah promo yang sudah familiar.'),
  allowed('mobile banking', 'Istilah Teknis', 'Istilah layanan yang sudah familiar.'),
  allowed('internet banking', 'Istilah Teknis', 'Istilah layanan yang sudah familiar.'),
  allowed('online', 'Istilah Teknis', 'Sudah umum dipakai.'),
  allowed('top up', 'Istilah Teknis', 'Istilah isi ulang saldo yang sudah familiar.'),
  allowed('e-commerce', 'Istilah Teknis', 'Sudah umum dipakai.'),
  allowed('QR', 'Istilah Teknis', 'Kode QR.'),
  ...['OJK', 'BI', 'LPS', 'ATM', 'PIN', 'OTP', 'KTP', 'NIK', 'NPWP', 'KPR', 'KTA', 'QRIS', 'SMS', 'BUMN', 'UMKM', 'IDR', 'USD', 'CVV', 'EDC', 'SBN', 'ORI', 'WIB', 'WITA', 'WIT', 'PT', 'HUT', 'RI', 'KUR', 'BPJS', 'NFC', 'PDF']
    .map((abbr) => allowed(abbr, 'Singkatan Umum', 'Singkatan yang sudah familiar bagi nasabah.')),
];

export const DEFAULT_PARAMETERS = {
  detectForeignLanguage: true,
  foreignDominanceThreshold: 70,
  detectAbbreviations: true,
  negationAware: true,
  disclaimerTolerance: 80,
  ocrMinConfidence: 60,
};

export const DEFAULT_DETECTION_SETTINGS = {
  forbiddenWords: FORBIDDEN_WORDS,
  forbiddenPhrases: FORBIDDEN_PHRASES,
  forbiddenSymbols: FORBIDDEN_SYMBOLS,
  customKeywords: CUSTOM_KEYWORDS,
  allowedWords: ALLOWED_WORDS,
  parameters: DEFAULT_PARAMETERS,
};

export function defaultDetectionSettings() {
  return structuredClone(DEFAULT_DETECTION_SETTINGS);
}
