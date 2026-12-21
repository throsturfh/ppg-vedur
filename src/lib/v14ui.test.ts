import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import detail from '../components/Detail.tsx?raw';
import settings from '../components/SettingsDialog.tsx?raw';
import userModal from '../components/UserModal.tsx?raw';
import flyMap from '../components/FlyMap.tsx?raw';
import flug from '../components/FluggluggarModal.tsx?raw';
import photos from '../components/PhotoCarousel.tsx?raw';
import pixDetail from '../components/PixStationDetail.tsx?raw';
import vedur from '../components/VedurPane.tsx?raw';
import sw from '../../public/sw.js?raw';
import { formatDaylightWindow } from './format';
import { publicChallengeText, STARTER_CHALLENGES } from './challenges';
import { photoHonestyLabel } from './pixPhotos';
import { stationPopup } from './stationPopup';

describe('v14 UI strings and wiring', () => {
  it('keeps future map wind on the forecast field and offers a retry', () => {
    expect(app).toContain('return forecastField;');
    expect(app).not.toContain('forecast.length ? forecast : stationsForWind(stations)');
    expect(app).toContain('Reyna aftur');
    expect(app).toContain('sýna ekki núverandi mælingar sem spá');
    expect(flyMap).toContain('stationWindForTime');
  });

  it('hides unused Vindspá controls and keeps the vedur.is pane', () => {
    expect(app).toContain("{tab === 'map' && (");
    expect(app).toContain('VedurPane');
    expect(vedur).toContain('vedur-pane');
    expect(vedur).toContain("theme === 'nott'");
  });

  it('uses one signed-out takeoff sentence and a disabled save button', () => {
    expect(settings).toContain('Skráðu þig inn til að bæta við og vista nýjan stað.');
    expect(settings).not.toContain('Innskráning þarf til að bæta við.');
    expect(settings).toContain('disabled={!signedIn}');
  });

  it('clears account notes on tab change and uses an Icelandic file picker', () => {
    expect(userModal).toContain("setTab('flugbok'); setNote('')");
    expect(userModal).toContain('Velja skrá');
    expect(userModal).toContain('Engin skrá valin');
    expect(userModal).not.toContain('Choose File');
  });

  it('renames Fluggluggar settings and clips daylight windows', () => {
    expect(flug).toContain('Flugmörk');
    expect(flug).toContain('formatDaylightWindow');
    expect(formatDaylightWindow(11, 15, 11 * 60 + 22, 15 * 60 + 42)).toBe('kl. 11:22–15:42');
  });

  it('shows photo age and drops dark carousel bars', () => {
    expect(photos).toContain('photoHonestyLabel');
    const label = photoHonestyLabel('2026-12-19T16:36:00Z', Date.parse('2026-12-19T20:36:00Z'));
    expect(label).toContain('fyrir 4 klst.');
    expect(label).toContain('úrelt mynd');
  });

  it('keeps PIXWeather attribution without repeating the station name in takeoff detail', () => {
    expect(detail).toContain('pix-header-btn');
    expect(detail).not.toContain('PIXWeather á staðnum');
    expect(pixDetail).toContain('hideName');
    expect(pixDetail).toContain('PIXWeather');
    expect(pixDetail).not.toContain('Gögn og myndir: PIXWeather');
  });

  it('hides internal takeoff ids in challenge text', () => {
    expect(STARTER_CHALLENGES[0]?.description).not.toContain('hopp-');
    expect(publicChallengeText('Gildir bæði Hafrafell 1 (hopp-7) og Hafrafell 3 (hopp-6).')).toBe(
      'Gildir bæði Hafrafell 1 og Hafrafell 3.',
    );
    expect(publicChallengeText('Gildir bæði hopp-7 og hopp-6.')).toBe('Gildir bæði Hafrafell 1 og Hafrafell 3.');
  });

  it('labels future station popups as forecast plus measurements', () => {
    const html = stationPopup({
      id: 'vedur-1',
      name: 'Reykjavík',
      lat: 64.13,
      lon: -21.9,
      windMs: 8,
      gustMs: 10,
      dirDeg: 40,
      tempC: 1,
      time: '2026-12-19T05:50:00',
      source: 'Veðurstofa Íslands',
    }, Date.parse('2026-12-19T06:00:00Z'), false, {
      viewingNow: false,
      forecastWindMs: 4.2,
      forecastDirDeg: 270,
      selectedWhen: 'Fös 07:00',
    });
    expect(html).toContain('Spá Fös 07:00: 4,2 m/s');
    expect(html).toContain('Mæling, ekki spá');
    expect(html).toContain('8,0 m/s');
  });

  it('filters the map and takeoff list to PIXWeather sites', () => {
    expect(app).toContain("layerLabel(pixStationsOnly, 'Bara PIXWeather')");
    expect(app).toContain('takeoffHasPixWeather(row.spot, stations)');
    expect(flyMap).toContain('pixStationsOnly');
  });

  it('bumps the service worker cache name', () => {
    expect(sw).toContain('vedurgluggi-v25');
  });
});
