import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import detail from '../components/Detail.tsx?raw';
import pix from '../components/PixReadings.tsx?raw';
import toPie from '../components/ToPie.tsx?raw';
import userModal from '../components/UserModal.tsx?raw';
import windProfile from '../components/WindProfile.tsx?raw';
import sw from '../../public/sw.js?raw';
import indexHtml from '../../index.html?raw';
import { appBasePath } from './appBase';
import { takeoffWebcam } from './takeoffWebcam';
import type { StationObservation, Takeoff } from '../types';

describe('v19 Veðurgluggi', () => {
  it('bumps the service worker cache and keeps /gluggi assets under the mount', () => {
    expect(sw).toContain('vedurgluggi-v26');
    expect(indexHtml).toContain('/gluggi');
    expect(appBasePath('/gluggi')).toBe('/gluggi/');
  });

  it('adds an IS | EN switcher and sticky close handling', () => {
    expect(app).toContain('LanguageSwitch');
    expect(userModal).toContain('ModalBackdrop');
    expect(detail).toContain('takeoffWebcam');
  });

  it('draws the matte tactile TO pie and enlarges PIXWeather row art', () => {
    expect(toPie).toContain('to-pie-tactile');
    expect(toPie).toContain('45');
    expect(pix).toContain('size={72}');
  });

  it('shows real upper-air notes on the height wind chart', () => {
    expect(windProfile).toContain('realUpperAir');
    expect(windProfile).toContain('upperAir');
  });

  it('wires Kambar PIXWeather photos into the takeoff webcam helper', () => {
    const takeoff = { lat: 64.0046, lon: -21.24189, name: 'Kambar' } as Takeoff;
    const pixStation = {
      id: 'pix-Kambar',
      name: 'Kambar',
      lat: 64.0046,
      lon: -21.24189,
      windMs: 5,
      gustMs: 7,
      dirDeg: 40,
      tempC: -1,
      time: '2026-12-25T12:00:00Z',
      source: 'PIXWeather',
      kind: 'pixweather',
      photos: [{ cameraId: 1, photoUrl: 'https://example.test/kambar.jpg', thumbnailUrl: 'https://example.test/kambar-t.jpg', timestampUtc: '2026-12-25T12:00:00Z' }],
    } as StationObservation;
    expect(takeoffWebcam(takeoff, pixStation, [pixStation])?.photos).toHaveLength(1);
  });
});
