/** Pixel step used by v5 Vindstraumar before the v6 slowdown. */
export function v5ParticleStepPx(speed: number): number {
  return Math.max(2.2, Math.min(7.5, 1.6 + speed * 0.38));
}

/** v5 particle travel scaled to 0.266, then slowed by another 30%. */
export const PARTICLE_STEP_SCALE = 0.1862;

/** Keep more of the previous frame so slower particles still leave readable trails. */
export const STREAMLINE_FADE = 0.91;

export const PARTICLE_LIFE_MIN = 90;
export const PARTICLE_LIFE_SPAN = 140;

export function particleStepPx(speed: number): number {
  return v5ParticleStepPx(speed) * PARTICLE_STEP_SCALE;
}

export function particleLife(random = Math.random()): number {
  return PARTICLE_LIFE_MIN + random * PARTICLE_LIFE_SPAN;
}
