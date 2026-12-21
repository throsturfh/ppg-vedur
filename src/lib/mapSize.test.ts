import { describe, expect, it } from 'vitest';
import { mapContainerSize, mapFrameSize, mapPaneNeedsReset, shouldSkipMapResize } from './mapSize';

describe('map container size', () => {
  it('skips resize work while Leaflet is zooming', () => {
    expect(shouldSkipMapResize(true)).toBe(true);
    expect(shouldSkipMapResize(false)).toBe(false);
  });

  it('rounds the host box so the map fills the frame', () => {
    expect(mapContainerSize(640.4, 319.6)).toEqual({ width: 640, height: 320 });
  });

  it('reads the outer frame instead of a shrunken Leaflet box', () => {
    expect(mapFrameSize({ clientWidth: 640, clientHeight: 320 })).toEqual({ width: 640, height: 320 });
  });

  it('notices a leftover zoom transform', () => {
    expect(mapPaneNeedsReset('none')).toBe(false);
    expect(mapPaneNeedsReset('scale(1.2)')).toBe(true);
  });
});
