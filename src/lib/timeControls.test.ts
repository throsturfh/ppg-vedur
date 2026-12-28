import { describe, expect, it } from 'vitest';
import { formatMs } from './format';
import { sliderLabel } from './hours';
import {
  isLiveHour,
  liveIndex,
  mainTimeBadge,
  maxWindLabel,
  modalTimeBadge,
  precipRateLabel,
  stepSlotIndex,
  windDirLabel,
  windSpeedGustLabel,
} from './timeControls';
import { compassLabel } from './direction';

const now = { day: '2026-12-28', hour: 5 };

describe('time controls', () => {
  it('steps one hour and clamps to the slider ends', () => {
    expect(stepSlotIndex(0, -1, 72)).toBe(0);
    expect(stepSlotIndex(4, 1, 72)).toBe(5);
    expect(stepSlotIndex(71, 1, 72)).toBe(71);
    expect(liveIndex([
      { day: '2026-12-28', hour: 5, key: '2026-12-28T05' },
      { day: '2026-12-28', hour: 6, key: '2026-12-28T06' },
    ], now)).toBe(0);
  });

  it('labels live observation and forecast hours in Icelandic and English', () => {
    expect(isLiveHour('2026-12-28', 5, now)).toBe(true);
    expect(mainTimeBadge('2026-12-28', 5, 'is', now)).toEqual({ live: true, label: 'Athugun · Núna' });
    expect(mainTimeBadge('2026-12-28', 5, 'en', now)).toEqual({ live: true, label: 'Observation · Now' });
    expect(mainTimeBadge('2026-12-29', 15, 'is', now).label).toBe(`Spá · ${sliderLabel({ day: '2026-12-29', hour: 15, key: 'x' }, now, 'is')}`);
    expect(mainTimeBadge('2026-12-29', 15, 'en', now).label).toMatch(/^Forecast · /);
    expect(modalTimeBadge('2026-12-29', 13, 'is', now).label).toBe('Spá · Þri 29. des kl. 13:00');
    expect(modalTimeBadge('2026-12-29', 13, 'en', now).label).toBe('Forecast · Tue Dec 29, 13:00');
    expect(modalTimeBadge('2026-12-28', 5, 'is', now).label).toBe('Athugun · Núna');
  });

  it('formats wind, direction, precipitation and max wind for cards and modals', () => {
    expect(windSpeedGustLabel(4.2, 6.1, formatMs, 'is')).toBe('4,2 m/s (hviður 6,1)');
    expect(windSpeedGustLabel(4.2, 6.1, formatMs, 'en')).toBe('4,2 m/s (gusts 6,1)');
    expect(windDirLabel(108, compassLabel, 'is')).toBe('ASA 108°');
    expect(precipRateLabel(0, formatMs, 'is')).toBe('0,0 mm/klst');
    expect(precipRateLabel(0, formatMs, 'en')).toBe('0,0 mm/h');
    expect(maxWindLabel(6.3, formatMs, 'is')).toBe('hámark 6,3 m/s');
    expect(maxWindLabel(6.3, formatMs, 'en')).toBe('max 6,3 m/s');
  });
});
