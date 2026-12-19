export interface MapBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export function inBounds(lat: number, lon: number, bounds: MapBounds): boolean {
  if (lat < bounds.south || lat > bounds.north) return false;
  if (bounds.west <= bounds.east) return lon >= bounds.west && lon <= bounds.east;
  return lon >= bounds.west || lon <= bounds.east;
}

export function spotsInBounds<T>(
  spots: T[],
  bounds: MapBounds | null,
  coords: (spot: T) => { lat: number; lon: number } = (spot) => spot as { lat: number; lon: number },
): T[] {
  if (!bounds) return spots;
  return spots.filter((spot) => {
    const point = coords(spot);
    return inBounds(point.lat, point.lon, bounds);
  });
}

/** Svæði never hides map markers. It only scopes the 7-day Fluggluggar strip. */
export function mapMarkerSpots<T>(spots: T[]): T[] {
  return spots;
}
