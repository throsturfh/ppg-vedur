import { describe, expect, it } from 'vitest';
import { retryDelayMs, shouldRetryStatus } from './retry';

describe('Open-Meteo retry policy', () => {
  it('retries temporary gateway errors and leaves quota errors for fallback', () => {
    expect(shouldRetryStatus(429)).toBe(false);
    expect(shouldRetryStatus(503)).toBe(true);
    expect(shouldRetryStatus(404)).toBe(false);
  });

  it('backs off exponentially and honours Retry-After', () => {
    expect(retryDelayMs(0)).toBe(800);
    expect(retryDelayMs(1)).toBe(1600);
    expect(retryDelayMs(2)).toBe(3200);
    expect(retryDelayMs(0, '2')).toBe(2000);
  });
});
