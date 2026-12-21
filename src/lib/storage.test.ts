import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadStore, migrateOverrides, migratePreset, saveStore } from './storage';

describe('migratePreset', () => {
  it('keeps Kennsla and maps every older pilot preset to Flugmaður', () => {
    expect(migratePreset('kennsla')).toBe('kennsla');
    expect(migratePreset('flugmadur')).toBe('flugmadur');
    expect(migratePreset('byrjandi')).toBe('kennsla');
    expect(migratePreset('medal')).toBe('flugmadur');
    expect(migratePreset('lengra')).toBe('flugmadur');
    expect(migratePreset('midlungs')).toBe('flugmadur');
    expect(migratePreset('reyndur')).toBe('reyndur');
    expect(migratePreset('unknown')).toBe('flugmadur');
  });
});

describe('migrateOverrides', () => {
  it('keeps Kennsla overrides and prefers the old Meðal limits for Flugmaður', () => {
    expect(migrateOverrides({
      kennsla: { windMax: 3 },
      medal: { windMax: 7.5 },
      lengra: { windMax: 10 },
    })).toEqual({
      kennsla: { windMax: 3 },
      flugmadur: { windMax: 7.5 },
    });
  });
});

describe('loadStore', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('migrates a saved Meðal preset without dropping favorites', () => {
    const memory = new Map<string, string>([
      ['ppg-vedur-v3', JSON.stringify({
        preset: 'medal',
        overrides: { medal: { gustMax: 8 } },
        favorites: ['listed-hella'],
        custom: [],
        selectedId: 'listed-hella',
        area: { mode: 'landshlutar', regions: ['allt'], radiusKm: 50, centerLat: null, centerLon: null, centerLabel: '' },
      })],
    ]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
    });
    const store = loadStore();
    expect(store.preset).toBe('flugmadur');
    expect(store.overrides.flugmadur).toEqual({ gustMax: 8 });
    expect(store.favorites).toEqual(['listed-hella']);
    expect(store.theme).toBe('dagur');
    expect(store.pixStationsOnly).toBe(false);
    expect(store.showPublicWebcams).toBe(false);
    saveStore(store);
    expect(JSON.parse(memory.get('ppg-vedur-v3') ?? '{}').preset).toBe('flugmadur');
  });

  it('persists a saved Nótt theme and defaults missing theme to Dagur', () => {
    const memory = new Map<string, string>([
      ['ppg-vedur-v3', JSON.stringify({ preset: 'flugmadur', theme: 'nott', favorites: ['listed-hella'] })],
    ]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
    });
    const store = loadStore();
    expect(store.theme).toBe('nott');
    expect(store.favorites).toEqual(['listed-hella']);
    saveStore({ ...store, theme: 'dagur' });
    expect(JSON.parse(memory.get('ppg-vedur-v3') ?? '{}').theme).toBe('dagur');
  });

  it('preserves a saved Kennsla preset', () => {
    const memory = new Map<string, string>([
      ['ppg-vedur-v3', JSON.stringify({ preset: 'kennsla', overrides: {}, favorites: [], custom: [] })],
    ]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
    });
    expect(loadStore().preset).toBe('kennsla');
  });

  it('remembers a PIXWeather-only station filter', () => {
    const memory = new Map<string, string>([
      ['ppg-vedur-v3', JSON.stringify({ preset: 'flugmadur', pixStationsOnly: true, favorites: [], custom: [] })],
    ]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
    });
    const store = loadStore();
    expect(store.pixStationsOnly).toBe(true);
    saveStore({ ...store, pixStationsOnly: false });
    expect(JSON.parse(memory.get('ppg-vedur-v3') ?? '{}').pixStationsOnly).toBe(false);
  });
});
