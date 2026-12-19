import type { StationObservation, StationProvider } from '../types';

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value);
}

/** Latest observation is "live" for half a day. Older rows are dropped, never back-filled. */
export function isFresh(time: string | null, now = Date.now()): boolean {
  if (!time) return true;
  const parsed = Date.parse(time.endsWith('Z') || time.includes('+') ? time : `${time}Z`);
  if (!Number.isFinite(parsed)) return true;
  return now - parsed < 12 * 60 * 60 * 1000 && parsed - now < 60 * 60 * 1000;
}

export function mapVedur(stations: unknown, observations: unknown, now = Date.now()): StationObservation[] {
  if (!Array.isArray(stations) || !Array.isArray(observations)) return [];
  const places = new Map<number, { name: string; lat: number; lon: number }>();
  for (const row of stations) {
    if (!row || typeof row !== 'object') continue;
    const record = row as Record<string, unknown>;
    const id = num(record.station);
    const lat = num(record.lat);
    const lon = num(record.lon);
    if (id == null || lat == null || lon == null) continue;
    places.set(id, { name: text(record.name) || `Stöð ${id}`, lat, lon });
  }
  const out: StationObservation[] = [];
  const seen = new Set<number>();
  for (const row of observations) {
    if (!row || typeof row !== 'object') continue;
    const record = row as Record<string, unknown>;
    const id = num(record.station);
    if (id == null || seen.has(id)) continue;
    const place = places.get(id);
    const wind = num(record.f);
    if (!place || wind == null) continue;
    const time = text(record.time) || null;
    if (!isFresh(time, now)) continue;
    seen.add(id);
    out.push({
      id: `vedur-${id}`,
      name: text(record.name) || place.name,
      lat: place.lat,
      lon: place.lon,
      windMs: wind,
      gustMs: num(record.fg),
      dirDeg: num(record.d),
      tempC: num(record.t),
      time,
      source: 'Veðurstofa Íslands',
    });
  }
  return out;
}

export function mapVegagerdin(rows: unknown, now = Date.now()): StationObservation[] {
  if (!Array.isArray(rows)) return [];
  const out: StationObservation[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const record = row as Record<string, unknown>;
    const lat = num(record.Breidd);
    const lon = num(record.Lengd);
    const wind = num(record.Vindhradi);
    const id = num(record.Nr);
    if (lat == null || lon == null || wind == null || id == null) continue;
    const time = parseVegagerdinTime(text(record.Dags));
    if (!isFresh(time, now)) continue;
    out.push({
      id: `vegagerdin-${id}`,
      name: text(record.Nafn) || `Vegagerðin ${id}`,
      lat,
      lon,
      windMs: wind,
      gustMs: num(record.Vindhvida),
      dirDeg: num(record.Vindatt),
      tempC: num(record.Hiti ?? record.Hitastig),
      time,
      source: 'Vegagerðin',
    });
  }
  return out;
}

function parseVegagerdinTime(value: string): string | null {
  const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})/);
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}T${match[4]}:${match[5]}:00`;
}

/**
 * PixWeather latest feed. It needs X-API-Key and is not called until
 * VITE_PIXWEATHER_KEY is set, so a missing key never hits the network.
 * Unknown payloads return an empty list — numbers are never guessed.
 */
export const PIXWEATHER_URL = 'https://api.pixweather.io/v1/latest';

function pixWeatherEndpoint(): string | null {
  return PIXWEATHER_URL || null;
}

export function mapPixWeather(data: unknown): StationObservation[] {
  const rows = Array.isArray(data) ? data : data && typeof data === 'object' && Array.isArray((data as { stations?: unknown }).stations)
    ? (data as { stations: unknown[] }).stations
    : [];
  const out: StationObservation[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const record = row as Record<string, unknown>;
    const lat = num(record.lat);
    const lon = num(record.lon);
    const wind = num(record.wind_ms ?? record.windMs);
    const id = text(record.id);
    if (lat == null || lon == null || wind == null || !id) continue;
    out.push({
      id: `pix-${id}`,
      name: text(record.name) || id,
      lat,
      lon,
      windMs: wind,
      gustMs: num(record.gust_ms ?? record.gustMs),
      dirDeg: num(record.dir_deg ?? record.dirDeg),
      tempC: num(record.temp_c ?? record.tempC ?? record.t),
      time: text(record.time) || null,
      source: 'PixWeather',
    });
  }
  return out;
}

export const vedurProvider: StationProvider = {
  id: 'vedur',
  label: 'Veðurstofa Íslands',
  browserAccessible: true,
  async fetchStations() {
    const [stations, observations] = await Promise.all([
      fetch('https://api.vedur.is/weather/stations?active=true').then((response) => {
        if (!response.ok) throw new Error(`stations ${response.status}`);
        return response.json();
      }),
      fetch('https://api.vedur.is/weather/observations/aws/10min/latest').then((response) => {
        if (!response.ok) throw new Error(`obs ${response.status}`);
        return response.json();
      }),
    ]);
    return mapVedur(stations, observations);
  },
};

/**
 * Checked 2026-12-18: https://gagnaveita.vegagerdin.is/api/vedur2014_1
 * returns about 200 stations as JSON, but no Access-Control-Allow-Origin.
 * A browser on another origin cannot read it, so the provider stays off
 * and the map does not fire a failed request. Veðurstofan already carries
 * many of the same road stations.
 */
export const vegagerdinProvider: StationProvider = {
  id: 'vegagerdin',
  label: 'Vegagerðin',
  browserAccessible: false,
  async fetchStations() {
    const response = await fetch('https://gagnaveita.vegagerdin.is/api/vedur2014_1');
    if (!response.ok) throw new Error(`vegagerdin ${response.status}`);
    return mapVegagerdin(await response.json());
  },
};

export const pixWeatherProvider: StationProvider = {
  id: 'pixweather',
  label: 'PixWeather',
  browserAccessible: true,
  async fetchStations() {
    const key = import.meta.env.VITE_PIXWEATHER_KEY;
    const endpoint = pixWeatherEndpoint();
    if (!key || !endpoint) return [];
    const response = await fetch(endpoint, { headers: { 'X-API-Key': key } });
    if (!response.ok) throw new Error(`pixweather ${response.status}`);
    return mapPixWeather(await response.json());
  },
};

export const STATION_PROVIDERS: StationProvider[] = [vedurProvider, vegagerdinProvider, pixWeatherProvider];

function tooClose(a: StationObservation, b: StationObservation): boolean {
  const dLat = a.lat - b.lat;
  const dLon = (a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180);
  return dLat * dLat + dLon * dLon < 0.008 * 0.008;
}

export async function loadStations(providers: StationProvider[] = STATION_PROVIDERS): Promise<StationObservation[]> {
  const groups = await Promise.all(providers.filter((provider) => provider.browserAccessible).map(async (provider) => {
    try {
      return await provider.fetchStations();
    } catch {
      return [];
    }
  }));
  const kept: StationObservation[] = [];
  for (const station of groups.flat()) {
    if (station.windMs == null || !Number.isFinite(station.lat) || !Number.isFinite(station.lon)) continue;
    if (kept.some((other) => tooClose(other, station))) continue;
    kept.push(station);
  }
  return kept;
}
