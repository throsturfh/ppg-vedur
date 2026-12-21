export interface LevelInput {
  altitudeM: number;
  speed: number;
  direction: number;
  source: string;
  kind: 'agl' | 'pressure';
}

export interface ProfileRow {
  altitudeM: number;
  speed: number | null;
  direction: number | null;
  method: 'model' | 'interpolated' | 'missing';
  belowSite: boolean;
  detail: string;
}

export interface Shear {
  active: boolean;
  delta: number | null;
  refSpeed: number | null;
  refAltitude: number | null;
}

export const PROFILE_STEPS = [0, 300, 600, 1000, 1500, 2000];

/** Northern Hemisphere boundary-layer table: height AGL → clockwise veer and speed multiplier from 10 m wind. */
export const BOUNDARY_LAYER_TABLE = [
  { aglM: 10, veerDeg: 0, speedMultiplier: 1.00 },
  { aglM: 100, veerDeg: 10, speedMultiplier: 1.65 },
  { aglM: 200, veerDeg: 15, speedMultiplier: 2.00 },
  { aglM: 300, veerDeg: 20, speedMultiplier: 2.10 },
  { aglM: 400, veerDeg: 22, speedMultiplier: 2.20 },
  { aglM: 500, veerDeg: 25, speedMultiplier: 2.25 },
  { aglM: 600, veerDeg: 26, speedMultiplier: 2.30 },
  { aglM: 800, veerDeg: 28, speedMultiplier: 2.40 },
  { aglM: 1000, veerDeg: 30, speedMultiplier: 2.50 },
] as const;

export function boundaryLayerFactors(aglM: number): { veerDeg: number; speedMultiplier: number } {
  if (!Number.isFinite(aglM) || aglM <= BOUNDARY_LAYER_TABLE[0].aglM) {
    return { veerDeg: 0, speedMultiplier: 1 };
  }
  const last = BOUNDARY_LAYER_TABLE[BOUNDARY_LAYER_TABLE.length - 1];
  if (aglM >= last.aglM) return { veerDeg: last.veerDeg, speedMultiplier: last.speedMultiplier };
  for (let index = 1; index < BOUNDARY_LAYER_TABLE.length; index += 1) {
    const right = BOUNDARY_LAYER_TABLE[index];
    const left = BOUNDARY_LAYER_TABLE[index - 1];
    if (aglM <= right.aglM) {
      const t = (aglM - left.aglM) / (right.aglM - left.aglM);
      return {
        veerDeg: left.veerDeg + (right.veerDeg - left.veerDeg) * t,
        speedMultiplier: left.speedMultiplier + (right.speedMultiplier - left.speedMultiplier) * t,
      };
    }
  }
  return { veerDeg: last.veerDeg, speedMultiplier: last.speedMultiplier };
}

export function veerDirection(dir10m: number, veerDeg: number): number {
  return ((dir10m + veerDeg) % 360 + 360) % 360;
}

/** Drop a level that sits on top of another. Near the ground, keep the boundary-layer sample. */
export function dedupeLevels(levels: LevelInput[], surfaceElevation: number | null): LevelInput[] {
  const sorted = [...levels]
    .filter((level) => Number.isFinite(level.altitudeM) && Number.isFinite(level.speed) && Number.isFinite(level.direction))
    .sort((a, b) => a.altitudeM - b.altitudeM);
  const kept: LevelInput[] = [];
  for (const level of sorted) {
    const prev = kept[kept.length - 1];
    if (prev && Math.abs(prev.altitudeM - level.altitudeM) < 40) {
      const ground = surfaceElevation ?? 0;
      const preferIncoming = level.kind === 'pressure' && level.altitudeM > ground + 200;
      if (preferIncoming) kept[kept.length - 1] = level;
      continue;
    }
    kept.push(level);
  }
  return kept;
}

function nearest(levels: LevelInput[], altitude: number, within: number): LevelInput | null {
  let best: LevelInput | null = null;
  let bestDist = within;
  for (const level of levels) {
    const dist = Math.abs(level.altitudeM - altitude);
    if (dist <= bestDist) {
      best = level;
      bestDist = dist;
    }
  }
  return best;
}

function surfaceWind(levels: LevelInput[], surfaceElevation: number | null): LevelInput | null {
  const usable = levels.filter((level) => Number.isFinite(level.speed) && Number.isFinite(level.direction));
  if (!usable.length) return null;
  const target = (surfaceElevation ?? 0) + 10;
  const agl = usable.filter((level) => level.kind === 'agl');
  const pool = agl.length ? agl : usable;
  return pool.reduce((best, level) => (
    Math.abs(level.altitudeM - target) < Math.abs(best.altitudeM - target) ? level : best
  ));
}

