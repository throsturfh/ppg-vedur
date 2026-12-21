import { DEFAULT_AREA, validArea, type AreaFilter } from './regions';
import { normalizeSpotSortMode, type SpotSortMode } from './spotSort';
import { normalizeTheme, type Theme } from './theme';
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
  userId?: string;
  sectorCenter?: number;
  sectorWidth?: number;
  visibility?: 'private' | 'shared';
  status?: 'pending' | 'approved' | 'rejected';
}

export interface Store {
  preset: PresetId;
  overrides: Partial<Record<PresetId, ThresholdOverride>>;
  favorites: string[];
  stationFavorites: string[];
  custom: CustomSpot[];
  selectedId: string | null;
  area: AreaFilter;
  theme: Theme;
  compareForecast: boolean;
  pixStationsOnly: boolean;
  favoritesOnlyMap: boolean;
  showPublicWebcams: boolean;
  spotSortMode: SpotSortMode;
}

const EMPTY: Store = {
  preset: 'flugmadur',
  overrides: {},
  favorites: [],
  stationFavorites: [],
  custom: [],
  selectedId: null,
  area: { ...DEFAULT_AREA, regions: ['allt'] },
  theme: 'dagur',
  compareForecast: true,
  pixStationsOnly: false,
  favoritesOnlyMap: false,
  showPublicWebcams: false,
  spotSortMode: 'favorites',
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

/** Keep Kennsla and Reyndur. Every older pilot preset becomes Flugmaður. */
export function migratePreset(value: unknown): PresetId {
  if (value === 'kennsla' || value === 'byrjandi') return 'kennsla';
  if (value === 'reyndur') return 'reyndur';
  return 'flugmadur';
}

function asOverride(value: unknown): ThresholdOverride | undefined {
  if (!value || typeof value !== 'object') return undefined;
  return value as ThresholdOverride;
}

export function migrateOverrides(value: unknown): Store['overrides'] {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, unknown>;
  const next: Store['overrides'] = {};
  const kennsla = asOverride(raw.kennsla);
  if (kennsla) next.kennsla = kennsla;
  const flugmadur = asOverride(raw.flugmadur)
    ?? asOverride(raw.medal)
    ?? asOverride(raw.midlungs)
    ?? asOverride(raw.lengra);
  if (flugmadur) next.flugmadur = flugmadur;
  const reyndur = asOverride(raw.reyndur);
  if (reyndur) next.reyndur = reyndur;
  return next;
}

function emptyStore(): Store {
  return { ...EMPTY, overrides: {}, favorites: [], stationFavorites: [], custom: [], area: { ...DEFAULT_AREA, regions: ['allt'] }, theme: 'dagur', compareForecast: true, pixStationsOnly: false, favoritesOnlyMap: false, showPublicWebcams: false, spotSortMode: 'favorites' };
}

function read(raw: string | null): Store {
  if (!raw) return emptyStore();
  const parsed = JSON.parse(raw) as Partial<Store> & { preset?: string; webcamLayerV18?: boolean };
  return {
    preset: migratePreset(parsed.preset),
    overrides: migrateOverrides(parsed.overrides),
    favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((id): id is string => typeof id === 'string') : [],
    stationFavorites: Array.isArray(parsed.stationFavorites) ? parsed.stationFavorites.filter((id): id is string => typeof id === 'string') : [],
    custom: Array.isArray(parsed.custom) ? parsed.custom.filter(validCustom) : [],
    selectedId: typeof parsed.selectedId === 'string' ? parsed.selectedId : null,
    area: validArea(parsed.area),
    theme: normalizeTheme(parsed.theme),
    compareForecast: parsed.compareForecast !== false,
    pixStationsOnly: parsed.pixStationsOnly === true,
    favoritesOnlyMap: parsed.favoritesOnlyMap === true,
    showPublicWebcams: parsed.showPublicWebcams === true && parsed.webcamLayerV18 === true,
    spotSortMode: normalizeSpotSortMode(parsed.spotSortMode),
  };
}

export function loadStore(): Store {
  if (typeof localStorage === 'undefined') return emptyStore();
  try {
    const current = localStorage.getItem(KEY);
    if (current) return read(current);
    const legacy = localStorage.getItem(LEGACY);
    if (legacy) return read(legacy);
    return emptyStore();
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: Store): void {
  localStorage.setItem(KEY, JSON.stringify({ ...store, webcamLayerV18: true }));
}
