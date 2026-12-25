import type { ReactNode } from 'react';
import { useI18n } from '../lib/i18n';

export function CloseButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <button type="button" className={`dialog-close${className ? ` ${className}` : ''}`} aria-label={t('close')} onClick={onClick}>
      <span aria-hidden="true">×</span>
      {t('close')}
    </button>
  );
}

export function BackButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button type="button" className="dialog-back" onClick={onClick}>
      {t('back')}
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
