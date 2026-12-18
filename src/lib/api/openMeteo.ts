import type { AloftHour, AloftId, AloftLevel, AloftModel, ForecastBundle, HourPoint, ModelId, SunTimes, SurfaceModel } from "../../types";
import { isNum } from "../format";

const PRESSURE = [1000, 975, 950, 925, 850, 700, 600];

const SURFACE_VARS = [
  "temperature_2m",
  "relative_humidity_2m",
  "dew_point_2m",
  "precipitation",
  "rain",
  "precipitation_probability",
  "cloud_cover",
  "cloud_cover_low",
  "cloud_cover_mid",
  "cloud_cover_high",
  "visibility",
  "wind_speed_10m",
  "wind_direction_10m",
  "wind_gusts_10m",
  "cape",
  "surface_pressure",
  "boundary_layer_height",
];

const METNO_VARS = [
  "temperature_2m",
  "relative_humidity_2m",
  "dew_point_2m",
  "precipitation",
  "rain",
  "cloud_cover",
  "wind_speed_10m",
  "wind_direction_10m",
  "wind_gusts_10m",
  "surface_pressure",
];

type SurfaceSpec = {
  id: ModelId;
  label: string;
  detail: string;
  url: string;
  models?: string;
  vars: string[];
};

type AloftSpec = {
  id: AloftId;
  label: string;
  detail: string;
  url: string;
  models: string;
};

const SURFACE: SurfaceSpec[] = [
  {
    id: "ecmwf",
    label: "ECMWF",
    detail: "IFS HRES 9 km",
    url: "https://api.open-meteo.com/v1/forecast",
    models: "ecmwf_ifs",
    vars: SURFACE_VARS,
  },
  {
    id: "gfs",
    label: "GFS",
    detail: "gfs_seamless",
    url: "https://api.open-meteo.com/v1/gfs",
    models: "gfs_seamless",
    vars: SURFACE_VARS,
  },
  {
    id: "icon",
    label: "ICON",
    detail: "icon_seamless",
    url: "https://api.open-meteo.com/v1/dwd-icon",
    models: "icon_seamless",
    vars: SURFACE_VARS,
  },
  {
    id: "metno",
    label: "MET Norway",
    detail: "MET Nordic",
    url: "https://api.open-meteo.com/v1/metno",
    vars: METNO_VARS,
  },
];

const ALOFT: AloftSpec[] = [
  {
    id: "ecmwf025",
    label: "ECMWF IFS 0.25°",
    detail: "Þrýstifletir eru ekki í 9 km IFS-keyrslunni",
    url: "https://api.open-meteo.com/v1/forecast",
    models: "ecmwf_ifs025",
  },
  {
    id: "gfs",
    label: "GFS",
    detail: "gfs_seamless, þrýstifletir",
    url: "https://api.open-meteo.com/v1/gfs",
    models: "gfs_seamless",
  },
  {
    id: "icon",
    label: "ICON",
    detail: "icon_seamless, þrýstifletir",
    url: "https://api.open-meteo.com/v1/dwd-icon",
    models: "icon_seamless",
  },
];

export async function fetchForecast(lat: number, lon: number, signal: AbortSignal): Promise<ForecastBundle> {
  const [surface, aloft] = await Promise.all([
    Promise.all(SURFACE.map((spec) => fetchSurface(spec, lat, lon, signal))),
    Promise.all(ALOFT.map((spec) => fetchAloft(spec, lat, lon, signal))),
  ]);
  return { surface, aloft };
}

async function fetchSurface(spec: SurfaceSpec, lat: number, lon: number, signal: AbortSignal): Promise<SurfaceModel> {
  const blank: SurfaceModel = {
    id: spec.id,
    label: spec.label,
    detail: spec.detail,
    status: "error",
    elevation: null,
    hours: [],
    sun: [],
  };
  const href = buildUrl(spec.url, lat, lon, spec.vars, spec.models, true);
  // MET Nordic's grid starts east of Iceland. A request west of 12°W is a known
  // HTTP 400, which Chrome logs as a console error even when the app handles it.
  if (spec.id === "metno" && lon < -12) {
    return {
      ...blank,
      href,
      message:
        "MET Nordic nær ekki yfir Ísland. Open-Meteo svarar 400 fyrir lengd vestan 12°V, svo engin tala er sótt og engin er sýnd.",
    };
  }
  const result = await getJson(href, signal);
  if (!result.ok) return { ...blank, href, message: explain(spec.id, result.message) };
  const hours = readHours(result.data);
  if (!hours) return { ...blank, message: "Óvænt svar frá Open-Meteo" };
  return {
    ...blank,
    status: "ok",
    message: undefined,
    elevation: isNum(result.data.elevation) ? result.data.elevation : null,
    hours,
    sun: readSun(result.data),
  };
}

