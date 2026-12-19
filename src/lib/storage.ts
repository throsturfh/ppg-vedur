import { DEFAULT_AREA, validArea, type AreaFilter } from './regions';
import type { PresetId, ThresholdOverride } from '../types';

const KEY = 'ppg-vedur-v3';
const LEGACY = 'ppg-vedur-v2';

export interface CustomSpot {
  id: string;
  name: string;
  lat: number;
  lon: number;
  dir: string;
  note: string;
}

export interface Store {
  preset: PresetId;
  overrides: Partial<Record<PresetId, ThresholdOverride>>;
  favorites: string[];
  custom: CustomSpot[];
  selectedId: string | null;
  area: AreaFilter;
}

const EMPTY: Store = {
  preset: 'medal',
  overrides: {},
  favorites: [],
  custom: [],
  selectedId: null,
  area: { ...DEFAULT_AREA, regions: ['allt'] },
};

function validCustom(value: unknown): value is CustomSpot {
  if (!value || typeof value !== 'object') return false;
  const spot = value as CustomSpot;
  return typeof spot.id === 'string'
    && typeof spot.name === 'string'
    && typeof spot.lat === 'number'
    && typeof spot.lon === 'number'
    && typeof spot.dir === 'string'
    && typeof spot.note === 'string'
    && Number.isFinite(spot.lat)
    && Number.isFinite(spot.lon);
}

function migratePreset(value: unknown): PresetId {
  if (value === 'kennsla' || value === 'byrjandi' || value === 'medal' || value === 'lengra') return value;
  if (value === 'midlungs') return 'medal';
  if (value === 'reyndur') return 'lengra';
  return 'medal';
}

function migrateOverrides(value: unknown): Store['overrides'] {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, ThresholdOverride>;
  const next: Store['overrides'] = {};
  if (raw.kennsla) next.byrjandi = raw.kennsla;
  if (raw.midlungs) next.medal = raw.midlungs;
  if (raw.reyndur) next.lengra = raw.reyndur;
  if (raw.byrjandi) next.byrjandi = raw.byrjandi;
  if (raw.medal) next.medal = raw.medal;
  if (raw.lengra) next.lengra = raw.lengra;
  if (raw.kennsla && !raw.byrjandi && (raw.byrjandi || raw.medal || raw.lengra)) next.kennsla = raw.kennsla;
  return next;
}

function read(raw: string | null, legacy: boolean): Store {
  if (!raw) return { ...EMPTY, overrides: {}, favorites: [], custom: [], area: { ...DEFAULT_AREA, regions: ['allt'] } };
  const parsed = JSON.parse(raw) as Partial<Store> & { preset?: string };
  const preset = legacy && parsed.preset === 'kennsla' ? 'byrjandi' : migratePreset(parsed.preset);
  return {
    preset,
    overrides: migrateOverrides(parsed.overrides),
    favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((id): id is string => typeof id === 'string') : [],
    custom: Array.isArray(parsed.custom) ? parsed.custom.filter(validCustom) : [],
    selectedId: typeof parsed.selectedId === 'string' ? parsed.selectedId : null,
    area: validArea(parsed.area),
  };
}

export function loadStore(): Store {
  if (typeof localStorage === 'undefined') {
    return { ...EMPTY, overrides: {}, favorites: [], custom: [], area: { ...DEFAULT_AREA, regions: ['allt'] } };
  }
  try {
    const current = localStorage.getItem(KEY);
    if (current) return read(current, false);
    const legacy = localStorage.getItem(LEGACY);
    if (legacy) return read(legacy, true);
    return { ...EMPTY, overrides: {}, favorites: [], custom: [], area: { ...DEFAULT_AREA, regions: ['allt'] } };
  } catch {
    return { ...EMPTY, overrides: {}, favorites: [], custom: [], area: { ...DEFAULT_AREA, regions: ['allt'] } };
  }
}

export function saveStore(store: Store): void {
  localStorage.setItem(KEY, JSON.stringify(store));
}
