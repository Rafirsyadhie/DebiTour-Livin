// Copies the Tesseract.js worker, WASM core and language data, and the PDF.js
// font, CMap and image-decoder files, from node_modules into public/ so OCR
// and PDF reading run fully offline: no CDN request, and file content never
// leaves the browser.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(root, 'node_modules');
const pub = join(root, 'public');

const files = [
  ['tesseract.js/dist/worker.min.js', 'tesseract/worker.min.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract/core/tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract/core/tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract/core/tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'tesseract/lang/eng.traineddata.gz'],
  ['@tesseract.js-data/ind/4.0.0_best_int/ind.traineddata.gz', 'tesseract/lang/ind.traineddata.gz'],
];

// Whole folders. PDF.js needs CMaps and standard fonts to read text in some
// PDFs, and the WASM decoders for JPEG 2000 / JBIG2 images (scanned pages).
// The QuickJS files are only for PDF form scripts, which the app never runs.
const folders = [
  ['pdfjs-dist/cmaps', 'pdfjs/cmaps'],
  ['pdfjs-dist/standard_fonts', 'pdfjs/standard_fonts'],
  ['pdfjs-dist/iccs', 'pdfjs/iccs'],
  ['pdfjs-dist/wasm', 'pdfjs/wasm', (name) => !name.startsWith('quickjs')],
];

for (const [from, to, keep = () => true] of folders) {
  const dir = join(nm, from);
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir)) if (keep(name)) files.push([`${from}/${name}`, `${to}/${name}`]);
}

let copied = 0;
for (const [from, to] of files) {
  const src = join(nm, from);
  const dest = join(pub, to);
  if (!existsSync(src)) {
    console.warn(`[copy-ocr] missing ${from}. Run npm install first.`);
    continue;
  }
  if (existsSync(dest) && statSync(dest).size === statSync(src).size) continue;
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest);
  copied += 1;
}
console.log(`[copy-ocr] OCR and PDF assets ready in public/tesseract and public/pdfjs (${copied} updated)`);
