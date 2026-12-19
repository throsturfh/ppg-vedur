/** Floating-point canvas coordinates. Leaflet `latLngToContainerPoint` rounds to integer pixels. */
export interface StreamParticle {
  x: number;
  y: number;
  age: number;
  life: number;
}

export function spawnStreamParticle(
  size: { x: number; y: number },
  life: number,
  random: () => number = Math.random,
): StreamParticle {
  return {
    x: random() * size.x,
    y: random() * size.y,
    age: 0,
    life,
  };
}

/** Advance a particle by a screen-space wind step without integer pixel rounding. */
export function stepStreamParticle(
  x: number,
  y: number,
  dx: number,
  dy: number,
): { x: number; y: number } {
  return { x: x + dx, y: y + dy };
}

export function streamParticleOffCanvas(
  x: number,
  y: number,
  size: { x: number; y: number },
  margin = 8,
): boolean {
  return x < -margin || y < -margin || x > size.x + margin || y > size.y + margin;
}
