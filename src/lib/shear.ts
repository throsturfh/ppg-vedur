import { isNum } from "./format";
import { angularDiff } from "./wind";
import type { AloftHour, AloftLevel } from "../types";

export type ShearLayer = {
  label: string;
  hPa: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  temperature: number | null;
  heightMsl: number | null;
  agl: number | null;
  belowGround: boolean;
  missing: boolean;
};

export type ShearPair = {
  lower: string;
  upper: string;
  lowerAgl: number | null;
  upperAgl: number | null;
  speed: number;
  dir: number;
  gapM: number | null;
};

export type ShearReport = {
  layers: ShearLayer[];
  omitted: string[];
  maxSpeed: number | null;
  maxDir: number | null;
  worst: ShearPair | null;
  firstRough: ShearPair | null;
  topAgl: number | null;
  lapse: { value: number; level: string; agl: number } | null;
};

const PRESSURE_LEVELS = [1000, 975, 950, 925, 850, 700, 600];

function aglOf(heightMsl: number | null, elevation: number | null): number | null {
  if (!isNum(heightMsl) || !isNum(elevation)) return null;
  return heightMsl - elevation;
}

export function buildShear(
  hour: AloftHour | null,
  elevation: number | null,
  roughSpeed: number,
  roughDir: number,
): ShearReport {
  const empty: ShearReport = {
    layers: [],
    omitted: [],
    maxSpeed: null,
    maxDir: null,
    worst: null,
    firstRough: null,
    topAgl: null,
    lapse: null,
  };
  if (!hour) return empty;

  const omitted: string[] = [];
  const layers: ShearLayer[] = [];

  if (isNum(hour.surfaceWind) || isNum(hour.surfaceDir)) {
    layers.push({
      label: "10 m",
      hPa: null,
      windSpeed: hour.surfaceWind,
      windDirection: hour.surfaceDir,
      temperature: hour.surfaceTemp,
      heightMsl: isNum(elevation) ? elevation + 10 : null,
      agl: 10,
      belowGround: false,
      missing: false,
    });
  }

  const byPressure = new Map(hour.levels.map((level) => [level.hPa, level]));
  for (const hPa of PRESSURE_LEVELS) {
    const level: AloftLevel | undefined = byPressure.get(hPa);
    if (!level) continue;
    const hasAny = [level.windSpeed, level.windDirection, level.temperature, level.heightMsl].some(isNum);
    if (!hasAny) {
      omitted.push(`${hPa} hPa`);
      continue;
    }
    const agl = aglOf(level.heightMsl, elevation);
    const belowGround = isNum(agl) && agl < -15;
    layers.push({
      label: `${hPa} hPa`,
      hPa,
      windSpeed: level.windSpeed,
      windDirection: level.windDirection,
      temperature: level.temperature,
      heightMsl: level.heightMsl,
      agl: belowGround ? agl : isNum(agl) ? Math.max(0, agl) : null,
      belowGround,
      missing: !isNum(level.windSpeed) || !isNum(level.windDirection),
    });
  }

  const usable = layers.filter(
    (layer) => !layer.belowGround && !layer.missing && isNum(layer.windSpeed) && isNum(layer.windDirection),
  );
  usable.sort((a, b) => {
    if (isNum(a.agl) && isNum(b.agl)) return a.agl - b.agl;
    if (isNum(a.agl)) return -1;
    if (isNum(b.agl)) return 1;
    return (b.hPa ?? 0) - (a.hPa ?? 0);
  });

  const pairs: ShearPair[] = [];
  for (let i = 0; i < usable.length - 1; i += 1) {
    const lower = usable[i];
    const upper = usable[i + 1];
    if (!isNum(lower.windSpeed) || !isNum(upper.windSpeed) || !isNum(lower.windDirection) || !isNum(upper.windDirection)) {
      continue;
    }
    pairs.push({
      lower: lower.label,
      upper: upper.label,
      lowerAgl: lower.agl,
      upperAgl: upper.agl,
      speed: Math.abs(upper.windSpeed - lower.windSpeed),
      dir: angularDiff(lower.windDirection, upper.windDirection),
      gapM: isNum(lower.agl) && isNum(upper.agl) ? upper.agl - lower.agl : null,
    });
  }

  let worst: ShearPair | null = null;
  for (const pair of pairs) {
    if (!worst || pair.speed > worst.speed || (pair.speed === worst.speed && pair.dir > worst.dir)) worst = pair;
  }
  const firstRough = pairs.find((pair) => pair.speed > roughSpeed || pair.dir > roughDir) ?? null;
  const agls = usable.map((layer) => layer.agl).filter(isNum);
  const topAgl = agls.length ? Math.max(...agls) : null;

  let lapse: ShearReport["lapse"] = null;
  if (isNum(hour.surfaceTemp)) {
    const candidates = layers.filter(
      (layer) => !layer.belowGround && isNum(layer.temperature) && isNum(layer.agl) && layer.agl >= 300,
    );
    candidates.sort((a, b) => Math.abs((a.agl ?? 0) - 1000) - Math.abs((b.agl ?? 0) - 1000));
    const pick = candidates[0];
    if (pick && isNum(pick.temperature) && isNum(pick.agl) && pick.agl > 0) {
      lapse = {
        value: ((hour.surfaceTemp - pick.temperature) / pick.agl) * 1000,
        level: pick.label,
        agl: pick.agl,
      };
    }
  }

  return {
    layers,
    omitted,
    maxSpeed: pairs.length ? Math.max(...pairs.map((pair) => pair.speed)) : null,
    maxDir: pairs.length ? Math.max(...pairs.map((pair) => pair.dir)) : null,
    worst,
    firstRough,
    topAgl,
    lapse,
  };
}
