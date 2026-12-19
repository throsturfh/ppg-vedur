import { describe, expect, it } from 'vitest';
import {
  PARTICLE_LIFE_MIN,
  PARTICLE_LIFE_SPAN,
  PARTICLE_MAX_STEP_PX,
  PARTICLE_PX_PER_MS_PER_FRAME,
  STREAMLINE_FADE,
  particleLife,
  particleStepPx,
} from './streamConfig';

describe('Vindstraumar vedur.is speed', () => {
  it('steps particles in proportion to wind speed with no base floor', () => {
    expect(PARTICLE_PX_PER_MS_PER_FRAME).toBe(0.075);
    expect(PARTICLE_MAX_STEP_PX).toBe(1.875);
    expect(particleStepPx(2)).toBeCloseTo(0.15, 5);
    expect(particleStepPx(5)).toBeCloseTo(0.375, 5);
    expect(particleStepPx(8)).toBeCloseTo(0.60, 5);
    expect(particleStepPx(12)).toBeCloseTo(0.90, 5);
    expect(particleStepPx(0)).toBe(0);
    expect(particleStepPx(-1)).toBe(0);
    expect(particleStepPx(25)).toBeCloseTo(1.875, 5);
    expect(particleStepPx(40)).toBeCloseTo(1.875, 5);
    for (const speed of [2, 5, 8, 12]) {
      expect(particleStepPx(speed)).toBeCloseTo(speed * PARTICLE_PX_PER_MS_PER_FRAME, 8);
    }
  });

  it('matches the vedur.is/kort/ trail fade', () => {
    expect(STREAMLINE_FADE).toBe(0.94);
  });

  it('keeps particle lifetime in the original v7 90–230 frame range', () => {
    expect(PARTICLE_LIFE_MIN).toBe(90);
    expect(PARTICLE_LIFE_SPAN).toBe(140);
    expect(particleLife(0)).toBe(90);
    expect(particleLife(1)).toBe(230);
    expect(particleLife(0.5)).toBe(160);
  });
});
