import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import detail from '../components/Detail.tsx?raw';
import flightSettings from '../components/FlightWindowSettings.tsx?raw';
import pix from '../components/PixWeatherView.tsx?raw';
import pixReadings from '../components/PixReadings.tsx?raw';
import settings from '../components/SettingsDialog.tsx?raw';
import spotList from '../components/SpotList.tsx?raw';
import userModal from '../components/UserModal.tsx?raw';
import windProfile from '../components/WindProfile.tsx?raw';
import sw from '../../public/sw.js?raw';
import { resolveFriendRequest } from './friendships';
import { nearbyStrongWind } from './nearbyWind';
import { clusterByScreenDistance, spreadPublicWebcams, usablePublicWebcams, webcamClusterOffset } from './publicWebcams';
import { sortSpotRows } from './spotSort';
import { needleTone, wideningNeedlePath } from './toPie';

describe('v17 Veðurgluggi', () => {
  it('adds Bara uppáhalds under Lög and keeps starring without login', () => {
    expect(app).toContain("layerLabel(favoritesOnlyMap, 'Bara uppáhalds')");
    expect(app).toContain('toggleFavorite');
    expect(app).not.toContain('Skráðu þig inn til að stjörnumerkja');
  });

  it('uses the chosen chart styles and TO needle', () => {
    expect(detail).toContain('ToPie');
    expect(detail).toContain('PeriodSelect');
    expect(detail).toContain('Vindur');
    expect(app).toContain('filterPeriodTimes');
    expect(detail).not.toContain('TO-átt');
    expect(windProfile).toContain('LineChart');
    expect(windProfile).toContain('Vindur eftir hæð');
    expect(wideningNeedlePath(50, 50, 40, 270)).toContain('M 50 50');
    expect(needleTone(270, [{ start: 225, end: 315 }])).toBe('in');
    expect(needleTone(90, [{ start: 225, end: 315 }])).toBe('out');
  });

  it('lets users set green, yellow and nearby-wind limits', () => {
    expect(flightSettings).toContain('Grænn vindur að');
    expect(flightSettings).toContain('Gulur vindur að');
    expect(flightSettings).toContain('Nálægur vindur');
    expect(flightSettings).toContain('Hámark nálægs vinds');
    expect(app).toContain('nearbyWindRadiusKm');
    expect(app).toContain('nearbyWindLimitMs: 14');
  });

  it('sorts the takeoff list and shows PIX pies and history charts', () => {
    expect(spotList).toContain('Uppáhalds efst');
    expect(spotList).toContain('Grænt, gult, rautt');
    expect(pix).toContain('HolfuyStationRow');
    expect(pixReadings).toContain('LineChart');
    expect(pixReadings).toContain('PeriodSelect');
  });

  it('requires sign-in for new takeoffs and admin approval for shared ones', () => {
    expect(settings).toContain('Aðeins ég');
    expect(settings).toContain('Deila með öllum');
    expect(settings).toContain('Samþykkja');
    expect(app).toContain('insertPrivateTakeoff');
  });

  it('joins a challenge once and from the toast', () => {
    expect(userModal).toContain('Þú ert skráður');
    expect(app).toContain('Taka þátt');
    expect(app).toContain('toastNote?.challengeId');
  });

  it('keeps public webcams off icewebcams and Vegagerðin feeds', () => {
    const rows = usablePublicWebcams();
    expect(rows.length).toBeGreaterThan(5);
    expect(rows.every((row) => !/icewebcams|vegagerdin/i.test(`${row.imageUrl ?? ''}${row.streamUrl ?? ''}`))).toBe(true);
    expect(app).toContain("layerLabel(showPublicWebcams, 'Vefmyndavélar')");
    const dalvik = spreadPublicWebcams(rows.filter((row) => row.name.startsWith('Dalvík')));
    expect(new Set(dalvik.map((row) => `${row.plotLat.toFixed(4)}:${row.plotLon.toFixed(4)}`)).size).toBe(dalvik.length);
    expect(webcamClusterOffset(0, 3).dy).toBeLessThan(-20);
    expect(clusterByScreenDistance([
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 10, y: 0 },
      { id: 'c', x: 200, y: 0 },
    ], 36).map((group) => group.map((item) => item.id))).toEqual([['a', 'b'], ['c']]);
  });

  it('accepts a reverse pending friend request instead of inserting a duplicate', () => {
    const action = resolveFriendRequest([
      { id: '1', requester_id: 'siggi', addressee_id: 'throstur', status: 'pending' },
    ], 'throstur', 'siggi');
    expect(action.kind).toBe('accept');
  });

  it('honors a custom nearby-wind radius', () => {
    const hit = nearbyStrongWind(64.15, -21.85, [{
      id: '1', name: 'Nálæg', lat: 64.16, lon: -21.85, windMs: 12, gustMs: 14, dirDeg: 90, tempC: 1, time: new Date().toISOString(), source: 'vedur',
    }], Date.now(), { radiusKm: 20, limitMs: 11 });
    expect(hit?.name).toBe('Nálæg');
  });

  it('sorts strictly by status when asked', () => {
    const rows = [
      { spot: { id: 'a', name: 'A' }, status: 'nogo' as const },
      { spot: { id: 'b', name: 'B' }, status: 'flyable' as const },
    ];
    expect(sortSpotRows(rows, ['a'], 'status').map((row) => row.spot.id)).toEqual(['b', 'a']);
  });

  it('bumps the service worker cache name', () => {
    expect(sw).toContain('vedurgluggi-v23');
  });
});

