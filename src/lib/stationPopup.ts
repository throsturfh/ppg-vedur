import { compassIs } from './direction';
import { formatMs } from './format';
import { lclCloudBaseM } from './pixweather';
import { photoHonestyLabel } from './pixPhotos';
import { formatStationAge, isStationStale } from './stationAge';
import { webcamForStation, webcamImageUrl } from './webcams';
import type { PixCamera, StationObservation } from '../types';

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}

const CAMERA_SVG = '<svg class="cam-glyph" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M2.2 5.2h2.1l.8-1.4h5.8l.8 1.4h2.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2H2.2c-.7 0-1.2-.5-1.2-1.2V6.4c0-.7.5-1.2 1.2-1.2Z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="9.2" r="2.15" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';

export interface StationPopupView {
  viewingNow?: boolean;
  forecastWindMs?: number | null;
  forecastDirDeg?: number | null;
  selectedWhen?: string;
}

/** Default SVG arrow points south; CSS `rotate(fromDeg)` aims it downwind. */
export function stationArrowTravel(fromDeg: number): { dx: number; dy: number } {
  const rad = (fromDeg * Math.PI) / 180;
  return { dx: -Math.sin(rad), dy: Math.cos(rad) };
}

export function stationHasCamera(station: StationObservation): boolean {
  if (station.kind === 'pixweather' || station.id.startsWith('pix-')) {
    return (station.cameras?.length ?? 0) > 0 || (station.numCameras ?? 0) > 0;
  }
  return webcamForStation(station.id) != null;
}

export function stationMarkerHtml(station: StationObservation, stale: boolean, webcam = false, forecast = false): string {
  const arrow = station.dirDeg == null
    ? ''
    : `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" style="transform:rotate(${station.dirDeg}deg)"><path d="M8 14.6 4.7 7.6h2.2V1.4h2.2v6.2h2.2L8 14.6Z" fill="currentColor"/></svg>`;
  const speed = station.windMs == null ? '—' : String(Math.round(station.windMs));
  const cam = webcam ? CAMERA_SVG : '';
  return `<span class="wx${stale ? ' stale' : ''}${webcam ? ' cam' : ''}${forecast ? ' forecast' : ''}">${cam}${arrow}<span>${esc(speed)}</span></span>`;
}

export function webcamDotHtml(stale: boolean): string {
  return `<span class="wx-cam${stale ? ' stale' : ''}">${CAMERA_SVG}</span>`;
}

function starButton(stationId: string, favorite: boolean): string {
  const label = favorite ? 'Taka stjörnu af' : 'Stjörnumerkja';
  return `<button type="button" class="popup-star" data-fav-station="${esc(stationId)}" aria-pressed="${favorite ? 'true' : 'false'}" aria-label="${label}">${favorite ? '★' : '☆'}</button>`;
}

function popupCloseButton(): string {
  return '<button type="button" class="dialog-close popup-close" data-popup-close="1"><span aria-hidden="true">×</span> Loka</button>';
}

function popupHead(name: string, stationId: string, favorite: boolean): string {
  return `<div class="popup-head"><strong>${esc(name)}</strong><span class="popup-head-actions">${starButton(stationId, favorite)}${popupCloseButton()}</span></div>`;
}

function webcamBlock(src: string, title: string, stamp = ''): string {
  const time = stamp ? `<div class="webcam-stamp num">${esc(stamp)}</div>` : '';
  return `<button type="button" class="webcam-open" data-webcam="${esc(src)}" data-title="${esc(title)}"><span class="webcam-frame"><img class="webcam-shot" src="${esc(src)}" alt="Vefmyndavél ${esc(title)}" /></span></button>${time}<div class="webcam-fallback" hidden>Myndavél næst ekki.</div>`;
}

function pixCameraSwitcher(station: StationObservation, cameras: PixCamera[], now: number): string {
  if (!cameras.length) return '';
  const sorted = cameras.slice().sort((a, b) => a.id - b.id);
  const first = sorted[0];
  const switcher = sorted.length > 1
    ? `<div class="cam-switch" role="tablist" aria-label="Myndavélar">${sorted.map((camera, index) => (
      `<button type="button" class="cam-switch-btn" role="tab" data-cam-id="${camera.id}" data-photo="${esc(camera.photoUrl)}" data-stamp="${esc(`Mæling · ${photoHonestyLabel(camera.timestampUtc, now)}`)}" aria-selected="${index === 0 ? 'true' : 'false'}">Myndavél ${camera.id}</button>`
    )).join('<span class="cam-switch-sep">|</span>')}</div>`
    : '';
  return `${switcher}${webcamBlock(first.photoUrl, `${station.name} · Myndavél ${first.id}`, `Mæling · ${photoHonestyLabel(first.timestampUtc, now)}`)}`;
}

