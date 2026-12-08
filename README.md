# Marketing Compliance Checker

Tool internal untuk memeriksa materi marketing (teks atau gambar) terhadap aturan compliance sebelum dipublikasikan. Seluruh pemeriksaan berjalan di browser: tidak ada backend, database, API key, atau layanan AI. Hasil pemeriksaan adalah alat bantu awal dan tetap harus divalidasi reviewer atau tim Compliance.

## Menjalankan

Butuh Node.js 20.19 atau 22.12 ke atas (syarat Vite 8).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # hasil produksi di dist/
npm run preview    # menjalankan hasil build
npm test           # unit test engine dan utilitas (node:test)
```

`npm run dev` dan `npm run build` otomatis menyalin file OCR (worker, WASM, data bahasa Indonesia dan Inggris) ke `public/tesseract/` dan file pembaca PDF (CMap, font standar, decoder gambar) ke `public/pdfjs/` dari `node_modules`. Kedua folder itu tidak di-commit. Jika OCR atau pembaca PDF gagal dimuat, jalankan `npm run copy-ocr`.

## Fitur

| Halaman | Isi |
| --- | --- |
| Dashboard | Total pemeriksaan, jumlah PASS/WARNING/ISSUE, compliance rate, grafik aktivitas 7/14/30 hari, distribusi status, aktivitas terbaru, rule yang paling sering gagal. |
| Content Checker | Tab Text (paste, upload .txt, contoh konten, hitung karakter dan kata) tab Image (drag-drop atau paste screenshot, OCR di browser, hasil OCR bisa diedit dan dikembalikan ke aslinya), dan tab PDF (maksimal 20 MB dan 30 halaman; teks diambil dari text layer PDF, halaman tanpa teks dibaca dengan OCR, ada tombol untuk membaca semua halaman dengan OCR). Hasil: status keseluruhan, ringkasan, teks dengan highlight yang terhubung ke temuan, hasil per rule, Copy Report, Download Report (PDF). |
| Rule Management | CRUD rule, pencarian, filter kategori dan status, aktif/nonaktif, validasi form, penguji pola regex. |
| Detection Settings | Lima kamus (Forbidden Words, Forbidden Phrases, Forbidden Symbols, Context Keywords, Allowed Words) dan parameter deteksi. Ada penguji untuk melihat kata mana yang cocok. |
| Check History | Pencarian, filter status, jenis input, dan rentang tanggal, detail hasil, hapus satu atau semua. |
| Settings | Info aplikasi dan penyimpanan, profil, privasi (simpan teks lengkap atau hanya pratinjau, batas riwayat), ekspor/impor konfigurasi JSON, reset rule, reset kamus, hapus semua data lokal. |

Saat pertama dibuka, riwayat diisi 12 contoh pemeriksaan (ditandai "Sample") agar dashboard tidak kosong. Contoh ini dianalisis oleh engine yang sama dan bisa dihapus dari dashboard.

## Struktur

```
src/
  engine/       Detection engine rule-based (tanpa React), plus unit test
  data/         Rule bawaan, kamus bawaan, contoh konten
  context/      AppDataContext: state global yang disimpan di LocalStorage
  hooks/        useLocalStorage, useContentAnalysis, useFileText (useImageOcr, usePdfText)
  utils/        Teks, format tanggal, storage dan konfigurasi, OCR, pembacaan PDF, laporan, highlight
  components/   common, layout, dashboard, rules, detection, checker, results, history, settings
  pages/        Satu file per halaman (dimuat lazy)
