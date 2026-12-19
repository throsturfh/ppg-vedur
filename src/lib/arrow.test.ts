import { describe, expect, it } from 'vitest';
import { destination, inwardWindArrow } from './arrow';
import { haversineKm } from './regions';

describe('inwardWindArrow', () => {
  it('starts out in the wind-from bearing and stops just outside the takeoff', () => {
    const lat = 64.15;
    const lon = -21.7;
    const fromDeg = 270;
    const arrowKm = 10;
    const arrow = inwardWindArrow(lat, lon, fromDeg, arrowKm);

    expect(haversineKm(lat, lon, arrow.start[0], arrow.start[1])).toBeCloseTo(arrowKm, 1);
    expect(haversineKm(lat, lon, arrow.tip[0], arrow.tip[1])).toBeCloseTo(arrowKm * 0.15, 1);

    const west = destination(lat, lon, 270, arrowKm);
    expect(arrow.start[0]).toBeCloseTo(west[0], 5);
    expect(arrow.start[1]).toBeCloseTo(west[1], 5);
    expect(arrow.start[1]).toBeLessThan(lon);
    expect(arrow.tip[1]).toBeLessThan(lon);
    expect(arrow.tip[1]).toBeGreaterThan(arrow.start[1]);
  });

  it('keeps the arrowhead wings behind the tip, toward the start of the shaft', () => {
    const arrow = inwardWindArrow(64.15, -21.7, 0, 8);
    expect(arrow.left[0]).toBeGreaterThan(arrow.tip[0]);
    expect(arrow.right[0]).toBeGreaterThan(arrow.tip[0]);
    expect(arrow.start[0]).toBeGreaterThan(arrow.left[0]);
  });
});
