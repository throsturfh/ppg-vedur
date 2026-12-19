import { describe, expect, it } from 'vitest';
import { sortSpotRows } from './spotSort';
import { spotsInBounds } from './viewport';

const rows = [
  { spot: { id: 'hella', name: 'Hella', lat: 63.835, lon: -20.4 }, status: 'flyable' as const },
  { spot: { id: 'hafrafell', name: 'Hafrafell', lat: 64.137, lon: -21.653 }, status: 'nogo' as const },
  { spot: { id: 'akureyri', name: 'Akureyri', lat: 65.68, lon: -18.1 }, status: 'marginal' as const },
  { spot: { id: 'sandvik', name: 'Sandvík', lat: 64.05, lon: -22.7 }, status: 'perfect' as const },
];

describe('starred takeoff order', () => {
  it('pins starred takeoffs above the rest and keeps flyability order inside each group', () => {
    expect(sortSpotRows(rows, ['hafrafell', 'akureyri']).map((row) => row.spot.id)).toEqual([
      'akureyri',
      'hafrafell',
      'sandvik',
      'hella',
    ]);
  });

  it('re-sorts immediately when a star is removed', () => {
    const starred = sortSpotRows(rows, ['hella']).map((row) => row.spot.id);
    expect(starred[0]).toBe('hella');
    expect(sortSpotRows(rows, []).map((row) => row.spot.id)).toEqual(['sandvik', 'hella', 'akureyri', 'hafrafell']);
  });

  it('keeps starred takeoffs first after the viewport filter', () => {
    const reykjavik = { south: 64.05, west: -22.05, north: 64.22, east: -21.6 };
    const visible = spotsInBounds(rows, reykjavik, (row) => row.spot);
    expect(sortSpotRows(visible, ['hafrafell']).map((row) => row.spot.id)).toEqual(['hafrafell']);
  });
});
