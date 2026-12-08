// Browser OCR with Tesseract.js. The worker, WASM core and language data are
// served from /tesseract (copied from node_modules by scripts/copy-ocr-assets.js),
// so images are processed locally and never uploaded anywhere.

import { preprocessImage } from './imagePreprocess.js';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ACCEPTED_EXTENSIONS = '.jpg,.jpeg,.png,.webp';
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const STATUS_LABEL = {
  'loading tesseract core': 'Loading OCR engine',
  'initializing tesseract': 'Starting OCR engine',
  'initialized tesseract': 'Starting OCR engine',
  'loading language traineddata': 'Loading language data (Indonesian, English)',
  'loading language traineddata (from cache)': 'Loading language data',
  'loaded language traineddata': 'Language data ready',
  'initializing api': 'Preparing recognizer',
  'initialized api': 'Preparing recognizer',
  'recognizing text': 'Reading text from image',
};

export const OCR_VARIANT_LABEL = {
  enhanced: 'Enhanced image',
  'enhanced-sparse': 'Enhanced image, sparse layout',
  original: 'Original image',
};

/** Returns an error message for an unsupported file, or '' when it is fine. */
export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!ACCEPTED_TYPES.includes(file.type) && !['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    return `"${file.name}" is not a supported image. Use JPG, JPEG, PNG or WEBP.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 10 MB.`;
  }
  return '';
}

let workerPromise = null;
let progressListener = null;

function assetUrl(path) {
  return new URL(`${import.meta.env.BASE_URL}tesseract/${path}`, window.location.origin).href;
}

async function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      return createWorker(['ind', 'eng'], 1, {
        workerPath: assetUrl('worker.min.js'),
        corePath: assetUrl('core'),
        langPath: assetUrl('lang'),
        logger: (m) => progressListener?.(m),
        errorHandler: () => {},
      });
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

// Tesseract page segmentation: 3 = automatic layout, 11 = sparse text
// (scattered words, as on a poster).
const PSM_AUTO = '3';
const PSM_SPARSE = '11';

const cleanText = (raw) => (raw || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

/**
 * Extracts text from an image file. The image is enhanced first (see
 * imagePreprocess.js). When confidence stays below `minConfidence`, two more
 * passes run (sparse layout, and the untouched image) and the most confident
 * non-empty result wins.
 * onProgress receives { label, progress } with progress from 0 to 1.
 * Resolves { text, confidence, variant }; rejects with a readable Error.
 */
export async function recognizeImage(file, onProgress = () => {}, { minConfidence = 60 } = {}) {
  let passLabel = '';
  progressListener = (m) => {
    if (!m?.status) return;
    const label = STATUS_LABEL[m.status] || 'Processing image';
    onProgress({ label: m.status === 'recognizing text' && passLabel ? `${label} ${passLabel}` : label, progress: typeof m.progress === 'number' ? m.progress : 0, status: m.status });
  };
  onProgress({ label: 'Loading OCR engine', progress: 0, status: 'start' });
  try {
    const worker = await getWorker();
    onProgress({ label: 'Enhancing image', progress: 0, status: 'preprocess' });
    let enhanced = null;
    try {
      enhanced = (await preprocessImage(file)).blob;
    } catch {
      // A browser without canvas support still gets OCR on the original image.
    }

    const passes = enhanced
      ? [
          { variant: 'enhanced', image: enhanced, psm: PSM_AUTO },
          { variant: 'enhanced-sparse', image: enhanced, psm: PSM_SPARSE },
          { variant: 'original', image: file, psm: PSM_AUTO },
        ]
      : [{ variant: 'original', image: file, psm: PSM_AUTO }];

    let best = null;
    for (let i = 0; i < passes.length; i += 1) {
      const pass = passes[i];
      passLabel = i ? `(extra pass ${i} of ${passes.length - 1})` : '';
      await worker.setParameters({ tessedit_pageseg_mode: pass.psm });
      const { data } = await worker.recognize(pass.image);
      const result = {
        text: cleanText(data?.text),
        confidence: typeof data?.confidence === 'number' ? data.confidence : null,
        variant: pass.variant,
      };
      if (!best || (result.text && (!best.text || (result.confidence ?? 0) > (best.confidence ?? 0)))) best = result;
      if (best.text && (best.confidence ?? 0) >= minConfidence) break;
    }
    return best;
  } catch (err) {
    const message = String(err?.message || err || '');
    if (/fetch|network|load|404|importScripts/i.test(message)) {
      throw new Error('The OCR engine files could not be loaded. Run "npm run copy-ocr" (or restart "npm run dev") so public/tesseract is present, then try again.');
    }
    throw new Error(`The image could not be read${message ? `: ${message}` : '.'} Try a sharper image with larger text.`);
  } finally {
    progressListener = null;
  }
}
