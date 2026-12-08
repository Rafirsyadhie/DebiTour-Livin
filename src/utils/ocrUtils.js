// Browser OCR with Tesseract.js. The worker, WASM core and language data are
// served from /tesseract (copied from node_modules by scripts/copy-ocr-assets.js),
// so images are processed locally and never uploaded anywhere.

import { preprocessImage } from './imagePreprocess.js';
import { fixCommonMisreads, textFromBlocks } from './ocrText.js';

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
  binary: 'Black-and-white image',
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

// A pass this confident is taken without trying the remaining ones.
const SURE_CONFIDENCE = 90;

/**
 * Extracts text from an image file. The image is enhanced first (see
 * imagePreprocess.js) and read twice: as enhanced gray, and as pure black and
 * white, which drops busy backgrounds. When neither reaches `minConfidence`,
 * two more passes run (sparse layout, and the untouched image). The most
 * confident non-empty result wins. Low-confidence noise words are removed.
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
    let prepared = null;
    try {
      prepared = await preprocessImage(file);
    } catch {
      // A browser without canvas support still gets OCR on the original image.
    }

    const passes = prepared
      ? [
          { variant: 'enhanced', image: prepared.blob, psm: PSM_AUTO },
          { variant: 'binary', image: prepared.binaryBlob, psm: PSM_AUTO, always: true },
          { variant: 'enhanced-sparse', image: prepared.blob, psm: PSM_SPARSE },
          { variant: 'original', image: file, psm: PSM_AUTO },
        ]
      : [{ variant: 'original', image: file, psm: PSM_AUTO }];

    let best = null;
    for (let i = 0; i < passes.length; i += 1) {
      const pass = passes[i];
      const bestConf = best?.text ? (best.confidence ?? 0) : -1;
      if (bestConf >= SURE_CONFIDENCE) break;
      if (!pass.always && bestConf >= minConfidence) break;
      passLabel = i ? `(pass ${i + 1} of ${passes.length})` : '';
      await worker.setParameters({ tessedit_pageseg_mode: pass.psm, user_defined_dpi: '300' });
      const { data } = await worker.recognize(pass.image, {}, { text: true, blocks: true });
      const parsed = data?.blocks ? textFromBlocks(data.blocks) : { text: data?.text || '', confidence: data?.confidence ?? null };
      const result = { text: fixCommonMisreads(parsed.text.trim()), confidence: parsed.confidence, variant: pass.variant };
      if (!best || (result.text && (!best.text || (result.confidence ?? 0) > (best.confidence ?? 0)))) best = result;
    }
    if (best && typeof best.confidence === 'number') best.confidence = Math.round(best.confidence);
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
