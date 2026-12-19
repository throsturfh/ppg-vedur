import { describe, expect, it } from 'vitest';
import { mapHasDrawSize, streamCanvasCssSize, streamCanvasPixelSize } from './streamPane';

describe('Vindstraumar canvas pane size', () => {
  it('never lets the overlay canvas collapse to a zero CSS size', () => {
    expect(streamCanvasCssSize(0)).toBe(1);
    expect(streamCanvasCssSize(-12)).toBe(1);
    expect(streamCanvasCssSize(Number.NaN)).toBe(1);
    expect(streamCanvasCssSize(320)).toBe(320);
  });

  it('keeps the backing store at least 1×1 even on hidden or retina maps', () => {
    expect(streamCanvasPixelSize(0, 2)).toBe(2);
    expect(streamCanvasPixelSize(320, 2)).toBe(640);
    expect(streamCanvasPixelSize(320, 0)).toBe(320);
  });

  it('skips drawing until the Leaflet map has a real viewport', () => {
    expect(mapHasDrawSize({ x: 0, y: 480 })).toBe(false);
    expect(mapHasDrawSize({ x: 640, y: 0 })).toBe(false);
    expect(mapHasDrawSize({ x: 640, y: 480 })).toBe(true);
  });
});
