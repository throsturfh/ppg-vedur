import { describe, expect, it } from 'vitest';
import { stationWindForTime } from './mapWind';

const station = { lat: 64.15, lon: -21.9, windMs: 9, dirDeg: 40 };
const forecast = [{ lat: 64.15, lon: -21.9, windMs: 4, dirDeg: 270 }];

describe('stationWindForTime', () => {
  it('keeps live observations at Núna', () => {
    expect(stationWindForTime(station, true, forecast)).toEqual({
      windMs: 9, dirDeg: 40, kind: 'observation',
    });
  });

  it('uses the forecast field away from now', () => {
    const view = stationWindForTime(station, false, forecast);
    expect(view.kind).toBe('forecast');
    expect(view.windMs).toBeCloseTo(4, 5);
    expect(view.dirDeg).toBeCloseTo(270, 5);
  });

  it('does not fall back to observations when the forecast field is missing', () => {
    expect(stationWindForTime(station, false, [])).toEqual({
      windMs: null, dirDeg: null, kind: 'missing',
    });
  });
});
