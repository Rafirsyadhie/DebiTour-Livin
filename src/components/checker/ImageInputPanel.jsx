import { useEffect, useRef, useState } from 'react';
import { CircleAlert, ImageUp, RefreshCw, RotateCcw, ScanText, TriangleAlert, Trash2 } from 'lucide-react';
import { ACCEPTED_EXTENSIONS } from '../../utils/ocrUtils.js';
import { formatBytes } from '../../utils/format.js';
import { Button } from '../common/Button.jsx';

function ProgressBar({ value, label }) {
  const determinate = value > 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={determinate ? Math.round(value * 100) : undefined}
      className="h-2 overflow-hidden rounded-full bg-navy-50"
    >
      {determinate ? (
        <div className="h-full rounded-full bg-navy-800 transition-[width] duration-300 ease-out" style={{ width: `${Math.max(4, value * 100)}%` }} />
      ) : (
        <div className="h-full w-2/5 animate-indeterminate rounded-full bg-navy-600" />
      )}
    </div>
  );
}

function Dropzone({ onFile, error }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        onFile(e.dataTransfer.files?.[0]);
      }}
      onClick={(e) => {
        // The input's own click bubbles here too; ignore it and clicks on the button.
        if (e.target !== inputRef.current && !e.target.closest('button')) inputRef.current?.click();
      }}
      className={`flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 sm:min-h-80 ${
        dragging ? 'border-navy-600 bg-navy-50' : error ? 'border-issue-line bg-issue-bg/40' : 'border-line-strong bg-canvas/50 hover:border-navy-200 hover:bg-navy-50/50'
      }`}
    >
      <span className="mb-4 flex size-12 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
        <ImageUp className="size-6" aria-hidden="true" />
      </span>
      <p className="text-[15px] font-semibold text-ink">{dragging ? 'Drop the image to read its text' : 'Drag an image here, or browse'}</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-subtle">
        JPG, JPEG, PNG or WEBP up to 10 MB. You can also paste a screenshot with Ctrl+V. Text is read in this browser; the image is not uploaded.
      </p>
      <Button variant="secondary" className="mt-5" onClick={() => inputRef.current?.click()}>
        Browse files
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS}
        className="hidden"
        aria-label="Choose an image"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}

export function ImageInputPanel({ image, disabled, minConfidence, error: checkError }) {
  const { file, previewUrl, ocr, selectFile, remove, retry, setText, restore } = image;
  const [fileError, setFileError] = useState('');

  const onFile = (f) => {
    if (!f) return;
    setFileError(selectFile(f));
  };

  // Paste a screenshot straight into the empty dropzone.
  useEffect(() => {
    if (file) return undefined;
    const onPaste = (e) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.kind === 'file' && i.type.startsWith('image/'));
      if (!item) return;
      e.preventDefault();
      const blob = item.getAsFile();
      const ext = blob.type.split('/')[1] || 'png';
      onFile(new File([blob], `pasted-image.${ext}`, { type: blob.type }));
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  });

  if (!file) {
    return (
      <div>
        <Dropzone onFile={onFile} error={checkError || fileError} />
        {(checkError || fileError) && (
          <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-issue-ink">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {checkError || fileError}
          </p>
        )}
      </div>
    );
  }

  const lowConfidence = ocr.status === 'done' && typeof ocr.confidence === 'number' && ocr.confidence < minConfidence && ocr.text;
  const edited = ocr.status === 'done' && ocr.text !== ocr.original;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
        <div className="flex h-64 items-center justify-center overflow-hidden rounded-xl border border-line bg-canvas sm:h-80">
          <img src={previewUrl} alt={`Preview of ${file.name}`} className="max-h-full max-w-full object-contain" />
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink" title={file.name}>
              {file.name}
            </p>
            <p className="num text-xs text-subtle">{formatBytes(file.size)}</p>
          </div>
          <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={remove} disabled={disabled}>
            Remove
          </Button>
        </div>
      </div>

      <div className="min-w-0">
        {ocr.status === 'running' && (
          <div className="flex h-full min-h-48 flex-col justify-center rounded-xl border border-line bg-canvas/60 px-5 py-6" aria-live="polite">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ScanText className="size-4 text-navy-800" aria-hidden="true" />
              {ocr.label || 'Reading text from image'}
              {ocr.progress > 0 && <span className="num font-normal text-subtle">{Math.round(ocr.progress * 100)}%</span>}
            </p>
            <div className="mt-3">
              <ProgressBar value={ocr.progress} label="OCR progress" />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-subtle">The first image takes longer while the OCR engine and language data load.</p>
          </div>
        )}

        {ocr.status === 'error' && (
          <div role="alert" className="rounded-xl border border-issue-line bg-issue-bg px-5 py-4">
            <p className="flex items-start gap-2 text-sm font-semibold text-issue-ink">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Text could not be extracted
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink">{ocr.error}</p>
            <Button size="sm" className="mt-3" icon={RefreshCw} onClick={retry}>
              Try again
            </Button>
          </div>
        )}

        {ocr.status === 'done' && (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ocr-text" className="text-sm font-medium text-ink">
                Extracted text <span className="font-normal text-subtle">(editable)</span>
              </label>
              <div className="flex items-center gap-2">
                {typeof ocr.confidence === 'number' && (
                  <span
                    className={`num inline-flex h-6 items-center rounded-md px-1.5 text-[11px] font-semibold ${
                      lowConfidence ? 'bg-warn-bg text-warn-ink' : 'bg-navy-50 text-navy-800'
                    }`}
                  >
                    OCR confidence {Math.round(ocr.confidence)}%
                  </span>
                )}
                {edited && (
                  <Button size="sm" variant="ghost" icon={RotateCcw} onClick={restore} disabled={disabled}>
                    Restore OCR text
                  </Button>
                )}
              </div>
            </div>
            <textarea
              id="ocr-text"
              value={ocr.text}
              onChange={(e) => setText(e.target.value)}
              disabled={disabled}
              placeholder="No text was found. Type the text shown in the image here."
              aria-invalid={checkError ? true : undefined}
              className={`scroll-thin block h-64 w-full resize-y rounded-lg border bg-surface px-4 py-3 text-[15px] leading-7 text-ink placeholder:text-subtle transition-[border-color,box-shadow] duration-150 focus:border-navy-600 focus:shadow-[0_0_0_3px_rgb(27_95_163/0.18)] focus:outline-none focus-visible:outline-none disabled:bg-canvas ${
                checkError ? 'border-issue' : 'border-line-strong'
              }`}
            />
            {checkError && <p className="mt-1.5 text-xs font-medium text-issue-ink">{checkError}</p>}
            {!ocr.original && (
              <p className="mt-2 flex items-start gap-1.5 text-sm text-warn-ink">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                No readable text was found in this image. Try a sharper image, or type the text above.
              </p>
            )}
            {lowConfidence && (
              <p className="mt-2 flex items-start gap-1.5 text-sm leading-relaxed text-warn-ink">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                Confidence is below {minConfidence}%. Compare the text with the image and fix misread words before checking.
              </p>
            )}
            <p className="mt-2 text-xs text-subtle">
              {edited ? 'Edited. The original OCR output is kept and can be restored.' : 'Fix any misread words before checking. The original OCR output is kept.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
