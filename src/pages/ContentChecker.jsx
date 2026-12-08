import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Eraser, FileText, ImageIcon, ScanSearch, TriangleAlert, Type } from 'lucide-react';
import { useAppData } from '../context/AppDataContext.jsx';
import { useContentAnalysis } from '../hooks/useContentAnalysis.js';
import { useImageOcr } from '../hooks/useImageOcr.js';
import { usePdfText } from '../hooks/usePdfText.js';
import { MAX_CONTENT_LENGTH } from '../engine/constants.js';
import { PageHeader, Tabs } from '../components/common/ui.jsx';
import { Button } from '../components/common/Button.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { TextInputPanel } from '../components/checker/TextInputPanel.jsx';
import { ImageInputPanel } from '../components/checker/ImageInputPanel.jsx';
import { PdfInputPanel } from '../components/checker/PdfInputPanel.jsx';
import { AnalysisProgress } from '../components/checker/AnalysisProgress.jsx';
import { ResultView } from '../components/results/ResultView.jsx';

// Draft and last result survive page switches within the browser tab. The
// draft is kept only when the privacy setting allows storing full text.
const SESSION_KEY = 'mcc:checker-session';
const readSession = () => {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || {};
  } catch {
    return {};
  }
};

const TABS = [
  { id: 'text', label: 'Text', icon: Type },
  { id: 'image', label: 'Image', icon: ImageIcon },
  { id: 'pdf', label: 'PDF', icon: FileText },
];

// Where the editable extracted text lives for each file input.
const FILE_TEXT_ID = { image: 'ocr-text', pdf: 'pdf-text' };

