import type { LevelInput } from '../lib/profile';
import { isQuotaStatus, retryDelayMs, shouldRetryStatus, sleep } from '../lib/retry';
import type { HourSample, SpotForecast } from '../types';

const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const FALLBACK_ENDPOINTS = [
  { id: 'icon', label: 'DWD ICON', url: 'https://api.open-meteo.com/v1/dwd-icon' },
  { id: 'gfs', label: 'GFS', url: 'https://api.open-meteo.com/v1/gfs' },
  { id: 'ecmwf', label: 'ECMWF', url: 'https://api.open-meteo.com/v1/ecmwf' },
];
const METNO = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';

const SURFACE = [
  'wind_speed_10m',
  'wind_gusts_10m',
  'wind_direction_10m',
  'precipitation',
  'relative_humidity_2m',
  'temperature_2m',
  'dew_point_2m',
  'cloud_cover',
].join(',');

const SURFACE_FALLBACK = [
  'wind_speed_10m',
  'wind_gusts_10m',
  'wind_direction_10m',
  'precipitation',
  'relative_humidity_2m',
  'temperature_2m',
  'cloud_cover',
].join(',');

const AGL = [10, 80, 120, 180];
/** 700 hPa (~3 km) is only an upper bracket so 2.000 m can be interpolated when 800 hPa sits lower. */
const PRESSURE = [1000, 975, 950, 925, 900, 850, 800, 700];

const PROFILE_HOURLY = [
  ...AGL.flatMap((height) => [`wind_speed_${height}m`, `wind_direction_${height}m`]),
  ...PRESSURE.flatMap((level) => [
    `wind_speed_${level}hPa`,
    `wind_direction_${level}hPa`,
    `geopotential_height_${level}hPa`,
    `temperature_${level}hPa`,
  ]),
  'temperature_2m',
].join(',');

export interface AtmosphereHour {
  time: string;
  levels: LevelInput[];
}

export interface Atmosphere {
  elevation: number | null;
  hours: AtmosphereHour[];
  source?: string;
  pressureLevels?: boolean;
}

export interface ForecastFetchResult {
  forecasts: Map<string, SpotForecast>;
  source: string;
  fallback: boolean;
  cloudLimited: boolean;
}

interface SpotRef {
  id: string;
  lat: number;
  lon: number;
}

const inflight = new Map<string, Promise<unknown>>();

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asRows(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object');
  if (data && typeof data === 'object') return [data as Record<string, unknown>];
  return [];
}

export class HttpError extends Error {
  status: number;
  constructor(label: string, status: number) {
    super(`${label} ${status}`);
    this.status = status;
  }
}

export async function getJson(url: string, attempts = 3, label = 'Open-Meteo'): Promise<unknown> {
  const cached = inflight.get(url);
  if (cached) return cached;
  const pending = (async () => {
    let lastStatus = 0;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const response = await fetch(url);
      if (response.ok) return response.json();
      lastStatus = response.status;
      if (isQuotaStatus(response.status)) break;
      if (!shouldRetryStatus(response.status) || attempt === attempts - 1) break;
      await sleep(retryDelayMs(attempt, response.headers.get('Retry-After')));
    }
    throw new HttpError(label, lastStatus);
  })();
  inflight.set(url, pending);
  try {
    return await pending;
  } finally {
    inflight.delete(url);
  }
}

function readSeries(hourly: Record<string, unknown>, key: string): unknown[] {
  const value = hourly[key];
  return Array.isArray(value) ? value : [];
}

function parseSurface(row: Record<string, unknown>, id: string): SpotForecast | null {
  const hourly = row.hourly;
  if (!hourly || typeof hourly !== 'object') return null;
  const bag = hourly as Record<string, unknown>;
  const times = readSeries(bag, 'time');
  const hours: HourSample[] = times.map((time, index) => ({
    time: String(time),
    wind: num(readSeries(bag, 'wind_speed_10m')[index]),
    gust: num(readSeries(bag, 'wind_gusts_10m')[index]),
    dir: num(readSeries(bag, 'wind_direction_10m')[index]),
    precip: num(readSeries(bag, 'precipitation')[index]),
    rh: num(readSeries(bag, 'relative_humidity_2m')[index]),
    temp: num(readSeries(bag, 'temperature_2m')[index]),
    dew: num(readSeries(bag, 'dew_point_2m')[index]),
    cloud: num(readSeries(bag, 'cloud_cover')[index]),
  }));
  return { id, elevation: num(row.elevation), hours };
}

