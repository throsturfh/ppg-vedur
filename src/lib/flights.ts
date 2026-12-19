import { fold } from './format';
import { haversineKm } from './regions';
import type { Takeoff } from '../types';

export const TO_MATCH_KM = 5;

export interface FlightRecord {
  id: string;
  source: 'manual' | 'igc' | 'csv' | 'flightlog' | 'syride';
  flownOn: string | null;
  startedAt: string | null;
  durationMin: number | null;
  maxAltM: number | null;
  maxDistanceKm: number | null;
  launchLat: number | null;
  launchLon: number | null;
  toId: string | null;
  toName: string | null;
  notes: string;
  visibility?: 'public' | 'private';
}

export function flightVisibility(flight: Pick<FlightRecord, 'visibility'> | null | undefined): 'public' | 'private' {
  return flight?.visibility === 'public' ? 'public' : 'private';
}

export function withPrivateDefault(flight: FlightRecord): FlightRecord {
  return { ...flight, visibility: flightVisibility(flight) };
}

export interface ToFlightStats {
  longestKm: number | null;
  longestMin: number | null;
  flightCount: number;
  highestM: number | null;
  lastFlight: string | null;
}

export interface IgcParseResult {
  date: string | null;
  site: string | null;
  glider: string | null;
  launchLat: number | null;
  launchLon: number | null;
  durationMin: number | null;
  maxAltM: number | null;
  maxDistanceKm: number | null;
  points: number;
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value.replace(',', '.')))) {
    return Number(value.replace(',', '.'));
  }
  return null;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function parseIgcDate(line: string): string | null {
  const dated = line.match(/HFDTE(?:DATE:)?(\d{2})(\d{2})(\d{2})/i);
  if (!dated) return null;
  const day = Number(dated[1]);
  const month = Number(dated[2]);
  const year = 2000 + Number(dated[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function headerValue(line: string, keys: string[]): string | null {
  const upper = line.toUpperCase();
  for (const key of keys) {
    if (!upper.startsWith(key)) continue;
    const raw = line.slice(key.length).replace(/^[:\s]+/, '').trim();
    return raw || null;
  }
  return null;
}

function parseCoord(degMin: string, hemi: string, degDigits: number): number | null {
  if (degMin.length < degDigits + 5) return null;
  const deg = Number(degMin.slice(0, degDigits));
  const minutes = Number(degMin.slice(degDigits, degDigits + 2));
  const frac = Number(degMin.slice(degDigits + 2, degDigits + 5));
  if (![deg, minutes, frac].every(Number.isFinite)) return null;
  let value = deg + (minutes + frac / 1000) / 60;
  if (hemi === 'S' || hemi === 'W') value = -value;
  return value;
}

interface IgcFix {
  seconds: number;
  lat: number;
  lon: number;
  altM: number | null;
}

function parseBRecord(line: string): IgcFix | null {
  if (line.length < 35 || line[0] !== 'B') return null;
  const hh = Number(line.slice(1, 3));
  const mm = Number(line.slice(3, 5));
  const ss = Number(line.slice(5, 7));
  if (![hh, mm, ss].every(Number.isFinite)) return null;
  const lat = parseCoord(line.slice(7, 14), line[14] ?? '', 2);
  const lon = parseCoord(line.slice(15, 23), line[23] ?? '', 3);
  if (lat == null || lon == null) return null;
  const gpsAlt = Number(line.slice(30, 35));
  const pressureAlt = Number(line.slice(25, 30));
  const altM = Number.isFinite(gpsAlt) && gpsAlt !== 0
    ? gpsAlt
    : (Number.isFinite(pressureAlt) ? pressureAlt : null);
  return { seconds: hh * 3600 + mm * 60 + ss, lat, lon, altM };
}

/** Parse an IGC file: HFDTE, HFPGT/HFGTY and B records. */
export function parseIgc(text: string): IgcParseResult {
  const lines = text.replace(/\r/g, '').split('\n');
  let date: string | null = null;
  let site: string | null = null;
  let glider: string | null = null;
  const fixes: IgcFix[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (!date) date = parseIgcDate(line);
    site = site ?? headerValue(line, ['HFPGTSITE', 'HPTSITE']);
    glider = glider ?? headerValue(line, ['HFGTYGLIDERTYPE', 'HPGTYGLIDERTYPE', 'HFGTY']);
    const fix = parseBRecord(line);
    if (fix) fixes.push(fix);
  }
  if (!fixes.length) {
    return {
      date, site, glider, launchLat: null, launchLon: null, durationMin: null, maxAltM: null, maxDistanceKm: null, points: 0,
    };
  }
  const launch = fixes[0];
  let maxAlt = launch.altM;
  let maxDist = 0;
  for (const fix of fixes) {
    if (fix.altM != null && (maxAlt == null || fix.altM > maxAlt)) maxAlt = fix.altM;
    const dist = haversineKm(launch.lat, launch.lon, fix.lat, fix.lon);
    if (dist > maxDist) maxDist = dist;
  }
  let elapsed = fixes[fixes.length - 1].seconds - launch.seconds;
  if (elapsed < 0) elapsed += 24 * 3600;
  return {
    date,
    site,
    glider,
    launchLat: launch.lat,
    launchLon: launch.lon,
    durationMin: Math.round(elapsed / 60),
    maxAltM: maxAlt,
    maxDistanceKm: Math.round(maxDist * 100) / 100,
    points: fixes.length,
  };
}

export function igcToFlight(text: string, source: FlightRecord['source'] = 'igc'): FlightRecord | null {
  const parsed = parseIgc(text);
  if (!parsed.points && !parsed.date) return null;
  return {
    id: `igc-${parsed.date ?? 'x'}-${parsed.launchLat ?? 0}-${parsed.launchLon ?? 0}-${parsed.durationMin ?? 0}`,
    source,
    flownOn: parsed.date,
    startedAt: parsed.date ? `${parsed.date}T12:00:00Z` : null,
    durationMin: parsed.durationMin,
    maxAltM: parsed.maxAltM,
    maxDistanceKm: parsed.maxDistanceKm,
    launchLat: parsed.launchLat,
    launchLon: parsed.launchLon,
    toId: null,
    toName: parsed.site,
    notes: parsed.glider ?? '',
    visibility: 'private',
  };
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if ((char === ',' || char === ';' || char === '\t') && !quoted) {
      out.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  out.push(current.trim());
  return out;
}

function headerIndex(headers: string[], names: string[]): number {
  const folded = headers.map((item) => fold(item).replace(/[^a-z0-9]+/g, ''));
  for (const name of names) {
    const needle = fold(name).replace(/[^a-z0-9]+/g, '');
    const index = folded.findIndex((item) => item === needle || item.includes(needle));
    if (index >= 0) return index;
  }
  return -1;
}

function parseDay(value: string): string | null {
  const iso = value.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dotted = value.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/);
  if (!dotted) return null;
  const year = dotted[3].length === 2 ? `20${dotted[3]}` : dotted[3];
  return `${year}-${pad2(Number(dotted[2]))}-${pad2(Number(dotted[1]))}`;
}

/** Parse Flightlog / Syride / generic CSV or pasted tabular text. */
export function parseFlightCsv(text: string, source: FlightRecord['source'] = 'csv'): FlightRecord[] {
  const lines = text.replace(/\r/g, '').split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]);
  const dateI = headerIndex(headers, ['date', 'dagur', 'flogn', 'takeofftime', 'start']);
  const siteI = headerIndex(headers, ['site', 'takeoff', 'stadur', 'to', 'launch', 'location']);
  const durI = headerIndex(headers, ['duration', 'timi', 'flugtimi', 'minutes', 'airtime']);
  const distI = headerIndex(headers, ['distance', 'km', 'lengd', 'maxdistance']);
  const altI = headerIndex(headers, ['altitude', 'alt', 'haed', 'maxalt', 'height']);
  const latI = headerIndex(headers, ['lat', 'latitude', 'breidd']);
  const lonI = headerIndex(headers, ['lon', 'lng', 'longitude', 'lengdar']);
  const noteI = headerIndex(headers, ['comment', 'notes', 'athugasemd', 'glider']);
  const flights: FlightRecord[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const flownOn = dateI >= 0 ? parseDay(cols[dateI] ?? '') : parseDay(cols[0] ?? '');
    const toName = siteI >= 0 ? (cols[siteI] || null) : null;
    const durationMin = durI >= 0 ? num(cols[durI]) : null;
    const maxDistanceKm = distI >= 0 ? num(cols[distI]) : null;
    const maxAltM = altI >= 0 ? num(cols[altI]) : null;
    const launchLat = latI >= 0 ? num(cols[latI]) : null;
    const launchLon = lonI >= 0 ? num(cols[lonI]) : null;
    if (!flownOn && !toName && durationMin == null && launchLat == null) continue;
    flights.push({
      id: `${source}-${flownOn ?? 'x'}-${i}-${toName ?? ''}`,
      source,
      flownOn,
      startedAt: flownOn ? `${flownOn}T12:00:00Z` : null,
      durationMin,
      maxAltM,
      maxDistanceKm,
      launchLat,
      launchLon,
      toId: null,
      toName,
      notes: noteI >= 0 ? (cols[noteI] ?? '') : '',
      visibility: 'private',
    });
  }
  return flights;
}

export function matchFlightToTakeoff(
  flight: Pick<FlightRecord, 'launchLat' | 'launchLon' | 'toName'>,
  takeoffs: Takeoff[],
  radiusKm = TO_MATCH_KM,
): Takeoff | null {
  if (flight.launchLat != null && flight.launchLon != null) {
    let best: Takeoff | null = null;
    let bestKm = Infinity;
    for (const spot of takeoffs) {
      const km = haversineKm(flight.launchLat, flight.launchLon, spot.lat, spot.lon);
      if (km <= radiusKm && km < bestKm) {
        best = spot;
        bestKm = km;
      }
    }
    if (best) return best;
  }
  const name = fold(flight.toName ?? '');
  if (!name) return null;
  return takeoffs.find((spot) => fold(spot.name) === name)
    ?? takeoffs.find((spot) => fold(spot.name).includes(name) || name.includes(fold(spot.name)))
    ?? null;
}

export function attachTakeoff(flight: FlightRecord, takeoffs: Takeoff[]): FlightRecord {
  const match = matchFlightToTakeoff(flight, takeoffs);
  if (!match) return flight;
  return { ...flight, toId: match.id, toName: match.name };
}

export function flownIdsFromFlights(flights: FlightRecord[]): string[] {
  return [...new Set(flights.map((flight) => flight.toId).filter((id): id is string => Boolean(id)))];
}

export function statsForTakeoff(flights: FlightRecord[], toId: string): ToFlightStats {
  const rows = flights.filter((flight) => flight.toId === toId);
  let longestKm: number | null = null;
  let longestMin: number | null = null;
  let highestM: number | null = null;
  let lastFlight: string | null = null;
  for (const flight of rows) {
    if (flight.maxDistanceKm != null && (longestKm == null || flight.maxDistanceKm > longestKm)) longestKm = flight.maxDistanceKm;
    if (flight.durationMin != null && (longestMin == null || flight.durationMin > longestMin)) longestMin = flight.durationMin;
    if (flight.maxAltM != null && (highestM == null || flight.maxAltM > highestM)) highestM = flight.maxAltM;
    const stamp = flight.flownOn ?? flight.startedAt;
    if (stamp && (!lastFlight || stamp > lastFlight)) lastFlight = stamp;
  }
  return { longestKm, longestMin, flightCount: rows.length, highestM, lastFlight };
}

export function formatDurationMin(minutes: number | null): string {
  if (minutes == null || !Number.isFinite(minutes)) return '—';
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const mins = whole % 60;
  if (!hours) return `${mins} mín`;
  return `${hours} klst ${mins} mín`;
}

export function newFlightId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `flug-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseKmlCoord(token: string): { lat: number; lon: number; altM: number | null } | null {
  const parts = token.split(',').map((item) => Number(item.trim()));
  if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return null;
  return { lon: parts[0], lat: parts[1], altM: Number.isFinite(parts[2]) ? parts[2] : null };
}

/** Parse a Flightlog.org KML tracklog into one flight summary. */
export function kmlToFlight(text: string, source: FlightRecord['source'] = 'flightlog'): FlightRecord | null {
  if (!/<kml|<coordinates/i.test(text)) return null;
  const coordBlocks = [...text.matchAll(/<coordinates[^>]*>([\s\S]*?)<\/coordinates>/gi)];
  const points = coordBlocks.flatMap((block) => block[1].trim().split(/\s+/).map(parseKmlCoord).filter((item): item is NonNullable<typeof item> => item != null));
  if (!points.length) return null;
  const times = [...text.matchAll(/<when>([^<]+)<\/when>/gi)].map((match) => match[1].trim()).filter(Boolean);
  const name = text.match(/<name>([^<]+)<\/name>/i)?.[1]?.trim() || null;
  const launch = points[0];
  let maxAlt = launch.altM;
  let maxDist = 0;
  for (const point of points) {
    if (point.altM != null && (maxAlt == null || point.altM > maxAlt)) maxAlt = point.altM;
    const dist = haversineKm(launch.lat, launch.lon, point.lat, point.lon);
    if (dist > maxDist) maxDist = dist;
  }
  const start = times[0] ?? null;
  const end = times[times.length - 1] ?? null;
  let durationMin: number | null = null;
  if (start && end) {
    const elapsed = Date.parse(end) - Date.parse(start);
    if (Number.isFinite(elapsed) && elapsed > 0) durationMin = Math.round(elapsed / 60_000);
  }
  const flownOn = start && /^\d{4}-\d{2}-\d{2}/.test(start) ? start.slice(0, 10) : null;
  return {
    id: `kml-${flownOn ?? 'x'}-${launch.lat.toFixed(4)}-${launch.lon.toFixed(4)}`,
    source,
    flownOn,
    startedAt: start,
    durationMin,
    maxAltM: maxAlt,
    maxDistanceKm: Math.round(maxDist * 100) / 100,
    launchLat: launch.lat,
    launchLon: launch.lon,
    toId: null,
    toName: name,
    notes: '',
    visibility: 'private',
  };
}

export function parseImportedFlights(text: string, source: FlightRecord['source']): FlightRecord[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (/<kml|<coordinates/i.test(trimmed)) {
    const flight = kmlToFlight(trimmed, source === 'syride' ? 'syride' : 'flightlog');
    return flight ? [flight] : [];
  }
  if (trimmed.includes('HFDTE') || trimmed.startsWith('A')) {
    const flight = igcToFlight(trimmed, source === 'syride' ? 'syride' : 'igc');
    return flight ? [flight] : [];
  }
  return parseFlightCsv(trimmed, source);
}
