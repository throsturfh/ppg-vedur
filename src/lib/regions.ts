export const LANDSHLUTAR = [
  'allt',
  'hofudborgarsvaedid',
  'sudurnes',
  'sudurland',
  'vesturland',
  'nordurland',
  'austurland',
  'vestfirdir',
] as const;

export type Landshluti = (typeof LANDSHLUTAR)[number];

export const LANDSHLUTI_LABEL: Record<Landshluti, string> = {
  allt: 'Allt landið',
  hofudborgarsvaedid: 'Höfuðborgarsvæðið',
  sudurnes: 'Suðurnes',
  sudurland: 'Suðurland',
  vesturland: 'Vesturland',
  nordurland: 'Norðurland',
  austurland: 'Austurland',
  vestfirdir: 'Vestfirðir',
};

const LEGACY_REGION: Record<string, Landshluti[]> = {
  sudvesturland: ['hofudborgarsvaedid', 'sudurnes'],
};

export type AreaMode = 'landshlutar' | 'radius';

export interface AreaFilter {
  mode: AreaMode;
  regions: Landshluti[];
  radiusKm: number;
  centerLat: number | null;
  centerLon: number | null;
  centerLabel: string;
}

export const DEFAULT_AREA: AreaFilter = {
  mode: 'landshlutar',
  regions: ['allt'],
  radiusKm: 50,
  centerLat: null,
  centerLon: null,
  centerLabel: '',
};

export function regionOf(lat: number, lon: number): Exclude<Landshluti, 'allt'> {
  if (lat >= 65.4 && lon <= -20.9) return 'vestfirdir';
  if (lon >= -16.2) return 'austurland';
  if (lat >= 65.2 && lon > -20.9) return 'nordurland';
  if (lon <= -21.2 && lat >= 64.35) return 'vesturland';
  if (lon <= -21.3 && lat < 64.4) return lon <= -22.05 ? 'sudurnes' : 'hofudborgarsvaedid';
  return 'sudurland';
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function inArea(lat: number, lon: number, area: AreaFilter): boolean {
  if (area.mode === 'radius') {
    if (area.centerLat == null || area.centerLon == null) return true;
    return haversineKm(lat, lon, area.centerLat, area.centerLon) <= area.radiusKm;
  }
  if (!area.regions.length || area.regions.includes('allt')) return true;
  return area.regions.includes(regionOf(lat, lon));
}

export function areaSummary(area: AreaFilter): string {
  if (area.mode === 'radius') {
    return `${area.radiusKm} km hringur`;
  }
  if (!area.regions.length || area.regions.includes('allt')) return 'Allt landið';
  return area.regions.map((id) => LANDSHLUTI_LABEL[id]).join(', ');
}

export function areaPillLabel(area: AreaFilter): string {
  return `Svæði: ${areaSummary(area)} ▾`;
}

function migrateRegion(value: string): Landshluti[] {
  if ((LANDSHLUTAR as readonly string[]).includes(value)) return [value as Landshluti];
  return LEGACY_REGION[value] ?? [];
}

export function validArea(value: unknown): AreaFilter {
  if (!value || typeof value !== 'object') return { ...DEFAULT_AREA, regions: ['allt'] };
  const raw = value as Partial<AreaFilter> & { regions?: unknown };
  const mode: AreaMode = raw.mode === 'radius' ? 'radius' : 'landshlutar';
  const migrated = Array.isArray(raw.regions)
    ? raw.regions.flatMap((item) => (typeof item === 'string' ? migrateRegion(item) : []))
    : ['allt' as Landshluti];
  const unique = [...new Set(migrated)];
  const radiusKm = typeof raw.radiusKm === 'number' && Number.isFinite(raw.radiusKm)
    ? Math.min(250, Math.max(10, Math.round(raw.radiusKm)))
    : 50;
  const centerLat = typeof raw.centerLat === 'number' && Number.isFinite(raw.centerLat) ? raw.centerLat : null;
  const centerLon = typeof raw.centerLon === 'number' && Number.isFinite(raw.centerLon) ? raw.centerLon : null;
  return {
    mode,
    regions: unique.length ? unique : ['allt'],
    radiusKm,
    centerLat,
    centerLon,
    centerLabel: typeof raw.centerLabel === 'string' ? raw.centerLabel : '',
  };
}
