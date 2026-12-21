import { describe, expect, it } from 'vitest';
import { destination } from './arrow';
import { haversineKm } from './regions';
import {
  detectLeeRotor,
  directionBucket,
  elevationCacheKey,
  rotorChipLabel,
  rotorCorridorRing,
  rotorReachFactor,
  rotorReachM,
  upwindSamplePoints,
} from './rotor';

const to = { lat: 64.12, lon: -21.9, elevationM: 80 };

function samplesToward(fromDeg: number, ridgeKm: number, ridgeElev: number) {
  return upwindSamplePoints(to.lat, to.lon, fromDeg).map((point) => ({
    ...point,
    elevationM: Math.abs(point.km - ridgeKm) < 0.01 ? ridgeElev : to.elevationM + 20,
  }));
}

describe('lee-side rotor geometry', () => {
  it('scales reach with prominence and wind, clamped between 5H and 12H', () => {
    expect(rotorReachFactor(4)).toBe(5);
    expect(rotorReachFactor(8)).toBeCloseTo(7.8, 5);
    expect(rotorReachFactor(20)).toBe(12);
    expect(rotorReachM(200, 4)).toBe(1000);
    expect(rotorReachM(200, 8)).toBeCloseTo(1560, 5);
    expect(rotorReachM(120, 20)).toBe(1440);
  });

  it('samples 0.5–6 km upwind and buckets cache keys by 16-point direction', () => {
    const points = upwindSamplePoints(to.lat, to.lon, 0);
    expect(points).toHaveLength(9);
    expect(points[0]?.km).toBe(0.5);
    expect(points.at(-1)?.km).toBe(6);
    expect(points[0]!.lat).toBeGreaterThan(to.lat);
    expect(directionBucket(0)).toBe(0);
    expect(directionBucket(22)).toBe(1);
    expect(elevationCacheKey('hopp-1', 44)).toBe('hopp-1:2');
    expect(elevationCacheKey('hopp-1', 46)).toBe(elevationCacheKey('hopp-1', 50));
  });

  it('warns when a 120 m+ ridge sits upwind within the estimated reach', () => {
    const hit = detectLeeRotor({
      takeoffLat: to.lat,
      takeoffLon: to.lon,
      takeoffElevationM: to.elevationM,
      windMs: 8,
      fromDeg: 0,
      samples: samplesToward(0, 1, 80 + 200),
    });
    expect(hit).not.toBeNull();
    expect(hit?.prominenceM).toBe(200);
    expect(hit?.reachM).toBeCloseTo(1560, 5);
    expect(rotorChipLabel(hit!)).toBe('Rótor: H 200 m · 8,0 m/s · ~1,6 km');
  });

  it('stays quiet in light wind, low relief, or when the ridge is beyond reach', () => {
    expect(detectLeeRotor({
      takeoffLat: to.lat,
      takeoffLon: to.lon,
      takeoffElevationM: to.elevationM,
      windMs: 3.5,
      fromDeg: 0,
      samples: samplesToward(0, 1, 400),
    })).toBeNull();
    expect(detectLeeRotor({
      takeoffLat: to.lat,
      takeoffLon: to.lon,
      takeoffElevationM: to.elevationM,
      windMs: 8,
      fromDeg: 0,
      samples: samplesToward(0, 1, to.elevationM + 80),
    })).toBeNull();
    expect(detectLeeRotor({
      takeoffLat: to.lat,
      takeoffLon: to.lon,
      takeoffElevationM: to.elevationM,
      windMs: 4,
      fromDeg: 0,
      samples: samplesToward(0, 2, to.elevationM + 120),
    })).toBeNull();
  });

  it('draws a downwind lee zone whose reach matches the estimated shadow', () => {
    const hit = detectLeeRotor({
      takeoffLat: to.lat,
      takeoffLon: to.lon,
      takeoffElevationM: to.elevationM,
      windMs: 8,
      fromDeg: 270,
      samples: samplesToward(270, 1, 320),
    });
    expect(hit).not.toBeNull();
    const ring = rotorCorridorRing(hit!);
    expect(ring.length).toBeGreaterThan(4);
    const downwind = destination(hit!.ridgeLat, hit!.ridgeLon, 90, hit!.reachM / 1000);
    const farthest = ring.reduce((best, point) => (
      haversineKm(hit!.ridgeLat, hit!.ridgeLon, point[0], point[1]) > haversineKm(hit!.ridgeLat, hit!.ridgeLon, best[0], best[1]) ? point : best
    ));
    expect(haversineKm(farthest[0], farthest[1], downwind[0], downwind[1])).toBeLessThan(0.8);
    expect(farthest[1]).toBeGreaterThan(hit!.ridgeLon);
  });
});
