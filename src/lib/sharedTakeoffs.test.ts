import { describe, expect, it } from 'vitest';
import { customSpotFromRow, sectorsFromWedge, spotsToMigrate, wedgeLabel } from './sharedTakeoffs';

describe('shared takeoff sectors', () => {
  it('builds a west-facing wedge and wraps around north', () => {
    expect(sectorsFromWedge(270, 90)).toEqual([{ start: 225, end: 315 }]);
    expect(sectorsFromWedge(0, 40)).toEqual([{ start: 340, end: 360 }, { start: 0, end: 20 }]);
    expect(sectorsFromWedge(180, 360)).toEqual([{ start: 0, end: 360 }]);
    expect(wedgeLabel(270, 90)).toContain('V');
  });

  it('reads a shared row and migrates only local places that are not already shared', () => {
    const spot = customSpotFromRow({
      id: 'custom-1',
      user_id: 'user-1',
      name: 'Prufa',
      lat: 64.1,
      lon: -21.8,
      dir: '270/90',
      sector_center_deg: 270,
      sector_width_deg: 90,
      note: '',
    });
    expect(spot?.userId).toBe('user-1');
    expect(spot?.sectorWidth).toBe(90);
    expect(spotsToMigrate(
      [{ id: 'custom-1', name: 'Prufa', lat: 64.1, lon: -21.8, dir: 'V', note: '' }, { id: 'custom-2', name: 'Nýr', lat: 64.2, lon: -21.7, dir: 'N', note: '' }],
      [spot!],
    ).map((item) => item.id)).toEqual(['custom-2']);
  });
});
