import { normalizeDeg } from './direction';

/**
 * The mini-map sock is drawn pointing east (right) at 0° CSS rotation,
 * matching sock2.svg. Meteorological dirDeg is where the wind comes FROM,
 * so the sock must stream downwind: rotate by (fromDeg + 180) - 90.
 */
export function windsockDownwindDeg(fromDeg: number | null | undefined): number {
  if (fromDeg == null || !Number.isFinite(fromDeg)) return 0;
  return normalizeDeg(fromDeg + 180);
}

/** Screen bearing of the sock tip after rotation, degrees clockwise from north. */
export function windsockStreamDeg(fromDeg: number | null | undefined): number {
  return windsockDownwindDeg(fromDeg);
}

/** CSS rotation for a sock drawn pointing east. */
export function windsockCssRotateDeg(fromDeg: number | null | undefined): number {
  return normalizeDeg(windsockDownwindDeg(fromDeg) - 90);
}

export function windsockSvg(): string {
  return `<svg viewBox="0 0 88 88" width="88" height="88" aria-hidden="true">
    <g transform="translate(44 44) scale(0.23) translate(-36 -70)">
      <defs>
        <linearGradient id="sock-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000" stop-opacity="0.18"/>
          <stop offset="0.45" stop-color="#fff" stop-opacity="0.12"/>
          <stop offset="1" stop-color="#000" stop-opacity="0.22"/>
        </linearGradient>
        <clipPath id="sock-cone">
          <path d="M66 40 L314 52 L314 88 L66 100 Z"/>
        </clipPath>
      </defs>
      <line x1="40" y1="70" x2="66" y2="70" stroke="#1F2937" stroke-width="5" stroke-linecap="round"/>
      <circle cx="36" cy="70" r="8" fill="#111827" stroke="#ffffff" stroke-width="2.5"/>
      <g clip-path="url(#sock-cone)">
        <rect x="66" y="30" width="50" height="80" fill="#D42027"/>
        <rect x="116" y="30" width="50" height="80" fill="#F8FAFC"/>
        <rect x="166" y="30" width="50" height="80" fill="#D42027"/>
        <rect x="216" y="30" width="50" height="80" fill="#F8FAFC"/>
        <rect x="266" y="30" width="52" height="80" fill="#D42027"/>
        <path d="M66 40 L314 52 L314 88 L66 100 Z" fill="url(#sock-shade)"/>
      </g>
      <path d="M66 40 L314 52 L314 88 L66 100 Z" fill="none" stroke="#7F1D1D" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="66" cy="70" rx="6" ry="30" fill="#B91C1C" stroke="#7F1D1D" stroke-width="2"/>
      <ellipse cx="66" cy="70" rx="3" ry="25" fill="#7F1D1D"/>
    </g>
  </svg>`;
}

export function windsockMarkerHtml(fromDeg: number | null | undefined): string {
  const stream = windsockDownwindDeg(fromDeg);
  const rotate = windsockCssRotateDeg(fromDeg);
  return `<div class="pix-windsock" style="transform:rotate(${rotate}deg)" data-stream-deg="${stream}" data-rotate-deg="${rotate}" aria-hidden="true">${windsockSvg()}</div>`;
}
