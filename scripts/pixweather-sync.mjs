#!/usr/bin/env node
/**
 * Fetch PIXWeather stations, latest readings and photos, then write pixweather.json.
 * The API key is read from PIXWEATHER_API_KEY and is never printed.
 */
import { writeFile } from 'node:fs/promises';

const API = 'https://api.pixweather.io/v1';
const OUT = process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1]
  : 'pixweather.json';

const ICELAND = { latMin: 63.0, latMax: 66.8, lonMin: -25.0, lonMax: -13.0 };

function num(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function text(value) {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value);
}

function inIceland(lat, lon) {
  return lat >= ICELAND.latMin && lat <= ICELAND.latMax && lon >= ICELAND.lonMin && lon <= ICELAND.lonMax;
}

function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object') {
    if (Array.isArray(payload.stations)) return payload.stations;
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.photos)) return payload.photos;
    if (Array.isArray(payload.observations)) return payload.observations;
    if (Array.isArray(payload.readings)) return payload.readings;
  }
  return [];
}

function cameraSuffix(url) {
  const lower = String(url || '').toLowerCase();
  if (lower.includes('_2.jpg') || lower.includes('_2.png')) return 2;
  if (lower.includes('_1.jpg') || lower.includes('_1.png')) return 1;
  return null;
}

function photoTime(row) {
  return text(row.timestampUTC ?? row.timestampUtc ?? row.timestamp ?? row.photoTimestamp);
}

function photoUrl(row) {
  return text(row.photoUrl ?? row.photo_url ?? row.url);
}

function thumbUrl(row, fallback) {
  return text(row.thumbnailUrl ?? row.thumbnail_url) || fallback;
}

