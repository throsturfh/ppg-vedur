import { describe, expect, it } from 'vitest';
import { PROFILE_STEPS, buildProfile, detectShear, rowInShear, type LevelInput } from './profile';

function level(altitudeM: number, speed: number, direction: number, source: string, kind: LevelInput['kind'] = 'pressure'): LevelInput {
  return { altitudeM, speed, direction, source, kind };
}

describe('buildProfile', () => {
  const span = [level(0, 4, 350, '1000 hPa'), level(1000, 8, 10, '850 hPa')];

  it('uses the six altitude steps from the surface to 2.000 m', () => {
    expect(PROFILE_STEPS).toEqual([0, 300, 600, 1000, 1500, 2000]);
  });

  it('interpolates speed linearly and direction across north', () => {
    const rows = buildProfile(span, 0, [0, 500, 1000]);
    const mid = rows[1];
    expect(mid.speed).toBe(6);
    expect(mid.direction).toBeCloseTo(0, 5);
    expect(mid.method).toBe('interpolated');
    expect(mid.detail).toContain('reiknað');
    expect(mid.belowSite).toBe(false);
    expect(rows[0].method).toBe('model');
    expect(rows[2].method).toBe('model');
  });

  it('keeps a model value below the site and labels it', () => {
    const rows = buildProfile(span, 400, [0]);
    expect(rows[0].speed).toBe(4);
    expect(rows[0].belowSite).toBe(true);
    expect(rows[0].detail).toContain('neðan staðar');
  });

  it('does not invent a value above the highest model level', () => {
    const rows = buildProfile(span, 0, [2000]);
    expect(rows[0].speed).toBeNull();
    expect(rows[0].direction).toBeNull();
    expect(rows[0].method).toBe('missing');
  });

  it('drops a non-numeric level instead of plotting it', () => {
    const rows = buildProfile([{ altitudeM: 100, speed: Number.NaN, direction: 10, source: 'x', kind: 'agl' }], 0, [100]);
    expect(rows[0].speed).toBeNull();
  });

  it('warns when wind increases by 3 m/s or more above the site', () => {
    const rows = buildProfile(
      [level(250, 4, 180, '10 m yfir jörð', 'agl'), level(1000, 8, 200, '900 hPa')],
      200,
      [250, 1000],
    );
    const shear = detectShear(rows, 200);
    expect(shear.active).toBe(true);
    expect(shear.delta).toBe(4);
    expect(rowInShear(rows[1], shear)).toBe(true);
    expect(rowInShear(rows[0], shear)).toBe(false);
  });

  it('stays quiet when the profile is flat', () => {
    const rows = buildProfile(
      [level(250, 5, 180, '10 m', 'agl'), level(1000, 6.5, 190, '900 hPa')],
      200,
      [250, 1000],
    );
    expect(detectShear(rows, 200).active).toBe(false);
  });
});
