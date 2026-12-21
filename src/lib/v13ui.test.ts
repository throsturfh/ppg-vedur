import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import detail from '../components/Detail.tsx?raw';
import settings from '../components/SettingsDialog.tsx?raw';
import userModal from '../components/UserModal.tsx?raw';
import flyMap from '../components/FlyMap.tsx?raw';
import toDetail from '../components/ToDetailModal.tsx?raw';
import sw from '../../public/sw.js?raw';

describe('v13 UI strings and wiring', () => {
  it('uses natural Icelandic for the signed-out takeoff form', () => {
    expect(settings).toContain('Skráðu þig inn til að bæta við og vista nýjan stað.');
    expect(settings).not.toContain('innskráð/ur');
  });

  it('places the PIXWeather logo in the takeoff header when a station is on site', () => {
    expect(detail).toContain('pix-header-btn');
    expect(detail).toContain('PIXWEATHER_ICON_SRC');
    expect(detail).not.toContain('PIXWeather á staðnum');
  });

  it('keeps the takeoff detail sheet and opens PIXWeather from the header', () => {
    expect(detail).toContain('onOpenPix');
    expect(toDetail).toContain('to-detail-sheet');
  });

  it('drives Vindstraumar from forecast wind away from now and keeps the vedur.is pane', () => {
    expect(app).toContain('fetchWindForecastGrid');
    expect(app).toContain('forecastWindStations');
    expect(app).toContain('streamField={streamField}');
    expect(flyMap).toContain('setWindField');
    expect(app).toContain('VedurPane');
    expect(app).not.toContain('windy.com');
  });

  it('adds a PIXWeather-only station filter among the map layers', () => {
    expect(app).toContain("layerLabel(pixStationsOnly, 'Bara PIXWeather')");
    expect(app).toContain('pixStationsOnly={pixStationsOnly}');
    expect(flyMap).toContain('stationsForMap');
  });

  it('keeps account and settings chrome fixed while content grows downward', () => {
    expect(userModal).toContain('user-sheet-body');
    expect(settings).toContain('settings-modal');
    expect(settings).toContain('settings-body');
  });

  it('bumps the service worker cache name', () => {
    expect(sw).toContain('vedurgluggi-v25');
  });
});
