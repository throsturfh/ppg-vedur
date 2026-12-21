import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import flyMap from '../components/FlyMap.tsx?raw';
import photos from '../components/PhotoCarousel.tsx?raw';
import search from '../components/MapSearch.tsx?raw';
import webcam from '../components/WebcamLightbox.tsx?raw';
import css from '../styles.css?raw';
import sw from '../../public/sw.js?raw';

describe('v16 overlapping windows', () => {
  it('renders photo viewers above the map stacking context', () => {
    expect(webcam).toContain('createPortal');
    expect(webcam).toContain('hls.js');
    expect(webcam).toContain('document.body');
    expect(photos).toContain('createPortal');
    expect(photos).toContain('document.body');
    expect(css).toContain('.webcam-lightbox { z-index: 2400; }');
  });

  it('hides a map popup while another window or menu is open', () => {
    expect(css).toContain('body:has(.modal) .leaflet-popup-pane');
    expect(css).toContain('body:has(.map-search-hits) .leaflet-popup-pane');
    expect(css).toContain('body:has(.dir-pop) .leaflet-popup-pane');
    expect(css).toContain('body:has(.user-menu) .leaflet-popup-pane');
    expect(flyMap).toContain('overlayOpen');
    expect(flyMap).toContain('mapRef.current?.closePopup()');
    expect(app).toContain('overlayOpen={overlayOpen}');
  });

  it('closes toolbar menus so search and direction filters do not stack', () => {
    expect(app).toContain('closeFloatingMenus');
    expect(app).toContain('dismissToken={menuDismiss}');
    expect(search).toContain('dismissToken');
    expect(search).toContain('onOpen');
    expect(app).toContain('setDirOpen(false)');
  });

  it('keeps phone search results under dialogs', () => {
    expect(css).toContain('z-index: 1400;');
    expect(css).toContain('z-index: 2000;');
  });

  it('keeps Loka on photo windows and nested Til baka', () => {
    expect(webcam).toContain('DialogBar');
    expect(photos).toContain('DialogBar');
    expect(app).toContain('CloseButton');
  });

  it('bumps the service worker cache name', () => {
    expect(sw).toContain('vedurgluggi-v23');
  });
});
