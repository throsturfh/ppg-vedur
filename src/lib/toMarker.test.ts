import { describe, expect, it } from 'vitest';
import { takeoffMarkerBox, takeoffMarkerSize, takeoffPieSvg } from './toMarker';

describe('TO pie-wedge markers', () => {
  it('draws a west-facing sector as a pie slice inside the status circle', () => {
    const svg = takeoffPieSvg({
      sectors: [{ start: 247.5, end: 292.5 }],
      status: 'flyable',
      selected: false,
      night: false,
    });
    expect(svg).toContain('to-pie');
    expect(svg).toContain('#16A34A');
    expect(svg).toContain('<path');
    expect(svg).toContain('A ');
    expect(takeoffMarkerSize(false)).toBe(20);
  });

  it('fills the whole inner disc when the site accepts every direction', () => {
    const svg = takeoffPieSvg({
      sectors: [{ start: 0, end: 360 }],
      status: 'nogo',
      selected: true,
      night: true,
    });
    expect(svg).toContain('#DC2626');
    expect(svg).toContain('#38BDF8');
    expect(svg.match(/A /g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('keeps the white wind wedge visible when the PIXWeather badge is added', () => {
    const svg = takeoffPieSvg({
      sectors: [{ start: 247.5, end: 292.5 }],
      status: 'flyable',
      selected: false,
      night: false,
      pixweather: true,
    });
    expect(svg).toContain('has-pix');
    expect(svg).toContain('pixweather-icon.png');
    expect(svg).toContain('rgba(255,255,255,0.92)');
    expect(takeoffMarkerBox(false, true).width).toBeGreaterThan(takeoffMarkerSize(false));
  });
});
