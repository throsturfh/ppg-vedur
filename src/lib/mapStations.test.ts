import { describe, expect, it } from 'vitest';
import { stationsForMap } from './mapStations';
import type { StationObservation } from '../types';

function station(partial: Partial<StationObservation> & Pick<StationObservation, 'id' | 'name'>): StationObservation {
  return {
    lat: 64.1,
    lon: -21.9,
    windMs: 5,
    gustMs: 7,
    dirDeg: 90,
    tempC: 1,
    time: '2026-12-20T12:00:00Z',
    source: 'Vedur',
    kind: 'vedur',
    ...partial,
  };
}

describe('stationsForMap', () => {
  const rows = [
    station({ id: 'vedur-1', name: 'Reykjavík' }),
    station({ id: 'pix-Hafrafell', name: 'Hafrafell', kind: 'pixweather', source: 'PIXWeather' }),
  ];

  it('returns every station until the PIXWeather filter is on', () => {
    expect(stationsForMap(rows, false).map((item) => item.id)).toEqual(['vedur-1', 'pix-Hafrafell']);
  });

  it('keeps only PIXWeather stations when the filter is on', () => {
    expect(stationsForMap(rows, true).map((item) => item.id)).toEqual(['pix-Hafrafell']);
  });
});