export default function ContentChecker() {
  const { rules, detection, history, app } = useAppData();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const incoming = location.state?.text;
  const session = useRef(readSession()).current;

  const [tab, setTab] = useState(incoming ? 'text' : session.tab || 'text');
  const [text, setText] = useState(incoming ?? session.draft ?? '');
  const [inputError, setInputError] = useState('');
  const [current, setCurrent] = useState(() => {
    const entry = session.lastId && history.find((h) => h.id === session.lastId);
    return entry ? { entry, text: entry.text ?? session.lastText ?? null } : null;
  });
  const minConfidence = detection.parameters?.ocrMinConfidence ?? 60;
  const image = useImageOcr({ minConfidence });
  const pdf = usePdfText({ minConfidence });
  const { stage, running, error: analysisError, run } = useContentAnalysis();
  const textareaRef = useRef(null);
  const resultsRef = useRef(null);
  const autoRan = useRef(false);

  const activeCount = rules.filter((r) => r.active !== false).length;
  const ocrBusy = image.ocr.status === 'running' || pdf.pdf.status === 'running';
  const storeText = app.storeFullText !== false;

  useEffect(() => {
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        tab,
        draft: storeText ? text : '',
        lastId: current?.entry.id,
        lastText: storeText ? current?.text : null,
      }),
    );
  }, [tab, text, current, storeText]);

  // A deleted history entry should not stay on screen.
  useEffect(() => {
    if (current && !history.some((h) => h.id === current.entry.id)) setCurrent(null);
  }, [history, current]);

  const execute = async ({ content, inputType, fileName, ocrConfidence }) => {
    if (!activeCount) {
      setInputError('There are no active rules. Turn on at least one rule in Rule Management.');
      return;
    }
    if (!content.trim()) {
      const fileId = FILE_TEXT_ID[inputType];
      setInputError(fileId ? `There is no text to check. Type the text shown in the ${inputType === 'pdf' ? 'PDF' : 'image'}.` : 'Enter or paste some content first.');
      (fileId ? document.getElementById(fileId) : textareaRef.current)?.focus();
      return;
    }
    if (content.length > MAX_CONTENT_LENGTH) {
      setInputError(`Shorten the content to ${MAX_CONTENT_LENGTH.toLocaleString('en-US')} characters or fewer.`);
      return;
    }
    setInputError('');
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    const entry = await run({ text: content, inputType, fileName, ocrConfidence });
    if (!entry) return;
    setCurrent({ entry, text: content });
    toast(`Check ${entry.id} saved to Check History.`);
    requestAnimationFrame(() => {
      resultsRef.current?.focus({ preventScroll: true });
      resultsRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  };

  const checkInput = (source = tab) => {
    if (source === 'image') {
      if (!image.file) {
        setInputError('Upload an image first.');
        return;
      }
      if (image.ocr.status === 'error') {
        setInputError('Text could not be extracted from this image. Try again or use another image.');
        return;
      }
      execute({ content: image.ocr.text, inputType: 'image', fileName: image.file.name, ocrConfidence: image.ocr.confidence ?? undefined });
      return;
    }
    if (source === 'pdf') {
      if (!pdf.file) {
        setInputError('Upload a PDF first.');
        return;
      }
      if (pdf.pdf.status === 'error') {
        setInputError('Text could not be extracted from this PDF. Try again or use another file.');
        return;
      }
      execute({ content: pdf.pdf.text, inputType: 'pdf', fileName: pdf.file.name, ocrConfidence: pdf.pdf.confidence ?? undefined });
      return;
    }
    execute({ content: text, inputType: 'text' });
  };

  // "Check Again" checks the current input of the same kind; if that input was
  // cleared in the meantime it re-checks the text behind the result shown.
  const checkAgain = () => {
    const { entry } = current;
    const live = { image: image.ocr.text, pdf: pdf.pdf.text }[entry.inputType] ?? text;
    if (live.trim()) checkInput(entry.inputType);
    else if (current.text) execute({ content: current.text, inputType: entry.inputType, fileName: entry.fileName, ocrConfidence: entry.ocrConfidence });
  };

  // Arriving from Check History with "Check again": run once, then drop the state.
  useEffect(() => {
    if (!incoming || autoRan.current) return;
    autoRan.current = true;
    navigate('.', { replace: true, state: null });
    if (location.state?.autoRun) execute({ content: incoming, inputType: 'text' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Empties both inputs and the result on screen; the saved check stays in history.
  const hasSomethingToClear = Boolean(text || image.file || pdf.file || current || inputError);
  const clearAll = () => {
    setText('');
    if (image.file) image.remove();
    if (pdf.file) pdf.remove();
    setCurrent(null);
    setInputError('');
    (tab === 'text' ? textareaRef.current : null)?.focus();
  };

  const switchTab = (id) => {
    setTab(id);
    setInputError('');
  };

  return (
    <>
      <PageHeader
        title="Content Checker"
        description="Check marketing copy, a campaign image or a PDF against the active compliance rules. Everything is analysed in this browser and nothing is sent to a server."
      />

      {!activeCount && (
        <div role="alert" className="mb-4 flex items-start gap-3 rounded-xl border border-warn-line bg-warn-bg px-4 py-3 text-sm text-ink">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn-ink" aria-hidden="true" />
          <p>
            All rules are turned off, so there is nothing to check against.{' '}
            <Link to="/rules" className="font-semibold text-navy-800 underline underline-offset-2">
              Open Rule Management
            </Link>
          </p>
        </div>
      )}

      <section
        aria-label="Content to check"
        className="rounded-xl border border-line bg-surface"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !running && !ocrBusy) {
            e.preventDefault();
            checkInput();
          }
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5">
          <Tabs tabs={TABS} value={tab} onChange={switchTab} label="Input type" />
          <p className="num text-xs text-subtle">
            {activeCount} active {activeCount === 1 ? 'rule' : 'rules'} ·{' '}
            {(detection.forbiddenWords?.length || 0) + (detection.forbiddenPhrases?.length || 0)} forbidden words and phrases
          </p>
        </div>
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="px-4 py-4 sm:px-5 sm:py-5">
          {tab === 'text' ? (
            <TextInputPanel
              value={text}
              onChange={(v) => {
                setText(v);
                if (inputError) setInputError('');
              }}
              disabled={running}
              error={inputError}
              textareaRef={textareaRef}
            />
          ) : tab === 'image' ? (
            <ImageInputPanel
              image={{
                ...image,
                selectFile: (f) => {
                  setInputError('');
                  return image.selectFile(f);
                },
                setText: (v) => {
                  image.setText(v);
                  if (inputError) setInputError('');
                },
                remove: () => {
                  image.remove();
                  setInputError('');
                },
              }}
              disabled={running}
              minConfidence={minConfidence}
              error={inputError}
            />
          ) : (
            <PdfInputPanel
              doc={{
                ...pdf,
                selectFile: (f) => {
                  setInputError('');
                  return pdf.selectFile(f);
                },
                setText: (v) => {
                  pdf.setText(v);
                  if (inputError) setInputError('');
                },
                remove: () => {
                  pdf.remove();
                  setInputError('');
                },
              }}
              disabled={running}
              minConfidence={minConfidence}
              error={inputError}
            />
          )}
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs leading-relaxed text-subtle">
            Results are an initial screening aid and still need validation by a reviewer.
            <span className="hidden xl:inline">
              {' '}
              Press <kbd className="rounded border border-line-strong bg-canvas px-1 font-sans text-[11px] whitespace-nowrap text-ink-2">Ctrl + Enter</kbd> to check.
            </span>
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button
              variant="ghost"
              size="lg"
              icon={Eraser}
              disabled={running || !hasSomethingToClear}
              onClick={clearAll}
              className="w-full sm:w-auto"
            >
              Clear
            </Button>
            <Button
              variant="accent"
              size="lg"
              icon={ScanSearch}
              loading={running}
              disabled={ocrBusy}
              onClick={() => checkInput()}
              className="w-full sm:w-auto"
            >
              {running ? 'Checking...' : 'Check Content'}
            </Button>
          </div>
        </div>
      </section>

      <div ref={resultsRef} tabIndex={-1} className="mt-6 scroll-mt-20 focus:outline-none">
        {running && <AnalysisProgress stage={stage} ruleCount={activeCount} />}
        {!running && analysisError && (
          <p role="alert" className="rounded-xl border border-issue-line bg-issue-bg px-4 py-3 text-sm text-issue-ink">
            {analysisError}
          </p>
        )}
        {!running && current && (
          <ResultView
            key={current.entry.id}
            entry={current.entry}
            text={current.text}
            onCheckAgain={checkAgain}
            checkAgainDisabled={ocrBusy}
          />
        )}
      </div>
    </>
  );
}
