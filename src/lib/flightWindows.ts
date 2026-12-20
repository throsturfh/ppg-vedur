import type { PresetId, ThresholdOverride, Thresholds } from '../types';
import { PRESETS } from './rating';

export const FLIGHT_WINDOW_KEY = 'vedurgluggi-flight-windows';

export interface FlightWindowPrefs {
  minHours: 1 | 2 | 3;
  allowNight: boolean;
}

export const DEFAULT_FLIGHT_WINDOWS: FlightWindowPrefs = {
  minHours: 2,
  allowNight: false,
};

export const PRESET_LABEL: Record<PresetId, string> = {
  kennsla: 'Byrjandi / kennsla',
  flugmadur: 'Flugmaður',
  reyndur: 'Reyndur',
};

export const PRESET_LEVELS: PresetId[] = ['kennsla', 'flugmadur', 'reyndur'];

export const PRESET_WINDOW_DEFAULTS: Record<PresetId, FlightWindowPrefs> = {
  kennsla: { minHours: 2, allowNight: false },
  flugmadur: { minHours: 2, allowNight: false },
  reyndur: { minHours: 2, allowNight: false },
};

export function normalizeFlightWindows(value: unknown): FlightWindowPrefs {
  if (!value || typeof value !== 'object') return { ...DEFAULT_FLIGHT_WINDOWS };
  const raw = value as Partial<FlightWindowPrefs>;
  const minHours = raw.minHours === 1 || raw.minHours === 3 ? raw.minHours : 2;
  return {
    minHours,
    allowNight: raw.allowNight === true,
  };
}

export function loadFlightWindows(): FlightWindowPrefs {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_FLIGHT_WINDOWS };
  try {
    return normalizeFlightWindows(JSON.parse(localStorage.getItem(FLIGHT_WINDOW_KEY) ?? 'null'));
  } catch {
    return { ...DEFAULT_FLIGHT_WINDOWS };
  }
}

export function saveFlightWindows(prefs: FlightWindowPrefs): void {
  localStorage.setItem(FLIGHT_WINDOW_KEY, JSON.stringify(normalizeFlightWindows(prefs)));
}

export function limitsForPreset(preset: PresetId, override?: ThresholdOverride): Thresholds {
  const base = PRESETS[preset];
  if (!override) return { ...base };
  const next: Thresholds = { ...base, ...override };
  if (next.windIdealMax > next.windMax) next.windIdealMax = Math.round(next.windMax * 0.7 * 10) / 10;
  if (next.gustMax < next.windMax) next.gustMax = next.windMax;
  if (next.cloudClearanceGood < next.cloudClearanceMin) next.cloudClearanceGood = next.cloudClearanceMin + 100;
  if (next.precipMarginal > next.precipMax) next.precipMarginal = 0;
  return next;
}

export function cautionRatio(value: number, min: number, max: number, invert = false): number {
  if (max <= min) return 0;
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return invert ? 1 - t : t;
}

export function cautionColor(ratio: number): string {
  const t = Math.min(1, Math.max(0, ratio));
  if (t < 0.5) {
    const u = t / 0.5;
    return mix('#16A34A', '#D97706', u);
  }
  return mix('#D97706', '#DC2626', (t - 0.5) / 0.5);
}

function mix(a: string, b: string, t: number): string {
  const pa = hex(a);
  const pb = hex(b);
  const rgb = pa.map((channel, index) => Math.round(channel + (pb[index] - channel) * t));
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function hex(value: string): [number, number, number] {
  return [
    Number.parseInt(value.slice(1, 3), 16),
    Number.parseInt(value.slice(3, 5), 16),
    Number.parseInt(value.slice(5, 7), 16),
  ];
}
