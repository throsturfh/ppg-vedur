import type { LevelInput } from '../lib/profile';
import { retryDelayMs, shouldRetryStatus, sleep } from '../lib/retry';
import type { HourSample, SpotForecast } from '../types';

const FORECAST = 'https://api.open-meteo.com/v1/forecast';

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

const AGL = [10, 80, 120, 180];
/** 700 hPa (~3 km) is only an upper bracket so 2.000 m can be interpolated when 800 hPa sits lower. */
const PRESSURE = [1000, 975, 950, 925, 900, 850, 800, 700];

const PROFILE_HOURLY = [
  ...AGL.flatMap((height) => [`wind_speed_${height}m`, `wind_direction_${height}m`]),
  ...PRESSURE.flatMap((level) => [
    `wind_speed_${level}hPa`,
    `wind_direction_${level}hPa`,
    `geopotential_height_${level}hPa`,
  ]),
].join(',');

export interface AtmosphereHour {
  time: string;
  levels: LevelInput[];
}

export interface Atmosphere {
  elevation: number | null;
  hours: AtmosphereHour[];
}

interface SpotRef {
  id: string;
  lat: number;
  lon: number;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asRows(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object');
  if (data && typeof data === 'object') return [data as Record<string, unknown>];
  return [];
}

export async function getJson(url: string, attempts = 4): Promise<unknown> {
  let lastStatus = 0;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const response = await fetch(url);
    if (response.ok) return response.json();
    lastStatus = response.status;
    if (!shouldRetryStatus(response.status) || attempt === attempts - 1) break;
    await sleep(retryDelayMs(attempt, response.headers.get('Retry-After')));
  }
  throw new Error(`Open-Meteo ${lastStatus}`);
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

async function fetchChunk(spots: SpotRef[], pastDays = 0): Promise<Map<string, SpotForecast>> {
  const params: Record<string, string> = {
    latitude: spots.map((spot) => spot.lat.toFixed(4)).join(','),
    longitude: spots.map((spot) => spot.lon.toFixed(4)).join(','),
    hourly: SURFACE,
    wind_speed_unit: 'ms',
    forecast_days: '7',
    timezone: 'Atlantic/Reykjavik',
  };
  if (pastDays > 0) params.past_days = String(Math.min(92, pastDays));
  const url = `${FORECAST}?${new URLSearchParams(params)}`;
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

const WIND_ONLY = ['wind_speed_10m', 'wind_direction_10m'].join(',');

async function fetchWindChunk(spots: SpotRef[]): Promise<Map<string, SpotForecast>> {
  const url = `${FORECAST}?${new URLSearchParams({
    latitude: spots.map((spot) => spot.lat.toFixed(4)).join(','),
    longitude: spots.map((spot) => spot.lon.toFixed(4)).join(','),
    hourly: WIND_ONLY,
    wind_speed_unit: 'ms',
    forecast_days: '4',
    timezone: 'Atlantic/Reykjavik',
  })}`;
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

/** Hourly 10 m wind on a grid of Icelandic coordinates, for Vindstraumar away from now. */
export async function fetchWindForecastGrid(spots: SpotRef[]): Promise<Map<string, SpotForecast>> {
  const chunks: SpotRef[][] = [];
  for (let index = 0; index < spots.length; index += 25) chunks.push(spots.slice(index, index + 25));
  const settled = await Promise.allSettled(chunks.map((chunk) => fetchWindChunk(chunk)));
  const out = new Map<string, SpotForecast>();
  for (const item of settled) {
    if (item.status === 'fulfilled') {
      for (const [id, forecast] of item.value) out.set(id, forecast);
    }
  }
  if (out.size === 0) throw new Error('Engin vindspá skilaði sér');
  return out;
}

export async function fetchSurfaceForecasts(spots: SpotRef[], pastDays = 0): Promise<Map<string, SpotForecast>> {
  const chunks: SpotRef[][] = [];
  for (let index = 0; index < spots.length; index += 25) chunks.push(spots.slice(index, index + 25));
  const settled = await Promise.allSettled(chunks.map((chunk) => fetchChunk(chunk, pastDays)));
  const out = new Map<string, SpotForecast>();
  for (const item of settled) {
    if (item.status === 'fulfilled') {
      for (const [id, forecast] of item.value) out.set(id, forecast);
    }
  }
  if (out.size === 0) throw new Error('Engin spá skilaði sér');
  return out;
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
    });
  }
  return levels;
}

export async function fetchAtmosphere(lat: number, lon: number): Promise<Atmosphere> {
  const url = `${FORECAST}?${new URLSearchParams({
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
  return {
    elevation,
    hours: times.map((time, index) => ({
      time: String(time),
      levels: levelsAt(row, index, elevation),
    })),
  };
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
