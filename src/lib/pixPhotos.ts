import { formatStationAge, isStationStale, parseStationTime } from './stationAge';

import { hourIsDaylight, solarDay } from './solar';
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

export function photoAgeLabel(timestampUtc: string, now = Date.now()): string {
  return formatStationAge(timestampUtc, now);
}

export function isPhotoStale(timestampUtc: string, now = Date.now()): boolean {
  return isStationStale(timestampUtc, now);
}

/** True when the photo timestamp falls outside sunrise–sunset at the Iceland reference point. */
export function isNightPhoto(timestampUtc: string): boolean {
  const parsed = parseStationTime(timestampUtc);
  if (parsed == null) return false;
  const date = new Date(parsed);
  const day = date.toISOString().slice(0, 10);
  const hour = date.getUTCHours();
  return !hourIsDaylight(hour, solarDay(day, 64.9, -18.6));
}

export function photoHonestyLabel(timestampUtc: string, now = Date.now(), lang: 'is' | 'en' = 'is'): string {
  const parts = [
    formatPhotoStamp(timestampUtc),
    formatStationAge(timestampUtc, now, lang),
    isNightPhoto(timestampUtc) ? (lang === 'en' ? 'night photo' : 'næturmynd') : '',
    isPhotoStale(timestampUtc, now) ? (lang === 'en' ? 'stale photo' : 'úrelt mynd') : '',
  ].filter(Boolean);
  return parts.join(' · ');
}
