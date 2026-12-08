// Reads text from a PDF in the browser with PDF.js. Pages with a real text
// layer are read directly; pages without one (scans, designs exported as a
// single picture) are rendered to an image and read with the same OCR as the
// Image tab. PDF.js and its font, CMap and decoder files are served from the
// app itself, so the file never leaves the device.

import { recognizeImage } from './ocrUtils.js';
import { isReadableText, textFromItems } from './pdfText.js';

export const ACCEPTED_PDF = '.pdf,application/pdf';
export const MAX_PDF_BYTES = 20 * 1024 * 1024;
export const MAX_PDF_PAGES = 30;

// Long side, in px, of a page rendered for OCR and of the preview thumbnail.
const OCR_LONG_SIDE = 2000;
const PREVIEW_LONG_SIDE = 900;

/** Returns an error message for an unsupported file, or '' when it is fine. */
export function validatePdfFile(file) {
  if (!file) return 'No file selected.';
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!isPdf) return `"${file.name}" is not a PDF.`;
  if (file.size > MAX_PDF_BYTES) {
    return `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 20 MB.`;
  }
  return '';
}

const assetUrl = (path) => new URL(`${import.meta.env.BASE_URL}pdfjs/${path}`, window.location.origin).href;

let pdfjsPromise = null;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
      .then(([pdfjs, worker]) => {
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        return pdfjs;
      })
      .catch((err) => {
        pdfjsPromise = null;
        throw err;
      });
  }
  return pdfjsPromise;
}

async function renderPage(page, longSide) {
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(4, longSide / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  try {
    await page.render({ canvas, viewport, background: '#ffffff' }).promise;
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('A PDF page could not be drawn for OCR.'))), 'image/png'),
    );
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function readableError(err) {
  const name = err?.name || '';
  const message = String(err?.message || err || '');
  if (name === 'PasswordException') return new Error('This PDF is password-protected. Save a copy without the password and try again.');
  if (name === 'InvalidPDFException') return new Error('This file is not a valid PDF, or it is damaged.');
  if (/Failed to fetch dynamically imported module|importScripts|pdf\.worker/i.test(message)) {
    return new Error('The PDF reader could not be loaded. Restart "npm run dev" (or run "npm run copy-ocr") and try again.');
  }
  return err instanceof Error ? err : new Error(message || 'The PDF could not be read.');
}

/**
 * Extracts text from every page. mode 'auto' uses the text layer and falls
 * back to OCR per page; mode 'ocr' reads every page with OCR (for text inside
 * pictures that the text layer does not hold).
 * onProgress receives { label, progress, status } with progress from 0 to 1.
 * Resolves { text, confidence, variant, pages, pageCount, previewBlob }:
 * confidence is the mean OCR confidence of the OCR'd pages (null when none
 * were OCR'd), variant is 'text', 'ocr' or 'mixed', pages lists
 * { page, method, confidence } per page.
 */
export async function extractPdfText(file, onProgress = () => {}, { minConfidence = 60, mode = 'auto' } = {}) {
  onProgress({ label: 'Loading PDF reader', progress: 0, status: 'start' });
  let task = null;
  try {
    const pdfjs = await loadPdfjs();
    task = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      cMapUrl: assetUrl('cmaps/'),
      cMapPacked: true,
      standardFontDataUrl: assetUrl('standard_fonts/'),
      wasmUrl: assetUrl('wasm/'),
      iccUrl: assetUrl('iccs/'),
      isEvalSupported: false,
      enableXfa: false,
    });
    const doc = await task.promise;
    const pageCount = doc.numPages;
    if (pageCount > MAX_PDF_PAGES) {
      throw new Error(`This PDF has ${pageCount} pages. The limit is ${MAX_PDF_PAGES}; split it into smaller files.`);
    }

    const texts = [];
    const pages = [];
    let previewBlob = null;
    for (let n = 1; n <= pageCount; n += 1) {
      const where = pageCount > 1 ? `page ${n} of ${pageCount}` : 'the page';
      const done = (n - 1) / pageCount;
      onProgress({ label: `Reading ${where}`, progress: done, status: 'page' });
      const page = await doc.getPage(n);
      try {
        if (n === 1) previewBlob = await renderPage(page, PREVIEW_LONG_SIDE).catch(() => null);
        let text = '';
        if (mode !== 'ocr') text = textFromItems((await page.getTextContent()).items);
        if (mode !== 'ocr' && isReadableText(text)) {
          pages.push({ page: n, method: 'text', confidence: null });
        } else {
          onProgress({ label: `Rendering ${where} for OCR`, progress: done, status: 'render' });
          const image = await renderPage(page, OCR_LONG_SIDE);
          const result = await recognizeImage(
            image,
            ({ label, progress, status }) =>
              onProgress({ label: `${label} (${where})`, progress: done + (status === 'recognizing text' ? progress : 0) / pageCount, status }),
            { minConfidence },
          );
          text = result.text;
          pages.push({ page: n, method: 'ocr', confidence: result.confidence });
        }
        if (text.trim()) texts.push(text.trim());
      } finally {
        page.cleanup();
      }
    }

    const ocrPages = pages.filter((p) => p.method === 'ocr');
    const scored = ocrPages.filter((p) => typeof p.confidence === 'number');
    const confidence = scored.length ? Math.round(scored.reduce((sum, p) => sum + p.confidence, 0) / scored.length) : null;
    const variant = !ocrPages.length ? 'text' : ocrPages.length === pages.length ? 'ocr' : 'mixed';
    return { text: texts.join('\n\n'), confidence, variant, pages, pageCount, previewBlob };
  } catch (err) {
    throw readableError(err);
  } finally {
    task?.destroy();
  }
}

export const PDF_VARIANT_LABEL = {
  text: 'PDF text layer',
  ocr: 'OCR on every page',
  mixed: 'Text layer and OCR',
};
