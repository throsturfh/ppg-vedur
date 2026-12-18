import { describe, expect, it } from 'vitest';
import { angDist, buildSectors, compassIs, directionMatch, lerpAngle, prettyDir } from './direction';

describe('direction sectors', () => {
  it('wraps north and keeps south outside', () => {
    const sectors = buildSectors('N');
    expect(directionMatch(10, sectors, 15)).toBe('in');
    expect(directionMatch(350, sectors, 15)).toBe('in');
    expect(directionMatch(180, sectors, 15)).toBe('out');
    expect(directionMatch(32, sectors, 15)).toBe('edge');
  });

  it('treats a full compass list as every direction', () => {
    const sectors = buildSectors('N+NNE+NE+ENE+E+ESE+SE+SSE+S+SSW+SW+WSW+W+WNW+NW+NNW');
    expect(sectors).toEqual([{ start: 0, end: 360 }]);
    expect(directionMatch(200, sectors, 10)).toBe('in');
  });

  it('keeps opposite tokens apart', () => {
    const sectors = buildSectors('N+E+S+W');
    expect(directionMatch(0, sectors, 10)).toBe('in');
    expect(directionMatch(45, sectors, 10)).toBe('out');
  });

  it('accepts Icelandic tokens from the custom-spot form', () => {
    const sectors = buildSectors('NA+A');
    expect(directionMatch(70, sectors, 10)).toBe('in');
    expect(prettyDir('NW+W')).toBe('NV·V');
  });

  it('interpolates direction across north', () => {
    expect(lerpAngle(350, 10, 0.5)).toBeCloseTo(0, 5);
    expect(lerpAngle(10, 350, 0.5)).toBeCloseTo(0, 5);
    expect(angDist(350, 10)).toBe(20);
  });

  it('names the 16-point Icelandic compass', () => {
    expect(compassIs(0)).toBe('N');
    expect(compassIs(90)).toBe('A');
    expect(compassIs(225)).toBe('SV');
    expect(compassIs(359)).toBe('N');
  });

  it('does not invent a match when the direction is missing', () => {
    expect(directionMatch(null, buildSectors('W'), 15)).toBe('unknown');
    expect(directionMatch(270, [], 15)).toBe('unknown');
  });
});
