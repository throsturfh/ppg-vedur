import type { ReactNode } from 'react';
import { useOverlayDismiss } from '../lib/useOverlay';
import { DialogBar } from './DialogBar';
import { ModalBackdrop } from './ModalBackdrop';

export function StationDetailModal({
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
  useOverlayDismiss(open, onClose, 'station-detail');

  if (!open) return null;

  return (
    <ModalBackdrop className="modal station-detail-modal" onClose={onClose}>
      <div
        className="sheet to-detail-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <DialogBar title={title} onClose={onClose} />
        {children}
      </div>
    </ModalBackdrop>
  );
}
