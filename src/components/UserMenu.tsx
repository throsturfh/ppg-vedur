import { useEffect, useRef } from 'react';
import { useOverlayDismiss } from '../lib/useOverlay';
import { useI18n } from '../lib/i18n';
import { DialogBar } from './DialogBar';

export type UserMenuTab = 'adgangur' | 'flugbok' | 'vinalisti' | 'skilabod' | 'askoranir';

export function UserMenu({
  displayName,
  username,
  unread,
  onOpen,
  onSignOut,
  onClose,
}: {
  displayName: string;
  username: string;
  unread: number;
  onOpen: (tab: UserMenuTab) => void;
  onSignOut: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  useOverlayDismiss(true, onClose, 'user-menu');

  useEffect(() => {
    const onDoc = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [onClose]);

  const initials = (displayName || username || 'N').slice(0, 2).toUpperCase();

  return (
    <div className="user-menu" ref={root} role="menu" aria-label={t('user')}>
      <DialogBar title={t('user')} onClose={onClose} />
      <div className="user-menu-head">
        <span className="user-menu-avatar" aria-hidden="true">{initials}</span>
        <span>
          <strong>{displayName || username || t('user')}</strong>
          {username && <span className="quiet-inline">@{username}</span>}
        </span>
      </div>
      <button type="button" role="menuitem" onClick={() => onOpen('flugbok')}>{t('logbook')}</button>
      <button type="button" role="menuitem" onClick={() => onOpen('vinalisti')}>{t('friends')}</button>
      <button type="button" role="menuitem" onClick={() => onOpen('skilabod')}>
        {t('messages')}
        {unread > 0 && <span className="flug-badge num">{unread}</span>}
      </button>
      <button type="button" role="menuitem" onClick={() => onOpen('askoranir')}>{t('challenges')}</button>
      <button type="button" role="menuitem" onClick={() => onOpen('adgangur')}>{t('account')}</button>
      <button type="button" role="menuitem" onClick={onSignOut}>{t('signOut')}</button>
    </div>
  );
}
