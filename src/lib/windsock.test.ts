import { describe, expect, it } from 'vitest';
import { windsockDownwindDeg, windsockMarkerHtml, windsockStreamDeg } from './windsock';

describe('PIXWeather mini-map windsock', () => {
  it.each([
    { fromDeg: 0, stream: 180 },
    { fromDeg: 90, stream: 270 },
    { fromDeg: 91, stream: 271 },
    { fromDeg: 180, stream: 0 },
    { fromDeg: 270, stream: 90 },
  ])('streams downwind when the wind comes from $fromDeg°', ({ fromDeg, stream }) => {
    expect(windsockDownwindDeg(fromDeg)).toBe(stream);
    expect(windsockStreamDeg(fromDeg)).toBe(stream);
    expect(windsockMarkerHtml(fromDeg)).toContain(`rotate(${stream}deg)`);
    expect(windsockMarkerHtml(fromDeg)).toContain(`data-stream-deg="${stream}"`);
  });

  it('draws the sock pointing north so CSS rotation matches compass bearings', () => {
    const html = windsockMarkerHtml(0);
    expect(html).toContain('M27 12 L21 30 L33 30 Z');
    expect(html).not.toContain('M27 12 L46 18 L27 24 Z');
  });
});
