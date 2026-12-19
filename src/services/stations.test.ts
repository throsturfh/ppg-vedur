import { describe, expect, it } from 'vitest';
import { isFresh, mapPixWeather, mapVedur, mapVegagerdin } from './stations';

const now = Date.parse('2026-12-18T16:00:00Z');

describe('station mappers', () => {
  it('joins Veðurstofa stations to fresh wind observations and skips empty wind', () => {
    const stations = mapVedur(
      [{ station: 1475, name: 'Reykjavík', lat: 64.12, lon: -21.9 }],
      [
        { station: 1475, name: 'Reykjavík', time: '2026-12-18T15:50:00', f: 4.2, fg: 6.1, d: 220, t: 2.4 },
        { station: 999, name: 'Vantar', time: '2026-12-18T15:50:00', f: 3, fg: 4, d: 10 },
        { station: 1475, name: 'Reykjavík', time: '2026-12-18T15:40:00', f: 9, fg: 9, d: 10 },
      ],
      now,
    );
    expect(stations).toHaveLength(1);
    expect(stations[0]).toMatchObject({ id: 'vedur-1475', windMs: 4.2, gustMs: 6.1, dirDeg: 220, tempC: 2.4, source: 'Veðurstofa Íslands' });
  });

  it('drops stale Veðurstofa rows', () => {
    expect(isFresh('2026-12-17T00:00:00', now)).toBe(false);
    const stations = mapVedur(
      [{ station: 1, name: 'Gömul', lat: 64, lon: -21 }],
      [{ station: 1, name: 'Gömul', time: '2026-12-17T00:00:00', f: 5, fg: 6, d: 10 }],
      now,
    );
    expect(stations).toEqual([]);
  });

  it('reads Vegagerðin fields without inventing a missing gust', () => {
    const stations = mapVegagerdin(
      [{ Nr: 95, Nafn: 'Mosfellsheiði', Breidd: 64.21, Lengd: -21.34, Vindhradi: 3.9, Vindhvida: null, Vindatt: 61, Dags: '18.12.2026 15:10:00' }],
      now,
    );
    expect(stations[0]).toMatchObject({ id: 'vegagerdin-95', windMs: 3.9, gustMs: null, dirDeg: 61, time: '2026-12-18T15:10:00' });
  });

  it('reads a PixWeather list and ignores rows that have no wind', () => {
    const stations = mapPixWeather([
      { id: 'a', name: 'Esja', lat: 64.2, lon: -21.7, wind_ms: 5, gust_ms: 7, dir_deg: 180, time: '2026-12-18T15:00:00Z' },
      { id: 'b', name: 'Tóm', lat: 64, lon: -21 },
    ]);
    expect(stations).toHaveLength(1);
    expect(stations[0].source).toBe('PixWeather');
    expect(stations[0].windMs).toBe(5);
  });
});
