import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import detail from '../components/Detail.tsx?raw';
import flyMap from '../components/FlyMap.tsx?raw';
import lineChart from '../components/LineChart.tsx?raw';
import pix from '../components/PixReadings.tsx?raw';
import pixDetail from '../components/PixStationDetail.tsx?raw';
import pixView from '../components/PixWeatherView.tsx?raw';
import toPie from '../components/ToPie.tsx?raw';
import windProfile from '../components/WindProfile.tsx?raw';
import sw from '../../public/sw.js?raw';
import { massifSamplePoints, rotorLeeZone, detectLeeRotor, upwindSamplePoints } from './rotor';
import { clusterNeedsPicker, webcamMarkerHtml } from './publicWebcams';
import { loadStore } from './storage';
import { wideningNeedlePath } from './toPie';

describe('v18 Veðurgluggi', () => {
  it('draws the approved option-2 TO needle in takeoff and PIXWeather pies', () => {
    expect(toPie).toContain('compassNeedlePaths');
    expect(toPie).toContain('to-pie-tactile');
    expect(wideningNeedlePath(50, 50, 45, 280)).toContain('Z');
    expect(pix).toContain('ToPie');
    expect(detail).toContain('ToPie');
  });

  it('reorders PIXWeather station rows and colours wind with the map scale', () => {
    expect(pix).toContain('holfuy-thumb');
    expect(pix).toContain('windSpeedTextColor');
    expect(pix.indexOf('holfuy-thumb')).toBeLessThan(pix.indexOf('holfuy-name'));
    expect(pix.indexOf('holfuy-name')).toBeLessThan(pix.indexOf('holfuy-pie'));
    expect(pix.indexOf('holfuy-pie')).toBeLessThan(pix.indexOf('holfuy-wind'));
  });

  it('adds PIXWeather chart titles, a temp/pressure graph and clickable points', () => {
    expect(pix).toContain("t('windAndGust')");
    expect(pix).toContain("t('tempAndPressure')");
    expect(pix).toContain('onPointClick');
    expect(pix).not.toContain('pix-history-meta');
    expect(lineChart).toContain('yTicksRight');
  });

  it('makes takeoff hour and altitude charts clickable and drops the old lists', () => {
    expect(detail).toContain('onPointClick');
    expect(detail).toContain("t('sunrise')");
    expect(detail).toContain("t('sunset')");
    expect(detail).not.toContain('className="hours"');
    expect(windProfile).toContain('onPointClick');
    expect(windProfile).not.toContain('profile-legend');
    expect(app).toContain('onDay={setDay}');
  });

  it('keeps public webcams off by default and clusters them on real coordinates', () => {
    expect(loadStore().showPublicWebcams).toBe(false);
    expect(flyMap).toContain('clusterNeedsPicker');
    expect(flyMap).not.toContain('webcamClusterOffset');
    expect(webcamMarkerHtml('Dalvík', 3)).toContain('public-webcam-count');
    expect(clusterNeedsPicker([{ lat: 65.95, lon: -18.52 }, { lat: 65.9501, lon: -18.5201 }], 14)).toBe(true);
  });

  it('samples a massif sweep and draws a fading lee-rotor zone', () => {
    const points = massifSamplePoints(64.12, -21.9, 0);
    expect(points).toHaveLength(81);
    expect(new Set(points.map((point) => point.offsetDeg)).size).toBe(9);
    const samples = upwindSamplePoints(64.12, -21.9, 0).map((point) => ({
      ...point,
      elevationM: Math.abs(point.km - 1) < 0.01 ? 280 : 100,
    }));
    const hit = detectLeeRotor({
      takeoffLat: 64.12,
      takeoffLon: -21.9,
      takeoffElevationM: 80,
      windMs: 8,
      fromDeg: 0,
      samples,
    });
    expect(hit).not.toBeNull();
    const zone = rotorLeeZone(hit!);
    expect(zone.layers.length).toBeGreaterThan(1);
    expect(zone.layers.some((layer) => layer.tier === 'mild')).toBe(true);
    expect(flyMap).toContain('rotorLeeZone');
    expect(flyMap).toContain('Fela rótor');
    expect(flyMap).toContain('Fjallabylgjur');
    expect(flyMap).toContain('Vægar bylgjur');
  });

  it('moves on-site PIXWeather from the takeoff body into the header button', () => {
    expect(detail).toContain('pix-header-btn');
    expect(detail).toContain('onOpenPix');
    expect(detail).not.toContain('PIXWeather á staðnum');
    expect(detail).not.toContain('pix-live');
    expect(app).toContain('initialStationId={pixStationId}');
  });

  it('builds Vindur eftir hæð from the boundary-layer table', () => {
    expect(windProfile).toContain('onPointClick');
    expect(windProfile).toContain('compassLabel');
  });

  it('shows the same TO-kaka in PIXWeather station detail as in the list', () => {
    expect(pixDetail).toContain('ToPie');
    expect(pixDetail).toContain('sectors');
    expect(pixView).toContain('sectors={nearestTakeoffSectors(selected, takeoffs)}');
  });

  it('bumps the service worker cache name', () => {
    expect(sw).toContain('vedurgluggi-v26');
  });
});
