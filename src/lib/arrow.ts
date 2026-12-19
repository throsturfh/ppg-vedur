const EARTH_KM = 6371;

/** Point `km` away from `lat`/`lon` along `bearing` degrees clockwise from north. */
export function destination(lat: number, lon: number, bearing: number, km: number): [number, number] {
  const br = (bearing * Math.PI) / 180;
  const lat1 = (lat * Math.PI) / 180;
  const lon1 = (lon * Math.PI) / 180;
  const ang = km / EARTH_KM;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(ang) + Math.cos(lat1) * Math.sin(ang) * Math.cos(br));
  const lon2 = lon1 + Math.atan2(Math.sin(br) * Math.sin(ang) * Math.cos(lat1), Math.cos(ang) - Math.sin(lat1) * Math.sin(lat2));
  return [(lat2 * 180) / Math.PI, (lon2 * 180) / Math.PI];
}

export interface InwardArrow {
  start: [number, number];
  tip: [number, number];
  left: [number, number];
  right: [number, number];
}

/**
 * Wind arrow for a selected takeoff.
 * Meteorological direction is where the wind comes FROM, so the shaft starts
 * out in that bearing and the head stops just outside the marker, pointing in.
 */
export function inwardWindArrow(
  lat: number,
  lon: number,
  fromDeg: number,
  arrowKm: number,
  stopFraction = 0.15,
): InwardArrow {
  const start = destination(lat, lon, fromDeg, arrowKm);
  const tip = destination(lat, lon, fromDeg, arrowKm * stopFraction);
  const travel = fromDeg + 180;
  const headKm = arrowKm * 0.18;
  return {
    start,
    tip,
    left: destination(tip[0], tip[1], travel + 150, headKm),
    right: destination(tip[0], tip[1], travel - 150, headKm),
  };
}
