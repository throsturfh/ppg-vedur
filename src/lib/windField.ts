import { haversineKm } from './regions';
import { isStationTooOldForWind } from './stationAge';

export interface WindStation {
  lat: number;
  lon: number;
  windMs: number;
  dirDeg: number;
}

export interface WindVector {
  /** Eastward component, m/s. */
  u: number;
  /** Northward component, m/s. */
  v: number;
  speed: number;
}

export interface WindObservation {
  lat: number;
  lon: number;
  windMs: number | null;
  dirDeg: number | null;
  time?: string | null;
}

/** Meteorological direction is where the wind comes FROM. Travel is toward `(wd + 180) % 360`. */
export function travelBearing(fromDeg: number): number {
  return ((fromDeg + 180) % 360 + 360) % 360;
}

export function windComponents(speed: number, fromDeg: number): WindVector {
  const rad = (fromDeg * Math.PI) / 180;
  const u = -speed * Math.sin(rad);
  const v = -speed * Math.cos(rad);
  return { u, v, speed };
}

/** Recover meteorological speed and from-direction from an east/north vector. */
export function windFromVector(u: number, v: number): { windMs: number; dirDeg: number } {
  const windMs = Math.hypot(u, v);
  if (windMs < 1e-6) return { windMs: 0, dirDeg: 0 };
  const dirDeg = (Math.atan2(-u, -v) * 180) / Math.PI;
  return { windMs, dirDeg: ((dirDeg % 360) + 360) % 360 };
}

/**
 * Screen travel of a Vindstraumar particle. Leaflet y grows downward, so a
 * northward `v` moves the particle up the canvas.
 */
export function particleScreenTravel(u: number, v: number, stepPx: number): { dx: number; dy: number } {
  const mag = Math.hypot(u, v) || 1;
  return { dx: (u / mag) * stepPx, dy: -(v / mag) * stepPx };
}

export function stationsForWind(rows: WindObservation[], now = Date.now()): WindStation[] {
  const out: WindStation[] = [];
  for (const row of rows) {
    if (row.windMs == null || row.dirDeg == null) continue;
    if (!Number.isFinite(row.lat) || !Number.isFinite(row.lon)) continue;
    if (!Number.isFinite(row.windMs) || !Number.isFinite(row.dirDeg)) continue;
    if (isStationTooOldForWind(row.time, now)) continue;
    out.push({ lat: row.lat, lon: row.lon, windMs: row.windMs, dirDeg: row.dirDeg });
  }
  return out;
}

/**
 * Inverse-distance weighting of the nearest live stations.
 * A sample sitting on a station returns that station's vector.
 */
export function interpolateWind(
  lat: number,
  lon: number,
  stations: WindStation[],
  k = 8,
  power = 2,
): WindVector | null {
  if (!stations.length) return null;
  const ranked = stations
    .map((station) => ({ station, d: haversineKm(lat, lon, station.lat, station.lon) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, Math.max(1, k));

  if (ranked[0].d < 0.05) return windComponents(ranked[0].station.windMs, ranked[0].station.dirDeg);

  let weightSum = 0;
  let u = 0;
  let v = 0;
  for (const item of ranked) {
    const weight = 1 / (item.d ** power + 1e-6);
    const vec = windComponents(item.station.windMs, item.station.dirDeg);
    u += vec.u * weight;
    v += vec.v * weight;
    weightSum += weight;
  }
  if (weightSum <= 0) return null;
  u /= weightSum;
  v /= weightSum;
  return { u, v, speed: Math.hypot(u, v) };
}

/** Advance a lat/lon by a wind vector. `dtHours` is the integration step. */
export function stepLatLon(lat: number, lon: number, u: number, v: number, dtHours: number): { lat: number; lon: number } {
  const nextLat = lat + (v * dtHours) / 111.32;
  const cos = Math.cos((lat * Math.PI) / 180);
  const nextLon = lon + (u * dtHours) / (111.32 * Math.max(0.2, Math.abs(cos)));
  return { lat: nextLat, lon: nextLon };
}

export interface WindGrid {
  south: number;
  west: number;
  north: number;
  east: number;
  cols: number;
  rows: number;
  u: Float32Array;
  v: Float32Array;
}

export function buildWindGrid(
  bounds: { south: number; west: number; north: number; east: number },
  stations: WindStation[],
  cols = 42,
  rows = 28,
): WindGrid | null {
  if (!stations.length) return null;
  const u = new Float32Array(cols * rows);
  const v = new Float32Array(cols * rows);
  const latSpan = bounds.north - bounds.south || 1e-6;
  const lonSpan = bounds.east - bounds.west || 1e-6;
  for (let row = 0; row < rows; row += 1) {
    const lat = bounds.south + (latSpan * row) / (rows - 1);
    for (let col = 0; col < cols; col += 1) {
      const lon = bounds.west + (lonSpan * col) / (cols - 1);
      const wind = interpolateWind(lat, lon, stations);
      const index = row * cols + col;
      u[index] = wind?.u ?? 0;
      v[index] = wind?.v ?? 0;
    }
  }
  return { ...bounds, cols, rows, u, v };
}

export function sampleWindGrid(grid: WindGrid, lat: number, lon: number): WindVector | null {
  const latSpan = grid.north - grid.south || 1e-6;
  const lonSpan = grid.east - grid.west || 1e-6;
  const x = ((lon - grid.west) / lonSpan) * (grid.cols - 1);
  const y = ((lat - grid.south) / latSpan) * (grid.rows - 1);
  if (x < -0.5 || y < -0.5 || x > grid.cols - 0.5 || y > grid.rows - 0.5) return null;
  const x0 = Math.max(0, Math.min(grid.cols - 2, Math.floor(x)));
  const y0 = Math.max(0, Math.min(grid.rows - 2, Math.floor(y)));
  const tx = Math.max(0, Math.min(1, x - x0));
  const ty = Math.max(0, Math.min(1, y - y0));
  const i00 = y0 * grid.cols + x0;
  const i10 = i00 + 1;
  const i01 = i00 + grid.cols;
  const i11 = i01 + 1;
  const u = (1 - tx) * (1 - ty) * grid.u[i00]
    + tx * (1 - ty) * grid.u[i10]
    + (1 - tx) * ty * grid.u[i01]
    + tx * ty * grid.u[i11];
  const v = (1 - tx) * (1 - ty) * grid.v[i00]
    + tx * (1 - ty) * grid.v[i10]
    + (1 - tx) * ty * grid.v[i01]
    + tx * ty * grid.v[i11];
  return { u, v, speed: Math.hypot(u, v) };
}
