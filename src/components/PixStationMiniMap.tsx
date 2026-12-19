import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { formatMs } from '../lib/format';
import type { Theme } from '../lib/theme';

export function PixStationMiniMap({
  lat,
  lon,
  dirDeg,
  windMs,
  theme,
}: {
  lat: number;
  lon: number;
  dirDeg: number | null;
  windMs: number | null;
  theme: Theme;
}) {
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
    const downwind = dirDeg == null ? 0 : (dirDeg + 180) % 360;
    const sock = L.divIcon({
      className: 'pix-windsock-icon',
      iconSize: [54, 54],
      iconAnchor: [27, 27],
      html: `<div class="pix-windsock" style="transform:rotate(${downwind}deg)" aria-hidden="true">
        <svg viewBox="0 0 54 54" width="54" height="54">
          <circle cx="27" cy="42" r="3.5" fill="#0F172A"/>
          <path d="M27 42 L27 10" stroke="#0F172A" stroke-width="2"/>
          <path d="M27 12 L46 18 L27 24 Z" fill="#DC2626" stroke="#7F1D1D" stroke-width="1"/>
          <path d="M33 14.2 L33 21.8" stroke="#fff" stroke-width="2"/>
          <path d="M39 16.1 L39 20.1" stroke="#fff" stroke-width="2"/>
        </svg>
      </div>`,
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
      </p>
    </div>
  );
}
