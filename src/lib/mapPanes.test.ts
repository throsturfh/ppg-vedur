import { describe, expect, it } from 'vitest';
import {
  MAP_PANE_ORDER,
  ROTOR_PANE_Z,
  STATION_PANE_Z,
  STREAM_PANE_Z,
  TAKEOFF_PANE_Z,
  paneZIndex,
  panesAreStacked,
} from './mapPanes';

describe('map pane stacking', () => {
  it('keeps tiles, Vindstraumar, stations, takeoffs, then popups in order', () => {
    expect(panesAreStacked()).toBe(true);
    expect(STREAM_PANE_Z).toBeGreaterThan(200);
    expect(STREAM_PANE_Z).toBeLessThan(400);
    expect(STATION_PANE_Z).toBeGreaterThan(STREAM_PANE_Z);
    expect(STATION_PANE_Z).toBeGreaterThan(600);
    expect(TAKEOFF_PANE_Z).toBeGreaterThan(STATION_PANE_Z);
    expect(TAKEOFF_PANE_Z).toBeGreaterThan(STREAM_PANE_Z);
    expect(ROTOR_PANE_Z).toBeGreaterThan(TAKEOFF_PANE_Z);
    expect(paneZIndex('popupPane')).toBe(700);
    expect(paneZIndex('popupPane') ?? 0).toBeGreaterThan(STREAM_PANE_Z);
    expect(paneZIndex('streamPane')).toBe(STREAM_PANE_Z);
    expect(MAP_PANE_ORDER.map((pane) => pane.name)).toEqual([
      'tilePane',
      'streamPane',
      'stationPane',
      'takeoffPane',
      'rotorPane',
      'tooltipPane',
      'popupPane',
    ]);
  });
});
