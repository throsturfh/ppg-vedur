import { compassIs } from './direction';
import { formatMs } from './format';
import { formatStationAge, isStationStale } from './stationAge';
import { webcamForStation, webcamImageUrl } from './webcams';
import type { StationObservation } from '../types';

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}

const CAMERA_SVG = '<svg class="cam-glyph" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M2.2 5.2h2.1l.8-1.4h5.8l.8 1.4h2.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2H2.2c-.7 0-1.2-.5-1.2-1.2V6.4c0-.7.5-1.2 1.2-1.2Z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="9.2" r="2.15" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';

/** Default SVG arrow points south; CSS `rotate(fromDeg)` aims it downwind. */
export function stationArrowTravel(fromDeg: number): { dx: number; dy: number } {
  const rad = (fromDeg * Math.PI) / 180;
  return { dx: -Math.sin(rad), dy: Math.cos(rad) };
}

export function stationMarkerHtml(station: StationObservation, stale: boolean, webcam = false): string {
  const arrow = station.dirDeg == null
    ? ''
    : `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" style="transform:rotate(${station.dirDeg}deg)"><path d="M8 14.6 4.7 7.6h2.2V1.4h2.2v6.2h2.2L8 14.6Z" fill="currentColor"/></svg>`;
  const speed = station.windMs == null ? '—' : String(Math.round(station.windMs));
  const cam = webcam ? CAMERA_SVG : '';
  return `<span class="wx${stale ? ' stale' : ''}${webcam ? ' cam' : ''}">${cam}${arrow}<span>${esc(speed)}</span></span>`;
}

export function webcamDotHtml(stale: boolean): string {
  return `<span class="wx-cam${stale ? ' stale' : ''}">${CAMERA_SVG}</span>`;
}

export function stationPopup(station: StationObservation, now = Date.now()): string {
  const gust = station.gustMs == null ? '' : ` · hviða ${formatMs(station.gustMs)}`;
  const dir = station.dirDeg == null ? '' : ` · ${compassIs(station.dirDeg)} ${Math.round(station.dirDeg)}°`;
  const temp = station.tempC == null ? '' : `<div class="num">${formatMs(station.tempC)} °C</div>`;
  const age = formatStationAge(station.time, now);
  const stale = isStationStale(station.time, now);
  const badge = stale ? '<div class="stale-badge">Úrelt mæling</div>' : '';
  const meta = [age, station.source].filter(Boolean).join(' · ');
  const webcam = webcamForStation(station.id);
  const shot = webcam
    ? `<button type="button" class="webcam-open" data-webcam="${esc(webcamImageUrl(webcam.url, now))}" data-title="${esc(station.name)}"><img class="webcam-shot" src="${esc(webcamImageUrl(webcam.url, now))}" alt="Vefmyndavél ${esc(webcam.camera)}" /></button><div class="webcam-fallback" hidden>Myndavél næst ekki.</div>`
    : '';
  return `<div class="popup"><strong>${esc(station.name)}</strong><div class="num">${formatMs(station.windMs)} m/s${gust}${dir}</div>${temp}${badge}<div>${esc(meta)}</div>${shot}</div>`;
}
