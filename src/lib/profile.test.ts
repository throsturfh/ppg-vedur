import { describe, expect, it } from 'vitest';
import {
  PROFILE_STEPS,
  boundaryLayerFactors,
  buildProfile,
  detectShear,
  rowInShear,
  veerDirection,
  type LevelInput,
} from './profile';

function level(altitudeM: number, speed: number, direction: number, source: string, kind: LevelInput['kind'] = 'pressure'): LevelInput {
  return { altitudeM, speed, direction, source, kind };
}

describe('boundary-layer table', () => {
  it('matches the reference multipliers and clockwise veer from 10 m to 1000 m', () => {
    expect(boundaryLayerFactors(10)).toEqual({ veerDeg: 0, speedMultiplier: 1 });
    expect(boundaryLayerFactors(100)).toEqual({ veerDeg: 10, speedMultiplier: 1.65 });
    expect(boundaryLayerFactors(200)).toEqual({ veerDeg: 15, speedMultiplier: 2 });
    expect(boundaryLayerFactors(300)).toEqual({ veerDeg: 20, speedMultiplier: 2.1 });
    expect(boundaryLayerFactors(400)).toEqual({ veerDeg: 22, speedMultiplier: 2.2 });
    expect(boundaryLayerFactors(500)).toEqual({ veerDeg: 25, speedMultiplier: 2.25 });
    expect(boundaryLayerFactors(600)).toEqual({ veerDeg: 26, speedMultiplier: 2.3 });
    expect(boundaryLayerFactors(800)).toEqual({ veerDeg: 28, speedMultiplier: 2.4 });
    expect(boundaryLayerFactors(1000)).toEqual({ veerDeg: 30, speedMultiplier: 2.5 });
    expect(boundaryLayerFactors(1500)).toEqual({ veerDeg: 30, speedMultiplier: 2.5 });
  });

  it('interpolates piecewise between table heights', () => {
    const mid = boundaryLayerFactors(150);
    expect(mid.veerDeg).toBeCloseTo(12.5, 5);
    expect(mid.speedMultiplier).toBeCloseTo(1.825, 5);
  });

  it('veers clockwise and wraps past north', () => {
    expect(veerDirection(350, 20)).toBe(10);
    expect(veerDirection(10, 30)).toBe(40);
  });
});

describe('buildProfile', () => {
  const surface = [level(10, 4, 350, '10 m yfir jörð', 'agl')];

  it('uses the six altitude steps from the surface to 2.000 m', () => {
    expect(PROFILE_STEPS).toEqual([0, 300, 600, 1000, 1500, 2000]);
  });

  it('builds the boundary-layer profile from 10 m wind', () => {
    const rows = buildProfile(surface, 0, [10, 100, 300, 1000, 1500]);
    expect(rows[0]?.speed).toBe(4);
    expect(rows[0]?.direction).toBe(350);
    expect(rows[1]?.speed).toBe(6.6);
    expect(rows[1]?.direction).toBe(0);
    expect(rows[2]?.speed).toBe(8.4);
    expect(rows[2]?.direction).toBe(10);
    expect(rows[3]?.speed).toBe(10);
    expect(rows[3]?.direction).toBe(20);
    expect(rows[4]?.speed).toBe(10);
    expect(rows[4]?.direction).toBe(20);
    expect(rows[2]?.detail).toContain('jaðarlag');
  });

  it('uses real pressure-level wind above the surface layer when it is available', () => {
    const rows = buildProfile(
      [...surface, level(400, 9, 20, '950 hPa'), level(1500, 12, 40, '850 hPa'), level(2000, 14, 50, '800 hPa')],
      0,
      [100, 300, 1000, 1500, 2000],
    );
    expect(rows[0]?.speed).toBe(6.6);
    expect(rows[0]?.detail).toContain('jaðarlag');
    expect(rows[1]?.detail).toContain('blandað');
    expect(rows[2]?.speed).toBeGreaterThan(9);
    expect(rows[3]?.speed).toBe(12);
    expect(rows[3]?.direction).toBeCloseTo(40, 5);
    expect(rows[3]?.detail).toContain('850 hPa');
    expect(rows[4]?.speed).toBe(14);
  });

  it('keeps a model value below the site and labels it', () => {
    const rows = buildProfile(
      [level(0, 4, 350, '1000 hPa'), level(10, 4, 350, '10 m yfir jörð', 'agl'), level(1000, 8, 10, '850 hPa')],
      400,
      [0],
    );
    expect(rows[0].speed).toBe(4);
    expect(rows[0].belowSite).toBe(true);
    expect(rows[0].detail).toContain('neðan staðar');
  });

  it('drops a non-numeric level instead of plotting it', () => {
    const rows = buildProfile([{ altitudeM: 100, speed: Number.NaN, direction: 10, source: 'x', kind: 'agl' }], 0, [100]);
    expect(rows[0].speed).toBeNull();
  });

  it('warns when wind increases by 3 m/s or more above the site', () => {
    const rows = buildProfile(
      [level(210, 4, 180, '10 m yfir jörð', 'agl'), level(1200, 8, 200, '900 hPa')],
      200,
      [210, 1000],
    );
    const shear = detectShear(rows, 200);
    expect(rows[1]?.speed).toBeGreaterThanOrEqual(7);
    expect(shear.active).toBe(true);
    expect(rowInShear(rows[1], shear)).toBe(true);
    expect(rowInShear(rows[0], shear)).toBe(false);
  });

  it('stays quiet when the profile is flat', () => {
    const rows = buildProfile(
      [level(210, 5, 180, '10 m', 'agl'), level(220, 5.2, 182, '80 m yfir jörð', 'agl')],
      200,
      [210, 220],
    );
    expect(detectShear(rows, 200).active).toBe(false);
  });
});
