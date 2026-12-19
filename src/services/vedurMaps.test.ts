import { describe, expect, it } from 'vitest';
import { vedurMapUrl } from './vedurMaps';

describe('vedurMapUrl', () => {
  it('uses the national view until a site is selected', () => {
    const url = vedurMapUrl('wind', null);
    expect(url).toContain('mapType=wind');
    expect(url).toContain('zoom=5.24');
    expect(url).toContain('lat=65.0608');
    expect(url).toContain('lng=-19.1750');
  });

  it('centres the wind map on the selected site', () => {
    const url = vedurMapUrl('wind', { lat: 64.147, lon: -21.7086 });
    expect(url.startsWith('https://www.vedur.is/kort/?')).toBe(true);
    expect(url).toContain('mapType=wind');
    expect(url).toContain('zoom=8');
    expect(url).toContain('lat=64.1470');
    expect(url).toContain('lng=-21.7086');
  });
});
