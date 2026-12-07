import { useCallback, useEffect, useRef, useState } from 'react';
import { recognizeImage, validateImageFile } from '../utils/ocrUtils.js';

const IDLE = { status: 'idle', progress: 0, label: '', text: '', original: '', confidence: null, error: '' };

/**
 * Holds the selected image, its preview URL and the OCR result. The extracted
 * text can be edited; the original OCR output is kept so it can be restored.
 */
export function useImageOcr() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [ocr, setOcr] = useState(IDLE);
  const jobRef = useRef(0);

  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const runOcr = useCallback(async (target) => {
    jobRef.current += 1;
    const job = jobRef.current;
    setOcr({ ...IDLE, status: 'running', label: 'Loading OCR engine' });
    try {
      const { text, confidence } = await recognizeImage(target, ({ label, progress, status }) => {
        if (job !== jobRef.current) return;
        // Only text recognition reports a meaningful percentage; setup steps show as indeterminate.
        setOcr((prev) => ({ ...prev, label, progress: status === 'recognizing text' ? progress : 0 }));
      });
      if (job !== jobRef.current) return;
      setOcr({ ...IDLE, status: 'done', text, original: text, confidence, progress: 1 });
    } catch (err) {
      if (job !== jobRef.current) return;
      setOcr({ ...IDLE, status: 'error', error: err.message });
    }
  }, []);

  /** Returns an error message when the file is rejected. */
  const selectFile = useCallback(
    (next) => {
      const problem = validateImageFile(next);
      if (problem) return problem;
      setFile(next);
      setPreviewUrl(URL.createObjectURL(next));
      runOcr(next);
      return '';
    },
    [runOcr],
  );

  const remove = useCallback(() => {
    jobRef.current += 1;
    setFile(null);
    setPreviewUrl('');
    setOcr(IDLE);
  }, []);

  const retry = useCallback(() => file && runOcr(file), [file, runOcr]);
  const setText = useCallback((text) => setOcr((prev) => ({ ...prev, text })), []);
  const restore = useCallback(() => setOcr((prev) => ({ ...prev, text: prev.original })), []);

  return { file, previewUrl, ocr, selectFile, remove, retry, setText, restore };
}
