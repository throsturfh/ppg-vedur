/**
 * Vindstraumar cadence matched to vedur.is/kort Vindakort.
 * Live layer settings: speed 0.0015, uniformSpeed, fadeFactor 0.06.
 * On a ~960×900 canvas that is ~2.2 CSS px/s per m/s, linear in wind speed,
 * and independent of zoom because motion is measured in screen pixels.
 */
export const PARTICLE_PX_PER_SEC_PER_MS = 2.2;

/** Previous v7 travel, kept so tests can report the before/after speeds. */
export function v7ParticleStepPx(speed: number): number {
  const v5 = Math.max(2.2, Math.min(7.5, 1.6 + speed * 0.38));
  return v5 * 0.38;
}

export const MAX_FRAME_DT_SEC = 0.05;

/** vedur.is fadeFactor 0.06 ⇒ keep 0.94 of the trail each 60 Hz frame. */
export const TRAIL_KEEP_PER_60HZ = 0.94;

export const PARTICLE_LIFE_MIN_SEC = 1.8;
export const PARTICLE_LIFE_SPAN_SEC = 2.2;

export function clampFrameDt(dtSec: number): number {
  if (!Number.isFinite(dtSec) || dtSec <= 0) return 1 / 60;
  return Math.min(MAX_FRAME_DT_SEC, dtSec);
}

export function particleSpeedPxPerSec(speedMs: number): number {
  if (!Number.isFinite(speedMs) || speedMs <= 0) return 0;
  return speedMs * PARTICLE_PX_PER_SEC_PER_MS;
}

/** Screen-pixel speed stays constant across zoom, matching vedur.is uniformSpeed. */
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
