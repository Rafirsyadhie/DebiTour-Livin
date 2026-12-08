import { extractPdfText, validatePdfFile } from '../utils/pdfUtils.js';
import { useFileText } from './useFileText.js';

// Page-by-page progress is meaningful at every step once the PDF is open.
const ANY_AFTER_START = (status) => status !== 'start';

/** Selected PDF and the text read from its pages (see useFileText). */
export function usePdfText({ minConfidence = 60 } = {}) {
  const { state, ...rest } = useFileText({
    validate: validatePdfFile,
    extract: extractPdfText,
    options: { minConfidence },
    startLabel: 'Loading PDF reader',
    determinate: ANY_AFTER_START,
  });
  return { ...rest, pdf: state };
}
