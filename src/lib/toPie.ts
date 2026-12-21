import { directionMatch } from './direction';
import type { Sector } from '../types';

export function polar(cx: number, cy: number, radius: number, bearing: number): [number, number] {
  const rad = (bearing * Math.PI) / 180;
  return [cx + radius * Math.sin(rad), cy - radius * Math.cos(rad)];
}

export function wedgePath(cx: number, cy: number, radius: number, sector: Sector): string {
  const span = sector.end - sector.start >= 359.9 ? 360 : Math.max(0, sector.end - sector.start);
  if (span >= 359.9) {
    return `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx} ${cy + radius} A ${radius} ${radius} 0 1 1 ${cx} ${cy - radius} Z`;
  }
  const start = polar(cx, cy, radius, sector.start);
  const end = polar(cx, cy, radius, sector.start + span);
  const large = span > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start[0].toFixed(2)} ${start[1].toFixed(2)} A ${radius} ${radius} 0 ${large} 1 ${end[0].toFixed(2)} ${end[1].toFixed(2)} Z`;
}

/** Compass needle that widens from the centre toward the rim, pointing where the wind comes from. */
export function wideningNeedlePath(cx: number, cy: number, radius: number, fromDeg: number): string {
  const tip = polar(cx, cy, radius, fromDeg);
  const left = polar(cx, cy, radius * 0.18, fromDeg - 90);
  const right = polar(cx, cy, radius * 0.18, fromDeg + 90);
  const midLeft = polar(cx, cy, radius * 0.55, fromDeg - 18);
  const midRight = polar(cx, cy, radius * 0.55, fromDeg + 18);
  return [
    `M ${cx} ${cy}`,
    `L ${left[0].toFixed(2)} ${left[1].toFixed(2)}`,
    `L ${midLeft[0].toFixed(2)} ${midLeft[1].toFixed(2)}`,
    `L ${tip[0].toFixed(2)} ${tip[1].toFixed(2)}`,
    `L ${midRight[0].toFixed(2)} ${midRight[1].toFixed(2)}`,
    `L ${right[0].toFixed(2)} ${right[1].toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function needleTone(dir: number | null, sectors: Sector[], marginDeg = 0): 'in' | 'out' | 'none' {
  if (dir == null || !sectors.length) return 'none';
  const match = directionMatch(dir, sectors, marginDeg);
  return match === 'in' || match === 'edge' ? 'in' : 'out';
}

export function needleColor(tone: 'in' | 'out' | 'none'): string {
  if (tone === 'in') return '#16A34A';
  if (tone === 'out') return '#DC2626';
  return '#94A3B8';
}
