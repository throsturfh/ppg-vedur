import { describe, expect, it } from 'vitest';
import { formatStationAge, isStationStale, isStationTooOldForWind, parseStationTime } from './stationAge';

const now = Date.parse('2026-12-19T06:00:00Z');

describe('station measurement age', () => {
  it('treats naive Veðurstofa timestamps as UTC / Icelandic time', () => {
    expect(parseStationTime('2026-12-19T05:54:00')).toBe(Date.parse('2026-12-19T05:54:00Z'));
    expect(parseStationTime('2026-12-19T05:54:00Z')).toBe(Date.parse('2026-12-19T05:54:00Z'));
  });

  it('formats age in Icelandic', () => {
    expect(formatStationAge('2026-12-19T05:59:40', now)).toBe('rétt í þessu');
    expect(formatStationAge('2026-12-19T05:54:00', now)).toBe('fyrir 6 mín.');
    expect(formatStationAge('2026-12-19T05:00:00', now)).toBe('fyrir 1 klst.');
    expect(formatStationAge('2026-12-19T04:00:00Z', now)).toBe('fyrir 2 klst.');
  });

  it('flags readings older than 30 minutes and drops wind stations older than 60', () => {
    expect(isStationStale('2026-12-19T05:31:00', now)).toBe(false);
    expect(isStationStale('2026-12-19T05:29:00', now)).toBe(true);
    expect(isStationTooOldForWind('2026-12-19T05:01:00', now)).toBe(false);
    expect(isStationTooOldForWind('2026-12-19T04:59:00', now)).toBe(true);
  });
});
