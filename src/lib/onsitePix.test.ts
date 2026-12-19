import { describe, expect, it } from 'vitest';
import { onsitePixWeather, takeoffPixWeather } from './onsitePix';
import type { StationObservation } from '../types';

const now = Date.parse('2026-12-19T15:00:00Z');

function pix(partial: Partial<StationObservation> & Pick<StationObservation, 'id' | 'name' | 'lat' | 'lon'>): StationObservation {
  return {
    windMs: 4,
    gustMs: 6,
    dirDeg: 90,
    tempC: 1,
    time: '2026-12-19T14:50:00Z',
    source: 'PIXWeather',
    kind: 'pixweather',
    ...partial,
  };
}

describe('on-site PIXWeather matching', () => {
  it('picks Hafrafell, Kambar, Herdísarvík and Reynisfjall within 2.5 km', () => {
    const stations = [
      pix({ id: 'pix-Hafrafell', name: 'Hafrafell', lat: 64.13689, lon: -21.65369 }),
      pix({ id: 'pix-Kambar', name: 'Kambar', lat: 64.002558, lon: -21.249635 }),
      pix({ id: 'pix-HDV', name: 'Herdísarvík', lat: 63.87682, lon: -21.74476 }),
      pix({ id: 'pix-Reynisfjall', name: 'Reynisfjall', lat: 63.414092, lon: -19.027607 }),
    ];
    expect(onsitePixWeather({ lat: 64.1369, lon: -21.65302 }, stations, now)?.id).toBe('pix-Hafrafell');
    expect(onsitePixWeather({ lat: 64.0046, lon: -21.24189 }, stations, now)?.id).toBe('pix-Kambar');
    expect(onsitePixWeather({ lat: 63.8795, lon: -21.72469 }, stations, now)?.id).toBe('pix-HDV');
    expect(onsitePixWeather({ lat: 63.4143, lon: -19.02308 }, stations, now)?.id).toBe('pix-Reynisfjall');
  });

  it('ignores stale or distant PIXWeather stations and Veðurstofan rows', () => {
    const stations: StationObservation[] = [
      pix({ id: 'pix-Hafrafell', name: 'Hafrafell', lat: 64.13689, lon: -21.65369, time: '2026-12-19T12:00:00Z' }),
      {
        id: 'vedur-1',
        name: 'Reykjavík',
        lat: 64.1369,
        lon: -21.653,
        windMs: 5,
        gustMs: 6,
        dirDeg: 10,
        tempC: 0,
        time: '2026-12-19T14:50:00Z',
        source: 'Veðurstofa Íslands',
        kind: 'vedur',
      },
    ];
    expect(onsitePixWeather({ lat: 64.1369, lon: -21.65302 }, stations, now)).toBeNull();
    expect(onsitePixWeather({ lat: 65.0, lon: -18.0 }, [
      pix({ id: 'pix-Hafrafell', name: 'Hafrafell', lat: 64.13689, lon: -21.65369 }),
    ], now)).toBeNull();
  });

  it('still opens the PIXWeather station on a takeoff when the reading is older than the live-wind cutoff', () => {
    const stations = [
      pix({ id: 'pix-Hafrafell', name: 'Hafrafell', lat: 64.13689, lon: -21.65369, time: '2026-12-19T12:00:00Z' }),
    ];
    expect(takeoffPixWeather({ lat: 64.1369, lon: -21.65302 }, stations)?.id).toBe('pix-Hafrafell');
  });
});
