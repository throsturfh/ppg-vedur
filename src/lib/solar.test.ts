import { describe, expect, it } from 'vitest';
import { daylightLabel, formatClock, hourIsCivil, hourIsDaylight, solarDay, twilightLabel } from './solar';

describe('solarDay', () => {
  it('matches a short December day in Reykjavík', () => {
    const solar = solarDay('2026-12-19', 64.1466, -21.9426);
    expect(solar.polar).toBeNull();
    expect(solar.sunriseMin).toBeGreaterThan(11 * 60);
    expect(solar.sunriseMin).toBeLessThan(12 * 60);
    expect(solar.sunsetMin).toBeGreaterThan(15 * 60);
    expect(solar.sunsetMin).toBeLessThan(16 * 60);
    expect(solar.civilDawnMin).toBeLessThan(solar.sunriseMin ?? 0);
    expect(solar.civilDuskMin).toBeGreaterThan(solar.sunsetMin ?? 0);
    expect(daylightLabel(solar)).toMatch(/^Birta \d{2}:\d{2}–\d{2}:\d{2}$/);
    expect(twilightLabel(solar)).toMatch(/^rökkur \d{2}:\d{2}–\d{2}:\d{2}$/);
  });

  it('counts only hours that overlap sunrise and sunset', () => {
    const solar = solarDay('2026-12-19', 64.1466, -21.9426);
    expect(hourIsDaylight(3, solar)).toBe(false);
    expect(hourIsDaylight(22, solar)).toBe(false);
    expect(hourIsDaylight(12, solar)).toBe(true);
    expect(hourIsCivil(10, solar)).toBe(true);
  });

  it('formats clock minutes', () => {
    expect(formatClock(11 * 60 + 22)).toBe('11:22');
  });

  it('keeps late June evenings daylight when sunset falls after midnight', () => {
    const solar = solarDay('2026-06-21', 64.1466, -21.9426);
    expect(hourIsDaylight(23, solar)).toBe(true);
    expect(hourIsDaylight(1, solar)).toBe(false);
  });
});
