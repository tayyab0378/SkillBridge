import { AlertTriangle } from 'lucide-react';
import Modal from '@/components/Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-error/10">
          <AlertTriangle className="h-5 w-5 text-error" />
        </span>
        <p className="text-sm leading-relaxed text-charcoal-soft">{message}</p>
      </div>
      <div className="mt-6 flex gap-3">
        <button className="btn-danger flex-1" onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button className="btn-secondary flex-1" onClick={onCancel}>
          Keep it
        </button>
      </div>
    </Modal>
  );
}
