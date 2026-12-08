import { useCallback, useRef, useState } from 'react';
import { useAppData } from '../context/AppDataContext.jsx';
import { analyzeContentStaged } from '../engine/detectionEngine.js';
import { buildHistoryEntry } from '../utils/storage.js';

export const ANALYSIS_STAGES = [
  { id: 'prepare', label: 'Analyzing your content...', detail: 'Splitting words, mapping lines and detecting the product context' },
  { id: 'rules', label: 'Checking compliance rules...', detail: 'Running every active rule against the content' },
  { id: 'finalize', label: 'Finalizing results...', detail: 'Combining findings into the overall status' },
];

// Each stage runs the real engine step. The engine usually needs only a few
// milliseconds, so a stage stays on screen briefly to be readable.
const MIN_STAGE_MS = 320;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs the staged analysis with the current rules and detection settings and
 * saves the result to Check History. Returns { stage, running, error, run }.
 */
export function useContentAnalysis() {
  const { rules, detection, app, addHistory, nextCheckId } = useAppData();
  const [stage, setStage] = useState(null);
  const [error, setError] = useState('');
  const runId = useRef(0);

  const run = useCallback(
    async ({ text, inputType = 'text', fileName, ocrConfidence }) => {
      runId.current += 1;
      const id = runId.current;
      setError('');
      let shownAt = 0;
      try {
        const result = await analyzeContentStaged(text, { rules, settings: detection, inputType }, async (next) => {
          if (shownAt) await wait(Math.max(0, MIN_STAGE_MS - (performance.now() - shownAt)));
          if (id === runId.current) setStage(next);
          shownAt = performance.now();
        });
        await wait(Math.max(0, MIN_STAGE_MS - (performance.now() - shownAt)));
        if (id !== runId.current) return null;
        const entry = buildHistoryEntry(result, {
          id: nextCheckId(),
          text,
          inputType,
          fileName,
          ocrConfidence,
          storeFullText: app.storeFullText !== false,
        });
        addHistory(entry);
        return entry;
      } catch (err) {
        if (id === runId.current) setError(`The analysis could not finish: ${err?.message || err}`);
        return null;
      } finally {
        if (id === runId.current) setStage(null);
      }
    },
    [rules, detection, app.storeFullText, addHistory, nextCheckId],
  );

  return { stage, running: stage !== null, error, run };
}
