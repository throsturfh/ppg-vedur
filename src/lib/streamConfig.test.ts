import { describe, expect, it } from 'vitest';
import {
  MAX_FRAME_DT_SEC,
  PARTICLE_LIFE_MIN_SEC,
  PARTICLE_LIFE_SPAN_SEC,
  PARTICLE_PX_PER_SEC_PER_MS,
  TRAIL_KEEP_PER_60HZ,
  clampFrameDt,
  particleLife,
  particleSpeedPxPerSec,
  particleStepPx,
  particleZoomScale,
  trailKeep,
} from './streamConfig';

describe('Vindstraumar speed', () => {
  it('moves linearly with wind speed at 8.0 CSS px/s per m/s', () => {
    expect(PARTICLE_PX_PER_SEC_PER_MS).toBeCloseTo(8.0, 5);
    expect(particleSpeedPxPerSec(3)).toBeCloseTo(24, 5);
    expect(particleSpeedPxPerSec(5)).toBeCloseTo(40, 5);
    expect(particleSpeedPxPerSec(8)).toBeCloseTo(64, 5);
    expect(particleSpeedPxPerSec(12)).toBeCloseTo(96, 5);
    expect(particleSpeedPxPerSec(18)).toBeCloseTo(144, 5);
    expect(particleSpeedPxPerSec(6) / particleSpeedPxPerSec(3)).toBeCloseTo(2, 5);
  });

  it('keeps light wind readable and strong wind clearly faster', () => {
    expect(particleSpeedPxPerSec(3)).toBeGreaterThan(20);
    expect(particleSpeedPxPerSec(5)).toBeGreaterThan(particleSpeedPxPerSec(3));
    expect(particleSpeedPxPerSec(8)).toBeGreaterThan(particleSpeedPxPerSec(5));
    expect(particleSpeedPxPerSec(18)).toBeGreaterThan(particleSpeedPxPerSec(8) * 1.5);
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
    expect(TRAIL_KEEP_PER_60HZ).toBeCloseTo(0.92, 5);
    expect(trailKeep(1 / 60)).toBeCloseTo(0.92, 5);
    expect(trailKeep(1 / 120) ** 2).toBeCloseTo(trailKeep(1 / 60), 5);
  });

  it('keeps particle lifetime in the 1.4–3.0 s range', () => {
    expect(PARTICLE_LIFE_MIN_SEC).toBeCloseTo(1.4, 5);
    expect(PARTICLE_LIFE_MIN_SEC + PARTICLE_LIFE_SPAN_SEC).toBeCloseTo(3.0, 5);
    expect(particleLife(0)).toBeCloseTo(1.4, 5);
    expect(particleLife(1)).toBeCloseTo(3.0, 5);
  });
});
