import { photosFromCameras } from './pixweather';
import type { PixPhoto, StationObservation } from '../types';

export function stationPhotos(station: Pick<StationObservation, 'photos' | 'cameras'> | null | undefined): PixPhoto[] {
  if (!station) return [];
  if (station.photos?.length) return station.photos;
  return photosFromCameras(station.cameras ?? []);
}

export function formatPhotoStamp(value: string): string {
  if (!value) return '';
  const parsed = Date.parse(value.endsWith('Z') || value.includes('+') ? value : `${value}Z`);
  if (!Number.isFinite(parsed)) return value;
  const date = new Date(parsed);
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${day}.${month}. ${hh}:${mm}`;
}

export function filterPhotos(photos: PixPhoto[], camera: 'all' | 1 | 2): PixPhoto[] {
  if (camera === 'all') return photos;
  return photos.filter((photo) => photo.cameraId === camera);
}
