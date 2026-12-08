import { useRef, useState } from 'react';
import { Button } from '../common/Button.jsx';

export function ProgressBar({ value, label }) {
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

/** Drag-and-drop area with a Browse button for a single file. */
export function Dropzone({ onFile, error, accept, icon: Icon, title, dropTitle, hint, inputLabel }) {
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
      className={`flex min-h-72 flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 sm:min-h-80 ${
        dragging ? 'border-navy-600 bg-navy-50' : error ? 'border-issue-line bg-issue-bg/40' : 'border-line-strong bg-canvas/50 hover:border-navy-200 hover:bg-navy-50/50'
      }`}
    >
      <span className="mb-4 flex size-12 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <p className="text-[15px] font-semibold text-ink">{dragging ? dropTitle : title}</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">{hint}</p>
      <Button variant="secondary" className="mt-5" onClick={() => inputRef.current?.click()}>
        Browse files
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        aria-label={inputLabel}
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
