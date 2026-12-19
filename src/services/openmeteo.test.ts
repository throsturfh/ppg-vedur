import { afterEach, describe, expect, it, vi } from 'vitest';
import { getJson } from './openmeteo';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Open-Meteo fetch retry', () => {
  it('retries HTTP 429 and then returns JSON', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 429, headers: { get: () => null } })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetchMock);
    const pending = getJson('https://api.open-meteo.com/v1/forecast');
    await vi.runAllTimersAsync();
    await expect(pending).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
