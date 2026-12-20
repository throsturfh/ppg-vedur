import { describe, expect, it } from 'vitest';
import { stationsForMap, takeoffsForMap } from './mapStations';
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

  it('returns every station until Bara PIXWeather is on', () => {
    expect(stationsForMap(rows, true, false).map((item) => item.id)).toEqual(['vedur-1', 'pix-Hafrafell']);
  });

  it('keeps only PIXWeather stations when the filter is on', () => {
    expect(stationsForMap(rows, true, true).map((item) => item.id)).toEqual(['pix-Hafrafell']);
  });

  it('hides every station when Veðurstöðvar is off', () => {
    expect(stationsForMap(rows, false, true)).toEqual([]);
  });
});

describe('takeoffsForMap', () => {
  const stations = [
    station({
      id: 'pix-Hafrafell',
      name: 'Hafrafell',
      lat: 64.13689,
      lon: -21.65369,
      kind: 'pixweather',
      source: 'PIXWeather',
    }),
  ];
  const spots = [
    { id: 'hopp-7', name: 'Hafrafell 1', lat: 64.1369, lon: -21.65302 },
    { id: 'hopp-50', name: 'Far away', lat: 65.0, lon: -18.0 },
  ];

  it('keeps every takeoff until Bara PIXWeather is on', () => {
    expect(takeoffsForMap(spots, stations, false).map((item) => item.id)).toEqual(['hopp-7', 'hopp-50']);
  });

  it('keeps only takeoffs with a PIXWeather station within 2.5 km', () => {
    expect(takeoffsForMap(spots, stations, true).map((item) => item.id)).toEqual(['hopp-7']);
  });
});
