import { DEFAULT_THRESHOLDS, THRESHOLD_GROUPS } from "../data/presets";
import { buildShear } from "./shear";
import { rateHour, rateAtMost, summarizeWindows } from "./rating";
import type { HourPoint, Thresholds } from "../types";
import { degreesOutside, inSector } from "./wind";

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

function hour(partial: Partial<HourPoint> = {}): HourPoint {
  return {
    time: "2026-12-18T12:00",
    temperature_2m: -2,
    relative_humidity_2m: 70,
    dew_point_2m: -8,
    precipitation: 0,
    rain: 0,
    precipitation_probability: 0,
    cloud_cover: 20,
    cloud_cover_low: 5,
    cloud_cover_mid: 10,
    cloud_cover_high: 10,
    visibility: 20000,
    wind_speed_10m: 3,
    wind_direction_10m: 200,
    wind_gusts_10m: 4,
    cape: 0,
    surface_pressure: 990,
    boundary_layer_height: 400,
    ...partial,
  };
}

const peers = [
  { label: "ECMWF", speed: 3, direction: 200 },
  { label: "GFS", speed: 3.4, direction: 210 },
];

const calmShear = buildShear(
  {
    time: "2026-12-18T12:00",
    surfaceWind: 3,
    surfaceDir: 200,
    surfaceTemp: -2,
    levels: [
      { hPa: 925, windSpeed: 4, windDirection: 210, temperature: -4, heightMsl: 700 },
      { hPa: 850, windSpeed: 5, windDirection: 220, temperature: -6, heightMsl: 1500 },
    ],
  },
  100,
  DEFAULT_THRESHOLDS.kennsla.shearSpeedMarginal,
  DEFAULT_THRESHOLDS.kennsla.shearDirMarginal,
);

const base = {
  sector: { kind: "sector" as const, from: 170, to: 250 },
  thresholds: DEFAULT_THRESHOLDS.kennsla,
  presetLabel: "Kennsla / Byrjandi",
  unit: "ms" as const,
  peers,
  shear: calmShear,
};

const perfect = rateHour({ ...base, hour: hour() });
assert(perfect.level === "PERFECT", `expected PERFECT, got ${perfect.level}: ${perfect.summary}`);

const windy = rateHour({ ...base, hour: hour({ wind_speed_10m: 8, wind_gusts_10m: 10 }) });
assert(windy.level === "NO-GO", `expected NO-GO for 8 m/s, got ${windy.level}`);

const fog = rateHour({ ...base, hour: hour({ visibility: 200 }) });
assert(fog.level === "NO-GO", "low visibility must be NO-GO");
assert(fog.summary.includes("skyggni"), fog.summary);

const open = rateHour({
  ...base,
  sector: { kind: "any" },
  hour: hour({ wind_direction_10m: 10 }),
});
assert(open.factors.find((item) => item.id === "direction")?.level === "PERFECT", "open site ignores direction");

const edge = rateHour({ ...base, hour: hour({ wind_direction_10m: 258 }) });
assert(edge.factors.find((item) => item.id === "direction")?.level === "MARGINAL", "8° outside a 15° margin is marginal");

const off = rateHour({ ...base, hour: hour({ wind_direction_10m: 20 }) });
assert(off.factors.find((item) => item.id === "direction")?.level === "NO-GO", "opposite direction is NO-GO");

const noWind = rateHour({ ...base, hour: hour({ wind_speed_10m: null }) });
assert(noWind.level === "ENGIN GÖGN", "missing wind is not a fabricated rating");

assert(inSector(350, 330, 30), "wrap sector includes 350");
assert(!inSector(180, 330, 30), "wrap sector excludes south");
assert(degreesOutside(300, 330, 30) === 30, `outside distance ${degreesOutside(300, 330, 30)}`);
assert(rateAtMost(4.5, 3, 4.5, 5.5) === "GOOD", "boundary is inclusive");

const windows = summarizeWindows(["NO-GO", "GOOD", "PERFECT", "MARGINAL", "GOOD"]);
assert(windows.good === "Góðir tímar (PERFECT/GOOD): 1–2, 4", windows.good);

const covered = new Set<string>(THRESHOLD_GROUPS.flatMap((group) => [group.perfect, group.good, group.marginal]));
covered.add("dirInsidePerfect");
covered.add("dirOutsideMarginal");
for (const key of Object.keys(DEFAULT_THRESHOLDS.kennsla) as (keyof Thresholds)[]) {
  assert(covered.has(key), `threshold ${key} is not editable`);
}

assert(calmShear.maxSpeed != null && calmShear.maxSpeed < 3, "sample shear stays small");
assert(calmShear.firstRough == null, "sample shear is inside student limits");

console.log("rating checks ok");