async function apiGet(path, key) {
  const response = await fetch(`${API}${path}`, {
    headers: { 'X-API-Key': key, Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`PIXWeather ${path} ${response.status}`);
  }
  return response.json();
}

function stationMeta(row) {
  const lat = num(row.lat ?? row.stationLatitude ?? row.latitude);
  const lon = num(row.lon ?? row.stationLongitude ?? row.longitude);
  const shortName = text(row.shortName ?? row.stationShortName ?? row.id);
  if (lat == null || lon == null || !shortName) return null;
  if (!inIceland(lat, lon)) return null;
  return {
    name: text(row.name ?? row.stationName) || shortName,
    shortName,
    description: text(row.description ?? row.stationDescription),
    lat,
    lon,
    altitudeM: num(row.altitudeM ?? row.stationAltitude ?? row.altitude) ?? 0,
    numCameras: num(row.numCameras ?? row.stationNoCameras) ?? 0,
  };
}

function readingFrom(row) {
  if (!row || typeof row !== 'object') return null;
  const timestampUtc = text(row.timestampUtc ?? row.timestampUTC ?? row.timestamp);
  const windSpeedKts = num(row.windSpeedKts);
  const temperatureC = num(row.temperatureC ?? row.temperature);
  if (!timestampUtc && windSpeedKts == null && temperatureC == null) return null;
  return {
    timestampUtc,
    windSpeedKts,
    windGustKts: num(row.windGustKts ?? row.windSpeedMaxKts),
    windMinKts: num(row.windMinKts ?? row.windSpeedMinKts),
    windDirDeg: num(row.windDirDeg ?? row.windAngle),
    temperatureC,
    humidityPct: num(row.humidityPct ?? row.humidity),
    pressureHpa: num(row.pressureHpa ?? row.pressureQNH ?? row.pressure),
    dewpointC: num(row.dewpointC ?? row.dewpoint),
  };
}

function parsePhoto(row) {
  const url = photoUrl(row);
  if (!url) return null;
  return {
    cameraId: cameraSuffix(url) ?? (num(row.cameraId ?? row.id) === 2 ? 2 : 1),
    photoUrl: url,
    thumbnailUrl: thumbUrl(row, url),
    timestampUtc: photoTime(row),
  };
}

function newestPhotos(photos, latestRow, limit = 24) {
  const sorted = photos
    .map(parsePhoto)
    .filter(Boolean)
    .sort((a, b) => String(b.timestampUtc).localeCompare(String(a.timestampUtc)));
  if (!sorted.length && latestRow) {
    const fallback = parsePhoto(latestRow);
    if (fallback) sorted.push(fallback);
  }
  return sorted.slice(0, limit);
}

function parseObservation(row) {
  if (!row || typeof row !== 'object') return null;
  const timestampUtc = text(row.timestampUtc ?? row.timestampUTC ?? row.timestamp);
  const temperatureC = num(row.temperatureC ?? row.temperature);
  const windSpeedKts = num(row.windSpeedKts);
  if (!timestampUtc && temperatureC == null && windSpeedKts == null) return null;
  const pressureQnhHpa = num(row.pressureQnhHpa ?? row.pressureQNH ?? row.pressureQnh ?? row.pressureHpa ?? row.pressure);
  return {
    timestampUtc,
    temperatureC,
    pressureQnhHpa,
    pressureHpa: num(row.pressureHpa ?? row.pressure) ?? pressureQnhHpa,
    windDirDeg: num(row.windDirDeg ?? row.windAngle),
    windSpeedKts,
    windGustKts: num(row.windGustKts ?? row.windSpeedMaxKts),
  };
}

function newestObservations(rows, latest, limit = 10) {
  const parsed = rows
    .map(parseObservation)
    .filter(Boolean)
    .sort((a, b) => String(b.timestampUtc).localeCompare(String(a.timestampUtc)))
    .slice(0, limit);
  if (parsed.length) return parsed;
  const fallback = parseObservation(latest);
  return fallback ? [fallback] : [];
}

function newestCameras(photos, latestRow) {
  const sorted = photos
    .map((row) => {
      const url = photoUrl(row);
      if (!url) return null;
      return {
        id: cameraSuffix(url) ?? (num(row.id) === 2 ? 2 : 1),
        photoUrl: url,
        thumbnailUrl: thumbUrl(row, url),
        timestampUtc: photoTime(row),
      };
    })
    .filter(Boolean)
    .sort((a, b) => String(b.timestampUtc).localeCompare(String(a.timestampUtc)));

  const kept = [];
  const seen = new Set();
  for (const camera of sorted) {
    if (seen.has(camera.id)) continue;
    seen.add(camera.id);
    kept.push(camera);
  }

  if (!kept.length && latestRow) {
    const url = photoUrl(latestRow);
    if (url) {
      kept.push({
        id: cameraSuffix(url) ?? 1,
        photoUrl: url,
        thumbnailUrl: thumbUrl(latestRow, url),
        timestampUtc: photoTime(latestRow) || text(latestRow.timestampUTC ?? latestRow.timestampUtc),
      });
    }
  }
  return kept.sort((a, b) => a.id - b.id);
}

async function main() {
  const key = process.env.PIXWEATHER_API_KEY;
  if (!key) {
    console.error('PIXWEATHER_API_KEY is not set');
    process.exit(1);
  }

  const [stationsPayload, latestPayload] = await Promise.all([
    apiGet('/stations', key),
    apiGet('/latest', key),
  ]);

  const latestByShort = new Map();
  for (const row of asList(latestPayload)) {
    const shortName = text(row.shortName ?? row.stationShortName ?? row.id);
    if (shortName) latestByShort.set(shortName, row);
  }

  const stations = [];
  for (const row of asList(stationsPayload)) {
    const meta = stationMeta(row);
    if (!meta) continue;
    const latest = latestByShort.get(meta.shortName) ?? latestByShort.get(meta.name) ?? null;
    let photos = [];
    try {
      photos = asList(await apiGet(`/stations/${encodeURIComponent(meta.shortName)}/photos?days=1`, key));
    } catch {
      photos = [];
    }
    let observationRows = [];
    try {
      observationRows = asList(await apiGet(`/stations/${encodeURIComponent(meta.shortName)}/observations?days=1`, key));
    } catch {
      observationRows = [];
    }
    const reading = readingFrom(latest) ?? readingFrom(row);
    stations.push({
      ...meta,
      reading,
      cameras: newestCameras(photos, latest),
      photos: newestPhotos(photos, latest, 24),
      observations: newestObservations(observationRows, latest ?? reading, 10),
    });
  }

  stations.sort((a, b) => a.name.localeCompare(b.name, 'is'));

  const feed = {
    fetchedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    source: 'PIXWeather',
    sourceUrl: 'https://pixweather.io',
    stations,
  };

  await writeFile(OUT, `${JSON.stringify(feed, null, 1)}\n`);
  console.log(`Wrote ${stations.length} Icelandic PIXWeather stations`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'PIXWeather sync failed');
  process.exit(1);
});
