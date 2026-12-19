import { normalizeDeg } from './direction';

/**
 * The mini-map sock is drawn pointing north (up) at 0°.
 * Meteorological dirDeg is where the wind comes FROM, so the sock must
 * stream downwind: rotate by fromDeg + 180.
 */
export function windsockDownwindDeg(fromDeg: number | null | undefined): number {
  if (fromDeg == null || !Number.isFinite(fromDeg)) return 0;
  return normalizeDeg(fromDeg + 180);
}

/** Screen bearing of the sock tip after rotation, degrees clockwise from north. */
export function windsockStreamDeg(fromDeg: number | null | undefined): number {
  return windsockDownwindDeg(fromDeg);
}

export function windsockSvg(): string {
  return `<svg viewBox="0 0 54 54" width="54" height="54" aria-hidden="true">
    <circle cx="27" cy="42" r="3.5" fill="#0F172A"/>
    <path d="M27 42 L27 12" stroke="#0F172A" stroke-width="2"/>
    <path d="M27 12 L21 30 L33 30 Z" fill="#DC2626" stroke="#7F1D1D" stroke-width="1"/>
    <path d="M23.2 18 L30.8 18" stroke="#fff" stroke-width="2"/>
    <path d="M24.2 24 L29.8 24" stroke="#fff" stroke-width="2"/>
  </svg>`;
}

export function windsockMarkerHtml(fromDeg: number | null | undefined): string {
  const stream = windsockDownwindDeg(fromDeg);
  return `<div class="pix-windsock" style="transform:rotate(${stream}deg)" data-stream-deg="${stream}" aria-hidden="true">${windsockSvg()}</div>`;
}
