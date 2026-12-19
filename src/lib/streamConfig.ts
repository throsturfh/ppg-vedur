/**
 * Vindstraumar cadence restored from the original v7 curve, slowed to 40%
 * (half of the 80% PR #11 speed). Screen-pixel speed follows
 * clamped v5 step × 0.38 × 0.4 × 60, independent of zoom.
 * Frame delta is clamped so 60 Hz, 120 Hz, and mobile screens share the same visual speed.
 */
export const PARTICLE_STEP_SCALE = 0.38;
export const PARTICLE_SPEED_SCALE = 0.4;

export const MAX_FRAME_DT_SEC = 0.05;

/** Keep 0.91 of the trail each 60 Hz frame, matching the crisp v7 fade. */
export const TRAIL_KEEP_PER_60HZ = 0.91;

/** Original v7 life of 90–230 frames at 60 Hz. */
export const PARTICLE_LIFE_MIN_SEC = 1.5;
export const PARTICLE_LIFE_SPAN_SEC = 2.3;

export function clampFrameDt(dtSec: number): number {
  if (!Number.isFinite(dtSec) || dtSec <= 0) return 1 / 60;
  return Math.min(MAX_FRAME_DT_SEC, dtSec);
}

/** Pixel step used by v5 Vindstraumar before the v6 slowdown. */
export function v5ParticleStepPx(speed: number): number {
  return Math.max(2.2, Math.min(7.5, 1.6 + speed * 0.38));
}

/** Original v7 travel in CSS pixels per 60 Hz frame. */
export function v7ParticleStepPx(speed: number): number {
  return v5ParticleStepPx(speed) * PARTICLE_STEP_SCALE;
}

export function particleSpeedPxPerSec(speedMs: number): number {
  const speed = Number.isFinite(speedMs) ? speedMs : 0;
  return v7ParticleStepPx(speed) * PARTICLE_SPEED_SCALE * 60;
}

/** Screen-pixel speed stays constant across zoom. */
export function particleZoomScale(_zoom: number): number {
  return 1;
}

export function particleStepPx(speedMs: number, dtSec: number, zoom = 6): number {
  return particleSpeedPxPerSec(speedMs) * clampFrameDt(dtSec) * particleZoomScale(zoom);
}

export function trailKeep(dtSec: number): number {
  return TRAIL_KEEP_PER_60HZ ** (clampFrameDt(dtSec) * 60);
}

export function particleLife(random = Math.random()): number {
  return PARTICLE_LIFE_MIN_SEC + random * PARTICLE_LIFE_SPAN_SEC;
}
