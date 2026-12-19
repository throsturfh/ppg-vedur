import { describe, expect, it } from 'vitest';
import { stationPopup } from './stationPopup';

const now = Date.parse('2026-12-19T06:00:00Z');

describe('station popup', () => {
  it('shows Icelandic age, temperature, and a stale badge', () => {
    const html = stationPopup({
      id: 'vedur-1',
      name: 'Reykjavík',
      lat: 64.13,
      lon: -21.9,
      windMs: 4.2,
      gustMs: 6.1,
      dirDeg: 220,
      tempC: 2.4,
      time: '2026-12-19T05:20:00',
      source: 'Veðurstofa Íslands',
    }, now);
    expect(html).toContain('4,2 m/s');
    expect(html).toContain('2,4 °C');
    expect(html).toContain('fyrir 40 mín.');
    expect(html).toContain('Úrelt mæling');
  });
});
