import { describe, expect, it } from 'vitest';
import { stationArrowTravel, stationMarkerHtml } from './stationPopup';
import { interpolateWind, particleScreenTravel, travelBearing, windComponents } from './windField';

const COMPASS = [
  { name: 'N', fromDeg: 0, dx: 0, dy: 1 },
  { name: 'NE', fromDeg: 45, dx: -Math.SQRT1_2, dy: Math.SQRT1_2 },
  { name: 'E', fromDeg: 90, dx: -1, dy: 0 },
  { name: 'SE', fromDeg: 135, dx: -Math.SQRT1_2, dy: -Math.SQRT1_2 },
  { name: 'S', fromDeg: 180, dx: 0, dy: -1 },
  { name: 'SW', fromDeg: 225, dx: Math.SQRT1_2, dy: -Math.SQRT1_2 },
  { name: 'W', fromDeg: 270, dx: 1, dy: 0 },
  { name: 'NW', fromDeg: 315, dx: Math.SQRT1_2, dy: Math.SQRT1_2 },
] as const;

const STATION = { lat: 64.15, lon: -21.9 };

function unit(dx: number, dy: number): { dx: number; dy: number } {
  const mag = Math.hypot(dx, dy) || 1;
  return { dx: dx / mag, dy: dy / mag };
}

describe('station arrows and Vindstraumar particles', () => {
  it.each(COMPASS)('sends $name wind the same way on the station arrow and particles', ({ fromDeg, dx, dy }) => {
    const wind = windComponents(8, fromDeg);
    const particle = particleScreenTravel(wind.u, wind.v, 1);
    const arrow = stationArrowTravel(fromDeg);
    const expected = unit(dx, dy);

    expect(travelBearing(fromDeg)).toBe((fromDeg + 180) % 360);
    expect(particle.dx).toBeCloseTo(expected.dx, 8);
    expect(particle.dy).toBeCloseTo(expected.dy, 8);
    expect(arrow.dx).toBeCloseTo(expected.dx, 8);
    expect(arrow.dy).toBeCloseTo(expected.dy, 8);
    expect(particle.dx).toBeCloseTo(arrow.dx, 8);
    expect(particle.dy).toBeCloseTo(arrow.dy, 8);
  });

  it.each(COMPASS)('keeps $name travel aligned at the station coordinates', ({ fromDeg }) => {
    const sampled = interpolateWind(STATION.lat, STATION.lon, [{
      lat: STATION.lat,
      lon: STATION.lon,
      windMs: 9,
      dirDeg: fromDeg,
    }]);
    expect(sampled).not.toBeNull();
    const particle = particleScreenTravel(sampled!.u, sampled!.v, 2.4);
    const arrow = stationArrowTravel(fromDeg);
    const particleUnit = unit(particle.dx, particle.dy);
    expect(particleUnit.dx).toBeCloseTo(arrow.dx, 8);
    expect(particleUnit.dy).toBeCloseTo(arrow.dy, 8);
  });

  it.each(COMPASS)('rotates the station marker arrow by the live $name fromDeg', ({ fromDeg }) => {
    const html = stationMarkerHtml({
      id: 'vedur-1',
      name: 'Prufa',
      lat: STATION.lat,
      lon: STATION.lon,
      windMs: 6,
      gustMs: 8,
      dirDeg: fromDeg,
      tempC: 1,
      time: '2026-12-19T13:40:00',
      source: 'Veðurstofa Íslands',
    }, false);
    expect(html).toContain(`rotate(${fromDeg}deg)`);
    expect(html).toContain('M8 14.6 4.7 7.6h2.2V1.4h2.2v6.2h2.2L8 14.6Z');
  });
});
