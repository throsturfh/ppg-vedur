import { useEffect, type ReactNode } from 'react';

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
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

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
        <div className="to-detail-toolbar">
          <button type="button" className="sheet-close" aria-label="Loka" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