function claimSpot(spots: (SpotRef | null)[], lat: number, lon: number): SpotRef | null {
  let best = -1;
  let bestDist = 0.25;
  spots.forEach((spot, index) => {
    if (!spot) return;
    const dist = Math.abs(spot.lat - lat) + Math.abs(spot.lon - lon);
    if (dist < bestDist) {
      best = index;
      bestDist = dist;
    }
  });
  if (best < 0) return null;
  const spot = spots[best];
  spots[best] = null;
  return spot;
}

function surfaceParams(spots: SpotRef[], hourly: string, pastDays = 0, days = '7'): Record<string, string> {
  const params: Record<string, string> = {
    latitude: spots.map((spot) => spot.lat.toFixed(4)).join(','),
    longitude: spots.map((spot) => spot.lon.toFixed(4)).join(','),
    hourly,
    wind_speed_unit: 'ms',
    forecast_days: days,
    timezone: 'Atlantic/Reykjavik',
  };
  if (pastDays > 0) params.past_days = String(Math.min(92, pastDays));
  return params;
}

async function fetchChunkFrom(endpoint: string, spots: SpotRef[], hourly: string, pastDays = 0, days = '7'): Promise<Map<string, SpotForecast>> {
  const url = `${endpoint}?${new URLSearchParams(surfaceParams(spots, hourly, pastDays, days))}`;
  const rows = asRows(await getJson(url));
  const pool = spots.slice();
  const out = new Map<string, SpotForecast>();
  rows.forEach((row, index) => {
    const lat = num(row.latitude);
    const lon = num(row.longitude);
    const spot = lat != null && lon != null ? claimSpot(pool, lat, lon) : spots[index];
    if (!spot) return;
    const forecast = parseSurface(row, spot.id);
    if (forecast) out.set(spot.id, forecast);
  });
  return out;
}

