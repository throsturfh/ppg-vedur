export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const p = Math.PI / 180;
  const dLat = (lat2 - lat1) * p;
  const dLon = (lon2 - lon1) * p;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * p) * Math.cos(lat2 * p) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** WKT polygon, lon lat, closed ring. Approximate km box around a point. */
export function boxPolygon(lat: number, lon: number, km: number): string {
  const dLat = km / 111;
  const cos = Math.cos((lat * Math.PI) / 180);
  const dLon = km / (111 * Math.max(0.2, Math.abs(cos)));
  const n = lat + dLat;
  const s = lat - dLat;
  const e = lon + dLon;
  const w = lon - dLon;
  const ring = [
    [w, s],
    [e, s],
    [e, n],
    [w, n],
    [w, s],
  ]
    .map(([x, y]) => `${x.toFixed(5)} ${y.toFixed(5)}`)
    .join(",");
  return `POLYGON((${ring}))`;
}
