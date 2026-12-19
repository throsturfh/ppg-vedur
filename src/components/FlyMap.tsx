import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { destination, inwardWindArrow } from '../lib/arrow';
import { isStationStale } from '../lib/stationAge';
import { stationMarkerHtml, stationPopup } from '../lib/stationPopup';
import { WindStreamlines } from '../lib/streamlines';
import type { Theme } from '../lib/theme';
import type { MapBounds } from '../lib/viewport';
import type { Sector, StationObservation, Status, Takeoff } from '../types';

const STATUS_COLOR: Record<Status, string> = {
  perfect: '#16A34A',
  flyable: '#16A34A',
  marginal: '#D97706',
  nogo: '#DC2626',
  unknown: '#64748B',
};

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

function addBasemap(map: L.Map, theme: Theme): L.TileLayer {
  if (theme === 'nott') {
    return L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap, &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 17,
    }).addTo(map);
  }
  return L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap, SRTM | &copy; OpenTopoMap (CC-BY-SA)',
    subdomains: 'abc',
    maxZoom: 17,
  }).addTo(map);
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
  onSelect,
  onPick,
  onBounds,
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
  onSelect: (id: string) => void;
  onPick: (lat: number, lon: number) => void;
  onBounds: (bounds: MapBounds) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tilesRef = useRef<L.TileLayer | null>(null);
  const toLayer = useRef<L.LayerGroup | null>(null);
  const stLayer = useRef<L.LayerGroup | null>(null);
  const markLayer = useRef<L.LayerGroup | null>(null);
  const userLayer = useRef<L.LayerGroup | null>(null);
  const streamsRef = useRef<WindStreamlines | null>(null);
  const locateBtn = useRef<HTMLButtonElement | null>(null);
  const userPos = useRef<{ lat: number; lon: number } | null>(null);
  const [locateNote, setLocateNote] = useState('');
  const dataRef = useRef({
    spots, stations, showTo, showStations, showStreams, selectedId, selectedDir, selectedSectors, radius, picking, theme, onSelect, onPick, onBounds,
  });
  dataRef.current = {
    spots, stations, showTo, showStations, showStreams, selectedId, selectedDir, selectedSectors, radius, picking, theme, onSelect, onPick, onBounds,
  };

  useEffect(() => {
    const el = host.current;
    if (!el || mapRef.current) return;
    const map = L.map(el, { zoomControl: true, attributionControl: true, zoomSnap: 0.5 });
    map.setView([ICELAND_VIEW.lat, ICELAND_VIEW.lon], ICELAND_VIEW.zoom);
    tilesRef.current = addBasemap(map, dataRef.current.theme);
    markLayer.current = L.layerGroup().addTo(map);
    toLayer.current = L.layerGroup().addTo(map);
    stLayer.current = L.layerGroup().addTo(map);
    userLayer.current = L.layerGroup().addTo(map);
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
      streams.destroy();
      streamsRef.current = null;
      map.remove();
      mapRef.current = null;
      tilesRef.current = null;
      toLayer.current = null;
      stLayer.current = null;
      markLayer.current = null;
      userLayer.current = null;
      locateBtn.current = null;
    };
  }, []);

  const spotSig = spots.map((spot) => `${spot.id}:${spot.status}`).join('|')
    + `#${selectedId ?? ''}:${showTo}:${selectedDir ?? ''}:${radius ? `${radius.lat}:${radius.lon}:${radius.km}` : ''}:${picking}:${theme}`;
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
    const map = mapRef.current;
    if (!map) return;
    tilesRef.current?.remove();
    tilesRef.current = addBasemap(map, theme);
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
    L.marker([pos.lat, pos.lon], { icon, keyboard: false, interactive: false }).addTo(layer);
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
    if (!map || !takeoffs || !stationLayer || !marks) return;
    const data = dataRef.current;
    const night = data.theme === 'nott';
    const ink = night ? '#E2E8F0' : '#0F172A';
    const accent = night ? '#38BDF8' : '#0369A1';
    takeoffs.clearLayers();
    stationLayer.clearLayers();
    marks.clearLayers();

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
        }).addTo(marks);
      }
      if (data.selectedDir != null) {
        const arrow = inwardWindArrow(selected.lat, selected.lon, data.selectedDir, arrowKm);
        L.polyline([arrow.start, arrow.tip], { color: ink, weight: 2.5, lineCap: 'round' }).addTo(marks);
        L.polygon([arrow.tip, arrow.left, arrow.right], {
          color: ink,
          weight: 1,
          fillColor: ink,
          fillOpacity: 0.95,
        }).addTo(marks);
      }
    }

    if (data.showTo) {
      const zoom = map.getZoom();
      const ordered = data.spots.slice().sort((a, b) => Number(a.id === data.selectedId) - Number(b.id === data.selectedId));
      const placed: DOMRect[] = [];
      for (const spot of ordered) {
        const isSelected = spot.id === data.selectedId;
        const marker = L.circleMarker([spot.lat, spot.lon], {
          radius: isSelected ? 8 : 6,
          color: isSelected ? accent : (night ? '#0F172A' : '#ffffff'),
          weight: 2,
          fillColor: STATUS_COLOR[spot.status],
          fillOpacity: 1,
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
            offset: [8, 0],
            opacity: 1,
            className: 'to-label',
          });
        } else {
          marker.bindTooltip(spot.name, { direction: 'top', opacity: 1, sticky: true });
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
    if (!data.showStations) return;
    const zoom = map.getZoom();
    const now = Date.now();
    for (const station of data.stations) {
      if (station.windMs == null) continue;
      const stale = isStationStale(station.time, now);
      if (zoom < 8) {
        const dot = L.circleMarker([station.lat, station.lon], {
          radius: 3.5,
          color: stale ? (night ? '#64748B' : '#94A3B8') : ink,
          weight: 1,
          fillColor: stale ? (night ? '#334155' : '#E2E8F0') : (night ? '#1E293B' : '#F8FAFC'),
          fillOpacity: stale ? 0.55 : 1,
          opacity: stale ? 0.7 : 1,
        });
        dot.bindPopup(stationPopup(station, now));
        dot.addTo(stationLayer);
      } else {
        const icon = L.divIcon({
          className: 'wx-icon',
          html: stationMarkerHtml(station, stale),
          iconSize: [46, 18],
          iconAnchor: [8, 9],
        });
        const marker = L.marker([station.lat, station.lon], { icon, keyboard: false });
        marker.bindPopup(stationPopup(station, now));
        marker.addTo(stationLayer);
      }
    }
  }

  return (
    <div className="map-stage">
      <div ref={host} className={`${visible ? 'map-host' : 'map-host off'}${picking ? ' picking' : ''}`} />
      {visible && locateNote && <p className="locate-note" role="status">{locateNote}</p>}
    </div>
  );
}
