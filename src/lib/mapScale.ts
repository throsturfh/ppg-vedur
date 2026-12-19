import { haversineKm } from './regions';

export const SECTOR_RADIUS_PX = 64;
export const ARROW_LENGTH_PX = 52;

export interface ScreenMap {
  latLngToContainerPoint: (latlng: [number, number]) => { x: number; y: number };
  containerPointToLatLng: (point: [number, number]) => { lat: number; lng: number };
}

/** Convert a fixed screen-pixel length at `lat`/`lon` into kilometres for the current map view. */
export function kmForScreenPixels(map: ScreenMap, lat: number, lon: number, px: number): number {
  const origin = map.latLngToContainerPoint([lat, lon]);
  const dest = map.containerPointToLatLng([origin.x + px, origin.y]);
  const km = haversineKm(lat, lon, dest.lat, dest.lng);
  return Number.isFinite(km) && km > 0 ? km : 0.2;
}
