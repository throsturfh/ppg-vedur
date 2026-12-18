import { describe, expect, it } from 'vitest';
import { modelsDisagree, type ModelWind } from './models';

function model(id: string, wind: number | null, dir: number | null): ModelWind {
  return { id, label: id, wind, gust: null, dir };
}

describe('modelsDisagree', () => {
  it('flags a 2.5 m/s speed spread and a 40° direction split', () => {
    expect(modelsDisagree([model('ecmwf', 2, 10), model('gfs', 5, 20), model('icon', 3, 15)])).toBe(true);
    expect(modelsDisagree([model('ecmwf', 4, 0), model('gfs', 4.4, 50)])).toBe(true);
  });

  it('stays quiet when the models agree', () => {
    expect(modelsDisagree([model('ecmwf', 4, 200), model('gfs', 5.4, 220), model('icon', 4.8, 210)])).toBe(false);
    expect(modelsDisagree([model('ecmwf', 4, 10)])).toBe(false);
  });
});
