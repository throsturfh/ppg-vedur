import { compassIs } from './direction';
import { formatMs } from './format';
import { formatStationAge, isStationStale } from './stationAge';
import type { StationObservation } from '../types';

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}

export function stationMarkerHtml(station: StationObservation, stale: boolean): string {
  const arrow = station.dirDeg == null
    ? ''
    : `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" style="transform:rotate(${station.dirDeg}deg)"><path d="M8 14.6 4.7 7.6h2.2V1.4h2.2v6.2h2.2L8 14.6Z" fill="currentColor"/></svg>`;
  const speed = station.windMs == null ? '—' : String(Math.round(station.windMs));
  return `<span class="wx${stale ? ' stale' : ''}">${arrow}<span>${esc(speed)}</span></span>`;
}

export function stationPopup(station: StationObservation, now = Date.now()): string {
  const gust = station.gustMs == null ? '' : ` · hviða ${formatMs(station.gustMs)}`;
  const dir = station.dirDeg == null ? '' : ` · ${compassIs(station.dirDeg)} ${Math.round(station.dirDeg)}°`;
  const temp = station.tempC == null ? '' : `<div class="num">${formatMs(station.tempC)} °C</div>`;
  const age = formatStationAge(station.time, now);
  const stale = isStationStale(station.time, now);
  const badge = stale ? '<div class="stale-badge">Úrelt mæling</div>' : '';
  const meta = [age, station.source].filter(Boolean).join(' · ');
  return `<div class="popup"><strong>${esc(station.name)}</strong><div class="num">${formatMs(station.windMs)} m/s${gust}${dir}</div>${temp}${badge}<div>${esc(meta)}</div></div>`;
}
