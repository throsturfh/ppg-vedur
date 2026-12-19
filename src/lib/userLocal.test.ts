import { describe, expect, it } from 'vitest';
import { flownProgressLabel, mergeRemoteUserState, toggleFlownId } from './userLocal';

describe('flown TO checklist', () => {
  it('toggles a takeoff id on and off', () => {
    expect(toggleFlownId([], 'hopp-7')).toEqual(['hopp-7']);
    expect(toggleFlownId(['hopp-7', 'hopp-6'], 'hopp-7')).toEqual(['hopp-6']);
  });

  it('formats the compact flown progress counter', () => {
    expect(flownProgressLabel(3, 80)).toBe('3 / 80 flugstaðir flognir');
  });

  it('merges local and remote flown ids and favorites', () => {
    const merged = mergeRemoteUserState({
      localFlown: ['hopp-7'],
      localFavoriteTos: ['hopp-1'],
      localFavoriteStations: ['pix-Hafrafell'],
      localFavoritePix: ['pix-Kambar'],
      localPreset: 'flugmadur',
      localCompare: true,
      remote: {
        flown_to_ids: ['hopp-6'],
        favorite_to_ids: ['hopp-2'],
        favorite_station_ids: [],
        favorite_pixweather_ids: ['pix-HDV'],
        pilot_preset: 'kennsla',
        show_forecast_vs_actual: false,
      },
    });
    expect(merged.flownToIds.sort()).toEqual(['hopp-6', 'hopp-7']);
    expect(merged.favoriteToIds.sort()).toEqual(['hopp-1', 'hopp-2']);
    expect(merged.favoritePixweatherIds.sort()).toEqual(['pix-HDV', 'pix-Kambar']);
    expect(merged.preset).toBe('kennsla');
    expect(merged.compareForecast).toBe(false);
  });
});
