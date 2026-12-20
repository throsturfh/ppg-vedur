import { useEffect, useRef } from 'react';
import { pushOverlay, releaseOverlay } from './overlayHistory';

export function useOverlayHistory(open: boolean, onClose: () => void, id: string): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const token = pushOverlay(id, () => closeRef.current());
    return () => releaseOverlay(token);
  }, [open, id]);
}

export function useOverlayDismiss(open: boolean, onClose: () => void, id: string): void {
  useOverlayHistory(open, onClose, id);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
}
