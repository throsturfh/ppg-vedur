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

export const PROFILE_STEPS = [0, 250, 500, 750, 1000, 1250, 1500, 1750, 2000];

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

/**
 * Wind from sea level to 2 km.
 * Values between model levels are linear in speed and circular in direction.
 * Nothing is extrapolated past the highest or lowest model level by more than 50 m.
 */
export function buildProfile(
  levels: LevelInput[],
  surfaceElevation: number | null,
  steps: number[] = PROFILE_STEPS,
): ProfileRow[] {
  const usable = dedupeLevels(levels, surfaceElevation);
  return steps.map((altitudeM) => {
    const belowSite = surfaceElevation != null && altitudeM < surfaceElevation - 20;
    const mark = (detail: string): string => (belowSite ? `${detail} · neðan staðar` : detail);
    if (!usable.length) {
      return { altitudeM, speed: null, direction: null, method: 'missing', belowSite, detail: mark('vantar líkanhæð') };
    }
    const hit = nearest(usable, altitudeM, 50);
    if (hit) {
      return {
        altitudeM,
        speed: round1(hit.speed),
        direction: hit.direction,
        method: 'model',
        belowSite,
        detail: mark(hit.source),
      };
    }
    let lower: LevelInput | null = null;
    let upper: LevelInput | null = null;
    for (const level of usable) {
      if (level.altitudeM <= altitudeM) lower = level;
      if (level.altitudeM >= altitudeM && !upper) upper = level;
    }
    if (lower && upper && upper.altitudeM > lower.altitudeM) {
      const t = (altitudeM - lower.altitudeM) / (upper.altitudeM - lower.altitudeM);
      const speed = lower.speed + (upper.speed - lower.speed) * t;
      const direction = lerp(lower.direction, upper.direction, t);
      return {
        altitudeM,
        speed: round1(speed),
        direction,
        method: 'interpolated',
        belowSite,
        detail: mark(`reiknað úr ${lower.source} og ${upper.source}`),
      };
    }
    return { altitudeM, speed: null, direction: null, method: 'missing', belowSite, detail: mark('vantar líkanhæð') };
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
