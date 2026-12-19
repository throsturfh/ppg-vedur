import { afterEach, describe, expect, it, vi } from 'vitest';
import { toggleFavoriteId } from './favorites';
import { loadStore, saveStore } from './storage';

describe('favorites persistence', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('toggles takeoff and station ids', () => {
    expect(toggleFavoriteId(['hopp-7'], 'hopp-7')).toEqual([]);
    expect(toggleFavoriteId(['hopp-7'], 'pix-Hafrafell')).toEqual(['hopp-7', 'pix-Hafrafell']);
  });

  it('persists starred takeoffs and weather stations in localStorage', () => {
    const memory = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
    });
    const store = loadStore();
    saveStore({
      ...store,
      favorites: ['hopp-7', 'listed-hella'],
      stationFavorites: ['vedur-1475', 'pix-Kambar'],
      compareForecast: true,
    });
    const loaded = loadStore();
    expect(loaded.favorites).toEqual(['hopp-7', 'listed-hella']);
    expect(loaded.stationFavorites).toEqual(['vedur-1475', 'pix-Kambar']);
    expect(loaded.compareForecast).toBe(true);
  });
});
