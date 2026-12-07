import { useRef } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Modal } from './Modal.jsx';
import { Button } from './Button.jsx';

/** Confirmation before destructive actions. Focus starts on Cancel. */
export function ConfirmDialog({ open, onCancel, onConfirm, title, message, confirmLabel = 'Delete', tone = 'danger', children }) {
  const cancelRef = useRef(null);
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      initialFocusRef={cancelRef}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        {tone === 'danger' && (
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-issue-bg text-issue-ink">
            <TriangleAlert className="size-[18px]" aria-hidden="true" />
          </span>
        )}
        <div className="text-sm leading-relaxed text-ink-2">
          {message}
          {children}
        </div>
      </div>
    </Modal>
  );
}
