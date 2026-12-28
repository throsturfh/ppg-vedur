import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import { destination, inwardWindArrow } from '../lib/arrow';
import {
  ROTOR_PANE,
  ROTOR_PANE_Z,
  STATION_PANE,
  STATION_PANE_Z,
  STREAM_PANE,
  STREAM_PANE_Z,
  TAKEOFF_PANE,
  TAKEOFF_PANE_Z,
} from '../lib/mapPanes';

const WEBCAM_PANE = 'webcamPane';
const WEBCAM_PANE_Z = 645;
import { ARROW_LENGTH_PX, kmForScreenPixels, SECTOR_RADIUS_PX } from '../lib/mapScale';
import { rotorChipLabel, rotorLeeZone, type RotorHit } from '../lib/rotor';
import { isStationStale } from '../lib/stationAge';
import { stationHasCamera, stationMarkerHtml, stationPopup, webcamDotHtml } from '../lib/stationPopup';
import { WindStreamlines } from '../lib/streamlines';
import type { Theme } from '../lib/theme';
import { takeoffPixWeather } from '../lib/onsitePix';
import { takeoffMarkerBox, takeoffPieSvg } from '../lib/toMarker';
import type { MapBounds } from '../lib/viewport';
import { WIND_LEGEND_TICKS, windLegendGradient } from '../lib/windColor';
import { stationPhotos } from '../lib/pixPhotos';
import { stationsForMap } from '../lib/mapStations';
import { mapFrameSize, shouldSkipMapResize } from '../lib/mapSize';
import { clusterByScreenDistance, clusterNeedsPicker, usablePublicWebcams, webcamMarkerHtml, type PublicWebcam } from '../lib/publicWebcams';
import { stationWindForTime, stationWithDisplayWind } from '../lib/mapWind';
import type { WindStation } from '../lib/windField';
import type { PixPhoto, Sector, StationObservation, Status, Takeoff } from '../types';
import { pushOverlay, releaseOverlay } from '../lib/overlayHistory';
import { PhotoCarousel } from './PhotoCarousel';
import { WebcamLightbox } from './WebcamLightbox';

export const ICELAND_VIEW = { lat: 64.9, lon: -18.6, zoom: 6 };

export function stationPopupOptions(): L.PopupOptions {
  const phone = typeof window !== 'undefined' && window.innerWidth < 720;
  const maxWidth = phone && typeof window !== 'undefined'
    ? Math.min(248, Math.max(200, window.innerWidth - 142))
    : 300;
  return {
    autoPan: true,
    keepInView: true,
    autoPanPaddingTopLeft: L.point(phone ? 60 : 16, phone ? 16 : 72),
    autoPanPaddingBottomRight: L.point(16, phone ? 56 : 24),
    maxWidth,
    maxHeight: phone ? 220 : 400,
    closeButton: false,
  };
}

export interface MapSpot extends Takeoff {
  status: Status;
}

function sectorRing(lat: number, lon: number, sector: Sector, km: number): [number, number][] {
  const ring: [number, number][] = [[lat, lon]];
  const span = sector.end - sector.start >= 359.9 ? 360 : sector.end - sector.start;
  const steps = Math.max(8, Math.round(span / 8));
  for (let i = 0; i <= steps; i += 1) {
    const bearing = sector.start + (span * i) / steps;
    ring.push(destination(lat, lon, bearing, km));
  }
  ring.push([lat, lon]);
  return ring;
}

function overlaps(a: DOMRect, b: DOMRect): boolean {
  return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
}

function readBounds(map: L.Map): MapBounds {
  const bounds = map.getBounds();
  return {
    south: bounds.getSouth(),
    west: bounds.getWest(),
    north: bounds.getNorth(),
    east: bounds.getEast(),
  };
}

function addBasemap(map: L.Map): L.TileLayer {
  return L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap, SRTM | &copy; OpenTopoMap (CC-BY-SA)',
    subdomains: 'abc',
    minZoom: 5,
    maxZoom: 17,
    noWrap: true,
  }).addTo(map);
}

function ensurePane(map: L.Map, name: string, zIndex: number): HTMLElement {
  const pane = map.getPane(name) ?? map.createPane(name);
  pane.style.zIndex = String(zIndex);
  return pane;
}

function preparePanes(map: L.Map): void {
  const stream = ensurePane(map, STREAM_PANE, STREAM_PANE_Z);
  stream.style.pointerEvents = 'none';
  ensurePane(map, STATION_PANE, STATION_PANE_Z);
  ensurePane(map, WEBCAM_PANE, WEBCAM_PANE_Z);
  ensurePane(map, TAKEOFF_PANE, TAKEOFF_PANE_Z);
  ensurePane(map, ROTOR_PANE, ROTOR_PANE_Z);
}

