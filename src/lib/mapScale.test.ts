import { describe, expect, it } from 'vitest';
import { kmForScreenPixels } from './mapScale';
import { haversineKm } from './regions';

describe('screen-pixel map scale', () => {
  it('returns a shorter geographic radius when the same pixel length covers less ground', () => {
    const zoomedOut = {
      latLngToContainerPoint: () => ({ x: 100, y: 100 }),
      containerPointToLatLng: ([x]: [number, number]) => ({ lat: 64.15, lng: -21.7 + (x - 100) * 0.02 }),
    };
    const zoomedIn = {
      latLngToContainerPoint: () => ({ x: 100, y: 100 }),
      containerPointToLatLng: ([x]: [number, number]) => ({ lat: 64.15, lng: -21.7 + (x - 100) * 0.002 }),
    };
    const far = kmForScreenPixels(zoomedOut, 64.15, -21.7, 64);
    const near = kmForScreenPixels(zoomedIn, 64.15, -21.7, 64);
    expect(far).toBeGreaterThan(near);
    expect(near).toBeCloseTo(haversineKm(64.15, -21.7, 64.15, -21.7 + 64 * 0.002), 5);
  });
});
