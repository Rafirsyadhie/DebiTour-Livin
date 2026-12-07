import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CircleCheck, CircleX, Info, X } from 'lucide-react';

const ToastContext = createContext(() => {});

const TONES = {
  success: { icon: CircleCheck, className: 'text-pass' },
  error: { icon: CircleX, className: 'text-issue' },
  info: { icon: Info, className: 'text-navy-200' },
};

/** Lightweight toast queue. Messages auto-dismiss after 4 s and are announced politely. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (message, tone = 'success') => {
      counter.current += 1;
      const id = counter.current;
      setToasts((t) => [...t.slice(-2), { id, message, tone }]);
      setTimeout(() => dismiss(id), 4000);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
      >
        {toasts.map((t) => {
          const tone = TONES[t.tone] || TONES.info;
          const Icon = tone.icon;
          return (
            <div
              key={t.id}
              role="status"
              className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-start gap-3 rounded-lg bg-navy-950 px-4 py-3 text-sm text-white shadow-[0_12px_32px_-8px_rgb(0_31_62/0.45)]"
            >
              <Icon className={`mt-0.5 size-4 shrink-0 ${tone.className}`} aria-hidden="true" />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="on-dark -my-1.5 -mr-1.5 flex size-8 shrink-0 items-center justify-center rounded-md text-white/70 hover:text-white pointer-coarse:size-11"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
