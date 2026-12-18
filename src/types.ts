export type Level = "PERFECT" | "GOOD" | "MARGINAL" | "NO-GO";

export type FactorStatus = Level | "MISSING";

export type Unit = "ms" | "kt";

export type PresetId = "kennsla" | "midlungs" | "reyndur";

export type ModelId = "ecmwf" | "gfs" | "icon" | "metno";

export type AloftId = "ecmwf025" | "gfs" | "icon";

export type Terrain = "hill" | "flat" | "coast";

export type Sector = { kind: "any" } | { kind: "sector"; from: number; to: number };

export type Spot = {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  terrain: Terrain;
  sector: Sector;
  note?: string;
  custom?: boolean;
};

export type Thresholds = {
  windPerfect: number;
  windGood: number;
  windMarginal: number;
  gustPerfect: number;
  gustGood: number;
  gustMarginal: number;
  gustSpreadPerfect: number;
  gustSpreadGood: number;
  gustSpreadMarginal: number;
  popPerfect: number;
  popGood: number;
  popMarginal: number;
  rainPerfect: number;
  rainGood: number;
  rainMarginal: number;
  rhPerfect: number;
  rhGood: number;
  rhMarginal: number;
  dewPerfect: number;
  dewGood: number;
  dewMarginal: number;
  basePerfect: number;
  baseGood: number;
  baseMarginal: number;
  lowCloudPerfect: number;
  lowCloudGood: number;
  lowCloudMarginal: number;
  cloudPerfect: number;
  cloudGood: number;
  cloudMarginal: number;
  visPerfect: number;
  visGood: number;
  visMarginal: number;
  shearSpeedPerfect: number;
  shearSpeedGood: number;
  shearSpeedMarginal: number;
  shearDirPerfect: number;
  shearDirGood: number;
  shearDirMarginal: number;
  capePerfect: number;
  capeGood: number;
  capeMarginal: number;
  lapsePerfect: number;
  lapseGood: number;
  lapseMarginal: number;
  modelSpreadPerfect: number;
  modelSpreadGood: number;
  modelSpreadMarginal: number;
  modelDirPerfect: number;
  modelDirGood: number;
  modelDirMarginal: number;
  dirInsidePerfect: number;
  dirOutsideMarginal: number;
};

export type HourPoint = {
  time: string;
  temperature_2m: number | null;
  relative_humidity_2m: number | null;
  dew_point_2m: number | null;
  precipitation: number | null;
  rain: number | null;
  precipitation_probability: number | null;
  cloud_cover: number | null;
  cloud_cover_low: number | null;
  cloud_cover_mid: number | null;
  cloud_cover_high: number | null;
  visibility: number | null;
  wind_speed_10m: number | null;
  wind_direction_10m: number | null;
  wind_gusts_10m: number | null;
  cape: number | null;
  surface_pressure: number | null;
  boundary_layer_height: number | null;
};

export type SunTimes = {
  date: string;
  sunrise: string | null;
  sunset: string | null;
};

export type SurfaceModel = {
  id: ModelId;
  label: string;
  detail: string;
  status: "ok" | "error";
  message?: string;
  href?: string;
  elevation: number | null;
  hours: HourPoint[];
  sun: SunTimes[];
};

export type AloftLevel = {
  hPa: number;
  windSpeed: number | null;
  windDirection: number | null;
  temperature: number | null;
  heightMsl: number | null;
};

export type AloftHour = {
  time: string;
  surfaceWind: number | null;
  surfaceDir: number | null;
  surfaceTemp: number | null;
  levels: AloftLevel[];
};

export type AloftModel = {
  id: AloftId;
  label: string;
  detail: string;
  status: "ok" | "error";
  message?: string;
  elevation: number | null;
  hours: AloftHour[];
};

export type ForecastBundle = {
  surface: SurfaceModel[];
  aloft: AloftModel[];
};

export type VedurObs = {
  time: string | null;
  f: number | null;
  fx: number | null;
  fg: number | null;
  d: number | null;
  dTxt: string | null;
  t: number | null;
  rh: number | null;
  td: number | null;
  r: number | null;
  p: number | null;
};

export type VedurReport = {
  status: "ok" | "error" | "empty";
  message?: string;
  station: {
    id: number;
    name: string;
    lat: number;
    lon: number;
    elevation: number | null;
    distanceKm: number;
  } | null;
  tenMin: VedurObs | null;
  hour: VedurObs | null;
};

export type MetarParsed = {
  icao: string;
  raw: string;
  windDir: number | "VRB" | null;
  windKt: number | null;
  gustKt: number | null;
  visibility: string | null;
  tempC: number | null;
  dewC: number | null;
  qnh: number | null;
  cavok: boolean;
};

export type AirportReport = {
  icao: string;
  name: string;
  distanceKm: number;
  nearest: boolean;
  metar: { status: "ok" | "error"; message?: string; raw: string | null; parsed: MetarParsed | null };
  taf: { status: "ok" | "error" | "skipped"; message?: string; raw: string | null };
};

export type MetarBundle = {
  aviationWeather: {
    status: "blocked";
    message: string;
  };
  airports: AirportReport[];
};

export type Factor = {
  id: string;
  title: string;
  level: FactorStatus;
  valueText: string;
  ruleText: string;
  note?: string;
};

export type RatingResult = {
  level: Level | "ENGIN GÖGN";
  factors: Factor[];
  summary: string;
  missing: string[];
};

export type Settings = {
  version: 1;
  spotId: string;
  unit: Unit;
  presetId: PresetId;
  thresholds: Record<PresetId, Thresholds>;
  favorites: string[];
  customSpots: Spot[];
  sectorOverrides: Record<string, Sector>;
  primaryModel: ModelId;
  aloftModel: AloftId;
};
