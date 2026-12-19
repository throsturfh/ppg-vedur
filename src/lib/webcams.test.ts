import { describe, expect, it } from 'vitest';
import { WEBCAM_SITES, webcamForStation, webcamImageUrl } from './webcams';

describe('webcam station mapping', () => {
  it('maps the requested South and Southwest stations to verified JPEG cameras', () => {
    const wanted = ['Sandskeið', 'Hellisheiði', 'Þrengsli', 'Ingólfsfjall', 'Hella', 'Reynisfjall', 'Kjalarnes', 'Hafnarfjall', 'Mosfellsheiði'];
    for (const name of wanted) {
      const site = WEBCAM_SITES.find((item) => item.stationName === name);
      expect(site, name).toBeTruthy();
      expect(site!.url).toMatch(/^https:\/\/www\.vegagerdin\.is\/vgdata\/vefmyndavelar\/.+\.jpg$/);
    }
    expect(webcamForStation('vedur-31488')?.camera).toBe('Sandskeið');
    expect(webcamForStation('vedur-1')).toBeNull();
  });

  it('adds a cache-busting timestamp to the live image URL', () => {
    expect(webcamImageUrl('https://www.vegagerdin.is/vgdata/vefmyndavelar/sandskeid_1.jpg', 123)).toContain('t=123');
  });
});
