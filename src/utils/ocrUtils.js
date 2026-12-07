// Browser OCR with Tesseract.js. The worker, WASM core and language data are
// served from /tesseract (copied from node_modules by scripts/copy-ocr-assets.js),
// so images are processed locally and never uploaded anywhere.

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

/**
 * Extracts text from an image file.
 * onProgress receives { label, progress } with progress from 0 to 1.
 * Resolves { text, confidence }; rejects with a readable Error.
 */
export async function recognizeImage(file, onProgress = () => {}) {
  progressListener = (m) => {
    if (!m?.status) return;
    onProgress({ label: STATUS_LABEL[m.status] || 'Processing image', progress: typeof m.progress === 'number' ? m.progress : 0, status: m.status });
  };
  onProgress({ label: 'Loading OCR engine', progress: 0, status: 'start' });
  try {
    const worker = await getWorker();
    const { data } = await worker.recognize(file);
    const text = (data?.text || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return { text, confidence: typeof data?.confidence === 'number' ? data.confidence : null };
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
