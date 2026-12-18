import { buildSectors, prettyDir } from '../lib/direction';
import type { CustomSpot } from '../lib/storage';
import type { Takeoff } from '../types';
import { RAW_TAKEOFFS, type RawTakeoff } from './takeoffs';

export function rawToTakeoff(row: RawTakeoff, source: Takeoff['source'] = 'hopp'): Takeoff {
  const dirLabel = prettyDir(row.dir);
  return {
    id: row.id,
    name: row.name,
    lat: row.lat,
    lon: row.lon,
    dir: row.dir,
    dirLabel: dirLabel || '—',
    sectors: buildSectors(row.dir),
    note: row.note,
    source,
  };
}

export const TAKEOFFS: Takeoff[] = RAW_TAKEOFFS.map((row) => rawToTakeoff(row));

export function customTakeoff(spot: CustomSpot): Takeoff {
  return rawToTakeoff(spot, 'custom');
}

export const DEFAULT_SPOT_ID = TAKEOFFS.find((spot) => spot.name === 'Hafrafell 1')?.id ?? TAKEOFFS[0]?.id ?? '';
