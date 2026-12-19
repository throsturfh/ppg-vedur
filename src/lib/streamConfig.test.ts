import { describe, expect, it } from 'vitest';
import { PARTICLE_STEP_SCALE, STREAMLINE_FADE, particleStepPx, v5ParticleStepPx } from './streamConfig';

describe('Vindstraumar speed', () => {
  it('slows particle travel to about 0.35–0.40× of v5', () => {
    expect(PARTICLE_STEP_SCALE).toBeGreaterThanOrEqual(0.35);
    expect(PARTICLE_STEP_SCALE).toBeLessThanOrEqual(0.4);
    for (const speed of [1, 4, 8, 12, 18]) {
      expect(particleStepPx(speed) / v5ParticleStepPx(speed)).toBeCloseTo(PARTICLE_STEP_SCALE, 5);
    }
  });

  it('keeps a slightly longer trail fade so slower motion stays readable', () => {
    expect(STREAMLINE_FADE).toBeGreaterThan(0.84);
  });
});
