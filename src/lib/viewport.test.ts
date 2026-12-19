import { describe, expect, it } from 'vitest';
import { inBounds, spotsInBounds } from './viewport';

const reykjavik = { south: 64.05, west: -22.05, north: 64.22, east: -21.6 };
const spots = [
  { id: 'hafrafell', lat: 64.137, lon: -21.653 },
  { id: 'hella', lat: 63.835, lon: -20.4 },
  { id: 'akureyri', lat: 65.68, lon: -18.1 },
];

describe('viewport takeoff filter', () => {
  it('keeps only takeoffs inside the visible map bounds', () => {
    expect(inBounds(64.137, -21.653, reykjavik)).toBe(true);
    expect(inBounds(63.835, -20.4, reykjavik)).toBe(false);
    expect(spotsInBounds(spots, reykjavik).map((spot) => spot.id)).toEqual(['hafrafell']);
    expect(spotsInBounds(
      spots.map((spot) => ({ spot })),
      reykjavik,
      (row) => row.spot,
    ).map((row) => row.spot.id)).toEqual(['hafrafell']);
  });

  it('returns every takeoff until the map has reported bounds', () => {
    expect(spotsInBounds(spots, null)).toHaveLength(3);
  });
});
