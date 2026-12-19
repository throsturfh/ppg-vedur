/** Pixel step used by v5 Vindstraumar before the v6 slowdown. */
export function v5ParticleStepPx(speed: number): number {
  return Math.max(2.2, Math.min(7.5, 1.6 + speed * 0.38));
}

/** v6 multiplies v5 particle travel by this factor so the flow is ~62% slower. */
export const PARTICLE_STEP_SCALE = 0.266;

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
