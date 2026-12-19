import { describe, expect, it } from 'vitest';
import { particleStepPx } from './streamConfig';
import { spawnStreamParticle, stepStreamParticle, streamParticleOffCanvas } from './streamParticle';

const SUBPIXEL_STEP = 0.3;
const FRAMES = 100;
const ANGLES_DEG = [23, 207] as const;

function canvasStep(angleDeg: number, stepPx: number): { dx: number; dy: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { dx: Math.cos(rad) * stepPx, dy: Math.sin(rad) * stepPx };
}

function headingDeg(dx: number, dy: number): number {
  return ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
}

/** Old Vindstraumar path: Leaflet rounds container pixels every frame. */
function accumulateWithLeafletRounding(
  startX: number,
  startY: number,
  dx: number,
  dy: number,
  frames: number,
): { x: number; y: number } {
  let x = startX;
  let y = startY;
  for (let i = 0; i < frames; i += 1) {
    const fromX = Math.round(x);
    const fromY = Math.round(y);
    x = fromX + dx;
    y = fromY + dy;
  }
  return { x, y };
}

describe('Vindstraumar sub-pixel particle motion', () => {
  it('keeps light and moderate wind steps below one pixel after the extra 30% slowdown', () => {
    expect(particleStepPx(2)).toBeCloseTo(0.44, 2);
    expect(particleStepPx(5)).toBeCloseTo(0.65, 2);
  });

  it.each(ANGLES_DEG)(
    'accumulates 0.3 px/frame at %s° over 100 frames without freezing or snapping',
    (angleDeg) => {
      const { dx, dy } = canvasStep(angleDeg, SUBPIXEL_STEP);
      expect(Math.abs(dx)).toBeLessThan(0.5);
      expect(Math.abs(dy)).toBeLessThan(0.5);

      const start = { x: 120.4, y: 80.7 };
      let { x, y } = start;
      for (let i = 0; i < FRAMES; i += 1) {
        ({ x, y } = stepStreamParticle(x, y, dx, dy));
      }

      expect(x).toBeCloseTo(start.x + dx * FRAMES, 10);
      expect(y).toBeCloseTo(start.y + dy * FRAMES, 10);
      expect(Math.hypot(x - start.x, y - start.y)).toBeCloseTo(SUBPIXEL_STEP * FRAMES, 10);
      expect(headingDeg(x - start.x, y - start.y)).toBeCloseTo(angleDeg, 8);
    },
  );

  it.each(ANGLES_DEG)(
    'shows integer pixel rounding would freeze or quantize the same %s° sub-pixel step',
    (angleDeg) => {
      const { dx, dy } = canvasStep(angleDeg, SUBPIXEL_STEP);
      const start = { x: 120.4, y: 80.7 };
      const rounded = accumulateWithLeafletRounding(start.x, start.y, dx, dy, FRAMES);
      const travel = Math.hypot(rounded.x - start.x, rounded.y - start.y);
      expect(travel).toBeLessThan(SUBPIXEL_STEP * FRAMES * 0.5);
    },
  );

  it('spawns particles in floating-point canvas space', () => {
    const particle = spawnStreamParticle({ x: 320, y: 180 }, 90, () => 0.25);
    expect(particle).toEqual({ x: 80, y: 45, age: 0, life: 90 });
  });

  it('respawns only after the particle leaves the 8 px canvas margin', () => {
    const size = { x: 320, y: 180 };
    expect(streamParticleOffCanvas(10, 10, size)).toBe(false);
    expect(streamParticleOffCanvas(-8, 10, size)).toBe(false);
    expect(streamParticleOffCanvas(-8.01, 10, size)).toBe(true);
    expect(streamParticleOffCanvas(328.01, 10, size)).toBe(true);
  });
});