async function fetchAloft(spec: AloftSpec, lat: number, lon: number, signal: AbortSignal): Promise<AloftModel> {
  const blank: AloftModel = {
    id: spec.id,
    label: spec.label,
    detail: spec.detail,
    status: "error",
    elevation: null,
    hours: [],
  };
  const vars = ["temperature_2m", "wind_speed_10m", "wind_direction_10m"];
  for (const level of PRESSURE) {
    vars.push(
      `wind_speed_${level}hPa`,
      `wind_direction_${level}hPa`,
      `temperature_${level}hPa`,
      `geopotential_height_${level}hPa`,
    );
  }
  const result = await getJson(buildUrl(spec.url, lat, lon, vars, spec.models, false), signal);
  if (!result.ok) return { ...blank, message: result.message };
  const hours = readAloft(result.data);
  if (!hours) return { ...blank, message: "Óvænt svar frá Open-Meteo" };
  return {
    ...blank,
    status: "ok",
    message: undefined,
    elevation: isNum(result.data.elevation) ? result.data.elevation : null,
    hours,
  };
}

function buildUrl(base: string, lat: number, lon: number, vars: string[], models: string | undefined, daily: boolean): string {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    hourly: vars.join(","),
    wind_speed_unit: "ms",
    timezone: "Atlantic/Reykjavik",
    forecast_days: "8",
  });
  if (models) params.set("models", models);
  if (daily) params.set("daily", "sunrise,sunset");
  return `${base}?${params.toString()}`;
}

async function getJson(url: string, signal: AbortSignal): Promise<{ ok: true; data: Json } | { ok: false; message: string }> {
  try {
    const response = await fetch(url, {
      signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    const text = await response.text();
    let data: Json | null = null;
    try {
      data = JSON.parse(text) as Json;
    } catch {
      return { ok: false, message: `HTTP ${response.status}` };
    }
    if (!response.ok || data.error) {
      const reason = typeof data.reason === "string" ? data.reason : `HTTP ${response.status}`;
      return { ok: false, message: reason };
    }
    return { ok: true, data };
  } catch (error) {
    if (isAbort(error)) throw error;
    return { ok: false, message: "Tenging rofnaði" };
  }
}

function explain(id: ModelId, reason: string): string {
  if (id === "metno" && /no data is available/i.test(reason)) {
    return "MET Nordic í Open-Meteo nær ekki yfir Ísland. Svarið var: No data is available for this location.";
  }
  return reason;
}

type Json = {
  error?: boolean;
  reason?: string;
  elevation?: number;
  hourly?: Record<string, unknown>;
  daily?: Record<string, unknown>;
};

function readHours(data: Json): HourPoint[] | null {
  const hourly = data.hourly;
  const times = hourly?.time;
  if (!Array.isArray(times)) return null;
  return times.map((time, index) => ({
    time: String(time),
    temperature_2m: at(hourly, "temperature_2m", index),
    relative_humidity_2m: at(hourly, "relative_humidity_2m", index),
    dew_point_2m: at(hourly, "dew_point_2m", index),
    precipitation: at(hourly, "precipitation", index),
    rain: at(hourly, "rain", index),
    precipitation_probability: at(hourly, "precipitation_probability", index),
    cloud_cover: at(hourly, "cloud_cover", index),
    cloud_cover_low: at(hourly, "cloud_cover_low", index),
    cloud_cover_mid: at(hourly, "cloud_cover_mid", index),
    cloud_cover_high: at(hourly, "cloud_cover_high", index),
    visibility: at(hourly, "visibility", index),
    wind_speed_10m: at(hourly, "wind_speed_10m", index),
    wind_direction_10m: at(hourly, "wind_direction_10m", index),
    wind_gusts_10m: at(hourly, "wind_gusts_10m", index),
    cape: at(hourly, "cape", index),
    surface_pressure: at(hourly, "surface_pressure", index),
    boundary_layer_height: at(hourly, "boundary_layer_height", index),
  }));
}

function readSun(data: Json): SunTimes[] {
  const daily = data.daily;
  const dates = daily?.time;
  if (!Array.isArray(dates)) return [];
  return dates.map((date, index) => ({
    date: String(date),
    sunrise: textAt(daily, "sunrise", index),
    sunset: textAt(daily, "sunset", index),
  }));
}

function readAloft(data: Json): AloftHour[] | null {
  const hourly = data.hourly;
  const times = hourly?.time;
  if (!Array.isArray(times)) return null;
  return times.map((time, index) => {
    const levels: AloftLevel[] = PRESSURE.map((hPa) => ({
      hPa,
      windSpeed: at(hourly, `wind_speed_${hPa}hPa`, index),
      windDirection: at(hourly, `wind_direction_${hPa}hPa`, index),
      temperature: at(hourly, `temperature_${hPa}hPa`, index),
      heightMsl: at(hourly, `geopotential_height_${hPa}hPa`, index),
    }));
    return {
      time: String(time),
      surfaceWind: at(hourly, "wind_speed_10m", index),
      surfaceDir: at(hourly, "wind_direction_10m", index),
      surfaceTemp: at(hourly, "temperature_2m", index),
      levels,
    };
  });
}

function at(hourly: Record<string, unknown> | undefined, key: string, index: number): number | null {
  const column = hourly?.[key];
  if (!Array.isArray(column)) return null;
  const value = column[index];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function textAt(daily: Record<string, unknown> | undefined, key: string, index: number): string | null {
  const column = daily?.[key];
  if (!Array.isArray(column)) return null;
  const value = column[index];
  return typeof value === "string" ? value : null;
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
