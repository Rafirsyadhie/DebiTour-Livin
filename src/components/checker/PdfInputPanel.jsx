import { useState } from 'react';
import { CircleAlert, FileText, FileUp, RefreshCw, RotateCcw, ScanText, TriangleAlert, Trash2 } from 'lucide-react';
import { ACCEPTED_PDF, MAX_PDF_PAGES, PDF_VARIANT_LABEL } from '../../utils/pdfUtils.js';
import { formatBytes } from '../../utils/format.js';
import { Button } from '../common/Button.jsx';
import { Dropzone, ProgressBar } from './FileDrop.jsx';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function pageSummary(pdf) {
  const ocr = pdf.pages.filter((p) => p.method === 'ocr').map((p) => p.page);
  const total = plural(pdf.pageCount, 'page');
  if (!ocr.length) return `${total}, read from the PDF text layer`;
  if (ocr.length === pdf.pages.length) return `${total}, read with OCR`;
  return `${total}; OCR used on ${ocr.length === 1 ? 'page' : 'pages'} ${ocr.join(', ')} (no text layer)`;
}

export function PdfInputPanel({ doc, disabled, minConfidence, error: checkError }) {
  const { file, previewUrl, pdf, selectFile, remove, retry, setText, restore } = doc;
  const [fileError, setFileError] = useState('');

  const onFile = (f) => {
    if (!f) return;
    setFileError(selectFile(f));
  };

  if (!file) {
    return (
      <div>
        <Dropzone
          onFile={onFile}
          error={checkError || fileError}
          accept={ACCEPTED_PDF}
          icon={FileUp}
          title="Drag a PDF here, or browse"
          dropTitle="Drop the PDF to read its text"
          hint={`PDF up to 20 MB and ${MAX_PDF_PAGES} pages. Text is taken from the PDF itself; pages without text are read with OCR. Everything runs in this browser; the file is not uploaded.`}
          inputLabel="Choose a PDF"
        />
        {(checkError || fileError) && (
          <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-issue-ink">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {checkError || fileError}
          </p>
        )}
      </div>
    );
  }

  const done = pdf.status === 'done';
  const usedOcr = done && pdf.pages.some((p) => p.method === 'ocr');
  const lowConfidence = usedOcr && typeof pdf.confidence === 'number' && pdf.confidence < minConfidence && pdf.text;
  const edited = done && pdf.text !== pdf.original;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
        <div className="flex h-64 items-center justify-center overflow-hidden rounded-xl border border-line bg-canvas sm:h-80">
          {previewUrl ? (
            <img src={previewUrl} alt={`First page of ${file.name}`} className="h-full w-full object-contain" />
          ) : (
            <FileText className="size-10 text-subtle" aria-hidden="true" />
          )}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink" title={file.name}>
              {file.name}
            </p>
            <p className="num text-xs text-subtle">
              {formatBytes(file.size)}
              {pdf.pageCount > 0 && ` · ${plural(pdf.pageCount, 'page')}`}
            </p>
          </div>
          <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={remove} disabled={disabled}>
            Remove
          </Button>
        </div>
      </div>

      <div className="min-w-0">
        {pdf.status === 'running' && (
          <div className="flex h-full min-h-48 flex-col justify-center rounded-xl border border-line bg-canvas/60 px-5 py-6" aria-live="polite">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ScanText className="size-4 text-navy-800" aria-hidden="true" />
              {pdf.label || 'Reading the PDF'}
              {pdf.progress > 0 && <span className="num font-normal text-muted">{Math.round(pdf.progress * 100)}%</span>}
            </p>
            <div className="mt-3">
              <ProgressBar value={pdf.progress} label="PDF reading progress" />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Pages with a text layer are read in a moment. Pages that need OCR take a few seconds each.
            </p>
          </div>
        )}

        {pdf.status === 'error' && (
          <div role="alert" className="rounded-xl border border-issue-line bg-issue-bg px-5 py-4">
            <p className="flex items-start gap-2 text-sm font-semibold text-issue-ink">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Text could not be extracted
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink">{pdf.error}</p>
            <Button size="sm" className="mt-3" icon={RefreshCw} onClick={() => retry()}>
              Try again
            </Button>
          </div>
        )}

        {done && (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="pdf-text" className="text-sm font-medium text-ink">
                Extracted text <span className="font-normal text-subtle">(editable)</span>
              </label>
              <div className="flex items-center gap-2">
                {usedOcr && typeof pdf.confidence === 'number' && (
                  <span
                    className={`num inline-flex h-6 items-center rounded-md px-1.5 text-[11px] font-semibold ${
                      lowConfidence ? 'bg-warn-bg text-warn-ink' : 'bg-navy-50 text-navy-800'
                    }`}
                  >
                    OCR confidence {Math.round(pdf.confidence)}%
                  </span>
                )}
                {pdf.variant && <span className="text-[11px] text-subtle">{PDF_VARIANT_LABEL[pdf.variant] || pdf.variant}</span>}
                {edited && (
                  <Button size="sm" variant="ghost" icon={RotateCcw} onClick={restore} disabled={disabled}>
                    Restore extracted text
                  </Button>
                )}
              </div>
            </div>
            <textarea
              id="pdf-text"
              value={pdf.text}
              onChange={(e) => setText(e.target.value)}
              disabled={disabled}
              placeholder="No text was found. Type the text shown in the PDF here."
              aria-invalid={checkError ? true : undefined}
              aria-describedby="pdf-text-source"
              className={`scroll-thin block h-64 w-full resize-y rounded-lg border bg-surface px-4 py-3 text-[15px] leading-7 text-ink placeholder:text-subtle transition-[border-color,box-shadow] duration-150 focus:border-navy-600 focus:shadow-[0_0_0_3px_rgb(27_95_163/0.18)] focus:outline-none focus-visible:outline-none disabled:bg-canvas ${
                checkError ? 'border-issue' : 'border-line-strong'
              }`}
            />
            {checkError && <p className="mt-1.5 text-xs font-medium text-issue-ink">{checkError}</p>}
            {!pdf.original && (
              <p className="mt-2 flex items-start gap-1.5 text-sm text-warn-ink">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                No readable text was found in this PDF. Try a sharper export, or type the text above.
              </p>
            )}
            {lowConfidence && (
              <p className="mt-2 flex items-start gap-1.5 text-sm leading-relaxed text-warn-ink">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                OCR confidence is below {minConfidence}%. Compare the text with the PDF and fix misread words before checking.
              </p>
            )}
            <div id="pdf-text-source" className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-subtle">
              <span className="num">{pageSummary(pdf)}.</span>
              {pdf.mode === 'ocr' ? (
                <Button size="sm" variant="ghost" icon={FileText} onClick={() => retry({ mode: 'auto' })} disabled={disabled}>
                  Use the PDF text layer
                </Button>
              ) : (
                pdf.pages.some((p) => p.method === 'text') && (
                  <Button size="sm" variant="ghost" icon={ScanText} onClick={() => retry({ mode: 'ocr' })} disabled={disabled}>
                    Read all pages with OCR
                  </Button>
                )
              )}
            </div>
            {pdf.mode !== 'ocr' && pdf.pages.some((p) => p.method === 'text') && (
              <p className="mt-1 text-xs leading-relaxed text-subtle">
                Text that is part of a picture in the PDF is not in the text layer. If some of it is missing above, read all pages with OCR.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
