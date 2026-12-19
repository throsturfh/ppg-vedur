import type { Sector, Status } from '../types';

const STATUS_COLOR: Record<Status, string> = {
  perfect: '#16A34A',
  flyable: '#16A34A',
  marginal: '#D97706',
  nogo: '#DC2626',
  unknown: '#64748B',
};

function polar(cx: number, cy: number, radius: number, bearing: number): [number, number] {
  const rad = (bearing * Math.PI) / 180;
  return [cx + radius * Math.sin(rad), cy - radius * Math.cos(rad)];
}

function wedgePath(cx: number, cy: number, radius: number, sector: Sector): string {
  const span = sector.end - sector.start >= 359.9 ? 360 : Math.max(0, sector.end - sector.start);
  if (span >= 359.9) {
    return `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx} ${cy + radius} A ${radius} ${radius} 0 1 1 ${cx} ${cy - radius} Z`;
  }
  const start = polar(cx, cy, radius, sector.start);
  const end = polar(cx, cy, radius, sector.start + span);
  const large = span > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start[0].toFixed(2)} ${start[1].toFixed(2)} A ${radius} ${radius} 0 ${large} 1 ${end[0].toFixed(2)} ${end[1].toFixed(2)} Z`;
}

export function takeoffPieSvg(opts: {
  sectors: Sector[];
  status: Status;
  selected: boolean;
  night: boolean;
  size?: number;
}): string {
  const size = opts.size ?? (opts.selected ? 24 : 20);
  const cx = size / 2;
  const cy = size / 2;
  const outer = size / 2 - 1;
  const inner = outer - (opts.selected ? 3.2 : 2.6);
  const fill = STATUS_COLOR[opts.status];
  const ring = opts.selected ? (opts.night ? '#38BDF8' : '#0369A1') : (opts.night ? '#0F172A' : '#FFFFFF');
  const pie = opts.night ? 'rgba(248,250,252,0.92)' : 'rgba(255,255,255,0.92)';
  const wedges = (opts.sectors.length ? opts.sectors : [{ start: 0, end: 360 }])
    .map((sector) => `<path d="${wedgePath(cx, cy, inner, sector)}" fill="${pie}"/>`)
    .join('');
  return `<svg class="to-pie" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${cx}" cy="${cy}" r="${outer}" fill="${fill}" stroke="${ring}" stroke-width="2"/>${wedges}</svg>`;
}

export function takeoffMarkerSize(selected: boolean): number {
  return selected ? 24 : 20;
}
