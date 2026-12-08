import { useCallback, useEffect, useRef, useState } from 'react';

export const IDLE = { status: 'idle', progress: 0, label: '', text: '', original: '', confidence: null, variant: '', pages: [], pageCount: 0, mode: 'auto', error: '' };

const RECOGNIZING = (status) => status === 'recognizing text';

/**
 * Holds a selected file, its preview URL and the text extracted from it. The
 * text can be edited; the original output is kept so it can be restored.
 * `extract(file, onProgress, options)` resolves { text, confidence, variant,
 * pages?, pageCount?, previewBlob? }. Without a previewBlob the file itself is
 * previewed (images). `determinate(status)` says which progress reports carry
 * a meaningful percentage; the others show an indeterminate bar.
 */
export function useFileText({ validate, extract, options = {}, startLabel = 'Loading', determinate = RECOGNIZING }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [state, setState] = useState(IDLE);
  const jobRef = useRef(0);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const run = useCallback(
    async (target, { mode = 'auto' } = {}) => {
      jobRef.current += 1;
      const job = jobRef.current;
      setState({ ...IDLE, status: 'running', label: startLabel, mode });
      try {
        const result = await extract(
          target,
          ({ label, progress, status }) => {
            if (job !== jobRef.current) return;
            setState((prev) => ({ ...prev, label, progress: determinate(status) ? progress : 0 }));
          },
          { ...optionsRef.current, mode },
        );
        if (job !== jobRef.current) return;
        if (result.previewBlob) setPreviewUrl(URL.createObjectURL(result.previewBlob));
        setState({
          ...IDLE,
          status: 'done',
          text: result.text,
          original: result.text,
          confidence: result.confidence ?? null,
          variant: result.variant || '',
          pages: result.pages || [],
          pageCount: result.pageCount || 0,
          mode,
          progress: 1,
        });
      } catch (err) {
        if (job !== jobRef.current) return;
        setState({ ...IDLE, status: 'error', error: err.message, mode });
      }
    },
    [extract, startLabel, determinate],
  );

  /** Returns an error message when the file is rejected. */
  const selectFile = useCallback(
    (next) => {
      const problem = validate(next);
      if (problem) return problem;
      setFile(next);
      setPreviewUrl(next.type.startsWith('image/') ? URL.createObjectURL(next) : '');
      run(next);
      return '';
    },
    [run, validate],
  );

  const remove = useCallback(() => {
    jobRef.current += 1;
    setFile(null);
    setPreviewUrl('');
    setState(IDLE);
  }, []);

  /** Runs extraction again, optionally in another mode (PDF: 'auto' or 'ocr'). */
  const retry = useCallback((opts) => file && run(file, { mode: opts?.mode ?? state.mode }), [file, run, state.mode]);
  const setText = useCallback((text) => setState((prev) => ({ ...prev, text })), []);
  const restore = useCallback(() => setState((prev) => ({ ...prev, text: prev.original })), []);

  return { file, previewUrl, state, selectFile, remove, retry, setText, restore };
}
