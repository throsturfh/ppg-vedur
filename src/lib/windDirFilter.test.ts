import { describe, expect, it } from 'vitest';
import { buildSectors } from './direction';
import { takeoffAllowsWindDir, windDirPillLabel } from './windDirFilter';

describe('wind-direction takeoff filter', () => {
  it('shows every takeoff when the filter is Allar', () => {
    expect(takeoffAllowsWindDir(buildSectors('S'), 'all')).toBe(true);
    expect(takeoffAllowsWindDir([], 'all')).toBe(true);
    expect(windDirPillLabel('all')).toBe('Átt ▾');
  });

  it('keeps a north takeoff and a wider N–ANA or NV–NA sector when N is chosen', () => {
    expect(takeoffAllowsWindDir(buildSectors('N'), 'N')).toBe(true);
    expect(takeoffAllowsWindDir(buildSectors('N+NNE+NE+ENE'), 'N')).toBe(true);
    expect(takeoffAllowsWindDir(buildSectors('NW+N+NE'), 'N')).toBe(true);
    expect(takeoffAllowsWindDir(buildSectors('NW+N+NE'), 'NA')).toBe(true);
    expect(takeoffAllowsWindDir(buildSectors('NW+N+NE'), 'NV')).toBe(true);
    expect(windDirPillLabel('N')).toBe('Átt: N ▾');
  });

  it('hides takeoffs whose sector does not cover the chosen wind', () => {
    expect(takeoffAllowsWindDir(buildSectors('S'), 'N')).toBe(false);
    expect(takeoffAllowsWindDir(buildSectors('W'), 'A')).toBe(false);
    expect(takeoffAllowsWindDir(buildSectors('N'), 'NA')).toBe(false);
    expect(takeoffAllowsWindDir([], 'N')).toBe(false);
  });

  it('matches the eight compass points used on the toolbar', () => {
    const west = buildSectors('W');
    expect(takeoffAllowsWindDir(west, 'V')).toBe(true);
    expect(takeoffAllowsWindDir(west, 'NV')).toBe(false);
    expect(takeoffAllowsWindDir(buildSectors('SW'), 'SV')).toBe(true);
    expect(takeoffAllowsWindDir(buildSectors('SE'), 'SA')).toBe(true);
  });
});
