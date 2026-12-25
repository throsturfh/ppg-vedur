import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { formatMs } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type { Theme } from '../lib/theme';
import { windsockMarkerHtml } from '../lib/windsock';

export function PixStationMiniMap({
  lat,
  lon,
  dirDeg,
  windMs,
  theme,
  measured = false,
}: {
  lat: number;
  lon: number;
  dirDeg: number | null;
  windMs: number | null;
  theme: Theme;
  measured?: boolean;
}) {
  const { t } = useI18n();
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const map = L.map(el, { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false });
    map.setView([lat, lon], 11);
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      subdomains: 'abc',
      maxZoom: 17,
    }).addTo(map);
    const sock = L.divIcon({
      className: 'pix-windsock-icon',
      iconSize: [88, 88],
      iconAnchor: [44, 44],
      html: windsockMarkerHtml(dirDeg),
    });
    L.marker([lat, lon], { icon: sock, keyboard: false, interactive: false }).addTo(map);
    mapRef.current = map;
    const frame = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    return () => {
      cancelAnimationFrame(frame);
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lon, dirDeg]);

  return (
    <div className={`pix-mini-map${theme === 'nott' ? ' night' : ''}`}>
      <div ref={host} className="pix-mini-map-host" />
      <p className="pix-mini-map-wind num">
        {dirDeg == null ? '—' : `${Math.round(dirDeg)}°`}
        {' / '}
        {formatMs(windMs)} m/s
        {measured ? ` · ${t('measurement').toLowerCase()}` : ''}
      </p>
    </div>
  );
}
