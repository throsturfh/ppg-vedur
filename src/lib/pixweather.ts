import type { PixCamera, StationObservation } from '../types';

export const PIXWEATHER_FEED_URL = 'https://raw.githubusercontent.com/throsturfh/ppg-vedur/pixweather-data/pixweather.json';
export const PIXWEATHER_SOURCE = 'PIXWeather';
export const PIXWEATHER_SOURCE_URL = 'https://pixweather.io';
export const KNOTS_TO_MS = 0.514444;
export const ICELAND_LAT = { min: 63.0, max: 66.8 };
export const ICELAND_LON = { min: -25.0, max: -13.0 };

export interface PixWeatherReading {
  timestampUtc: string;
  windSpeedKts: number | null;
  windGustKts: number | null;
  windMinKts: number | null;
  windDirDeg: number | null;
  temperatureC: number | null;
  humidityPct: number | null;
  pressureHpa: number | null;
  dewpointC: number | null;
}

export interface PixWeatherStation {
  name: string;
  shortName: string;
  description: string;
  lat: number;
  lon: number;
  altitudeM: number;
  numCameras: number;
  reading: PixWeatherReading | null;
  cameras: PixCamera[];
}

export interface PixWeatherFeed {
  fetchedAt: string;
  source: 'PIXWeather';
  sourceUrl: 'https://pixweather.io';
  stations: PixWeatherStation[];
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value);
}

export function knotsToMs(kts: number | null | undefined): number | null {
  if (kts == null || !Number.isFinite(kts)) return null;
  return kts * KNOTS_TO_MS;
}

/** Estimated LCL cloud base in metres. Withheld when T or Td is missing or T < Td. */
export function lclCloudBaseM(tempC: number | null | undefined, dewpointC: number | null | undefined): number | null {
  if (tempC == null || dewpointC == null) return null;
  if (!Number.isFinite(tempC) || !Number.isFinite(dewpointC)) return null;
  if (tempC < dewpointC) return null;
  return Math.round(125 * (tempC - dewpointC));
}

export function inIceland(lat: number, lon: number): boolean {
  return lat >= ICELAND_LAT.min && lat <= ICELAND_LAT.max && lon >= ICELAND_LON.min && lon <= ICELAND_LON.max;
}

export function pixStationId(shortName: string): string {
  return `pix-${shortName}`;
}

function parseCamera(value: unknown): PixCamera | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const photoUrl = text(row.photoUrl ?? row.photo_url);
  if (!photoUrl) return null;
  const id = num(row.id) ?? cameraIdFromUrl(photoUrl);
  return {
    id: id ?? 1,
    photoUrl,
    thumbnailUrl: text(row.thumbnailUrl ?? row.thumbnail_url) || photoUrl,
    timestampUtc: text(row.timestampUtc ?? row.timestampUTC ?? row.timestamp) || '',
  };
}

export function cameraIdFromUrl(url: string): number | null {
  const lower = url.toLowerCase();
  if (lower.includes('_2.jpg') || lower.includes('_2.png')) return 2;
  if (lower.includes('_1.jpg') || lower.includes('_1.png')) return 1;
  return null;
}

function parseReading(value: unknown): PixWeatherReading | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const timestampUtc = text(row.timestampUtc ?? row.timestampUTC ?? row.timestamp);
  return {
    timestampUtc,
    windSpeedKts: num(row.windSpeedKts),
    windGustKts: num(row.windGustKts ?? row.windSpeedMaxKts),
    windMinKts: num(row.windMinKts ?? row.windSpeedMinKts),
    windDirDeg: num(row.windDirDeg ?? row.windAngle),
    temperatureC: num(row.temperatureC ?? row.temperature),
    humidityPct: num(row.humidityPct ?? row.humidity),
    pressureHpa: num(row.pressureHpa ?? row.pressure),
    dewpointC: num(row.dewpointC ?? row.dewpoint),
  };
}

export function parsePixWeatherStation(value: unknown): PixWeatherStation | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const lat = num(row.lat ?? row.stationLatitude);
  const lon = num(row.lon ?? row.stationLongitude);
  const shortName = text(row.shortName ?? row.stationShortName);
  if (lat == null || lon == null || !shortName) return null;
  if (!inIceland(lat, lon)) return null;
  const cameras = Array.isArray(row.cameras) ? row.cameras.map(parseCamera).filter((item): item is PixCamera => item != null) : [];
  return {
    name: text(row.name ?? row.stationName) || shortName,
    shortName,
    description: text(row.description ?? row.stationDescription),
    lat,
    lon,
    altitudeM: num(row.altitudeM ?? row.stationAltitude) ?? 0,
    numCameras: num(row.numCameras ?? row.stationNoCameras) ?? cameras.length,
    reading: parseReading(row.reading),
    cameras,
  };
}

export function parsePixWeatherFeed(value: unknown): PixWeatherFeed | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const stations = Array.isArray(row.stations)
    ? row.stations.map(parsePixWeatherStation).filter((item): item is PixWeatherStation => item != null)
    : [];
  return {
    fetchedAt: text(row.fetchedAt) || new Date().toISOString(),
    source: 'PIXWeather',
    sourceUrl: 'https://pixweather.io',
    stations,
  };
}

export function pixWeatherToObservation(station: PixWeatherStation): StationObservation {
  const reading = station.reading;
  return {
    id: pixStationId(station.shortName),
    name: station.name,
    lat: station.lat,
    lon: station.lon,
    windMs: knotsToMs(reading?.windSpeedKts ?? null),
    gustMs: knotsToMs(reading?.windGustKts ?? null),
    dirDeg: reading?.windDirDeg ?? null,
    tempC: reading?.temperatureC ?? null,
    time: reading?.timestampUtc || null,
    source: PIXWEATHER_SOURCE,
    kind: 'pixweather',
    shortName: station.shortName,
    lullMs: knotsToMs(reading?.windMinKts ?? null),
    humidityPct: reading?.humidityPct ?? null,
    pressureHpa: reading?.pressureHpa ?? null,
    dewpointC: reading?.dewpointC ?? null,
    cameras: station.cameras,
    numCameras: station.numCameras,
  };
}

export function mapPixWeatherFeed(value: unknown): StationObservation[] {
  const feed = parsePixWeatherFeed(value);
  if (!feed) return [];
  return feed.stations.map(pixWeatherToObservation);
}
