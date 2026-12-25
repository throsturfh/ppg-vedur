import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { useOverlayDismiss } from '../lib/useOverlay';
import { DialogBar } from './DialogBar';
import { ModalBackdrop } from './ModalBackdrop';

export function WebcamLightbox({
  src,
  title,
  streamUrl,
  pageUrl,
  onClose,
}: {
  src?: string;
  title: string;
  streamUrl?: string;
  pageUrl?: string;
  onClose: () => void;
}) {
  useOverlayDismiss(true, onClose, 'webcam-lightbox');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streamFailed, setStreamFailed] = useState(false);
  const [streamReady, setStreamReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!streamUrl || !video) return;
    setStreamFailed(false);
    setStreamReady(false);
    let hls: { destroy: () => void } | null = null;
    let cancelled = false;

    const playNative = () => {
      video.src = streamUrl;
      void video.play().catch(() => setStreamFailed(true));
    };

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      playNative();
      return () => {
        video.removeAttribute('src');
        video.load();
      };
    }

    void import('hls.js').then(({ default: Hls }) => {
      if (cancelled) return;
      if (!Hls.isSupported()) {
        setStreamFailed(true);
        return;
      }
      const player = new Hls();
      hls = player;
      player.loadSource(streamUrl);
      player.attachMedia(video);
      player.on(Hls.Events.MANIFEST_PARSED, () => setStreamReady(true));
      player.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) setStreamFailed(true);
      });
      void video.play().catch(() => undefined);
    }).catch(() => setStreamFailed(true));

    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [streamUrl]);

  const sheet = (
    <ModalBackdrop className="modal webcam-lightbox" onClose={onClose}>
      <div className="lightbox-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <DialogBar title={title} onClose={onClose} />
        {src && <img src={src} alt={title} />}
        {streamUrl && !streamFailed && (
          <>
            {!streamReady && <p className="quiet">Sæki streymi…</p>}
            <video
              ref={videoRef}
              className="webcam-stream"
              controls
              autoPlay
              playsInline
              muted
              onLoadedData={() => setStreamReady(true)}
              onError={() => setStreamFailed(true)}
            />
          </>
        )}
        {streamUrl && streamFailed && (
          <p className="quiet">Streymið spilast ekki hér. Opnaðu upprunalegu síðuna eða streymistengilinn.</p>
        )}
        <p className="quiet-inline">
          {src && <a href={src} target="_blank" rel="noreferrer">Opna mynd í nýjum flipa</a>}
          {streamUrl && (
            <>
              {src ? ' · ' : ''}
              <a href={streamUrl} target="_blank" rel="noreferrer">Opna streymi</a>
            </>
          )}
          {pageUrl && (
            <>
              {' · '}
              <a href={pageUrl} target="_blank" rel="noreferrer">Opna upprunalega síðu</a>
            </>
          )}
        </p>
      </div>
    </ModalBackdrop>
  );

  if (typeof document === 'undefined') return sheet;
  return createPortal(sheet, document.body);
}
