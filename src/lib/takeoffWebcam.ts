import { haversineKm } from './regions';
import { stationPhotos } from './pixPhotos';
import { webcamForStation, webcamImageUrl } from './webcams';
import type { PixPhoto, StationObservation, Takeoff } from '../types';

export interface TakeoffWebcam {
  title: string;
  photos: PixPhoto[];
  imageUrl: string | null;
}

const NEARBY_WEBCAM_KM = 8;

export function takeoffWebcam(
  takeoff: Pick<Takeoff, 'lat' | 'lon' | 'name'>,
  pix: StationObservation | null,
  stations: StationObservation[],
  now = Date.now(),
): TakeoffWebcam | null {
  const photos = stationPhotos(pix);
  if (photos.length) {
    return { title: pix?.name ?? takeoff.name, photos, imageUrl: photos[0]?.photoUrl ?? null };
  }
  let best: { station: StationObservation; km: number; url: string; title: string } | null = null;
  for (const station of stations) {
    const mapped = webcamForStation(station.id);
    if (!mapped) continue;
    const km = haversineKm(takeoff.lat, takeoff.lon, station.lat, station.lon);
    if (km > NEARBY_WEBCAM_KM) continue;
    if (!best || km < best.km) {
      best = { station, km, url: webcamImageUrl(mapped.url, now), title: mapped.camera };
    }
  }
  if (!best) return null;
  return { title: best.title, photos: [], imageUrl: best.url };
}
