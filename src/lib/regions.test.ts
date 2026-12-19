import { describe, expect, it } from 'vitest';
import { areaPillLabel, areaSummary, haversineKm, inArea, regionOf, validArea, DEFAULT_AREA } from './regions';
import { mapMarkerSpots } from './viewport';

describe('regionOf', () => {
  it('places known takeoffs in the right landshluti', () => {
    expect(regionOf(64.147, -21.709)).toBe('hofudborgarsvaedid');
    expect(regionOf(63.867, -22.433)).toBe('sudurnes');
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
    expect(inArea(64.147, -21.709, { ...DEFAULT_AREA, regions: ['hofudborgarsvaedid'] })).toBe(true);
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
  it('names the active landshluti or radius for the Svæði pill', () => {
    expect(areaSummary(DEFAULT_AREA)).toBe('Allt landið');
    expect(areaPillLabel(DEFAULT_AREA)).toBe('Svæði: Allt landið ▾');
    expect(areaSummary({ ...DEFAULT_AREA, regions: ['sudurland'] })).toBe('Suðurland');
    expect(areaPillLabel({ ...DEFAULT_AREA, regions: ['sudurland'] })).toBe('Svæði: Suðurland ▾');
    expect(areaSummary({
      ...DEFAULT_AREA,
      mode: 'radius',
      centerLabel: 'Mín staðsetning',
      radiusKm: 60,
    })).toBe('60 km hringur');
    expect(areaPillLabel({
      ...DEFAULT_AREA,
      mode: 'radius',
      radiusKm: 60,
    })).toBe('Svæði: 60 km hringur ▾');
  });
});

describe('validArea', () => {
  it('migrates the old Suðvesturland region into Höfuðborgarsvæðið and Suðurnes', () => {
    const area = validArea({ mode: 'landshlutar', regions: ['sudvesturland'] });
    expect(area.regions).toEqual(['hofudborgarsvaedid', 'sudurnes']);
  });
});

describe('Svæði scope', () => {
  it('never uses the area filter to drop map markers', () => {
    const spots = [
      { id: 'a', lat: 64.15, lon: -21.9 },
      { id: 'b', lat: 65.68, lon: -18.1 },
    ];
    const scoped = spots.filter((spot) => inArea(spot.lat, spot.lon, { ...DEFAULT_AREA, regions: ['sudurland'] }));
    expect(scoped).toHaveLength(0);
    expect(mapMarkerSpots(spots)).toHaveLength(2);
  });
});
