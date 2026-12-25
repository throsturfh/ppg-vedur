import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import area from '../components/AreaFilter.tsx?raw';
import dialogBar from '../components/DialogBar.tsx?raw';
import dir from '../components/WindDirFilter.tsx?raw';
import fav from '../components/FavoritesPanel.tsx?raw';
import flug from '../components/FluggluggarModal.tsx?raw';
import flyMap from '../components/FlyMap.tsx?raw';
import photos from '../components/PhotoCarousel.tsx?raw';
import pix from '../components/PixWeatherView.tsx?raw';
import search from '../components/MapSearch.tsx?raw';
import settings from '../components/SettingsDialog.tsx?raw';
import toDetail from '../components/ToDetailModal.tsx?raw';
import userMenu from '../components/UserMenu.tsx?raw';
import userModal from '../components/UserModal.tsx?raw';
import webcam from '../components/WebcamLightbox.tsx?raw';
import sw from '../../public/sw.js?raw';
import { stationPopup } from './stationPopup';

describe('v15 close and back controls', () => {
  it('marks every close control with × and Loka', () => {
    expect(dialogBar).toContain('×');
    expect(dialogBar).toContain("t('close')");
    expect(dialogBar).toContain('×');
    expect(dialogBar).toContain("t('back')");
    expect(toDetail).toContain('DialogBar');
    expect(flug).toContain('DialogBar');
    expect(pix).toContain('DialogBar');
    expect(settings).toContain('DialogBar');
    expect(userModal).toContain('DialogBar');
    expect(userMenu).toContain('DialogBar');
    expect(fav).toContain('DialogBar');
    expect(webcam).toContain('DialogBar');
    expect(photos).toContain('DialogBar');
    expect(dir).toContain('DialogBar');
    expect(area).toContain('DialogBar');
    expect(search).toContain('DialogBar');
    expect(app).toContain('CloseButton');
  });

  it('shows Til baka on nested views', () => {
    expect(pix).toContain('onBack={selected ? () => setSelectedId(null) : undefined}');
    expect(flug).toContain("settingsOpen ? () => setSettingsOpen(false) : undefined");
    expect(settings).toContain("section === 'stadur' ? () => setSection('utlit') : undefined");
    expect(userModal).toContain('onBack={nestedBack}');
  });

  it('puts a Loka button on station and PIXWeather map popups', () => {
    const html = stationPopup({
      id: 'vedur-1',
      name: 'Reykjavík',
      lat: 64.13,
      lon: -21.9,
      windMs: 4.2,
      gustMs: 6.1,
      dirDeg: 220,
      tempC: 2.4,
      time: '2026-12-19T05:20:00',
      source: 'Veðurstofa Íslands',
    });
    expect(html).toContain('data-popup-close');
    expect(html).toContain('Loka');
    expect(flyMap).toContain('data-popup-close');
    expect(flyMap).toContain('closeButton: false');
    expect(flyMap).toContain('fitPopupInMap');
    expect(flyMap).toContain('autoPanPaddingTopLeft: L.point(phone ? 60 : 16');
  });

  it('closes overlays with the browser back button', () => {
    expect(toDetail).toContain("useOverlayDismiss(open, onClose, 'to-detail')");
    expect(flyMap).toContain("pushOverlay('map-popup'");
    expect(app).toContain("useOverlayDismiss(picking || pickingTakeoff, cancelPicking, 'map-pick')");
  });

  it('bumps the service worker cache name', () => {
    expect(sw).toContain('vedurgluggi-v26');
  });
});