scripts/        copy-ocr-assets.js
```

## Cara kerja engine

`analyzeContent(text, { rules, settings })` di `src/engine/detectionEngine.js` berjalan dalam tiga tahap:

1. **Prepare**: tokenisasi, peta baris dan kolom, bagian teks yang dikecualikan (Allowed Words, URL, email, @handle), dan deteksi konteks produk dari Context Keywords (mis. "tabungan" berarti Penghimpunan Dana).
2. **Rules**: setiap rule aktif dijalankan oleh handler sesuai `detectionType`. Rule yang hanya berlaku untuk konteks tertentu (mis. disclaimer LPS) bernilai N/A jika konteksnya tidak ada, bukan ISSUE.
3. **Finalize**: status keseluruhan ISSUE jika ada satu ISSUE, WARNING jika ada WARNING, selain itu PASS.

Setiap temuan memakai bentuk yang sama:

```js
{ type, severity, title, matchedText, reason, suggestion, startIndex, endIndex, occurrences: [{ start, end, line, col }] }
```

Beberapa perilaku penting:

- Pencocokan kata utuh: "tai" tidak terdeteksi di "pantai", "asu" tidak terdeteksi di "asuransi".
- Teks yang sama tidak dihitung dua kali dalam satu rule.
- Kalimat wajib (disclaimer) dicocokkan dengan toleransi typo dan kepanjangan singkatan (OJK = Otoritas Jasa Keuangan). Typo menjadi WARNING, bagian yang hilang menjadi ISSUE.
- Klaim di dalam negasi ("tidak dijamin untung", "jangan berikan OTP") tidak dianggap pelanggaran.
- Tanda bintang dibedakan antara catatan kaki yang dijelaskan, sensor kata kasar, dan simbol tanpa penjelasan.
- Rule yang konfigurasinya rusak (mis. regex tidak valid) dilaporkan sebagai WARNING, tidak pernah sebagai PASS.

### Menambah aturan

Sebagian besar aturan cukup ditambah dari UI tanpa mengubah kode:

- **Kata atau frasa terlarang**: tambahkan di Detection Settings. Mode Exact, Partial, atau Regex.
- **Rule baru**: Rule Management, pilih detection type Mandatory Phrase, Forbidden Keyword, Forbidden Symbol, Required Keyword, Text Pattern, atau Custom Validation. Isi "Applies to" jika rule hanya berlaku untuk produk tertentu.

Untuk logika yang tidak bisa dinyatakan dengan kata kunci atau regex, tambahkan validator di `CUSTOM_VALIDATORS` (`src/engine/validators.js`). Validator menerima `ctx` dan `rule`, lalu mengembalikan `{ findings, notes }` dengan `makeFinding()`. Validator baru otomatis muncul di form rule. Jalur yang sama bisa dipakai nanti untuk memanggil layanan backend atau AI, karena bentuk hasilnya tidak berubah.

## Data dan privasi

- Data disimpan di LocalStorage browser dengan prefix `mcc:` (`mcc:rules`, `mcc:detection`, `mcc:history`, `mcc:app`). Data tidak berpindah antar browser kecuali lewat ekspor/impor konfigurasi.
- Gambar dibaca oleh Tesseract.js dan PDF oleh PDF.js, keduanya di browser. File OCR dan PDF.js disajikan dari aplikasi sendiri, bukan dari CDN.
- Settings > Privacy: matikan "Store full text in history" agar riwayat hanya menyimpan pratinjau 160 karakter dan temuan. Teks lengkap yang sudah tersimpan bisa dihapus.
- Jika penyimpanan penuh, riwayat terlama dihapus lebih dulu.

## Batasan

- Engine berbasis aturan dan kamus. Engine tidak memahami makna kalimat, sehingga klaim yang ditulis dengan kata lain bisa lolos. Tambahkan variasinya ke kamus bila ditemukan.
- Akurasi OCR bergantung pada kualitas gambar. Sebelum dibaca, gambar diperbesar, dinaikkan kontrasnya, dibalik jika teksnya terang di latar gelap, lalu dibaca juga sebagai gambar hitam-putih untuk latar yang ramai. Kata dengan confidence rendah yang berupa simbol (tekstur latar yang terbaca sebagai huruf) dibuang. Pada uji dengan gambar promosi sintetis, akurasi karakter 98–100% untuk teks di atas latar polos, gradasi, atau foto gelap; teks yang tertimpa highlight seterang hurufnya masih sekitar 74%. Teks yang menjadi bagian dari gambar di dalam PDF tidak ada di text layer; gunakan "Read all pages with OCR" jika ada yang hilang. Periksa dan perbaiki teks hasil OCR sebelum menjalankan pemeriksaan; aplikasi memberi peringatan jika confidence di bawah batas (default 60%).
- Riwayat hanya ada di browser yang dipakai dan hilang jika data browser dibersihkan.
