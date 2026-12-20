import type { ReactNode } from 'react';
import { useOverlayDismiss } from '../lib/useOverlay';
import { DialogBar } from './DialogBar';

export function ToDetailModal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useOverlayDismiss(open, onClose, 'to-detail');

  if (!open) return null;

  return (
    <div className="modal to-detail-modal" role="presentation" onClick={onClose}>
      <div
        className="sheet to-detail-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <DialogBar onClose={onClose} />
        {children}
      </div>
    </div>
  );
}
