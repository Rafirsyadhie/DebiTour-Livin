// Small word lists used by the language heuristics. They are deliberately short
// and conservative: a word only counts as "foreign" when it is clearly English
// and not a common Indonesian loanword (bank, data, promo, transfer, digital...).

export const ID_FUNCTION_WORDS = new Set(`
dan yang di ke dari untuk dengan ini itu dalam pada adalah akan bisa dapat tidak ada juga atau karena
oleh sebagai lebih anda kamu kami kita saja hanya setiap semua mulai sekarang segera hingga sampai tanpa
banyak lagi sudah telah masih agar supaya jika kalau bila maka serta tetapi namun bagi para mau ayo yuk
cukup langsung tersedia berlaku sebesar selama sejak antara melalui secara makin semakin paling sangat
nya pun lah bahwa ketika saat tersebut kepada terhadap tentang seperti hal belum harus wajib boleh
`.trim().split(/\s+/));

export const ID_COMMON_WORDS = new Set([
  ...ID_FUNCTION_WORDS,
  ...`gratis promo hemat diskon baru spesial hadiah untung bonus cashback bunga tabungan kartu kredit deposito
  giro rupiah terbatas murah juta ribu miliar menang undian dapatkan nikmati buka daftar sekarang segera
  rekening nasabah transaksi pinjaman cicilan bayar belanja aman mudah cepat untung nabung ayo yuk bebas
  biaya admin tahun bulan hari minggu periode syarat ketentuan info informasi hubungi kunjungi cabang`
    .trim()
    .split(/\s+/),
]);

export const EN_FUNCTION_WORDS = new Set(`
the and or for with your you our we is are was were be to of in on at by from this that it its as an all
more now get can will just only up out here every any not than so if into about what when how why who
have has do does make let lets us my me them they their there which while also too very most
`.trim().split(/\s+/));

export const EN_VOCAB = new Set(`
free offer offers limited exclusive special deal deals save saving savings enjoy new today shop buy sale
discount upgrade easy fast simple smart life win prize reward rewards points welcome happy weekend flash
big super mega grand launch coming soon time day everyday money spend earn instant apply sign join click
download start unlock go dream future plan secure safe trusted experience lifestyle travel dining cash
back bonus extra gift gifts holiday season payday best great amazing awesome ultimate premium benefit
benefits interest rate rates low high zero fee fees annual monthly account card credit debit loan loans
investment fund funds wealth growth guaranteed risk return returns profit unlimited priority first worth
value choice perfect love family friends together journey ready less faster better easier everything
anything anywhere anytime stay keep grow build create discover explore learn find check scan pay payment
hurry last chance miss register ends end don't fixed off tap selected restaurants saturday sunday
`.trim().split(/\s+/));

export function isEnglishWord(norm) {
  if (ID_COMMON_WORDS.has(norm)) return false;
  return EN_FUNCTION_WORDS.has(norm) || EN_VOCAB.has(norm);
}

export const ROMAN_NUMERALS = /^(?=[MDCLXVI])M{0,3}(C[MD]|D?C{0,3})(X[CL]|L?X{0,3})(I[XV]|V?I{0,3})$/;
