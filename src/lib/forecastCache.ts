import type { SpotForecast } from '../types';

export const FORECAST_CACHE_KEY = 'vedurgluggi-forecast-cache';

export interface ForecastCachePayload {
  fetchedAt: string;
  forecasts: Record<string, SpotForecast>;
}

export function serializeForecasts(forecasts: Map<string, SpotForecast>, fetchedAt = new Date().toISOString()): ForecastCachePayload {
  return {
    fetchedAt,
    forecasts: Object.fromEntries(forecasts.entries()),
  };
}

export function deserializeForecasts(payload: ForecastCachePayload | null | undefined): Map<string, SpotForecast> {
  const out = new Map<string, SpotForecast>();
  if (!payload?.forecasts || typeof payload.forecasts !== 'object') return out;
  for (const [id, forecast] of Object.entries(payload.forecasts)) {
    if (!forecast || !Array.isArray(forecast.hours)) continue;
    out.set(id, forecast);
  }
  return out;
}

export function loadForecastCache(storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): ForecastCachePayload | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(FORECAST_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ForecastCachePayload;
    if (!parsed || typeof parsed.fetchedAt !== 'string' || !parsed.forecasts) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveForecastCache(
  forecasts: Map<string, SpotForecast>,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage,
  fetchedAt = new Date().toISOString(),
): void {
  if (!storage || forecasts.size === 0) return;
  try {
    storage.setItem(FORECAST_CACHE_KEY, JSON.stringify(serializeForecasts(forecasts, fetchedAt)));
  } catch {
    /* Cache is optional. */
  }
}

export function forecastAgeLabel(fetchedAt: string | null | undefined, now = Date.now(), lang: 'is' | 'en' = 'is'): string {
  if (!fetchedAt) return '';
  const parsed = Date.parse(fetchedAt);
  if (!Number.isFinite(parsed)) return '';
  const minutes = Math.max(0, Math.round((now - parsed) / 60_000));
  if (lang === 'en') {
    if (minutes < 2) return 'Forecast just updated';
    if (minutes < 60) return `Forecast from ${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    return `Forecast from ${hours} h ago`;
  }
  if (minutes < 2) return 'Spá rétt í þessu';
  if (minutes < 60) return `Spá frá því fyrir ${minutes} mín.`;
  const hours = Math.round(minutes / 60);
  return `Spá frá því fyrir ${hours} klst.`;
}
