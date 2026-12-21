import { describe, expect, it } from 'vitest';
import { filterPeriodTimes, inPeriodWindow } from './chartPeriod';

describe('chart period window', () => {
  const now = Date.parse('2026-12-21T12:00:00Z');

  it('keeps today from midnight and drops older hours', () => {
    expect(inPeriodWindow('2026-12-21T08:00', 'today', now)).toBe(true);
    expect(inPeriodWindow('2026-12-20T23:00', 'today', now)).toBe(false);
  });

  it('keeps the last three days and drops later forecast hours', () => {
    expect(inPeriodWindow('2026-12-19T12:00', '3d', now)).toBe(true);
    expect(inPeriodWindow('2026-12-17T12:00', '3d', now)).toBe(false);
    expect(inPeriodWindow('2026-12-22T12:00', '3d', now)).toBe(false);
  });

  it('filters forecast rows to the selected history window', () => {
    const rows = [
      { time: '2026-12-21T08:00' },
      { time: '2026-12-10T08:00' },
    ];
    expect(filterPeriodTimes(rows, 'today', now).map((row) => row.time)).toEqual(['2026-12-21T08:00']);
  });
});
