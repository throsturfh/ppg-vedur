import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearElevationCache, loadElevationProfile } from './elevation';

afterEach(() => {
  clearElevationCache();
  vi.unstubAllGlobals();
});

describe('Open-Meteo elevation cache', () => {
  it('requests takeoff and upwind samples once per direction bucket', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ elevation: Array.from({ length: 82 }, (_, index) => (index === 0 ? 80 : 90 + index)) }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const first = await loadElevationProfile('hopp-1', 64.1, -21.9, 4);
    const second = await loadElevationProfile('hopp-1', 64.1, -21.9, 8);
    expect(first.takeoffElevationM).toBe(80);
    expect(first.samples).toHaveLength(81);
    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const firstCall = fetchMock.mock.calls.at(0) as unknown as [string] | undefined;
    expect(String(firstCall?.[0])).toContain('https://api.open-meteo.com/v1/elevation');
  });
});
