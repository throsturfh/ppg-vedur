/**
 * Vindstraumar cadence for phones and desktop.
 * Linear screen-pixel speed: 8.0 CSS px/s per m/s, independent of zoom.
 * Frame delta is clamped so 60 Hz, 120 Hz, and mobile screens share the same visual speed.
 */
export const PARTICLE_PX_PER_SEC_PER_MS = 8.0;

export const MAX_FRAME_DT_SEC = 0.05;

/** Keep 0.92 of the trail each 60 Hz frame so faster streaks stay clean. */
export const TRAIL_KEEP_PER_60HZ = 0.92;

export const PARTICLE_LIFE_MIN_SEC = 1.4;
export const PARTICLE_LIFE_SPAN_SEC = 1.6;

export function clampFrameDt(dtSec: number): number {
  if (!Number.isFinite(dtSec) || dtSec <= 0) return 1 / 60;
  return Math.min(MAX_FRAME_DT_SEC, dtSec);
}

export function particleSpeedPxPerSec(speedMs: number): number {
  if (!Number.isFinite(speedMs) || speedMs <= 0) return 0;
  return speedMs * PARTICLE_PX_PER_SEC_PER_MS;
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