function locateMessage(error: GeolocationPositionError | null): string {
  if (!error) return 'Staðsetning er ekki í boði.';
  if (error.code === error.PERMISSION_DENIED) return 'Staðsetning ekki leyfð.';
  if (error.code === error.TIMEOUT) return 'Staðsetning tók of langan tíma.';
  return 'Staðsetning fannst ekki.';
}

function relayoutPopup(popup: L.Popup): void {
  const live = popup as L.Popup & { _updateLayout?: () => void; _adjustPan?: () => void; _updatePosition?: () => void; _map?: L.Map };
  live._updateLayout?.();
  live._adjustPan?.();
  live._updatePosition?.();
  if (live._map) fitPopupInMap(live._map, popup);
}

/** Keep the open popup fully on the map and clear of zoom, locate and the wind legend. */
export function fitPopupInMap(map: L.Map, popup: L.Popup): void {
  const el = popup.getElement();
  if (!el) return;
  const mapBox = map.getContainer().getBoundingClientRect();
  const popBox = el.getBoundingClientRect();
  if (!popBox.width || !popBox.height) return;
  const phone = window.innerWidth < 720;
  const padLeft = phone ? 60 : 16;
  const padRight = 12;
  const padTop = 12;
  const padBottom = phone ? 56 : 28;
  const minLeft = Math.max(mapBox.left + padLeft, 8);
  const maxRight = Math.min(mapBox.right - padRight, window.innerWidth - 8);
  const minTop = Math.max(mapBox.top + padTop, 8);
  const maxBottom = Math.min(mapBox.bottom - padBottom, window.innerHeight - 8);
  let dx = 0;
  let dy = 0;
  if (popBox.width <= maxRight - minLeft) {
    if (popBox.left < minLeft) dx = popBox.left - minLeft;
    else if (popBox.right > maxRight) dx = popBox.right - maxRight;
  } else if (popBox.left < minLeft) {
    dx = popBox.left - minLeft;
  }
  if (popBox.height <= maxBottom - minTop) {
    if (popBox.top < minTop) dy = popBox.top - minTop;
    else if (popBox.bottom > maxBottom) dy = popBox.bottom - maxBottom;
  } else if (popBox.top < minTop) {
    dy = popBox.top - minTop;
  }
  if (dx || dy) map.panBy([dx, dy], { animate: false });
}

