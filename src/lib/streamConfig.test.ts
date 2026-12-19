import { describe, expect, it } from 'vitest';
import {
  MAX_FRAME_DT_SEC,
  PARTICLE_PX_PER_SEC_PER_MS,
  TRAIL_KEEP_PER_60HZ,
  clampFrameDt,
  particleSpeedPxPerSec,
  particleStepPx,
  particleZoomScale,
  trailKeep,
  v7ParticleStepPx,
} from './streamConfig';

describe('Vindstraumar speed', () => {
  it('moves linearly with wind speed at the vedur.is cadence', () => {
    expect(PARTICLE_PX_PER_SEC_PER_MS).toBeCloseTo(2.2, 5);
    expect(particleSpeedPxPerSec(2)).toBeCloseTo(4.4, 5);
    expect(particleSpeedPxPerSec(6)).toBeCloseTo(13.2, 5);
    expect(particleSpeedPxPerSec(8)).toBeCloseTo(17.6, 5);
    expect(particleSpeedPxPerSec(15)).toBeCloseTo(33, 5);
    expect(particleSpeedPxPerSec(6) / particleSpeedPxPerSec(3)).toBeCloseTo(2, 5);
  });

  it('keeps light wind gentle, moderate wind calm, and strong wind clearly faster', () => {
    expect(particleSpeedPxPerSec(2)).toBeLessThan(6);
    expect(particleSpeedPxPerSec(6)).toBeGreaterThan(particleSpeedPxPerSec(2));
    expect(particleSpeedPxPerSec(6)).toBeLessThan(16);
    expect(particleSpeedPxPerSec(15)).toBeGreaterThan(particleSpeedPxPerSec(8) * 1.5);
    expect(particleSpeedPxPerSec(8)).toBeLessThan(v7ParticleStepPx(8) * 60);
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

  it('keeps screen-pixel speed independent of zoom, like vedur.is', () => {
    expect(particleZoomScale(6)).toBe(1);
    expect(particleZoomScale(10)).toBe(1);
    expect(particleStepPx(10, 1 / 60, 6)).toBeCloseTo(particleStepPx(10, 1 / 60, 11), 6);
  });

  it('fades trails on a time basis so refresh rate does not change trail length', () => {
    expect(TRAIL_KEEP_PER_60HZ).toBeCloseTo(0.94, 5);
    expect(trailKeep(1 / 60)).toBeCloseTo(0.94, 5);
    expect(trailKeep(1 / 120) ** 2).toBeCloseTo(trailKeep(1 / 60), 5);
  });
});
