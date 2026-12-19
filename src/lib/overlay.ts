export interface FieldSample {
  lat: number;
  lon: number;
  wind: number | null;
  dir: number | null;
  precip: number | null;
}

export function windColor(speed: number): [number, number, number, number] {
  if (speed < 2) return [186, 206, 214, 120];
  if (speed < 4) return [125, 168, 154, 140];
  if (speed < 6) return [196, 184, 106, 150];
  if (speed < 8) return [196, 146, 74, 160];
  if (speed < 11) return [176, 96, 72, 170];
  return [153, 62, 62, 180];
}

export function precipColor(mm: number): [number, number, number, number] {
  if (mm < 0.05) return [0, 0, 0, 0];
  if (mm < 0.3) return [164, 196, 214, 130];
  if (mm < 1) return [96, 148, 184, 150];
  if (mm < 2.5) return [58, 110, 158, 165];
  return [36, 74, 122, 180];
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
