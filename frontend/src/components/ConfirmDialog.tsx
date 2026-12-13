import { useState } from 'react';
import { Modal } from './Modal';
import { Icon } from './Icon';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Styled replacement for window.confirm for destructive actions. */
export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 xs:flex-row xs:justify-end">
          <button className="btn-ghost" onClick={onClose} disabled={busy}>
            Keep it
          </button>
          <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={confirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="flex gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
          <Icon name="alert" />
        </span>
        <p className="pt-2 text-sm text-ink/70">{message}</p>
      </div>
    </Modal>
  );
}
