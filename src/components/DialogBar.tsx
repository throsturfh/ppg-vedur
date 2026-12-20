import type { ReactNode } from 'react';

export function CloseButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <button type="button" className={`dialog-close${className ? ` ${className}` : ''}`} aria-label="Loka" onClick={onClick}>
      <span aria-hidden="true">×</span>
      Loka
    </button>
  );
}

export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="dialog-back" onClick={onClick}>
      Til baka
    </button>
  );
}

export function DialogBar({
  title,
  titleId,
  onClose,
  onBack,
  extra,
}: {
  title?: ReactNode;
  titleId?: string;
  onClose: () => void;
  onBack?: () => void;
  extra?: ReactNode;
}) {
  return (
    <header className="sheet-head dialog-bar">
      <div className="dialog-bar-lead">
        {onBack && <BackButton onClick={onBack} />}
        {title != null && title !== false && (
          typeof title === 'string' || typeof title === 'number'
            ? <h2 id={titleId}>{title}</h2>
            : title
        )}
      </div>
      {extra ? <div className="dialog-bar-extra">{extra}</div> : null}
      <CloseButton onClick={onClose} />
    </header>
  );
}
