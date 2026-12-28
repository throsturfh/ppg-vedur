import { afterEach, describe, expect, it, vi } from 'vitest';
import { alertWindows, flyableWindowCount, loadNotifyPrefs, normalizeNotify, saveNotifyPrefs, windowHours } from './notify';
import type { DaySummary } from './windows';

const day = (partial: Partial<DaySummary> & Pick<DaySummary, 'day'>): DaySummary => ({
  status: 'flyable',
  from: 11,
  to: 15,
  bestHour: 12,
  topId: 'listed-hella',
  topName: 'Hella',
  workingCount: 4,
  topWind: 4,
  topGust: 6,
  topDir: 90,
  ...partial,
});

describe('Fluggluggar notification preferences', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to off, two hours, and Flugmaður', () => {
    expect(normalizeNotify(null)).toEqual({ enabled: false, minHours: 2, watch: 'flugmadur' });
    expect(normalizeNotify({ enabled: true, minHours: 3, watch: 'kennsla' })).toEqual({
      enabled: true,
      minHours: 3,
      watch: 'kennsla',
    });
  });

  it('persists notification settings in localStorage', () => {
    const memory = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
    });
    saveNotifyPrefs({ enabled: true, minHours: 1, watch: 'kennsla' });
    expect(loadNotifyPrefs()).toEqual({ enabled: true, minHours: 1, watch: 'kennsla' });
  });

  it('counts upcoming windows and filters alerts by minimum length', () => {
    const days = [
      day({ day: '2026-12-19', from: 11, to: 15 }),
      day({ day: '2026-12-20', from: 12, to: 12, status: 'marginal' }),
      day({ day: '2026-12-21', from: null, to: null, status: 'nogo', workingCount: 0 }),
    ];
    expect(windowHours(days[0])).toBe(5);
    expect(flyableWindowCount(days)).toBe(2);
    expect(alertWindows(days, 2).map((item) => item.day)).toEqual(['2026-12-19']);
    expect(alertWindows(days, 1)).toHaveLength(1);
  });
});
