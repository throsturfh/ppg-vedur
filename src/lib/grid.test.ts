import { describe, expect, it } from 'vitest';
import { icelandGrid, splitBatches } from './grid';

describe('icelandGrid', () => {
  it('covers Iceland in two Open-Meteo batches and densifies the southwest', () => {
    const grid = icelandGrid();
    expect(grid.length).toBeGreaterThan(70);
    expect(grid.length).toBeLessThanOrEqual(160);
    const sw = grid.filter((point) => point.lat < 64.5 && point.lon < -18.5);
    const east = grid.filter((point) => point.lon > -16);
    expect(sw.length).toBeGreaterThan(east.length);
    expect(splitBatches(grid, 90).length).toBeLessThanOrEqual(2);
  });
});
