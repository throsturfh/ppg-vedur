export interface GridPoint {
  id: string;
  lat: number;
  lon: number;
}

function keyOf(lat: number, lon: number): string {
  return `${lat.toFixed(3)},${lon.toFixed(3)}`;
}

function push(out: GridPoint[], seen: Set<string>, lat: number, lon: number) {
  if (lat < 63.25 || lat > 66.65 || lon < -24.6 || lon > -13.3) return;
  const key = keyOf(lat, lon);
  if (seen.has(key)) return;
  seen.add(key);
  out.push({ id: `g-${out.length}`, lat: Number(lat.toFixed(3)), lon: Number(lon.toFixed(3)) });
}

/**
 * Compact Iceland grid: dense over Suðvesturland and Suðurland, coarser elsewhere.
 * About 110 points so two Open-Meteo multi-coordinate calls cover the country.
 */
export function icelandGrid(): GridPoint[] {
  const out: GridPoint[] = [];
  const seen = new Set<string>();

  for (let lat = 63.4; lat <= 64.5; lat += 0.24) {
    for (let lon = -24.25; lon <= -18.65; lon += 0.48) {
      push(out, seen, lat, lon);
    }
  }

  for (let lat = 63.5; lat <= 66.45; lat += 0.52) {
    for (let lon = -24.2; lon <= -13.6; lon += 0.95) {
      push(out, seen, lat, lon);
    }
  }

  return out;
}

export function splitBatches<T>(items: T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let index = 0; index < items.length; index += size) batches.push(items.slice(index, index + size));
  return batches;
}
