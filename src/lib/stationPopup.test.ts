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

  it('embeds a cache-busted webcam image for mapped stations', () => {
    const html = stationPopup({
      id: 'vedur-31488',
      name: 'Sandskeið',
      lat: 64.06,
      lon: -21.56,
      windMs: 3.1,
      gustMs: 4.2,
      dirDeg: 90,
      tempC: 1.2,
      time: '2026-12-19T05:50:00',
      source: 'Veðurstofa Íslands',
    }, now);
    expect(html).toContain('webcam-shot');
    expect(html).toContain('webcam-frame');
    expect(html).toContain('sandskeid_1.jpg');
    expect(html).toContain(`t=${now}`);
    expect(html).toContain('popup-star');
    expect(html).toContain('Loka');
  });

  it('shows PIXWeather measurements, camera switcher and attribution', () => {
    const html = stationPopup({
      id: 'pix-Hafrafell',
      name: 'Hafrafell',
      lat: 64.13689,
      lon: -21.65369,
      windMs: 1.852,
      gustMs: 2.212,
      lullMs: 1.235,
      dirDeg: 67,
      tempC: -4.3,
      dewpointC: -8.3,
      humidityPct: 74,
      pressureHpa: 973.6,
      time: '2026-12-19T05:50:00Z',
      source: 'PIXWeather',
      kind: 'pixweather',
      cameras: [
        { id: 1, photoUrl: 'https://photos.pixweather.io/a_1.jpg', thumbnailUrl: 'https://photos.pixweather.io/t1.jpg', timestampUtc: '2026-12-19T05:40:00Z' },
        { id: 2, photoUrl: 'https://photos.pixweather.io/a_2.jpg', thumbnailUrl: 'https://photos.pixweather.io/t2.jpg', timestampUtc: '2026-12-19T05:45:00Z' },
      ],
    }, now, true);
    expect(html).toContain('hviða');
    expect(html).toContain('lægsti');
    expect(html).toContain('daggarmark');
    expect(html).toContain('skýjahæð 500 m');
    expect(html).toContain('Myndavél 1');
    expect(html).toContain('Myndavél 2');
    expect(html).toContain('PIXWeather');
    expect(html).toContain('https://pixweather.io');
    expect(html).toContain('Mæling ·');
    expect(html).toContain('★');
  });
});