export function FlyMap({
  spots,
  stations,
  streamField,
  showTo,
  showStations,
  pixStationsOnly,
  showPublicWebcams,
  publicWebcams,
  showStreams,
  viewingNow,
  forecastField,
  selectedWhen,
  selectedId,
  selectedDir,
  selectedSectors,
  panToken,
  resetToken,
  visible,
  radius,
  picking,
  theme,
  rotor,
  rotorToken,
  stationFavorites,
  stationFocusId,
  stationFocusToken,
  flownIds,
  onSelect,
  onStationSelect,
  layoutToken = 0,
  onPick,
  onBounds,
  onHideRotor,
  onToggleStationFavorite,
  overlayOpen = false,
}: {
  spots: MapSpot[];
  stations: StationObservation[];
  streamField: WindStation[];
  showTo: boolean;
  showStations: boolean;
  pixStationsOnly: boolean;
  showPublicWebcams: boolean;
  publicWebcams: PublicWebcam[];
  showStreams: boolean;
  viewingNow: boolean;
  forecastField: WindStation[];
  selectedWhen: string;
  selectedId: string | null;
  selectedDir: number | null;
  selectedSectors: Sector[];
  panToken: number;
  resetToken: number;
  visible: boolean;
  radius: { lat: number; lon: number; km: number } | null;
  picking: boolean;
  theme: Theme;
  rotor: RotorHit | null;
  rotorToken: number;
  stationFavorites: string[];
  stationFocusId: string | null;
  stationFocusToken: number;
  flownIds: string[];
  onSelect: (id: string) => void;
  onStationSelect?: (id: string) => void;
  layoutToken?: number;
  onPick: (lat: number, lon: number) => void;
  onBounds: (bounds: MapBounds) => void;
  onHideRotor: () => void;
  onToggleStationFavorite: (id: string) => void;
  overlayOpen?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tilesRef = useRef<L.TileLayer | null>(null);
  const toLayer = useRef<L.LayerGroup | null>(null);
  const stLayer = useRef<L.LayerGroup | null>(null);
  const camLayer = useRef<L.LayerGroup | null>(null);
  const zooming = useRef(false);
  const markLayer = useRef<L.LayerGroup | null>(null);
  const userLayer = useRef<L.LayerGroup | null>(null);
  const rotorLayer = useRef<L.LayerGroup | null>(null);
  const streamsRef = useRef<WindStreamlines | null>(null);
  const locateBtn = useRef<HTMLButtonElement | null>(null);
  const userPos = useRef<{ lat: number; lon: number } | null>(null);
  const stationMarkers = useRef(new Map<string, L.Marker | L.CircleMarker>());
  const pendingPopupId = useRef<string | null>(null);
  const [locateNote, setLocateNote] = useState('');
  const [lightbox, setLightbox] = useState<{ src?: string; title: string; streamUrl?: string; pageUrl?: string } | null>(null);
  const [carousel, setCarousel] = useState<{ photos: PixPhoto[]; title: string } | null>(null);
  const [webcamPicker, setWebcamPicker] = useState<PublicWebcam[] | null>(null);

  useEffect(() => {
    if (visible && !overlayOpen) return;
    mapRef.current?.closePopup();
    setLightbox(null);
    setCarousel(null);
  }, [visible, overlayOpen]);
  const [mapContainer, setMapContainer] = useState<HTMLElement | null>(null);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const dataRef = useRef({
    spots, stations, streamField, showTo, showStations, pixStationsOnly, showPublicWebcams, publicWebcams, showStreams, viewingNow, forecastField, selectedWhen, selectedId, selectedDir, selectedSectors, radius, picking, theme, rotor, stationFavorites, flownIds, onSelect, onStationSelect, onPick, onBounds, onHideRotor, onToggleStationFavorite,
  });
  dataRef.current = {
    spots, stations, streamField, showTo, showStations, pixStationsOnly, showPublicWebcams, publicWebcams, showStreams, viewingNow, forecastField, selectedWhen, selectedId, selectedDir, selectedSectors, radius, picking, theme, rotor, stationFavorites, flownIds, onSelect, onStationSelect, onPick, onBounds, onHideRotor, onToggleStationFavorite,
  };

  useEffect(() => {
    const el = host.current;
    if (!el || mapRef.current) return;
    const map = L.map(el, {
      zoomControl: true,
      attributionControl: true,
      zoomSnap: 0.5,
      minZoom: 5,
      maxBounds: L.latLngBounds([62.2, -27.5], [67.9, -11.2]),
      maxBoundsViscosity: 1,
    });
    map.setView([ICELAND_VIEW.lat, ICELAND_VIEW.lon], ICELAND_VIEW.zoom);
    preparePanes(map);
    tilesRef.current = addBasemap(map);
    markLayer.current = L.layerGroup().addTo(map);
    stLayer.current = L.layerGroup().addTo(map);
    camLayer.current = L.layerGroup().addTo(map);
    toLayer.current = L.layerGroup().addTo(map);
    userLayer.current = L.layerGroup().addTo(map);
    rotorLayer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setMapContainer(map.getContainer());
    const streams = new WindStreamlines(map);
    streams.setTheme(dataRef.current.theme);
    streams.setWindField(dataRef.current.streamField);
    streamsRef.current = streams;

    const LocateControl = L.Control.extend({
      options: { position: 'topleft' },
      onAdd() {
        const wrap = L.DomUtil.create('div', 'leaflet-bar leaflet-control leaflet-locate');
        const button = L.DomUtil.create('button', 'leaflet-locate-btn', wrap) as HTMLButtonElement;
        button.type = 'button';
        button.setAttribute('aria-label', 'Mín staðsetning');
        button.title = 'Mín staðsetning';
        button.textContent = '⌖';
        locateBtn.current = button;
        L.DomEvent.disableClickPropagation(wrap);
        L.DomEvent.on(button, 'click', (event) => {
          L.DomEvent.stop(event);
          requestLocate();
        });
        return wrap;
      },
    });
    new LocateControl().addTo(map);

    const openPendingPopup = () => {
      const id = pendingPopupId.current;
      if (!id) return;
      const marker = stationMarkers.current.get(id);
      if (!marker) return;
      pendingPopupId.current = null;
      marker.openPopup();
    };
    const redraw = () => { if (mapRef.current === map) paint(); };
    const report = () => {
      if (mapRef.current !== map) return;
      dataRef.current.onBounds(readBounds(map));
      openPendingPopup();
    };
    const click = (event: L.LeafletMouseEvent) => {
      if (!dataRef.current.picking) return;
      dataRef.current.onPick(event.latlng.lat, event.latlng.lng);
    };
    const lockSize = () => {
      if (mapRef.current !== map) return;
      const frame = el.closest('.map-wrap') ?? el.parentElement ?? el;
      const size = mapFrameSize(frame);
      el.style.width = `${size.width}px`;
      el.style.height = `${size.height}px`;
      map.invalidateSize({ animate: false, pan: false });
    };
    map.on('zoomstart', () => { zooming.current = true; });
    map.on('zoomend', () => {
      zooming.current = false;
      lockSize();
      redraw();
    });
    map.on('moveend', report);
    map.on('zoomend', report);
    map.on('click', click);
    const bindPopup = (popup: L.Popup) => {
      const root = popup.getElement();
      if (!root) return;
      const live = popup as L.Popup & { _vedurLaidOut?: boolean };
      const img = root.querySelector<HTMLImageElement>('.webcam-shot');
      const fallback = root.querySelector<HTMLElement>('.webcam-fallback');
      const open = root.querySelector<HTMLButtonElement>('.webcam-open');
      const afterImage = () => {
        if (!live._vedurLaidOut) {
          live._vedurLaidOut = true;
          popup.update();
          bindPopup(popup);
          return;
        }
        relayoutPopup(popup);
      };
      if (img && img.dataset.bound !== '1') {
        img.dataset.bound = '1';
        img.addEventListener('error', () => {
          img.hidden = true;
          if (fallback) fallback.hidden = false;
          relayoutPopup(popup);
        });
        img.addEventListener('load', afterImage);
        if (img.complete) afterImage();
      }
      if (open && open.dataset.bound !== '1') {
        open.dataset.bound = '1';
        open.addEventListener('click', (clickEvent) => {
          clickEvent.preventDefault();
          const src = open.dataset.webcam;
          const title = open.dataset.title || 'Vefmyndavél';
          const stationId = root.querySelector<HTMLElement>('.popup')?.dataset.stationId;
          const station = dataRef.current.stations.find((item) => item.id === stationId);
          const photos = stationPhotos(station);
          if (photos.length) setCarousel({ photos, title: station?.name ?? title });
          else if (src) setLightbox({ src, title });
        });
      }
      root.querySelectorAll<HTMLButtonElement>('.cam-switch-btn').forEach((button) => {
        if (button.dataset.bound === '1') return;
        button.dataset.bound = '1';
        button.addEventListener('click', (clickEvent) => {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
          const photo = button.dataset.photo;
          const stamp = button.dataset.stamp ?? '';
          const camId = button.dataset.camId ?? '';
          if (!photo) return;
          root.querySelectorAll('.cam-switch-btn').forEach((item) => item.setAttribute('aria-selected', 'false'));
          button.setAttribute('aria-selected', 'true');
          const shot = root.querySelector<HTMLButtonElement>('.webcam-open');
          const image = root.querySelector<HTMLImageElement>('.webcam-shot');
          const stampEl = root.querySelector<HTMLElement>('.webcam-stamp');
          const miss = root.querySelector<HTMLElement>('.webcam-fallback');
          if (shot) {
            shot.dataset.webcam = photo;
            shot.dataset.title = `${shot.dataset.title?.split(' · ')[0] ?? 'PIXWeather'} · Myndavél ${camId}`;
          }
          if (image) {
            image.hidden = false;
            image.dataset.bound = '';
            image.src = photo;
          }
          if (miss) miss.hidden = true;
          if (stampEl) stampEl.textContent = stamp;
          relayoutPopup(popup);
          bindPopup(popup);
          const liveMap = (popup as L.Popup & { _map?: L.Map })._map;
          if (liveMap) fitPopupInMap(liveMap, popup);
        });
      });
      const closer = root.querySelector<HTMLButtonElement>('[data-popup-close]');
      if (closer && closer.dataset.bound !== '1') {
        closer.dataset.bound = '1';
        closer.addEventListener('click', (clickEvent) => {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
          popup.close();
        });
      }
      const star = root.querySelector<HTMLButtonElement>('.popup-star');
      if (star && star.dataset.bound !== '1') {
        star.dataset.bound = '1';
        star.addEventListener('click', (clickEvent) => {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
          const id = star.dataset.favStation;
          if (!id) return;
          const currentlyOn = star.getAttribute('aria-pressed') === 'true';
          dataRef.current.onToggleStationFavorite(id);
          const on = !currentlyOn;
          star.setAttribute('aria-pressed', on ? 'true' : 'false');
          star.setAttribute('aria-label', on ? 'Taka stjörnu af' : 'Stjörnumerkja');
          star.textContent = on ? '★' : '☆';
        });
      }
    };
    let popupToken = 0;
    const onPopup = (event: L.PopupEvent) => {
      (event.popup as L.Popup & { _vedurLaidOut?: boolean })._vedurLaidOut = false;
      bindPopup(event.popup);
      fitPopupInMap(map, event.popup);
      window.setTimeout(() => {
        if (mapRef.current === map) fitPopupInMap(map, event.popup);
      }, 280);
      if (popupToken) releaseOverlay(popupToken);
      popupToken = pushOverlay('map-popup', () => map.closePopup());
    };
    const onPopupClose = () => {
      if (!popupToken) return;
      const token = popupToken;
      popupToken = 0;
      releaseOverlay(token);
    };
    const onPopupKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('.modal')) return;
      map.closePopup();
    };
    map.on('popupopen', onPopup);
    map.on('popupclose', onPopupClose);
    document.addEventListener('keydown', onPopupKey);
    let alive = true;
    const frame = requestAnimationFrame(() => {
      if (!alive || mapRef.current !== map) return;
      map.invalidateSize({ animate: false });
      paint();
      report();
    });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      if (!alive || mapRef.current !== map) return;
      if (shouldSkipMapResize(zooming.current)) return;
      requestAnimationFrame(() => {
        if (!alive || mapRef.current !== map) return;
        if (shouldSkipMapResize(zooming.current)) return;
        lockSize();
        streamsRef.current?.setTabVisible(visibleRef.current);
      });
    });
    observer?.observe(el);
    const wrap = el.closest('.map-wrap');
    if (wrap && wrap !== el) observer?.observe(wrap);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      map.off('zoomend', redraw);
      map.off('moveend', report);
      map.off('zoomend', report);
      map.off('click', click);
      map.off('popupopen', onPopup);
      map.off('popupclose', onPopupClose);
      document.removeEventListener('keydown', onPopupKey);
      if (popupToken) {
        releaseOverlay(popupToken);
        popupToken = 0;
      }
      streams.destroy();
      streamsRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapContainer(null);
      tilesRef.current = null;
      toLayer.current = null;
      stLayer.current = null;
      camLayer.current = null;
      markLayer.current = null;
      userLayer.current = null;
      rotorLayer.current = null;
      locateBtn.current = null;
      stationMarkers.current.clear();
    };
  }, []);

  const spotSig = spots.map((spot) => `${spot.id}:${spot.status}:${spot.sectors.map((sector) => `${sector.start}-${sector.end}`).join(',')}`).join('|')
    + `#${selectedId ?? ''}:${showTo}:${selectedDir ?? ''}:${radius ? `${radius.lat}:${radius.lon}:${radius.km}` : ''}:${picking}:${theme}`
    + `:rotor:${rotor ? `${rotor.ridgeLat}:${rotor.ridgeLon}:${rotor.reachM}:${rotor.windMs}` : ''}`
    + `:flown:${flownIds.join(',')}`;
  const stationSig = `${showStations}:${pixStationsOnly}:${showPublicWebcams}:${viewingNow}:${selectedWhen}:${forecastField.map((item) => `${item.lat}:${item.lon}:${item.windMs}:${item.dirDeg}`).join('|')}:${stations.map((station) => `${station.id}:${station.windMs}:${station.dirDeg}:${station.tempC}:${station.time}:${station.cameras?.map((camera) => camera.photoUrl).join('+') ?? ''}`).join(',')}`;
  const streamSig = streamField.map((station) => `${station.lat}:${station.lon}:${station.windMs}:${station.dirDeg}`).join('|');

  useEffect(() => {
    paint();
  }, [spotSig, stationSig, visible]);

  useEffect(() => {
    streamsRef.current?.setWindField(streamField);
  }, [streamSig, streamField]);

  useEffect(() => {
    streamsRef.current?.setEnabled(showStreams);
  }, [showStreams]);

  useEffect(() => {
    streamsRef.current?.setTabVisible(visible);
  }, [visible]);

  useEffect(() => {
    streamsRef.current?.setTheme(theme);
    paint();
  }, [theme]);

  useEffect(() => {
    if (!visible) return;
    const map = mapRef.current;
    if (!map) return;
    const frame = requestAnimationFrame(() => {
      if (mapRef.current !== map) return;
      const frame = map.getContainer().closest('.map-wrap') ?? map.getContainer().parentElement ?? map.getContainer();
      const size = mapFrameSize(frame);
      map.getContainer().style.width = `${size.width}px`;
      map.getContainer().style.height = `${size.height}px`;
      map.invalidateSize({ animate: false, pan: false });
      streamsRef.current?.setTabVisible(true);
      dataRef.current.onBounds(readBounds(map));
    });
    return () => cancelAnimationFrame(frame);
  }, [visible, layoutToken]);

  useEffect(() => {
    if (panToken === 0) return;
    const map = mapRef.current;
    const spot = dataRef.current.spots.find((item) => item.id === selectedId);
    if (!map || !spot) return;
    map.flyTo([spot.lat, spot.lon], Math.max(map.getZoom(), 8), { duration: 0.45 });
  }, [panToken, selectedId]);

  useEffect(() => {
    if (stationFocusToken === 0 || !stationFocusId) return;
    const map = mapRef.current;
    const station = dataRef.current.stations.find((item) => item.id === stationFocusId);
    if (!map || !station) return;
    pendingPopupId.current = station.id;
    map.flyTo([station.lat, station.lon], Math.max(map.getZoom(), 10), { duration: 0.45 });
  }, [stationFocusToken, stationFocusId]);

  useEffect(() => {
    if (resetToken === 0) return;
    const map = mapRef.current;
    if (!map) return;
    map.setView([ICELAND_VIEW.lat, ICELAND_VIEW.lon], ICELAND_VIEW.zoom);
  }, [resetToken]);

  useEffect(() => {
    if (rotorToken === 0) return;
    const map = mapRef.current;
    const hit = dataRef.current.rotor;
    if (!map || !hit) return;
    const ring = rotorLeeZone(hit).outline;
    map.flyToBounds(L.latLngBounds(ring), { padding: [36, 36], duration: 0.55, maxZoom: 12 });
  }, [rotorToken]);

  function paintUser() {
    const layer = userLayer.current;
    const pos = userPos.current;
    if (!layer) return;
    layer.clearLayers();
    if (!pos) return;
    const icon = L.divIcon({
      className: 'user-location',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker([pos.lat, pos.lon], { icon, keyboard: false, interactive: false, pane: TAKEOFF_PANE }).addTo(layer);
  }

  function requestLocate() {
    const button = locateBtn.current;
    if (!navigator.geolocation) {
      setLocateNote(locateMessage(null));
      return;
    }
    button?.classList.add('busy');
    button?.setAttribute('aria-busy', 'true');
    setLocateNote('Leita að staðsetningu…');
    navigator.geolocation.getCurrentPosition((position) => {
      button?.classList.remove('busy');
      button?.removeAttribute('aria-busy');
      const map = mapRef.current;
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      userPos.current = { lat, lon };
      paintUser();
      setLocateNote('');
      map?.flyTo([lat, lon], 10, { duration: 0.7 });
    }, (error) => {
      button?.classList.remove('busy');
      button?.removeAttribute('aria-busy');
      setLocateNote(locateMessage(error));
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }

  function paint() {
    const map = mapRef.current;
    const takeoffs = toLayer.current;
    const stationLayer = stLayer.current;
    const cameraLayer = camLayer.current;
    const marks = markLayer.current;
    const rotorMarks = rotorLayer.current;
    if (!map || !takeoffs || !stationLayer || !cameraLayer || !marks || !rotorMarks) return;
    const data = dataRef.current;
    const night = data.theme === 'nott';
    const ink = night ? '#E7E4DB' : '#1E2522';
    const accent = night ? '#E7E4DB' : '#1E2522';
    takeoffs.clearLayers();
    stationLayer.clearLayers();
    cameraLayer.clearLayers();
    marks.clearLayers();
    rotorMarks.clearLayers();
    stationMarkers.current.clear();

    if (data.radius) {
      L.circle([data.radius.lat, data.radius.lon], {
        radius: data.radius.km * 1000,
        color: accent,
        weight: 2,
        dashArray: '7 7',
        fillColor: accent,
        fillOpacity: 0.08,
      }).addTo(marks);
      const center = L.circleMarker([data.radius.lat, data.radius.lon], {
        radius: 7,
        color: accent,
        weight: 2,
        fillColor: night ? '#1E293B' : '#FFFFFF',
        fillOpacity: 1,
      });
      center.addTo(marks);
      const handle = L.marker([data.radius.lat, data.radius.lon], {
        draggable: true,
        autoPan: true,
        icon: L.divIcon({ className: 'radius-handle', iconSize: [18, 18], iconAnchor: [9, 9] }),
        keyboard: false,
      });
      handle.on('dragend', () => {
        const point = handle.getLatLng();
        dataRef.current.onPick(point.lat, point.lng);
      });
      handle.addTo(marks);
    }

    const selected = data.spots.find((spot) => spot.id === data.selectedId) ?? null;
    if (selected && data.showTo) {
      const sectorKm = kmForScreenPixels(map, selected.lat, selected.lon, SECTOR_RADIUS_PX);
      const arrowKm = kmForScreenPixels(map, selected.lat, selected.lon, ARROW_LENGTH_PX);
      for (const sector of data.selectedSectors) {
        L.polygon(sectorRing(selected.lat, selected.lon, sector, sectorKm), {
          color: accent,
          weight: 1.25,
          fillColor: accent,
          fillOpacity: night ? 0.2 : 0.16,
          pane: TAKEOFF_PANE,
        }).addTo(marks);
      }
      if (data.selectedDir != null) {
        const arrow = inwardWindArrow(selected.lat, selected.lon, data.selectedDir, arrowKm);
        L.polyline([arrow.start, arrow.tip], { color: ink, weight: 2.5, lineCap: 'round', pane: TAKEOFF_PANE }).addTo(marks);
        L.polygon([arrow.tip, arrow.left, arrow.right], {
          color: ink,
          weight: 1,
          fillColor: ink,
          fillOpacity: 0.95,
          pane: TAKEOFF_PANE,
        }).addTo(marks);
      }
    }

    if (data.showTo) {
      const zoom = map.getZoom();
      const ordered = data.spots.slice().sort((a, b) => Number(a.id === data.selectedId) - Number(b.id === data.selectedId));
      const placed: DOMRect[] = [];
      for (const spot of ordered) {
        const isSelected = spot.id === data.selectedId;
        const pixweather = takeoffPixWeather(spot, data.stations) != null;
        const box = takeoffMarkerBox(isSelected, pixweather);
        const marker = L.marker([spot.lat, spot.lon], {
          icon: L.divIcon({
            className: 'to-icon',
            html: takeoffPieSvg({
              sectors: spot.sectors,
              status: spot.status,
              selected: isSelected,
              night,
              pixweather,
            }),
            iconSize: [box.width, box.height],
            iconAnchor: [box.anchorX, box.anchorY],
          }),
          keyboard: false,
          pane: TAKEOFF_PANE,
          zIndexOffset: isSelected ? 400 : 0,
        });
        marker.on('click', (event) => {
          L.DomEvent.stopPropagation(event);
          dataRef.current.onSelect(spot.id);
        });
        const flown = data.flownIds.includes(spot.id);
        const tipName = flown ? `✓ ${spot.name}` : spot.name;
        const showLabel = isSelected || zoom >= 10 || (zoom >= 8.5 && data.spots.length < 18);
        if (showLabel) {
          marker.bindTooltip(tipName, {
            permanent: true,
            direction: 'right',
            offset: [10, 0],
            opacity: 1,
            className: 'to-label',
            pane: 'tooltipPane',
          });
        } else {
          marker.bindTooltip(tipName, { direction: 'top', opacity: 1, sticky: true, pane: 'tooltipPane' });
        }
        marker.addTo(takeoffs);
        if (showLabel && !isSelected) {
          const tip = marker.getTooltip()?.getElement();
          if (tip) {
            const box = tip.getBoundingClientRect();
            if (placed.some((other) => overlaps(box, other))) marker.unbindTooltip();
            else placed.push(box);
          }
        }
      }
    }
    if (data.rotor) {
      const zone = rotorLeeZone(data.rotor);
      for (const layer of [...zone.layers].reverse()) {
        for (const band of layer.bands) {
          L.polygon(band.ring, {
            pane: ROTOR_PANE,
            stroke: false,
            fillColor: night ? layer.nightColor : layer.color,
            fillOpacity: night ? Math.min(0.42, band.opacity) : band.opacity,
            interactive: false,
          }).addTo(rotorMarks);
        }
      }
      L.polygon(zone.outline, {
        pane: ROTOR_PANE,
        color: night ? '#FDE68A' : '#A16207',
        weight: 1.3,
        opacity: 0.55,
        fill: false,
        dashArray: '5 7',
        lineJoin: 'round',
      }).addTo(rotorMarks);
    }

    if (!data.showStations) return;
    const zoom = map.getZoom();
    const now = Date.now();
    for (const station of stationsForMap(data.stations, data.showStations, data.pixStationsOnly)) {
      const pix = station.kind === 'pixweather' || station.id.startsWith('pix-');
      const view = stationWindForTime(station, data.viewingNow, data.forecastField);
      const display = stationWithDisplayWind(station, data.viewingNow, data.forecastField);
      if (!pix && display.windMs == null && data.viewingNow) continue;
      const stale = data.viewingNow && isStationStale(station.time, now);
      const webcam = stationHasCamera(station);
      const favorite = data.stationFavorites.includes(station.id);
      const popup = stationPopup(station, now, favorite, {
        viewingNow: data.viewingNow,
        forecastWindMs: view.kind === 'forecast' ? view.windMs : null,
        forecastDirDeg: view.kind === 'forecast' ? view.dirDeg : null,
        selectedWhen: data.selectedWhen,
      });
      if (zoom < 8 && !webcam) {
        const dot = L.circleMarker([station.lat, station.lon], {
          pane: STATION_PANE,
          radius: 3.5,
          color: stale ? (night ? '#8E98A3' : '#6E756F') : ink,
          weight: 1,
          fillColor: stale ? (night ? '#2A323C' : '#DAD7CD') : (night ? '#161C23' : '#FBFAF7'),
          fillOpacity: stale ? 0.55 : 1,
          opacity: stale ? 0.7 : 1,
        });
        dot.bindPopup(popup, stationPopupOptions());
        dot.on('click', () => dataRef.current.onStationSelect?.(station.id));
        dot.addTo(stationLayer);
        stationMarkers.current.set(station.id, dot);
      } else if (zoom < 8 && webcam) {
        const icon = L.divIcon({
          className: 'wx-icon',
          html: webcamDotHtml(Boolean(stale)),
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        const marker = L.marker([station.lat, station.lon], { icon, keyboard: false, pane: STATION_PANE, zIndexOffset: 200 });
        marker.bindPopup(popup, stationPopupOptions());
        marker.on('click', () => dataRef.current.onStationSelect?.(station.id));
        marker.addTo(stationLayer);
        stationMarkers.current.set(station.id, marker);
      } else {
        const icon = L.divIcon({
          className: 'wx-icon',
          html: stationMarkerHtml(display, Boolean(stale), webcam, view.kind === 'forecast'),
          iconSize: webcam ? [58, 18] : [46, 18],
          iconAnchor: [8, 9],
        });
        const marker = L.marker([station.lat, station.lon], { icon, keyboard: false, pane: STATION_PANE, zIndexOffset: webcam ? 200 : 0 });
        marker.bindPopup(popup, stationPopupOptions());
        marker.on('click', () => dataRef.current.onStationSelect?.(station.id));
        marker.addTo(stationLayer);
        stationMarkers.current.set(station.id, marker);
      }
    }

    if (data.showPublicWebcams) {
      const cameras = usablePublicWebcams(data.publicWebcams);
      const screenItems = cameras.map((camera) => {
        const point = map.latLngToLayerPoint([camera.lat, camera.lon]);
        return { id: camera.id, x: point.x, y: point.y, camera };
      });
      const clusters = clusterByScreenDistance(screenItems, 28);
      const zoom = map.getZoom();
      for (const group of clusters) {
        const members = group.map((item) => item.camera);
        const lat = members.reduce((sum, camera) => sum + camera.lat, 0) / members.length;
        const lon = members.reduce((sum, camera) => sum + camera.lon, 0) / members.length;
        const clustered = members.length > 1;
        const icon = L.divIcon({
          className: 'public-webcam-icon',
          html: webcamMarkerHtml(clustered ? `${members.length} vélar` : members[0]!.name, members.length),
          iconSize: clustered ? [18, 18] : [16, 16],
          iconAnchor: clustered ? [9, 9] : [8, 8],
        });
        const marker = L.marker(clustered ? [lat, lon] : [members[0]!.lat, members[0]!.lon], {
          icon,
          keyboard: false,
          pane: WEBCAM_PANE,
          zIndexOffset: 200,
        });
        marker.on('click', () => {
          if (!clustered) {
            const camera = members[0]!;
            setLightbox({
              src: camera.imageUrl,
              streamUrl: camera.streamUrl,
              pageUrl: camera.pageUrl,
              title: `${camera.name} · ${camera.source}`,
            });
            return;
          }
          if (clusterNeedsPicker(members, zoom)) {
            setWebcamPicker(members);
            return;
          }
          map.flyToBounds(L.latLngBounds(members.map((camera) => [camera.lat, camera.lon])), {
            padding: [48, 48],
            maxZoom: 14,
            duration: 0.45,
          });
        });
        marker.addTo(cameraLayer);
      }
    }
  }

  return (
    <div className={`map-stage${visible ? '' : ' parked'}`}>
      <div ref={host} className={`map-host${picking ? ' picking' : ''}`} />
      {visible && showStreams && mapContainer && createPortal(
        <div className="wind-legend" aria-hidden="true">
          <span className="wind-legend-bar" style={{ background: windLegendGradient() }} />
          <span className="wind-legend-ticks num">
            {WIND_LEGEND_TICKS.map((tick) => <span key={tick}>{tick === 24 ? '24+' : tick}</span>)}
            <span>m/s</span>
          </span>
        </div>,
        mapContainer,
      )}
      {visible && locateNote && <p className="locate-note" role="status">{locateNote}</p>}
      {visible && rotor && (
        <div className="rotor-chip" role="status">
          <span>{rotorChipLabel(rotor)}</span>
          <span className="rotor-legend" aria-hidden="true">
            <i className="rotor-swatch rotor" /> Rótor
            <i className="rotor-swatch waves" /> Fjallabylgjur
            <i className="rotor-swatch mild" /> Vægar bylgjur
          </span>
          <button type="button" onClick={onHideRotor}>Fela rótor</button>
        </div>
      )}
      {lightbox && <WebcamLightbox src={lightbox.src} streamUrl={lightbox.streamUrl} pageUrl={lightbox.pageUrl} title={lightbox.title} onClose={() => setLightbox(null)} />}
      {carousel && <PhotoCarousel photos={carousel.photos} title={carousel.title} onClose={() => setCarousel(null)} />}
      {webcamPicker && (
        <div className="webcam-picker" role="dialog" aria-label="Veldu vefmyndavél">
          <p>Veldu vefmyndavél</p>
          <ul>
            {webcamPicker.map((camera) => (
              <li key={camera.id}>
                <button
                  type="button"
                  onClick={() => {
                    setWebcamPicker(null);
                    setLightbox({
                      src: camera.imageUrl,
                      streamUrl: camera.streamUrl,
                      pageUrl: camera.pageUrl,
                      title: `${camera.name} · ${camera.source}`,
                    });
                  }}
                >
                  {camera.name}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="texty" onClick={() => setWebcamPicker(null)}>Loka</button>
        </div>
      )}
    </div>
  );
}
