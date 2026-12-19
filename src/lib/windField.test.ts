import { describe, expect, it } from 'vitest';
import { buildWindGrid, interpolateWind, particleScreenTravel, sampleWindGrid, stationsForWind, stepLatLon, travelBearing, windComponents } from './windField';

const westWind = { lat: 64.15, lon: -21.9, windMs: 10, dirDeg: 270 };
const northWind = { lat: 64.15, lon: -21.4, windMs: 10, dirDeg: 0 };

describe('travelBearing', () => {
  it('sends wind toward (wd + 180) % 360', () => {
    expect(travelBearing(270)).toBe(90);
    expect(travelBearing(0)).toBe(180);
    expect(travelBearing(200)).toBe(20);
  });
});

describe('windComponents', () => {
  it('turns a west wind into an eastward vector', () => {
    const wind = windComponents(10, 270);
    expect(wind.u).toBeCloseTo(10, 5);
    expect(wind.v).toBeCloseTo(0, 5);
  });

  it('turns a north wind into a southward vector', () => {
    const wind = windComponents(8, 0);
    expect(wind.u).toBeCloseTo(0, 5);
    expect(wind.v).toBeCloseTo(-8, 5);
  });

  it('moves a north-wind particle down the screen', () => {
    const wind = windComponents(8, 0);
    const step = particleScreenTravel(wind.u, wind.v, 3);
    expect(step.dx).toBeCloseTo(0, 5);
    expect(step.dy).toBeCloseTo(3, 5);
  });
});

describe('interpolateWind', () => {
  it('returns the station vector when the sample sits on that station', () => {
    const wind = interpolateWind(64.15, -21.9, [westWind, northWind]);
    expect(wind?.u).toBeCloseTo(10, 5);
    expect(wind?.speed).toBeCloseTo(10, 5);
  });

  it('blends nearby stations with inverse-distance weighting', () => {
    const mid = interpolateWind(64.15, -21.65, [westWind, northWind]);
    expect(mid).not.toBeNull();
    expect(mid!.u).toBeGreaterThan(2);
    expect(mid!.v).toBeLessThan(-2);
  });

  it('ignores stations that have no live direction', () => {
    expect(stationsForWind([
      { lat: 64, lon: -21, windMs: 4, dirDeg: null },
      { lat: 64, lon: -21, windMs: 4, dirDeg: 90 },
    ])).toHaveLength(1);
  });

  it('drops stations older than 60 minutes from the live wind field', () => {
    const now = Date.parse('2026-12-19T06:00:00Z');
    expect(stationsForWind([
      { lat: 64, lon: -21, windMs: 4, dirDeg: 90, time: '2026-12-19T05:10:00' },
      { lat: 64.2, lon: -21.2, windMs: 6, dirDeg: 180, time: '2026-12-19T04:50:00' },
      { lat: 64.1, lon: -21.1, windMs: 5, dirDeg: 200 },
    ], now)).toEqual([
      { lat: 64, lon: -21, windMs: 4, dirDeg: 90 },
      { lat: 64.1, lon: -21.1, windMs: 5, dirDeg: 200 },
    ]);
  });
});

describe('stepLatLon', () => {
  it('moves a particle east when the wind is from the west', () => {
    const next = stepLatLon(64.15, -21.9, 10, 0, 0.1);
    expect(next.lon).toBeGreaterThan(-21.9);
    expect(next.lat).toBeCloseTo(64.15, 5);
  });
});

describe('wind grid', () => {
  it('samples a built grid near a station', () => {
    const grid = buildWindGrid({ south: 64, west: -22.1, north: 64.3, east: -21.2 }, [westWind, northWind], 8, 6);
    expect(grid).not.toBeNull();
    const sample = sampleWindGrid(grid!, 64.15, -21.9);
    expect(sample?.u).toBeGreaterThan(4);
  });
});
