import { compassIs, normalizeDeg } from './direction';
import type { CustomSpot } from './storage';
import type { Sector } from '../types';

export function sectorsFromWedge(centerDeg: number, widthDeg: number): Sector[] {
  const width = Math.min(360, Math.max(1, widthDeg));
  if (width >= 359.9) return [{ start: 0, end: 360 }];
  const half = width / 2;
  const start = normalizeDeg(centerDeg - half);
  const end = normalizeDeg(centerDeg + half);
  if (start < end) return [{ start, end }];
  return [{ start, end: 360 }, { start: 0, end }];
}

export function wedgeLabel(centerDeg: number, widthDeg: number): string {
  if (widthDeg >= 359.9) return 'allar áttir';
  return `${compassIs(centerDeg)} · ${Math.round(widthDeg)}°`;
}

export function customSpotFromRow(row: Record<string, unknown>): CustomSpot | null {
  const id = typeof row.id === 'string' ? row.id : '';
  const name = typeof row.name === 'string' ? row.name : '';
  const lat = typeof row.lat === 'number' ? row.lat : Number(row.lat);
  const lon = typeof row.lon === 'number' ? row.lon : Number(row.lon);
  if (!id || !name || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const center = row.sector_center_deg == null ? undefined : Number(row.sector_center_deg);
  const width = row.sector_width_deg == null ? undefined : Number(row.sector_width_deg);
  return {
    id,
    name,
    lat,
    lon,
    dir: typeof row.dir === 'string' ? row.dir : '',
    note: typeof row.note === 'string' ? row.note : '',
    userId: typeof row.user_id === 'string' ? row.user_id : undefined,
    sectorCenter: Number.isFinite(center) ? center : undefined,
    sectorWidth: Number.isFinite(width) ? width : undefined,
    visibility: row.visibility === 'private' ? 'private' : 'shared',
    status: row.status === 'pending' || row.status === 'rejected' ? row.status : 'approved',
  };
}

export function rowFromCustomSpot(spot: CustomSpot, userId: string, status: CustomSpot['status'] = 'pending'): Record<string, unknown> {
  return {
    id: spot.id,
    user_id: userId,
    name: spot.name,
    lat: spot.lat,
    lon: spot.lon,
    dir: spot.dir,
    sector_center_deg: spot.sectorCenter ?? null,
    sector_width_deg: spot.sectorWidth ?? null,
    note: spot.note,
    status,
  };
}

export function visibleSharedTakeoff(spot: CustomSpot, userId: string | null, isAdmin: boolean): boolean {
  if (spot.visibility === 'private') return Boolean(userId && spot.userId === userId);
  if (spot.status === 'approved' || spot.status == null) return true;
  return Boolean(isAdmin || (userId && spot.userId === userId));
}

export function spotsToMigrate(local: CustomSpot[], remote: CustomSpot[]): CustomSpot[] {
  const remoteIds = new Set(remote.map((spot) => spot.id));
  return local.filter((spot) => !remoteIds.has(spot.id));
}
