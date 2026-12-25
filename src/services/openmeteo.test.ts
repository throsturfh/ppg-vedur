import { afterEach, describe, expect, it, vi } from 'vitest';
import { getJson } from './openmeteo';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Open-Meteo fetch retry', () => {
  it('does not retry HTTP 429 so a fallback endpoint can run immediately', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 429, headers: { get: () => null } });
    vi.stubGlobal('fetch', fetchMock);
    await expect(getJson('https://api.open-meteo.com/v1/forecast')).rejects.toThrow('Open-Meteo 429');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries HTTP 503 and then returns JSON', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 503, headers: { get: () => null } })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetchMock);
    const pending = getJson('https://api.open-meteo.com/v1/forecast');
    await vi.runAllTimersAsync();
    await expect(pending).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
