export type VedurMapKind = 'wind' | 'precipitation';

const ICELAND = { lat: 65.0608, lng: -19.175, zoom: 5.24 };

/** Official Veðurstofa map, centred on the selected site when there is one. */
export function vedurMapUrl(kind: VedurMapKind, spot?: { lat: number; lon: number } | null): string {
  const focused = spot != null && Number.isFinite(spot.lat) && Number.isFinite(spot.lon);
  const lat = focused ? spot.lat : ICELAND.lat;
  const lng = focused ? spot.lon : ICELAND.lng;
  const zoom = focused ? 8 : ICELAND.zoom;
  const params = new URLSearchParams({
    routingFrom: '/vedur/spar/',
    zoom: String(zoom),
    lng: lng.toFixed(4),
    lat: lat.toFixed(4),
    mapType: kind,
  });
  return `https://www.vedur.is/kort/?${params.toString()}`;
}
