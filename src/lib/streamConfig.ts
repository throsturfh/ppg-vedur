/** 4.5 px/s per m/s at 60 fps, matching vedur.is/kort/. */
export const PARTICLE_PX_PER_MS_PER_FRAME = 0.075;

/** Cap at 25 m/s → 1.875 px/frame. */
export const PARTICLE_MAX_STEP_PX = 25 * PARTICLE_PX_PER_MS_PER_FRAME;

/** Keep 94% of the previous frame (vedur.is/kort/ fadeFactor 0.06). */
export const STREAMLINE_FADE = 0.94;

export const PARTICLE_LIFE_MIN = 90;
export const PARTICLE_LIFE_SPAN = 140;

export function particleStepPx(speed: number): number {
  return Math.max(0, Math.min(PARTICLE_MAX_STEP_PX, speed * PARTICLE_PX_PER_MS_PER_FRAME));
}

export function particleLife(random = Math.random()): number {
  return PARTICLE_LIFE_MIN + random * PARTICLE_LIFE_SPAN;
}
