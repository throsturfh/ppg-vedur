import { describe, expect, it } from 'vitest';
import { deepLinkUrl, parseDeepLink, shareSummary } from './share';
import type { Takeoff } from '../types';

const spot: Takeoff = {
  id: 'hopp-1',
  name: 'Hafrafell 1',
  lat: 64.14,
  lon: -21.65,
  sectors: [{ start: 0, end: 45 }],
  dirLabel: 'N',
  dir: 'N',
  note: '',
  source: 'hopp',
};

describe('deep links', () => {
  it('reads spot and hour from the query string', () => {
    expect(parseDeepLink('?spot=hopp-1&hour=2026-12-19T14')).toEqual({
      spot: 'hopp-1',
      day: '2026-12-19',
      hour: 14,
    });
  });

  it('writes a restorable URL and a short Icelandic summary', () => {
    const url = deepLinkUrl('hopp-1', '2026-12-19', 14, 'https://throsturfh.github.io/ppg-vedur/');
    expect(url).toContain('spot=hopp-1');
    expect(url).toContain('hour=2026-12-19T14');
    const text = shareSummary({
      spot,
      day: '2026-12-19',
      hour: 14,
      status: 'flyable',
      sample: { time: '2026-12-19T14:00', wind: 3.2, gust: 4.1, dir: 220, precip: 0, rh: 70, temp: 2, dew: -1, cloud: 20 },
      url,
    });
    expect(text).toContain('Veðurgluggi');
    expect(text).toContain('Hafrafell 1');
    expect(text).toContain('Fljúganlegt');
    expect(text).toContain('3,2 m/s');
  });
});
