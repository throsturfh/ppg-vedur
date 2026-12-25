import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { filterPhotos, photoHonestyLabel } from '../lib/pixPhotos';
import { useOverlayDismiss } from '../lib/useOverlay';
import { useI18n } from '../lib/i18n';
import { isPhotoStale } from '../lib/pixPhotos';
import { DialogBar } from './DialogBar';
import { ModalBackdrop } from './ModalBackdrop';
import type { PixPhoto } from '../types';

export function PhotoCarousel({
  photos,
  title,
  startIndex = 0,
  embedded = false,
  onClose,
}: {
  photos: PixPhoto[];
  title: string;
  startIndex?: number;
  embedded?: boolean;
  onClose?: () => void;
}) {
  const { t, lang } = useI18n();
  const [camera, setCamera] = useState<'all' | 1 | 2>('all');
  const visible = useMemo(() => filterPhotos(photos, camera), [photos, camera]);
  const [index, setIndex] = useState(Math.min(startIndex, Math.max(0, visible.length - 1)));
  const touchX = useRef<number | null>(null);
  const photo = visible[index] ?? visible[0] ?? null;
  const hasCam2 = photos.some((item) => item.cameraId === 2);

  useEffect(() => {
    setIndex(0);
  }, [camera, photos]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setIndex((value) => (visible.length ? (value - 1 + visible.length) % visible.length : 0));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setIndex((value) => (visible.length ? (value + 1) % visible.length : 0));
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible.length]);

  useOverlayDismiss(Boolean(onClose) && !embedded, () => onClose?.(), 'photo-carousel');

  function step(delta: number) {
    if (!visible.length) return;
    setIndex((value) => (value + delta + visible.length) % visible.length);
  }

  const body = (
    <div className={`pix-carousel${embedded ? ' embedded' : ''}`}>
      <div className="pix-carousel-filters" role="tablist" aria-label={t('webcams')}>
        <button type="button" role="tab" aria-selected={camera === 'all'} onClick={() => setCamera('all')}>{t('seeAll')}</button>
        <button type="button" role="tab" aria-selected={camera === 1} onClick={() => setCamera(1)}>{t('webcam')} 1</button>
        {hasCam2 && (
          <button type="button" role="tab" aria-selected={camera === 2} onClick={() => setCamera(2)}>{t('webcam')} 2</button>
        )}
      </div>
      <div
        className="pix-carousel-stage"
        onTouchStart={(event) => { touchX.current = event.changedTouches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          const end = event.changedTouches[0]?.clientX;
          touchX.current = null;
          if (start == null || end == null) return;
          if (end - start > 40) step(-1);
          if (start - end > 40) step(1);
        }}
      >
        <button type="button" className="pix-carousel-nav" aria-label={t('back')} onClick={() => step(-1)}>‹</button>
        {photo ? (
          <figure>
            <img src={photo.photoUrl} alt={`${title} · ${t('webcam')} ${photo.cameraId}`} />
            <figcaption className={`pix-carousel-stamp num${photo.timestampUtc && isPhotoStale(photo.timestampUtc) ? ' stale' : ''}`}>
              {t('webcam')} {photo.cameraId}
              {photo.timestampUtc ? ` · ${photoHonestyLabel(photo.timestampUtc, Date.now(), lang)}` : ''}
              {visible.length ? ` · ${index + 1}/${visible.length}` : ''}
            </figcaption>
          </figure>
        ) : (
          <p className="quiet">{t('webcamMissing')}</p>
        )}
        <button type="button" className="pix-carousel-nav" aria-label={t('more')} onClick={() => step(1)}>›</button>
      </div>
      {!embedded && (
        <p className="popup-attr quiet-attr">
          <a href="https://pixweather.io" target="_blank" rel="noreferrer">PIXWeather</a>
        </p>
      )}
    </div>
  );

  if (embedded) return body;

  const sheet = (
    <ModalBackdrop className="modal webcam-lightbox pix-carousel-modal" onClose={() => onClose?.()}>
      <div className="lightbox-sheet pix-carousel-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        {onClose && <DialogBar title={title} onClose={onClose} />}
        {body}
      </div>
    </ModalBackdrop>
  );

  if (typeof document === 'undefined') return sheet;
  return createPortal(sheet, document.body);
}
