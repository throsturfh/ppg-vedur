/** Parse a station timestamp. Naive Veðurstofa times are UTC, which is also Icelandic time. */
export function parseStationTime(time: string | null | undefined): number | null {
  if (!time) return null;
  const trimmed = time.trim();
  if (!trimmed) return null;
  const iso = /Z$|[+-]\d{2}:?\d{2}$/.test(trimmed) ? trimmed : `${trimmed}Z`;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : null;
}

export function stationAgeMs(time: string | null | undefined, now = Date.now()): number | null {
  const parsed = parseStationTime(time);
  if (parsed == null) return null;
  return Math.max(0, now - parsed);
}

/** Older than 30 minutes: flag in the popup and mute the map dot. */
export function isStationStale(time: string | null | undefined, now = Date.now()): boolean {
  const age = stationAgeMs(time, now);
  return age != null && age > 30 * 60 * 1000;
}

/** Older than 60 minutes: drop from live Vindstraumar interpolation. */
export function isStationTooOldForWind(time: string | null | undefined, now = Date.now()): boolean {
  const age = stationAgeMs(time, now);
  return age != null && age > 60 * 60 * 1000;
}

export function formatStationAge(time: string | null | undefined, now = Date.now(), lang: 'is' | 'en' = 'is'): string {
  const age = stationAgeMs(time, now);
  if (age == null) return '';
  if (age < 60 * 1000) return lang === 'en' ? 'just now' : 'rétt í þessu';
  const minutes = Math.floor(age / 60_000);
  if (minutes < 60) return lang === 'en' ? `${minutes} min ago` : `fyrir ${minutes} mín.`;
  const hours = Math.floor(minutes / 60);
  return lang === 'en' ? `${hours} h ago` : `fyrir ${hours} klst.`;
}
