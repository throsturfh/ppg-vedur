import { directionMatch } from './direction';
import type { Sector } from '../types';

/** Approved option-2 needle is drawn on a 90 px pie radius. */
export const NEEDLE_REF_RADIUS = 90;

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

function rotateLocal(cx: number, cy: number, scale: number, fromDeg: number, x: number, y: number): [number, number] {
  const theta = ((fromDeg - 90) * Math.PI) / 180;
  const xr = x * Math.cos(theta) - y * Math.sin(theta);
  const yr = x * Math.sin(theta) + y * Math.cos(theta);
  return [cx + xr * scale, cy + yr * scale];
}

function pathFromLocal(cx: number, cy: number, scale: number, fromDeg: number, points: Array<[number, number]>): string {
  return points.map((point, index) => {
    const [sx, sy] = rotateLocal(cx, cy, scale, fromDeg, point[0], point[1]);
    return `${index === 0 ? 'M' : 'L'} ${sx.toFixed(2)} ${sy.toFixed(2)}`;
  }).join(' ') + ' Z';
}

/**
 * Approved TO-kaka arrow, option 2: compass needle that tapers from the hub
 * toward a filled head at the rim, pointing where the wind comes from.
 * Geometry matches uploads/to-kaka-orvar.svg on a 90 px radius pie.
 */
export function compassNeedlePaths(cx: number, cy: number, radius: number, fromDeg: number): { shaft: string; head: string } {
  const scale = radius / NEEDLE_REF_RADIUS;
  return {
    shaft: pathFromLocal(cx, cy, scale, fromDeg, [[0, -6], [64, -3.2], [64, 3.2], [0, 6]]),
    head: pathFromLocal(cx, cy, scale, fromDeg, [[83, 0], [59, -12], [64, 0], [59, 12]]),
  };
}

/** Combined option-2 needle path, kept for callers that expect a single `d`. */
export function wideningNeedlePath(cx: number, cy: number, radius: number, fromDeg: number): string {
  const { shaft, head } = compassNeedlePaths(cx, cy, radius, fromDeg);
  return `${shaft} ${head}`;
}

export function needleTone(dir: number | null, sectors: Sector[], marginDeg = 0): 'in' | 'out' | 'none' {
  if (dir == null || !sectors.length) return 'none';
  const match = directionMatch(dir, sectors, marginDeg);
  return match === 'in' || match === 'edge' ? 'in' : 'out';
}

export function needleColor(tone: 'in' | 'out' | 'none'): string {
  if (tone === 'in') return '#34D17A';
  if (tone === 'out') return '#F0645F';
  return '#94A3B8';
}
