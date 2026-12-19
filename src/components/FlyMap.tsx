import { useEffect, useRef, useState } from 'react';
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
import { rotorChipLabel, rotorCorridorRing, type RotorHit } from '../lib/rotor';
import { isStationStale } from '../lib/stationAge';
import { stationMarkerHtml, stationPopup, webcamDotHtml } from '../lib/stationPopup';
import { WindStreamlines } from '../lib/streamlines';
import type { Theme } from '../lib/theme';
import { takeoffMarkerSize, takeoffPieSvg } from '../lib/toMarker';
import type { MapBounds } from '../lib/viewport';
import { webcamForStation } from '../lib/webcams';
import { WIND_LEGEND_TICKS, windLegendGradient } from '../lib/windColor';
import type { Sector, StationObservation, Status, Takeoff } from '../types';
import { WebcamLightbox } from './WebcamLightbox';

export const ICELAND_VIEW = { lat: 64.9, lon: -18.6, zoom: 6 };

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
    maxZoom: 17,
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
  ensurePane(map, TAKEOFF_PANE, TAKEOFF_PANE_Z);
  ensurePane(map, ROTOR_PANE, ROTOR_PANE_Z);
}

function locateMessage(error: GeolocationPositionError | null): string {
  if (!error) return 'Staðsetning er ekki í boði.';
  if (error.code === error.PERMISSION_DENIED) return 'Staðsetning ekki leyfð.';
  if (error.code === error.TIMEOUT) return 'Staðsetning tók of langan tíma.';
  return 'Staðsetning fannst ekki.';
}

