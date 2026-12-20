import { describe, expect, it } from 'vitest';
import { flyableCount, formatDayDate, formatDaylightWindow, formatHourClock, formatWindow } from './format';

describe('formatHourClock', () => {
  it('writes hour labels with minutes', () => {
    expect(formatHourClock(11)).toBe('11:00');
    expect(formatHourClock(7)).toBe('07:00');
  });
});

describe('formatWindow', () => {
  it('always writes a kl. range and never a bare hour', () => {
    expect(formatWindow(11, 13)).toBe('kl. 11–14');
    expect(formatWindow(13, 13)).toBe('kl. 13–14');
    expect(formatWindow(13, 13)).not.toBe('13');
  });
});

describe('formatDaylightWindow', () => {
  it('clips a window that would otherwise run past sunset', () => {
    expect(formatDaylightWindow(12, 15, 11 * 60 + 22, 15 * 60 + 42)).toBe('kl. 12–15:42');
  });
});


describe('formatDayDate', () => {
  it('writes weekday and short month', () => {
    expect(formatDayDate('2026-12-19')).toBe('Lau 19. des');
  });
});

describe('flyableCount', () => {
  it('uses Icelandic singular and plural', () => {
    expect(flyableCount(1)).toBe('1 fljúganlegur');
    expect(flyableCount(19)).toBe('19 fljúganlegir');
    expect(flyableCount(0)).toBe('0 fljúganlegir');
  });
});
