import { createPortal } from 'react-dom';
import { useOverlayDismiss } from '../lib/useOverlay';
import { DialogBar } from './DialogBar';

export function WebcamLightbox({
  src,
  title,
  onClose,
}: {
  src: string;
  title: string;
  onClose: () => void;
}) {
  useOverlayDismiss(true, onClose, 'webcam-lightbox');

  const sheet = (
    <div className="modal webcam-lightbox" role="presentation" onClick={onClose}>
      <div className="lightbox-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <DialogBar title={title} onClose={onClose} />
        <img src={src} alt={title} />
        <p className="quiet-inline">
          <a href={src} target="_blank" rel="noreferrer">Opna mynd í nýjum flipa</a>
        </p>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return sheet;
  return createPortal(sheet, document.body);
}