export function FlyMap({
  spots,
  stations,
  showTo,
  showStations,
  showStreams,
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
  onSelect,
  onPick,
  onBounds,
  onHideRotor,
}: {
  spots: MapSpot[];
  stations: StationObservation[];
  showTo: boolean;
  showStations: boolean;
  showStreams: boolean;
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
  onSelect: (id: string) => void;
  onPick: (lat: number, lon: number) => void;
  onBounds: (bounds: MapBounds) => void;
  onHideRotor: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tilesRef = useRef<L.TileLayer | null>(null);
  const toLayer = useRef<L.LayerGroup | null>(null);
  const stLayer = useRef<L.LayerGroup | null>(null);
  const markLayer = useRef<L.LayerGroup | null>(null);
  const userLayer = useRef<L.LayerGroup | null>(null);
  const rotorLayer = useRef<L.LayerGroup | null>(null);
  const streamsRef = useRef<WindStreamlines | null>(null);
  const locateBtn = useRef<HTMLButtonElement | null>(null);
  const userPos = useRef<{ lat: number; lon: number } | null>(null);
  const [locateNote, setLocateNote] = useState('');
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);
  const dataRef = useRef({
    spots, stations, showTo, showStations, showStreams, selectedId, selectedDir, selectedSectors, radius, picking, theme, rotor, onSelect, onPick, onBounds, onHideRotor,
  });
  dataRef.current = {
    spots, stations, showTo, showStations, showStreams, selectedId, selectedDir, selectedSectors, radius, picking, theme, rotor, onSelect, onPick, onBounds, onHideRotor,
  };

  useEffect(() => {
    const el = host.current;
    if (!el || mapRef.current) return;
    const map = L.map(el, { zoomControl: true, attributionControl: true, zoomSnap: 0.5 });
    map.setView([ICELAND_VIEW.lat, ICELAND_VIEW.lon], ICELAND_VIEW.zoom);
    preparePanes(map);
    tilesRef.current = addBasemap(map);
    markLayer.current = L.layerGroup().addTo(map);
    stLayer.current = L.layerGroup().addTo(map);
    toLayer.current = L.layerGroup().addTo(map);
    userLayer.current = L.layerGroup().addTo(map);
    rotorLayer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const streams = new WindStreamlines(map);
    streams.setTheme(dataRef.current.theme);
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

    const redraw = () => { if (mapRef.current === map) paint(); };
    const report = () => { if (mapRef.current === map) dataRef.current.onBounds(readBounds(map)); };
    const click = (event: L.LeafletMouseEvent) => {
      if (!dataRef.current.picking) return;
      dataRef.current.onPick(event.latlng.lat, event.latlng.lng);
    };
    map.on('zoomend', redraw);
    map.on('moveend', report);
    map.on('zoomend', report);
    map.on('click', click);
    const onPopup = (event: L.PopupEvent) => {
      const root = event.popup.getElement();
      if (!root) return;
      const img = root.querySelector<HTMLImageElement>('.webcam-shot');
      const fallback = root.querySelector<HTMLElement>('.webcam-fallback');
      const open = root.querySelector<HTMLButtonElement>('.webcam-open');
      img?.addEventListener('error', () => {
        img.hidden = true;
        if (fallback) fallback.hidden = false;
      });
      open?.addEventListener('click', (clickEvent) => {
        clickEvent.preventDefault();
        const src = open.dataset.webcam;
        const title = open.dataset.title || 'Vefmyndavél';
        if (src) setLightbox({ src, title });
      });
    };
    map.on('popupopen', onPopup);
    let alive = true;
    const frame = requestAnimationFrame(() => {
      if (!alive || mapRef.current !== map) return;
      map.invalidateSize();
      paint();
      report();
    });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      map.off('zoomend', redraw);
      map.off('moveend', report);
      map.off('zoomend', report);
      map.off('click', click);
      map.off('popupopen', onPopup);
      streams.destroy();
      streamsRef.current = null;
      map.remove();
      mapRef.current = null;
      tilesRef.current = null;
      toLayer.current = null;
      stLayer.current = null;
      markLayer.current = null;
      userLayer.current = null;
      rotorLayer.current = null;
      locateBtn.current = null;
    };
  }, []);

  const spotSig = spots.map((spot) => `${spot.id}:${spot.status}:${spot.sectors.map((sector) => `${sector.start}-${sector.end}`).join(',')}`).join('|')
    + `#${selectedId ?? ''}:${showTo}:${selectedDir ?? ''}:${radius ? `${radius.lat}:${radius.lon}:${radius.km}` : ''}:${picking}:${theme}`
    + `:rotor:${rotor ? `${rotor.ridgeLat}:${rotor.ridgeLon}:${rotor.reachM}:${rotor.windMs}` : ''}`;
  const stationSig = `${showStations}:${stations.map((station) => `${station.id}:${station.windMs}:${station.dirDeg}:${station.tempC}:${station.time}`).join(',')}`;

  useEffect(() => {
    paint();
  }, [spotSig, stationSig, visible]);

  useEffect(() => {
    streamsRef.current?.setStations(stations);
  }, [stations]);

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
      map.invalidateSize();
      streamsRef.current?.setTabVisible(true);
      dataRef.current.onBounds(readBounds(map));
    });
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  useEffect(() => {
    if (panToken === 0) return;
    const map = mapRef.current;
    const spot = dataRef.current.spots.find((item) => item.id === selectedId);
    if (!map || !spot) return;
    map.flyTo([spot.lat, spot.lon], Math.max(map.getZoom(), 8), { duration: 0.45 });
  }, [panToken, selectedId]);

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
    const ring = rotorCorridorRing(hit);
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
    const marks = markLayer.current;
    const rotorMarks = rotorLayer.current;
    if (!map || !takeoffs || !stationLayer || !marks || !rotorMarks) return;
    const data = dataRef.current;
    const night = data.theme === 'nott';
    const ink = night ? '#E2E8F0' : '#0F172A';
    const accent = night ? '#38BDF8' : '#0369A1';
    takeoffs.clearLayers();
    stationLayer.clearLayers();
    marks.clearLayers();
    rotorMarks.clearLayers();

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
      const zoom = map.getZoom();
      const sectorKm = zoom < 7 ? 32 : zoom < 9 ? 18 : 10;
      const arrowKm = zoom < 7 ? 22 : zoom < 9 ? 12 : 7;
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
        const size = takeoffMarkerSize(isSelected);
        const marker = L.marker([spot.lat, spot.lon], {
          icon: L.divIcon({
            className: 'to-icon',
            html: takeoffPieSvg({
              sectors: spot.sectors,
              status: spot.status,
              selected: isSelected,
              night,
              size,
            }),
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          }),
          keyboard: false,
          pane: TAKEOFF_PANE,
          zIndexOffset: isSelected ? 400 : 0,
        });
        marker.on('click', (event) => {
          L.DomEvent.stopPropagation(event);
          dataRef.current.onSelect(spot.id);
        });
        const showLabel = isSelected || zoom >= 10 || (zoom >= 8.5 && data.spots.length < 18);
        if (showLabel) {
          marker.bindTooltip(spot.name, {
            permanent: true,
            direction: 'right',
            offset: [10, 0],
            opacity: 1,
            className: 'to-label',
            pane: 'tooltipPane',
          });
        } else {
          marker.bindTooltip(spot.name, { direction: 'top', opacity: 1, sticky: true, pane: 'tooltipPane' });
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
      const ring = rotorCorridorRing(data.rotor);
      L.polygon(ring, {
        pane: ROTOR_PANE,
        color: night ? '#FCA5A5' : '#B91C1C',
        weight: 2,
        fillColor: night ? '#F87171' : '#DC2626',
        fillOpacity: night ? 0.28 : 0.22,
      }).bindTooltip(rotorChipLabel(data.rotor), {
        permanent: true,
        direction: 'center',
        className: 'rotor-tip',
        opacity: 1,
      }).addTo(rotorMarks);
    }

    if (!data.showStations) return;
    const zoom = map.getZoom();
    const now = Date.now();
    for (const station of data.stations) {
      if (station.windMs == null) continue;
      const stale = isStationStale(station.time, now);
      const webcam = webcamForStation(station.id) != null;
      if (zoom < 8 && !webcam) {
        const dot = L.circleMarker([station.lat, station.lon], {
          pane: STATION_PANE,
          radius: 3.5,
          color: stale ? (night ? '#64748B' : '#94A3B8') : ink,
          weight: 1,
          fillColor: stale ? (night ? '#334155' : '#E2E8F0') : (night ? '#1E293B' : '#F8FAFC'),
          fillOpacity: stale ? 0.55 : 1,
          opacity: stale ? 0.7 : 1,
        });
        dot.bindPopup(stationPopup(station, now), { autoPanPaddingTopLeft: L.point(52, 92), autoPanPaddingBottomRight: L.point(24, 36) });
        dot.addTo(stationLayer);
      } else if (zoom < 8 && webcam) {
        const icon = L.divIcon({
          className: 'wx-icon',
          html: webcamDotHtml(stale),
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        const marker = L.marker([station.lat, station.lon], { icon, keyboard: false, pane: STATION_PANE, zIndexOffset: 200 });
        marker.bindPopup(stationPopup(station, now), { autoPanPaddingTopLeft: L.point(52, 92), autoPanPaddingBottomRight: L.point(24, 36) });
        marker.addTo(stationLayer);
      } else {
        const icon = L.divIcon({
          className: 'wx-icon',
          html: stationMarkerHtml(station, stale, webcam),
          iconSize: webcam ? [58, 18] : [46, 18],
          iconAnchor: [8, 9],
        });
        const marker = L.marker([station.lat, station.lon], { icon, keyboard: false, pane: STATION_PANE, zIndexOffset: webcam ? 200 : 0 });
        marker.bindPopup(stationPopup(station, now), { autoPanPaddingTopLeft: L.point(52, 92), autoPanPaddingBottomRight: L.point(24, 36) });
        marker.addTo(stationLayer);
      }
    }
  }

  return (
    <div className="map-stage">
      <div ref={host} className={`${visible ? 'map-host' : 'map-host off'}${picking ? ' picking' : ''}`} />
      {visible && showStreams && (
        <div className="wind-legend" aria-hidden="true">
          <span className="wind-legend-bar" style={{ background: windLegendGradient() }} />
          <span className="wind-legend-ticks num">
            {WIND_LEGEND_TICKS.map((tick) => <span key={tick}>{tick === 24 ? '24+' : tick}</span>)}
            <span>m/s</span>
          </span>
        </div>
      )}
      {visible && locateNote && <p className="locate-note" role="status">{locateNote}</p>}
      {visible && rotor && (
        <div className="rotor-chip" role="status">
          <span>{rotorChipLabel(rotor)}</span>
          <button type="button" onClick={onHideRotor}>Fela rótor</button>
        </div>
      )}
      {lightbox && <WebcamLightbox src={lightbox.src} title={lightbox.title} onClose={() => setLightbox(null)} />}
    </div>
  );
}
