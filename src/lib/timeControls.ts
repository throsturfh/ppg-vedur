import { formatDayDate, formatHourClock, reykjavikNow, weekdayShort } from './format';
import { sliderLabel, type HourSlot } from './hours';

export type Lang = 'is' | 'en';

export function isLiveHour(day: string, hour: number, now = reykjavikNow()): boolean {
  return day === now.day && hour === now.hour;
}

export function stepSlotIndex(index: number, delta: number, length: number): number {
  if (length <= 0) return 0;
  return Math.min(length - 1, Math.max(0, index + delta));
}

export function liveIndex(slots: HourSlot[], now = reykjavikNow()): number {
  const index = slots.findIndex((slot) => isLiveHour(slot.day, slot.hour, now));
  return index >= 0 ? index : 0;
}

/** Main time-bar badge: `Athugun · Núna` or `Spá · Þri 15:00`. */
export function mainTimeBadge(
  day: string,
  hour: number,
  lang: Lang = 'is',
  now = reykjavikNow(),
): { live: boolean; label: string } {
  if (isLiveHour(day, hour, now)) {
    return { live: true, label: lang === 'en' ? 'Observation · Now' : 'Athugun · Núna' };
  }
  const stamp = sliderLabel({ day, hour, key: `${day}T${String(hour).padStart(2, '0')}` }, now, lang);
  return { live: false, label: `${lang === 'en' ? 'Forecast' : 'Spá'} · ${stamp}` };
}

/** Modal time badge: `Spá · Þri 29. des kl. 13:00` / `Forecast · Tue Dec 29, 13:00`. */
export function modalTimeBadge(
  day: string,
  hour: number,
  lang: Lang = 'is',
  now = reykjavikNow(),
): { live: boolean; label: string } {
  if (isLiveHour(day, hour, now)) {
    return { live: true, label: lang === 'en' ? 'Observation · Now' : 'Athugun · Núna' };
  }
  if (lang === 'en') {
    const weekday = weekdayShort(day, 'en');
    const titled = weekday ? weekday.charAt(0).toUpperCase() + weekday.slice(1) : '';
    const date = new Date(`${day}T12:00:00Z`);
    const month = date.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' });
    return {
      live: false,
      label: `Forecast · ${titled} ${month} ${date.getUTCDate()}, ${formatHourClock(hour)}`,
    };
  }
  return {
    live: false,
    label: `Spá · ${formatDayDate(day)} kl. ${formatHourClock(hour)}`,
  };
}

export function windSpeedGustLabel(
  wind: number | null,
  gust: number | null,
  formatMs: (value: number | null) => string,
  lang: Lang = 'is',
): string {
  const speed = `${formatMs(wind)} m/s`;
  if (gust == null || !Number.isFinite(gust)) return speed;
  const gustWord = lang === 'en' ? 'gusts' : 'hviður';
  return `${speed} (${gustWord} ${formatMs(gust)})`;
}

export function windDirLabel(
  dir: number | null,
  compass: (deg: number, lang: Lang) => string,
  lang: Lang = 'is',
): string {
  if (dir == null || !Number.isFinite(dir)) return '—';
  return `${compass(dir, lang)} ${Math.round(dir)}°`;
}

export function precipRateLabel(
  precip: number | null,
  formatMs: (value: number | null) => string,
  lang: Lang = 'is',
): string {
  const unit = lang === 'en' ? 'mm/h' : 'mm/klst';
  return `${formatMs(precip)} ${unit}`;
}

export function maxWindLabel(
  gust: number | null,
  formatMs: (value: number | null) => string,
  lang: Lang = 'is',
): string {
  const prefix = lang === 'en' ? 'max' : 'hámark';
  return `${prefix} ${formatMs(gust)} m/s`;
}
