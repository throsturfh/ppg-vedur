import type { PresetId } from '../types';
import type { DaySummary } from './windows';

export const NOTIFY_KEY = 'vedurgluggi-notify';

export interface NotifyPrefs {
  enabled: boolean;
  minHours: 1 | 2 | 3;
  watch: PresetId;
}

export const DEFAULT_NOTIFY: NotifyPrefs = {
  enabled: false,
  minHours: 2,
  watch: 'flugmadur',
};

export function normalizeNotify(value: unknown): NotifyPrefs {
  if (!value || typeof value !== 'object') return { ...DEFAULT_NOTIFY };
  const raw = value as Partial<NotifyPrefs>;
  const minHours = raw.minHours === 1 || raw.minHours === 3 ? raw.minHours : 2;
  return {
    enabled: raw.enabled === true,
    minHours,
    watch: raw.watch === 'kennsla' || raw.watch === 'reyndur' ? raw.watch : 'flugmadur',
  };
}

export function loadNotifyPrefs(): NotifyPrefs {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_NOTIFY };
  try {
    return normalizeNotify(JSON.parse(localStorage.getItem(NOTIFY_KEY) ?? 'null'));
  } catch {
    return { ...DEFAULT_NOTIFY };
  }
}

export function saveNotifyPrefs(prefs: NotifyPrefs): void {
  localStorage.setItem(NOTIFY_KEY, JSON.stringify(normalizeNotify(prefs)));
}

export function windowHours(day: DaySummary): number {
  if (day.from == null || day.to == null) return 0;
  return day.to - day.from + 1;
}

export function flyableWindowCount(days: DaySummary[], minHours = 1): number {
  return days.filter((day) => windowHours(day) >= minHours && (day.status === 'perfect' || day.status === 'flyable' || day.status === 'marginal')).length;
}

export function alertWindows(days: DaySummary[], minHours: number): DaySummary[] {
  return days.filter((day) => windowHours(day) >= minHours && (day.status === 'perfect' || day.status === 'flyable'));
}

export function notifySignature(days: DaySummary[], prefs: NotifyPrefs): string {
  return `${prefs.watch}:${prefs.minHours}:${alertWindows(days, prefs.minHours).map((day) => `${day.day}:${day.from}-${day.to}`).join('|')}`;
}
