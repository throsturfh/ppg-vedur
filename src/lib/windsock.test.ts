import { describe, expect, it } from 'vitest';
import { windsockCssRotateDeg, windsockDownwindDeg, windsockMarkerHtml, windsockStreamDeg } from './windsock';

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
    expect(windsockMarkerHtml(fromDeg)).toContain(`data-stream-deg="${stream}"`);
    expect(windsockCssRotateDeg(fromDeg)).toBe((stream + 270) % 360);
    expect(windsockMarkerHtml(fromDeg)).toContain(`rotate(${windsockCssRotateDeg(fromDeg)}deg)`);
  });

  it('draws the approved tapered sock pointing east so downwind rotation stays correct', () => {
    const html = windsockMarkerHtml(89);
    expect(html).toContain('M66 40 L314 52 L314 88 L66 100 Z');
    expect(html).toContain('#D42027');
    expect(windsockStreamDeg(89)).toBe(269);
    expect(windsockCssRotateDeg(89)).toBe(179);
  });
});
