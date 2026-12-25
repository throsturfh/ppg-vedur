import { formatMs } from './format';

export interface ForecastCompare {
  forecastMs: number;
  actualMs: number;
  deltaMs: number;
  label: string;
}

export function forecastActualDelta(forecastMs: number | null, actualMs: number | null, lang: 'is' | 'en' = 'is'): ForecastCompare | null {
  if (forecastMs == null || actualMs == null) return null;
  if (!Number.isFinite(forecastMs) || !Number.isFinite(actualMs)) return null;
  const deltaMs = actualMs - forecastMs;
  const sign = deltaMs > 0 ? '+' : deltaMs < 0 ? '−' : '';
  const deltaLabel = `${sign}${formatMs(Math.abs(deltaMs))} m/s`;
  return {
    forecastMs,
    actualMs,
    deltaMs,
    label: lang === 'en'
      ? `Forecast ${formatMs(forecastMs)} m/s · Observed ${formatMs(actualMs)} m/s (${deltaLabel})`
      : `Spá ${formatMs(forecastMs)} m/s · Raun ${formatMs(actualMs)} m/s (${deltaLabel})`,
  };
}
