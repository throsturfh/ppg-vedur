import type { PresetId, ThresholdOverride } from '../types';

const KEY = 'ppg-vedur-v2';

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
}

const EMPTY: Store = {
  preset: 'midlungs',
  overrides: {},
  favorites: [],
  custom: [],
  selectedId: null,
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

export function loadStore(): Store {
  if (typeof localStorage === 'undefined') return { ...EMPTY, overrides: {}, favorites: [], custom: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY, overrides: {}, favorites: [], custom: [] };
    const parsed = JSON.parse(raw) as Partial<Store>;
    const preset: PresetId = parsed.preset === 'kennsla' || parsed.preset === 'reyndur' || parsed.preset === 'midlungs'
      ? parsed.preset
      : 'midlungs';
    return {
      preset,
      overrides: parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((id): id is string => typeof id === 'string') : [],
      custom: Array.isArray(parsed.custom) ? parsed.custom.filter(validCustom) : [],
      selectedId: typeof parsed.selectedId === 'string' ? parsed.selectedId : null,
    };
  } catch {
    return { ...EMPTY, overrides: {}, favorites: [], custom: [] };
  }
}

export function saveStore(store: Store): void {
  localStorage.setItem(KEY, JSON.stringify(store));
}
