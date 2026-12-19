import { describe, expect, it } from 'vitest';
import { areaSummary, haversineKm, inArea, regionOf, DEFAULT_AREA } from './regions';

describe('regionOf', () => {
  it('places known takeoffs in the right landshluti', () => {
    expect(regionOf(64.147, -21.709)).toBe('sudvesturland');
    expect(regionOf(63.835, -20.4)).toBe('sudurland');
    expect(regionOf(64.836, -23.477)).toBe('vesturland');
    expect(regionOf(65.764, -19.662)).toBe('nordurland');
    expect(regionOf(65.28, -14.284)).toBe('austurland');
    expect(regionOf(66.063, -23.224)).toBe('vestfirdir');
  });
});

describe('inArea', () => {
  it('keeps every site when Allt landið is selected', () => {
    expect(inArea(66, -14, DEFAULT_AREA)).toBe(true);
  });

  it('filters by landshluti and by radius', () => {
    expect(inArea(64.147, -21.709, { ...DEFAULT_AREA, regions: ['sudurland'] })).toBe(false);
    expect(inArea(64.147, -21.709, { ...DEFAULT_AREA, regions: ['sudvesturland'] })).toBe(true);
    const radius = {
      ...DEFAULT_AREA,
      mode: 'radius' as const,
      centerLat: 64.15,
      centerLon: -21.9,
      radiusKm: 30,
    };
    expect(inArea(64.147, -21.709, radius)).toBe(true);
    expect(inArea(65.68, -18.1, radius)).toBe(false);
    expect(haversineKm(64.15, -21.9, 64.15, -21.9)).toBe(0);
  });
});

describe('areaSummary', () => {
  it('names the active landshluti or radius for the header', () => {
    expect(areaSummary(DEFAULT_AREA)).toBe('Allt landið');
    expect(areaSummary({ ...DEFAULT_AREA, regions: ['sudvesturland', 'sudurland'] })).toBe('Suðvesturland, Suðurland');
    expect(areaSummary({
      ...DEFAULT_AREA,
      mode: 'radius',
      centerLabel: 'Hafrafell 1',
      radiusKm: 40,
    })).toBe('Hafrafell 1 · 40 km');
  });
});
