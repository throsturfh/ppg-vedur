import { describe, expect, it } from 'vitest';
import { destination } from './arrow';
import { applyNearbyWindLimit, nearbyStrongWind, nearbyWindReason } from './nearbyWind';
import type { StationObservation } from '../types';

const now = Date.parse('2026-12-19T12:00:00Z');
const takeoff = { lat: 64.15, lon: -21.85 };

function station(patch: Partial<StationObservation> & Pick<StationObservation, 'id' | 'name' | 'lat' | 'lon'>): StationObservation {
  return {
    windMs: 8,
    gustMs: 10,
    dirDeg: 90,
    tempC: 2,
    time: '2026-12-19T11:40:00',
    source: 'vedur',
    ...patch,
  };
}

describe('20 km wind safety rule', () => {
  it('flags a fresh station above 14 m/s inside 20 km and names it in Icelandic', () => {
    const [lat, lon] = destination(takeoff.lat, takeoff.lon, 45, 12);
    const hit = nearbyStrongWind(takeoff.lat, takeoff.lon, [
      station({ id: '1', name: 'Reykjavík', lat, lon, windMs: 15.4 }),
    ], now);
    expect(hit?.name).toBe('Reykjavík');
    expect(hit?.windMs).toBe(15.4);
    expect(hit?.distanceKm).toBeCloseTo(12, 0);
    expect(nearbyWindReason(hit!)).toMatch(/^Vindur yfir 14 m\/s innan 20 km: Reykjavík \(15,4 m\/s, 12,\d km\)$/);
    expect(nearbyWindReason(hit!, { radiusKm: 12, limitMs: 11 })).toMatch(/^Vindur yfir 11 m\/s innan 12 km:/);
    expect(applyNearbyWindLimit('perfect', hit)).toBe('nogo');
  });

  it('ignores stations at or under 14 m/s, older than 60 minutes, or beyond 20 km', () => {
    const near = destination(takeoff.lat, takeoff.lon, 0, 8);
    const far = destination(takeoff.lat, takeoff.lon, 0, 21);
    expect(nearbyStrongWind(takeoff.lat, takeoff.lon, [
      station({ id: 'calm', name: 'Nálæg', lat: near[0], lon: near[1], windMs: 14 }),
    ], now)).toBeNull();
    expect(nearbyStrongWind(takeoff.lat, takeoff.lon, [
      station({ id: 'old', name: 'Gömul', lat: near[0], lon: near[1], windMs: 18, time: '2026-12-19T10:50:00' }),
    ], now)).toBeNull();
    expect(nearbyStrongWind(takeoff.lat, takeoff.lon, [
      station({ id: 'far', name: 'Fjarlæg', lat: far[0], lon: far[1], windMs: 20 }),
    ], now)).toBeNull();
    expect(applyNearbyWindLimit('flyable', null)).toBe('flyable');
  });

  it('picks the strongest nearby wind, then the closer station', () => {
    const a = destination(takeoff.lat, takeoff.lon, 10, 6);
    const b = destination(takeoff.lat, takeoff.lon, 80, 4);
    const hit = nearbyStrongWind(takeoff.lat, takeoff.lon, [
      station({ id: 'a', name: 'A', lat: a[0], lon: a[1], windMs: 16 }),
      station({ id: 'b', name: 'B', lat: b[0], lon: b[1], windMs: 18.2 }),
    ], now);
    expect(hit?.id).toBe('b');
  });
});
