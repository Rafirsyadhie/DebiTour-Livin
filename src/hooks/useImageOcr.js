import { recognizeImage, validateImageFile } from '../utils/ocrUtils.js';
import { useFileText } from './useFileText.js';

/** Selected image and its OCR text (see useFileText). */
export function useImageOcr({ minConfidence = 60 } = {}) {
  const { state, ...rest } = useFileText({
    validate: validateImageFile,
    extract: recognizeImage,
    options: { minConfidence },
    startLabel: 'Loading OCR engine',
  });
  return { ...rest, ocr: state };
}
