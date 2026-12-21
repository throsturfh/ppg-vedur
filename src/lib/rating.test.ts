import { describe, expect, it } from 'vitest';
import { buildSectors } from './direction';
import { PRESETS, STATUS_LABEL, cloudBaseAgl, directionPhrase, rateConditions, windTone, type SampleInput } from './rating';

const north = buildSectors('N');
const limits = PRESETS.flugmadur;

function sample(patch: Partial<SampleInput> = {}): SampleInput {
  return {
    wind: 2,
    gust: 3,
    dir: 0,
    precip: 0,
    rh: 60,
    temp: 8,
    dew: 2,
    cloud: 10,
    ...patch,
  };
}

describe('rateConditions', () => {
  it('calls a calm, dry, on-direction hour perfect for flugmadur', () => {
    const rating = rateConditions(sample(), north, limits);
    expect(rating.status).toBe('perfect');
    expect(rating.cloudBaseAgl).toBe(750);
  });

  it('fails wind above the preset maximum', () => {
    expect(rateConditions(sample({ wind: 8, gust: 9 }), north, limits).status).toBe('nogo');
  });

  it('marks wind near the maximum as marginal and wind inside the band as flyable', () => {
    expect(rateConditions(sample({ wind: 6.2, gust: 7 }), north, limits).status).toBe('marginal');
    expect(rateConditions(sample({ wind: 5.5, gust: 6 }), north, limits).status).toBe('marginal');
    expect(rateConditions(sample({ wind: 4.8, gust: null }), north, limits).status).toBe('flyable');
  });

  it('fails the wrong direction and warns on the edge of the sector', () => {
    expect(rateConditions(sample({ dir: 180 }), north, limits).status).toBe('nogo');
    expect(rateConditions(sample({ dir: 32 }), north, limits).status).toBe('marginal');
  });

  it('fails rain and saturated air, and warns on a trace of rain', () => {
    expect(rateConditions(sample({ precip: 1 }), north, limits).status).toBe('nogo');
    expect(rateConditions(sample({ precip: 0.05 }), north, limits).status).toBe('marginal');
    expect(rateConditions(sample({ rh: 99 }), north, limits).status).toBe('nogo');
    expect(rateConditions(sample({ rh: 95 }), north, limits).status).toBe('marginal');
  });

  it('uses cloud base only when the sky is not essentially clear', () => {
    const low = { temp: 5, dew: 4.5 };
    expect(cloudBaseAgl(5, 4.5)).toBe(62.5);
    expect(rateConditions(sample({ ...low, cloud: 80 }), north, limits).status).toBe('nogo');
    expect(rateConditions(sample({ ...low, cloud: 5 }), north, limits).status).toBe('perfect');
  });

  it('does not invent a flyable rating when wind or direction is missing', () => {
    expect(rateConditions(sample({ wind: null }), north, limits).status).toBe('unknown');
    expect(rateConditions(sample({ dir: null }), north, limits).status).toBe('unknown');
    expect(rateConditions(sample({ dir: null }), [], limits).status).toBe('perfect');
  });

  it('fails a gust spike even when the mean wind is light', () => {
    expect(rateConditions(sample({ wind: 2, gust: 12 }), north, limits).status).toBe('nogo');
    expect(rateConditions(sample({ wind: 2, gust: 5.2 }), north, limits).status).toBe('marginal');
  });

  it('keeps Byrjandi stricter than Flugmaður and Reyndur', () => {
    expect(PRESETS.kennsla.windMax).toBe(5);
    expect(PRESETS.kennsla.gustMax).toBe(7);
    expect(PRESETS.kennsla.gustSpreadMax).toBe(2);
    expect(PRESETS.kennsla.precipMax).toBe(0);
    expect(PRESETS.flugmadur.windMax).toBe(7);
    expect(PRESETS.flugmadur.gustMax).toBe(11.5);
    expect(PRESETS.reyndur.windMax).toBe(9);
    expect(PRESETS.reyndur.gustMax).toBe(13);
    expect(rateConditions(sample({ wind: 5.4, gust: 6 }), north, PRESETS.kennsla).status).toBe('nogo');
    expect(rateConditions(sample({ precip: 0.05 }), north, PRESETS.kennsla).status).toBe('nogo');
    expect(rateConditions(sample({ wind: 2.2, gust: 3 }), north, PRESETS.kennsla).status).toBe('perfect');
    expect(rateConditions(sample({ wind: 4, gust: 4.5 }), north, PRESETS.flugmadur).status).toBe('perfect');
  });

  it('uses the v4 status pills and direction phrases', () => {
    expect(STATUS_LABEL.flyable).toBe('Fljúganlegt');
    expect(STATUS_LABEL.marginal).toBe('Á mörkunum');
    expect(STATUS_LABEL.nogo).toBe('Ekki fljúganlegt');
    expect(directionPhrase('in')).toBe('góð átt');
    expect(directionPhrase('out')).toBe('utan áttar');
    expect(windTone(4)).toBe('flyable');
    expect(windTone(6.5)).toBe('marginal');
    expect(windTone(10)).toBe('nogo');
  });
});
