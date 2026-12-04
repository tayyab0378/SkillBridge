import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export default function Modal({ open, onClose, title, children }: ModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-forest-deep/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-6 shadow-cardHover sm:m-6 sm:rounded-2xl">
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 className="min-w-0 text-lg font-semibold text-charcoal">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-charcoal-soft transition-colors hover:bg-sage-light hover:text-charcoal"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
