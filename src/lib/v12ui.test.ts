import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import area from '../components/AreaFilter.tsx?raw';
import flug from '../components/FluggluggarModal.tsx?raw';
import flightSettings from '../components/FlightWindowSettings.tsx?raw';
import settings from '../components/SettingsDialog.tsx?raw';
import pix from '../components/PixWeatherView.tsx?raw';
import menu from '../components/UserMenu.tsx?raw';
import sw from '../../public/sw.js?raw';
import { sectorsFromWedge, spotsToMigrate } from './sharedTakeoffs';
import { PRESETS } from './rating';

describe('v12 UI strings and wiring', () => {
  it('keeps the Fluggluggar area menu inside the modal', () => {
    expect(area).toContain('area-pop');
    expect(flug).toContain('flug-sheet');
    expect(flug).toContain('areaControl');
  });

  it('moves flight limits into the Fluggluggar settings and drops app install from Stillingar', () => {
    expect(flightSettings).toContain('Fluggluggastillingar');
    expect(flug).toContain('FlightWindowSettings');
    expect(flug).toContain('Sýnir hvenær veður hentar til flugs næstu 7 daga');
    expect(settings).toContain('Bæta við flugstað');
    expect(settings).toContain('Velja á korti');
    expect(settings).not.toContain('Hámarksvindur');
    expect(settings).not.toContain('Setja upp sem app');
    expect(settings).not.toContain('InstallSection');
    expect(app).toContain('FLUGGLUGGAR_HELP');
  });

  it('adds favorites switching, a user menu, and the PIXWeather badge', () => {
    expect(pix).toContain('Sjá allar');
    expect(pix).toContain('★ Bara uppáhalds');
    expect(menu).toContain('Flugbók');
    expect(menu).toContain('Skilaboð');
    expect(menu).toContain('Skrá út');
    expect(app).toContain('UserMenu');
  });

  it('uses cautious flight-window defaults and a shared takeoff wedge', () => {
    expect(PRESETS.kennsla.windMax).toBe(5);
    expect(PRESETS.flugmadur.gustMax).toBe(11.5);
    expect(sectorsFromWedge(270, 90)).toEqual([{ start: 225, end: 315 }]);
    expect(spotsToMigrate([{ id: 'custom-1', name: 'A', lat: 64, lon: -21, dir: 'V', note: '' }], [])).toHaveLength(1);
    expect(sw).toContain('vedurgluggi-v24');
  });
});
