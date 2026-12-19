import { describe, expect, it } from 'vitest';
import {
  PARTICLE_LIFE_MIN,
  PARTICLE_LIFE_SPAN,
  PARTICLE_STEP_SCALE,
  STREAMLINE_FADE,
  particleLife,
  particleStepPx,
  v5ParticleStepPx,
} from './streamConfig';

describe('Vindstraumar v7 speed', () => {
  it('restores the original v7 particle step formula', () => {
    expect(PARTICLE_STEP_SCALE).toBe(0.1862);
    expect(PARTICLE_STEP_SCALE).toBeCloseTo(0.266 * 0.7, 10);
    expect(v5ParticleStepPx(0)).toBe(2.2);
    expect(v5ParticleStepPx(2)).toBeCloseTo(2.36, 5);
    expect(v5ParticleStepPx(5)).toBeCloseTo(3.5, 5);
    expect(v5ParticleStepPx(8)).toBeCloseTo(4.64, 5);
    expect(v5ParticleStepPx(12)).toBeCloseTo(6.16, 5);
    expect(v5ParticleStepPx(18)).toBe(7.5);
    for (const speed of [0, 2, 5, 8, 12, 18]) {
      expect(v5ParticleStepPx(speed)).toBe(Math.max(2.2, Math.min(7.5, 1.6 + speed * 0.38)));
      expect(particleStepPx(speed)).toBeCloseTo(v5ParticleStepPx(speed) * PARTICLE_STEP_SCALE, 8);
    }
  });

  it('keeps the original v7 trail fade', () => {
    expect(STREAMLINE_FADE).toBe(0.91);
  });

  it('keeps particle lifetime in the original v7 90–230 frame range', () => {
    expect(PARTICLE_LIFE_MIN).toBe(90);
    expect(PARTICLE_LIFE_SPAN).toBe(140);
    expect(particleLife(0)).toBe(90);
    expect(particleLife(1)).toBe(230);
    expect(particleLife(0.5)).toBe(160);
  });
});