function forecastLead(view: StationPopupView): string {
  if (view.viewingNow !== false) return '';
  const when = view.selectedWhen ? ` ${esc(view.selectedWhen)}` : '';
  if (view.forecastWindMs == null) {
    return `<div class="forecast-lead">Vindspá${when} vantar.</div>`;
  }
  const dir = view.forecastDirDeg == null ? '' : ` · ${compassIs(view.forecastDirDeg)} ${Math.round(view.forecastDirDeg)}°`;
  return `<div class="forecast-lead num">Spá${when}: ${formatMs(view.forecastWindMs)} m/s${dir}</div>`;
}

function measurementLead(): string {
  return '<div class="measure-lead">Mæling, ekki spá</div>';
}

function pixPopup(station: StationObservation, now: number, favorite: boolean, view: StationPopupView): string {
  const gust = station.gustMs == null ? '—' : `${formatMs(station.gustMs)} m/s`;
  const lull = station.lullMs == null ? '—' : `${formatMs(station.lullMs)} m/s`;
  const dir = station.dirDeg == null ? '—' : `${compassIs(station.dirDeg)} ${Math.round(station.dirDeg)}°`;
  const temp = station.tempC == null ? '—' : `${formatMs(station.tempC)} °C`;
  const humidity = station.humidityPct == null ? '—' : `${Math.round(station.humidityPct)}%`;
  const dew = station.dewpointC == null ? '—' : `${formatMs(station.dewpointC)} °C`;
  const lcl = lclCloudBaseM(station.tempC, station.dewpointC);
  const pressure = station.pressureHpa == null ? '—' : `${formatMs(station.pressureHpa)} hPa`;
  const age = formatStationAge(station.time, now);
  const stale = isStationStale(station.time, now);
  const badge = stale ? '<div class="stale-badge">Úrelt mæling</div>' : '';
  const cameras = station.cameras ?? [];
  const observing = view.viewingNow === false;
  return `<div class="popup popup-pix" data-station-id="${esc(station.id)}">
    ${popupHead(station.name, station.id, favorite)}
    ${forecastLead(view)}
    ${observing ? measurementLead() : ''}
    <div class="num">${formatMs(station.windMs)} m/s · hviða ${gust} · lægsti ${lull}</div>
    <div class="num">átt ${dir}</div>
    <div class="num">${temp} · raki ${humidity} · daggarmark ${dew}</div>
    <div class="num">skýjahæð ${lcl == null ? '—' : `${lcl} m`} · ${pressure}</div>
    ${badge}
    <div>${esc(age)}</div>
    ${pixCameraSwitcher(station, cameras, now)}
    <div class="popup-attr"><a href="https://pixweather.io" target="_blank" rel="noreferrer">PIXWeather</a></div>
  </div>`;
}

export function stationPopup(
  station: StationObservation,
  now = Date.now(),
  favorite = false,
  view: StationPopupView = {},
): string {
  if (station.kind === 'pixweather' || station.id.startsWith('pix-') || station.source === 'PIXWeather') {
    return pixPopup(station, now, favorite, view);
  }
  const gust = station.gustMs == null ? '' : ` · hviða ${formatMs(station.gustMs)}`;
  const dir = station.dirDeg == null ? '' : ` · ${compassIs(station.dirDeg)} ${Math.round(station.dirDeg)}°`;
  const temp = station.tempC == null ? '' : `<div class="num">${formatMs(station.tempC)} °C</div>`;
  const age = formatStationAge(station.time, now);
  const stale = isStationStale(station.time, now);
  const badge = stale ? '<div class="stale-badge">Úrelt mæling</div>' : '';
  const meta = [age, station.source].filter(Boolean).join(' · ');
  const webcam = webcamForStation(station.id);
  const shot = webcam
    ? webcamBlock(webcamImageUrl(webcam.url, now), station.name, 'Mæling · vefmyndavél')
    : '';
  const observing = view.viewingNow === false;
  return `<div class="popup" data-station-id="${esc(station.id)}">${popupHead(station.name, station.id, favorite)}${forecastLead(view)}${observing ? measurementLead() : ''}<div class="num">${formatMs(station.windMs)} m/s${gust}${dir}</div>${temp}${badge}<div>${esc(meta)}</div>${shot}</div>`;
}
