import { describe, expect, it } from 'vitest';
import {
  MAX_FRAME_DT_SEC,
  PARTICLE_LIFE_MIN_SEC,
  PARTICLE_LIFE_SPAN_SEC,
  PARTICLE_SPEED_SCALE,
  PARTICLE_STEP_SCALE,
  TRAIL_KEEP_PER_60HZ,
  clampFrameDt,
  particleLife,
  particleSpeedPxPerSec,
  particleStepPx,
  particleZoomScale,
  trailKeep,
  v7ParticleStepPx,
} from './streamConfig';

describe('Vindstraumar speed', () => {
  it('halves the PR #11 80% curve to 40% of the original v7 60 Hz speed', () => {
    expect(PARTICLE_STEP_SCALE).toBeCloseTo(0.38, 5);
    expect(PARTICLE_SPEED_SCALE).toBeCloseTo(0.4, 5);
    expect(particleSpeedPxPerSec(0)).toBeCloseTo(20.064, 3);
    expect(particleSpeedPxPerSec(2)).toBeCloseTo(21.5232, 3);
    expect(particleSpeedPxPerSec(5)).toBeCloseTo(31.92, 3);
    expect(particleSpeedPxPerSec(8)).toBeCloseTo(42.3168, 3);
    expect(particleSpeedPxPerSec(12)).toBeCloseTo(56.1792, 3);
    expect(particleSpeedPxPerSec(18)).toBeCloseTo(68.4, 3);
    for (const speed of [0, 2, 5, 8, 12, 18]) {
      expect(particleSpeedPxPerSec(speed)).toBeCloseTo(v7ParticleStepPx(speed) * 0.4 * 60, 5);
    }
  });

  it('keeps light and medium wind slower than strong wind', () => {
    expect(particleSpeedPxPerSec(2)).toBeGreaterThan(20);
    expect(particleSpeedPxPerSec(5)).toBeGreaterThan(30);
    expect(particleSpeedPxPerSec(5)).toBeGreaterThan(particleSpeedPxPerSec(2));
    expect(particleSpeedPxPerSec(8)).toBeGreaterThan(particleSpeedPxPerSec(5));
    expect(particleSpeedPxPerSec(18)).toBeGreaterThan(particleSpeedPxPerSec(8));
  });

  it('uses clamped frame delta so 60 Hz and 120 Hz travel the same distance', () => {
    expect(clampFrameDt(1 / 60)).toBeCloseTo(1 / 60, 6);
    expect(clampFrameDt(1 / 120)).toBeCloseTo(1 / 120, 6);
    expect(clampFrameDt(0.2)).toBe(MAX_FRAME_DT_SEC);
    const at60 = particleStepPx(8, 1 / 60) * 60;
    const at120 = particleStepPx(8, 1 / 120) * 120;
    expect(at60).toBeCloseTo(particleSpeedPxPerSec(8), 5);
    expect(at120).toBeCloseTo(at60, 5);
  });

  it('keeps screen-pixel speed independent of zoom', () => {
    expect(particleZoomScale(6)).toBe(1);
    expect(particleZoomScale(10)).toBe(1);
    expect(particleStepPx(10, 1 / 60, 6)).toBeCloseTo(particleStepPx(10, 1 / 60, 11), 6);
  });

  it('fades trails on a time basis so refresh rate does not change trail length', () => {
    expect(TRAIL_KEEP_PER_60HZ).toBeCloseTo(0.91, 5);
    expect(trailKeep(1 / 60)).toBeCloseTo(0.91, 5);
    expect(trailKeep(1 / 120) ** 2).toBeCloseTo(trailKeep(1 / 60), 5);
  });

  it('keeps particle lifetime in the original v7 1.5–3.8 s range', () => {
    expect(PARTICLE_LIFE_MIN_SEC).toBeCloseTo(1.5, 5);
    expect(PARTICLE_LIFE_MIN_SEC + PARTICLE_LIFE_SPAN_SEC).toBeCloseTo(3.8, 5);
    expect(particleLife(0)).toBeCloseTo(1.5, 5);
    expect(particleLife(1)).toBeCloseTo(3.8, 5);
  });
});
