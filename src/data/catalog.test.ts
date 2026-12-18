import { describe, expect, it } from 'vitest';
import { TAKEOFFS } from './catalog';

describe('takeoff catalog', () => {
  it('keeps real Icelandic sites with coordinates and a wind sector', () => {
    const wanted = ['Úlfarsfell', 'Esja 1', 'Undirhlíðar', 'Hlíðarendi', 'Sandfell', 'Sandskeið', 'Kambar', 'Þorlákshöfn', 'Hella', 'Hafrafell 1', 'Reynisfjall vestur', 'Fljótshlíð - Hella', 'Skógafoss', 'Seljalandsfoss', 'Dyrhólaey'];
    for (const name of wanted) {
      const spot = TAKEOFFS.find((item) => item.name === name);
      expect(spot, name).toBeTruthy();
      expect(spot!.lat).toBeGreaterThan(63);
      expect(spot!.lat).toBeLessThan(67);
      expect(spot!.lon).toBeLessThan(-13);
      expect(spot!.lon).toBeGreaterThan(-25);
      expect(spot!.sectors.length).toBeGreaterThan(0);
    }
    expect(TAKEOFFS.length).toBeGreaterThan(80);
    expect(new Set(TAKEOFFS.map((spot) => spot.id)).size).toBe(TAKEOFFS.length);
  });
});
