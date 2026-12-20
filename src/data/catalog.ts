import { buildSectors, prettyDir } from '../lib/direction';
import { sectorsFromWedge, wedgeLabel } from '../lib/sharedTakeoffs';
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

/** Sites named for the Reykjavík–Vík strip that are not in the hopp.la file. */
const LISTED: Takeoff[] = [
  {
    id: 'listed-sandskeid',
    name: 'Sandskeið',
    lat: 64.058,
    lon: -21.564,
    dir: '',
    dirLabel: 'allar áttir',
    sectors: [{ start: 0, end: 360 }],
    note: 'Opinn flugvöllur. Allar áttir.',
    source: 'listed',
  },
  {
    id: 'listed-thorlakshofn',
    name: 'Þorlákshöfn',
    lat: 63.856,
    lon: -21.383,
    dir: '',
    dirLabel: 'allar áttir',
    sectors: [{ start: 0, end: 360 }],
    note: 'Opinn strandstaður. Allar áttir.',
    source: 'listed',
  },
  {
    id: 'listed-hella',
    name: 'Hella',
    lat: 63.835,
    lon: -20.4,
    dir: '',
    dirLabel: 'allar áttir',
    sectors: [{ start: 0, end: 360 }],
    note: 'Opinn flugvöllur og algengur kennslustaður. Allar áttir.',
    source: 'listed',
  },
  {
    id: 'listed-dyrholaey',
    name: 'Dyrhólaey',
    lat: 63.404,
    lon: -19.126,
    dir: '',
    dirLabel: 'S–VNV',
    sectors: [{ start: 160, end: 290 }],
    note: 'Tangi og klettar. Suður til vestnorðvesturs. Vindur getur verið ókyrr.',
    source: 'listed',
  },
];

export const TAKEOFFS: Takeoff[] = [...RAW_TAKEOFFS.map((row) => rawToTakeoff(row)), ...LISTED];

export function customTakeoff(spot: CustomSpot): Takeoff {
  if (spot.sectorCenter != null && spot.sectorWidth != null) {
    return {
      id: spot.id,
      name: spot.name,
      lat: spot.lat,
      lon: spot.lon,
      dir: spot.dir,
      dirLabel: wedgeLabel(spot.sectorCenter, spot.sectorWidth),
      sectors: sectorsFromWedge(spot.sectorCenter, spot.sectorWidth),
      note: spot.note,
      source: 'custom',
    };
  }
  return rawToTakeoff(spot, 'custom');
}

export const DEFAULT_SPOT_ID = TAKEOFFS.find((spot) => spot.name === 'Hafrafell 1')?.id ?? TAKEOFFS[0]?.id ?? '';
