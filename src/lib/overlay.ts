export interface FieldSample {
  lat: number;
  lon: number;
  wind: number | null;
  dir: number | null;
  precip: number | null;
}

export function precipColor(mm: number): [number, number, number, number] {
  if (mm < 0.1) return [0, 0, 0, 0];
  if (mm < 0.3) return [120, 168, 200, 118];
  if (mm < 1) return [72, 132, 176, 138];
  if (mm < 2.5) return [46, 98, 150, 156];
  return [28, 68, 118, 172];
}

export function idw(
  lat: number,
  lon: number,
  samples: FieldSample[],
  pick: (sample: FieldSample) => number | null,
  power = 2,
): number | null {
  let weight = 0;
  let sum = 0;
  let nearest: { dist: number; value: number } | null = null;
  for (const sample of samples) {
    const value = pick(sample);
    if (value == null || !Number.isFinite(value)) continue;
    const dLat = lat - sample.lat;
    const dLon = (lon - sample.lon) * Math.cos((lat * Math.PI) / 180);
    const dist = Math.sqrt(dLat * dLat + dLon * dLon);
    if (dist < 1e-6) return value;
    if (!nearest || dist < nearest.dist) nearest = { dist, value };
    const w = 1 / dist ** power;
    weight += w;
    sum += w * value;
  }
  if (weight === 0) return nearest?.value ?? null;
  return sum / weight;
}

export function idwDir(lat: number, lon: number, samples: FieldSample[]): number | null {
  let x = 0;
  let y = 0;
  let weight = 0;
  for (const sample of samples) {
    if (sample.dir == null || !Number.isFinite(sample.dir)) continue;
    const dLat = lat - sample.lat;
    const dLon = (lon - sample.lon) * Math.cos((lat * Math.PI) / 180);
    const dist = Math.sqrt(dLat * dLat + dLon * dLon);
    const w = dist < 1e-6 ? 1e6 : 1 / dist ** 2;
    const rad = (sample.dir * Math.PI) / 180;
    x += Math.cos(rad) * w;
    y += Math.sin(rad) * w;
    weight += w;
  }
  if (weight === 0) return null;
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
