import { useRef } from 'react';
import { ClipboardPaste, Eraser, FileText, FileUp } from 'lucide-react';
import { MAX_CONTENT_LENGTH } from '../../engine/constants.js';
import { SAMPLE_CONTENTS } from '../../data/sampleContents.js';
import { Button } from '../common/Button.jsx';
import { Popover } from '../common/ui.jsx';
import { useToast } from '../common/Toast.jsx';
import { countWords } from '../../utils/textUtils.js';

const MAX_TEXT_FILE_BYTES = 200 * 1024;

export function TextInputPanel({ value, onChange, disabled, error, textareaRef }) {
  const toast = useToast();
  const fileRef = useRef(null);
  const length = value.length;
  const over = length > MAX_CONTENT_LENGTH;

  const paste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) {
        toast('The clipboard has no text to paste.', 'info');
        return;
      }
      onChange(value ? `${value}${value.endsWith('\n') ? '' : '\n'}${clip}` : clip);
      textareaRef.current?.focus();
    } catch {
      toast('The browser blocked clipboard access. Click the text box and press Ctrl+V instead.', 'error');
    }
  };

  const loadFile = async (file) => {
    if (!file) return;
    if (!/\.(txt|md|csv)$/i.test(file.name) && !file.type.startsWith('text/')) {
      toast(`"${file.name}" is not a text file. Use .txt, or the Image tab for pictures.`, 'error');
      return;
    }
    if (file.size > MAX_TEXT_FILE_BYTES) {
      toast(`"${file.name}" is larger than 200 KB.`, 'error');
      return;
    }
    const content = await file.text();
    onChange(content.replace(/\r\n?/g, '\n'));
    toast(`Loaded "${file.name}".`, 'info');
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="checker-text" className="text-sm font-medium text-ink">
          Marketing content
        </label>
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="ghost" icon={ClipboardPaste} onClick={paste} disabled={disabled}>
            Paste
          </Button>
          <Button size="sm" variant="ghost" icon={FileUp} onClick={() => fileRef.current?.click()} disabled={disabled}>
            Upload .txt
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,.csv,text/plain"
            className="hidden"
            onChange={(e) => {
              loadFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <Popover
            label="Sample content"
            width="w-72"
            trigger={(props) => (
              <Button size="sm" variant="ghost" icon={FileText} disabled={disabled} {...props}>
                Load sample
              </Button>
            )}
          >
            {({ close }) => (
              <div className="p-1.5">
                <p className="px-2.5 pt-1.5 pb-2 text-xs text-subtle">Example copy to see how each rule reacts.</p>
                <ul className="scroll-thin max-h-72 overflow-y-auto">
                  {SAMPLE_CONTENTS.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange(s.text);
                          close();
                          textareaRef.current?.focus();
                        }}
                        className="flex min-h-10 w-full items-center rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-navy-50"
                      >
                        {s.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Popover>
          <Button size="sm" variant="ghost" icon={Eraser} onClick={() => onChange('')} disabled={disabled || !value}>
            Clear
          </Button>
        </div>
      </div>
      <textarea
        ref={textareaRef}
        id="checker-text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="Enter text here or upload file to check for AI Content."
        aria-invalid={error || over ? true : undefined}
        aria-describedby="checker-text-meta"
        spellCheck={false}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const file = e.dataTransfer.files?.[0];
          if (file) {
            e.preventDefault();
            loadFile(file);
          }
        }}
        className={`scroll-thin block min-h-72 w-full resize-y rounded-lg border bg-surface px-4 py-3 text-[15px] leading-7 text-ink placeholder:text-subtle transition-[border-color,box-shadow] duration-150 focus:border-navy-600 focus:shadow-[0_0_0_3px_rgb(27_95_163/0.18)] focus:outline-none focus-visible:outline-none disabled:bg-canvas sm:min-h-80 ${
          error || over ? 'border-issue' : 'border-line-strong'
        }`}
      />
      <div id="checker-text-meta" className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={error || over ? 'font-medium text-issue-ink' : 'text-subtle'}>
          {over ? `The content is ${(length - MAX_CONTENT_LENGTH).toLocaleString('en-US')} characters over the limit.` : error || 'Indonesian or English copy, up to 20,000 characters.'}
        </span>
        <span className="num text-subtle">
          <span className={over ? 'font-semibold text-issue-ink' : 'text-ink-2'}>{length.toLocaleString('en-US')}</span> / {MAX_CONTENT_LENGTH.toLocaleString('en-US')}{' '}
          characters · {countWords(value).toLocaleString('en-US')} words
        </span>
      </div>
    </div>
  );
}