function modelAtAltitude(usable: LevelInput[], altitudeM: number): { speed: number; direction: number; detail: string; method: ProfileRow['method'] } | null {
  const hit = nearest(usable, altitudeM, 50);
  if (hit) return { speed: hit.speed, direction: hit.direction, detail: hit.source, method: 'model' };
  let lower: LevelInput | null = null;
  let upper: LevelInput | null = null;
  for (const level of usable) {
    if (level.altitudeM <= altitudeM) lower = level;
    if (level.altitudeM >= altitudeM && !upper) upper = level;
  }
  if (lower && upper && upper.altitudeM > lower.altitudeM) {
    const t = (altitudeM - lower.altitudeM) / (upper.altitudeM - lower.altitudeM);
    return {
      speed: lower.speed + (upper.speed - lower.speed) * t,
      direction: lerp(lower.direction, upper.direction, t),
      detail: `reiknað úr ${lower.source} og ${upper.source}`,
      method: 'interpolated',
    };
  }
  return null;
}

function upperAirAt(usable: LevelInput[], altitudeM: number): { speed: number; direction: number; detail: string } | null {
  const pressure = usable.filter((level) => level.kind === 'pressure');
  if (!pressure.length) return null;
  const modeled = modelAtAltitude(pressure, altitudeM);
  return modeled ? { speed: modeled.speed, direction: modeled.direction, detail: modeled.detail } : null;
}

/**
 * Wind from sea level to 2 km.
 * Boundary-layer heights follow the 10 m surface-wind table.
 * Above 1000 m AGL the profile caps or blends into pressure-level wind.
 */
export function buildProfile(
  levels: LevelInput[],
  surfaceElevation: number | null,
  steps: number[] = PROFILE_STEPS,
): ProfileRow[] {
  const usable = dedupeLevels(levels, surfaceElevation);
  const surface = surfaceWind(usable, surfaceElevation);
  const ground = surfaceElevation ?? 0;
  return steps.map((altitudeM) => {
    const belowSite = surfaceElevation != null && altitudeM < surfaceElevation - 20;
    const mark = (detail: string): string => (belowSite ? `${detail} · neðan staðar` : detail);
    if (!usable.length) {
      return { altitudeM, speed: null, direction: null, method: 'missing', belowSite, detail: mark('vantar líkanhæð') };
    }
    if (belowSite || !surface) {
      const modeled = modelAtAltitude(usable, altitudeM);
      if (!modeled) {
        return { altitudeM, speed: null, direction: null, method: 'missing', belowSite, detail: mark('vantar líkanhæð') };
      }
      return {
        altitudeM,
        speed: round1(modeled.speed),
        direction: modeled.direction,
        method: modeled.method,
        belowSite,
        detail: mark(modeled.detail),
      };
    }

    const aglM = Math.max(0, altitudeM - ground);
    const factors = boundaryLayerFactors(aglM);
    const tableSpeed = surface.speed * factors.speedMultiplier;
    const tableDir = veerDirection(surface.direction, factors.veerDeg);
    if (aglM <= 1000) {
      return {
        altitudeM,
        speed: round1(tableSpeed),
        direction: tableDir,
        method: 'interpolated',
        belowSite,
        detail: mark(`jaðarlag úr 10 m vindi · +${round1(factors.veerDeg)}°`),
      };
    }

    const upper = upperAirAt(usable, altitudeM);
    if (!upper) {
      return {
        altitudeM,
        speed: round1(tableSpeed),
        direction: tableDir,
        method: 'interpolated',
        belowSite,
        detail: mark('jaðarlag yfir 1000 m · +30°'),
      };
    }
    const t = Math.max(0, Math.min(1, (aglM - 1000) / 500));
    return {
      altitudeM,
      speed: round1(tableSpeed + (upper.speed - tableSpeed) * t),
      direction: lerp(tableDir, upper.direction, t),
      method: 'interpolated',
      belowSite,
      detail: mark(`blandað við ${upper.detail}`),
    };
  });
}

function lerp(a: number, b: number, t: number): number {
  const delta = ((b - a + 540) % 360) - 180;
  return (a + delta * t + 360) % 360;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function detectShear(rows: ProfileRow[], surfaceElevation: number | null): Shear {
  const valid = rows.filter((row) => row.speed != null && !row.belowSite);
  if (valid.length < 2) return { active: false, delta: null, refSpeed: null, refAltitude: null };
  const ground = surfaceElevation ?? valid[0].altitudeM;
  let ref = valid[0];
  for (const row of valid) {
    if (Math.abs(row.altitudeM - ground) < Math.abs(ref.altitudeM - ground)) ref = row;
  }
  let max = ref.speed ?? 0;
  for (const row of valid) {
    if (row.altitudeM > ref.altitudeM + 50 && (row.speed ?? 0) > max) max = row.speed ?? 0;
  }
  const delta = Math.round((max - (ref.speed ?? 0)) * 10) / 10;
  if (delta >= 3) {
    return { active: true, delta, refSpeed: ref.speed, refAltitude: ref.altitudeM };
  }
  return { active: false, delta: null, refSpeed: ref.speed, refAltitude: ref.altitudeM };
}

export function rowInShear(row: ProfileRow, shear: Shear): boolean {
  if (!shear.active || shear.refSpeed == null || shear.refAltitude == null || row.speed == null) return false;
  return row.altitudeM > shear.refAltitude + 50 && row.speed >= shear.refSpeed + 3;
}