function reykjavikHourStamp(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return iso.slice(0, 13);
  const date = new Date(parsed);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}:00`;
}

async function fetchMetNoSpot(spot: SpotRef): Promise<SpotForecast> {
  const url = `${METNO}?${new URLSearchParams({ lat: spot.lat.toFixed(4), lon: spot.lon.toFixed(4) })}`;
  const data = await getJson(url, 2, 'MET Norway') as Record<string, unknown>;
  const props = (data.properties ?? {}) as Record<string, unknown>;
  const series = Array.isArray(props.timeseries) ? props.timeseries : [];
  const hours: HourSample[] = [];
  for (const item of series) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const instant = ((row.data as Record<string, unknown> | undefined)?.instant as Record<string, unknown> | undefined)?.details as Record<string, unknown> | undefined;
    const next = ((row.data as Record<string, unknown> | undefined)?.next_1_hours as Record<string, unknown> | undefined)?.details as Record<string, unknown> | undefined;
    if (!instant) continue;
    hours.push({
      time: reykjavikHourStamp(String(row.time ?? '')),
      wind: num(instant.wind_speed),
      gust: num(instant.wind_speed_of_gust) ?? num(instant.wind_speed),
      dir: num(instant.wind_from_direction),
      precip: num(next?.precipitation_amount) ?? 0,
      rh: num(instant.relative_humidity),
      temp: num(instant.air_temperature),
      dew: num(instant.dew_point_temperature),
      cloud: num(instant.cloud_area_fraction),
    });
  }
  return { id: spot.id, elevation: num((data.geometry as Record<string, unknown> | undefined)?.coordinates && Array.isArray((data.geometry as { coordinates?: unknown }).coordinates) ? ((data.geometry as { coordinates: number[] }).coordinates[2] ?? null) : null), hours };
}

async function fetchMetNoForecasts(spots: SpotRef[]): Promise<Map<string, SpotForecast>> {
  const out = new Map<string, SpotForecast>();
  const queue = spots.slice();
  const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
    while (queue.length) {
      const spot = queue.shift();
      if (!spot) return;
      try {
        out.set(spot.id, await fetchMetNoSpot(spot));
      } catch {
        /* Keep going; a missing site is better than failing the whole map. */
      }
    }
  });
  await Promise.all(workers);
  return out;
}

async function fetchChunks(
  spots: SpotRef[],
  loader: (chunk: SpotRef[]) => Promise<Map<string, SpotForecast>>,
): Promise<Map<string, SpotForecast>> {
  const chunks: SpotRef[][] = [];
  for (let index = 0; index < spots.length; index += 25) chunks.push(spots.slice(index, index + 25));
  const settled = await Promise.allSettled(chunks.map((chunk) => loader(chunk)));
  const out = new Map<string, SpotForecast>();
  for (const item of settled) {
    if (item.status === 'fulfilled') {
      for (const [id, forecast] of item.value) out.set(id, forecast);
    }
  }
  return out;
}

const WIND_ONLY = ['wind_speed_10m', 'wind_direction_10m'].join(',');

async function fetchWindChunk(spots: SpotRef[]): Promise<Map<string, SpotForecast>> {
  try {
    return await fetchChunkFrom(FORECAST, spots, WIND_ONLY, 0, '4');
  } catch {
    for (const fallback of FALLBACK_ENDPOINTS) {
      try {
        return await fetchChunkFrom(fallback.url, spots, WIND_ONLY, 0, '4');
      } catch {
        /* Try the next model. */
      }
    }
    throw new Error('Engin vindspá skilaði sér');
  }
}

/** Hourly 10 m wind on a grid of Icelandic coordinates, for Vindstraumar away from now. */
export async function fetchWindForecastGrid(spots: SpotRef[]): Promise<Map<string, SpotForecast>> {
  const out = await fetchChunks(spots, fetchWindChunk);
  if (out.size === 0) throw new Error('Engin vindspá skilaði sér');
  return out;
}

export async function fetchSurfaceForecasts(spots: SpotRef[], pastDays = 0): Promise<Map<string, SpotForecast>> {
  const result = await fetchSurfaceForecastsDetailed(spots, pastDays);
  return result.forecasts;
}

export async function fetchSurfaceForecastsDetailed(spots: SpotRef[], pastDays = 0): Promise<ForecastFetchResult> {
  try {
    const forecasts = await fetchChunks(spots, (chunk) => fetchChunkFrom(FORECAST, chunk, SURFACE, pastDays));
    if (forecasts.size) return { forecasts, source: 'Open-Meteo', fallback: false, cloudLimited: false };
  } catch {
    /* Fall through to alternate models. */
  }
  for (const fallback of FALLBACK_ENDPOINTS) {
    try {
      const forecasts = await fetchChunks(spots, (chunk) => fetchChunkFrom(fallback.url, chunk, SURFACE_FALLBACK, pastDays));
      if (forecasts.size) {
        return { forecasts, source: fallback.label, fallback: true, cloudLimited: true };
      }
    } catch {
      /* Try the next endpoint. */
    }
  }
  const met = await fetchMetNoForecasts(spots);
  if (met.size === 0) throw new Error('Engin spá skilaði sér');
  return { forecasts: met, source: 'MET Norway', fallback: true, cloudLimited: false };
}

export function levelsAt(row: Record<string, unknown>, index: number, elevation: number | null): LevelInput[] {
  const hourly = (row.hourly ?? {}) as Record<string, unknown>;
  const levels: LevelInput[] = [];
  if (elevation != null) {
    for (const height of AGL) {
      const speed = num(readSeries(hourly, `wind_speed_${height}m`)[index]);
      const direction = num(readSeries(hourly, `wind_direction_${height}m`)[index]);
      if (speed == null || direction == null) continue;
      levels.push({
        altitudeM: elevation + height,
        speed,
        direction,
        source: `${height} m yfir jörð`,
        kind: 'agl',
        tempC: height === 10 ? num(readSeries(hourly, 'temperature_2m')[index]) : null,
      });
    }
  }
  for (const hPa of PRESSURE) {
    const height = num(readSeries(hourly, `geopotential_height_${hPa}hPa`)[index]);
    const speed = num(readSeries(hourly, `wind_speed_${hPa}hPa`)[index]);
    const direction = num(readSeries(hourly, `wind_direction_${hPa}hPa`)[index]);
    if (height == null || speed == null || direction == null) continue;
    levels.push({
      altitudeM: height,
      speed,
      direction,
      source: `${hPa} hPa`,
      kind: 'pressure',
      tempC: num(readSeries(hourly, `temperature_${hPa}hPa`)[index]),
    });
  }
  return levels;
}

async function atmosphereFrom(endpoint: string, lat: number, lon: number, source: string): Promise<Atmosphere> {
  const url = `${endpoint}?${new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    hourly: PROFILE_HOURLY,
    wind_speed_unit: 'ms',
    forecast_days: '7',
    timezone: 'Atlantic/Reykjavik',
  })}`;
  const row = asRows(await getJson(url))[0];
  if (!row) throw new Error('Hæðarvindur vantar');
  const elevation = num(row.elevation);
  const times = readSeries((row.hourly ?? {}) as Record<string, unknown>, 'time');
  const hours = times.map((time, index) => ({
    time: String(time),
    levels: levelsAt(row, index, elevation),
  }));
  return {
    elevation,
    hours,
    source,
    pressureLevels: hours.some((hour) => hour.levels.some((level) => level.kind === 'pressure')),
  };
}

export async function fetchAtmosphere(lat: number, lon: number): Promise<Atmosphere> {
  try {
    return await atmosphereFrom(FORECAST, lat, lon, 'Open-Meteo');
  } catch {
    for (const fallback of FALLBACK_ENDPOINTS) {
      try {
        return await atmosphereFrom(fallback.url, lat, lon, fallback.label);
      } catch {
        /* Try the next model. Surface-only fallback is handled by the profile table. */
      }
    }
    throw new Error('Hæðarvindur vantar');
  }
}

const MODEL_ENDPOINTS: { id: string; label: string; url: string }[] = [
  { id: 'ecmwf', label: 'ECMWF', url: 'https://api.open-meteo.com/v1/ecmwf' },
  { id: 'gfs', label: 'GFS', url: 'https://api.open-meteo.com/v1/gfs' },
  { id: 'icon', label: 'ICON', url: 'https://api.open-meteo.com/v1/dwd-icon' },
];

export interface ModelSeries {
  id: string;
  label: string;
  hours: { time: string; wind: number | null; gust: number | null; dir: number | null }[];
}

export async function fetchModels(lat: number, lon: number): Promise<ModelSeries[]> {
  const hourly = 'wind_speed_10m,wind_gusts_10m,wind_direction_10m';
  const settled = await Promise.allSettled(MODEL_ENDPOINTS.map(async (model) => {
    const url = `${model.url}?${new URLSearchParams({
      latitude: lat.toFixed(4),
      longitude: lon.toFixed(4),
      hourly,
      wind_speed_unit: 'ms',
      forecast_days: '7',
      timezone: 'Atlantic/Reykjavik',
    })}`;
    const row = asRows(await getJson(url))[0];
    if (!row) throw new Error(model.id);
    const bag = (row.hourly ?? {}) as Record<string, unknown>;
    const times = readSeries(bag, 'time');
    return {
      id: model.id,
      label: model.label,
      hours: times.map((time, index) => ({
        time: String(time),
        wind: num(readSeries(bag, 'wind_speed_10m')[index]),
        gust: num(readSeries(bag, 'wind_gusts_10m')[index]),
        dir: num(readSeries(bag, 'wind_direction_10m')[index]),
      })),
    } satisfies ModelSeries;
  }));
  return settled.flatMap((item) => (item.status === 'fulfilled' ? [item.value] : []));
}
