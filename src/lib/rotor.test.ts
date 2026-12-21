import { describe, expect, it } from 'vitest';
import { destination } from './arrow';
import { haversineKm } from './regions';
import {
  bruntVaisalaN,
  crossRidgeOffsetDeg,
  detectLeeRotor,
  directionBucket,
  elevationCacheKey,
  leeWaveLengthM,
  ridgeHeightWind,
  rotorChipLabel,
  rotorCorridorRing,
  rotorHeightM,
  rotorReachFactor,
  rotorReachM,
  scorerParameter,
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

  it('estimates lee-wave wavelength, Scorer parameter and rotor height from ridge wind', () => {
    expect(bruntVaisalaN()).toBe(0.012);
    expect(leeWaveLengthM(12, 0.012)).toBeCloseTo((2 * Math.PI * 12) / 0.012, 5);
    expect(leeWaveLengthM(18, 0.012)).toBeGreaterThan(leeWaveLengthM(9, 0.012));
    expect(scorerParameter(12, 0.012)).toBeCloseTo((0.012 * 0.012) / (12 * 12), 8);
    expect(rotorHeightM(400, 1, 10)).toBe(400);
    expect(rotorHeightM(400, 2, 13)).toBe(600);
    expect(rotorHeightM(400, 2, 20)).toBe(800);
    const ridge = ridgeHeightWind(6, 350, 300);
    expect(ridge.speedMs).toBeCloseTo(12.6, 5);
    expect(ridge.dirDeg).toBe(10);
    expect(crossRidgeOffsetDeg(0, 90)).toBe(0);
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

  it('warns when a 120 m+ ridge sits upwind and ridge-height wind is strong enough', () => {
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
    expect(hit?.ridgeWindMs).toBeGreaterThan(8);
    expect(hit?.wavelengthM).toBeGreaterThan(1000);
    expect(hit?.reachM).toBeGreaterThan(rotorReachM(200, 8) * 0.5);
    expect(hit?.mildReachM).toBeGreaterThan(hit!.waveReachM);
    expect(rotorChipLabel(hit!)).toContain('hryggvindur');
    expect(rotorChipLabel(hit!)).toContain('rótorhæð');
  });

  it('uses a longer downwind reach in stronger ridge wind and a taller rotor when type 2', () => {
    const light = detectLeeRotor({
      takeoffLat: to.lat,
      takeoffLon: to.lon,
      takeoffElevationM: to.elevationM,
      windMs: 5,
      fromDeg: 0,
      samples: samplesToward(0, 1, 80 + 200),
    });
    const strong = detectLeeRotor({
      takeoffLat: to.lat,
      takeoffLon: to.lon,
      takeoffElevationM: to.elevationM,
      windMs: 9,
      fromDeg: 0,
      samples: samplesToward(0, 1, 80 + 200),
    });
    expect(light).not.toBeNull();
    expect(strong).not.toBeNull();
    expect(strong!.mildReachM).toBeGreaterThan(light!.mildReachM);
    expect(strong!.rotorHeightM).toBeGreaterThanOrEqual(light!.rotorHeightM);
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
      samples: samplesToward(0, 6, to.elevationM + 120),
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
    const downwind = destination(hit!.ridgeLat, hit!.ridgeLon, 90, hit!.mildReachM / 1000);
    const farthest = ring.reduce((best, point) => (
      haversineKm(hit!.ridgeLat, hit!.ridgeLon, point[0], point[1]) > haversineKm(hit!.ridgeLat, hit!.ridgeLon, best[0], best[1]) ? point : best
    ));
    expect(haversineKm(farthest[0], farthest[1], downwind[0], downwind[1])).toBeLessThan(2.4);
    expect(farthest[1]).toBeGreaterThan(hit!.ridgeLon);
  });
});
