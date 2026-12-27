import { describe, expect, it } from 'vitest';
import { forecastActualDelta } from './forecastCompare';

describe('forecast vs actual', () => {
  it('formats the Icelandic one-line comparison and signed delta', () => {
    const row = forecastActualDelta(4, 6.2);
    expect(row?.deltaMs).toBeCloseTo(2.2, 5);
    expect(row?.label).toBe('Spá 4,0 m/s · Raun 6,2 m/s (+2,2 m/s)');
    expect(forecastActualDelta(6.2, 4)?.label).toBe('Spá 6,2 m/s · Raun 4,0 m/s (−2,2 m/s)');
    expect(forecastActualDelta(null, 4)).toBeNull();
    expect(forecastActualDelta(4, 6.2, 'en')?.label).toBe('Forecast 4,0 m/s · Obs 6,2 m/s (+2,2 m/s)');
  });
});
