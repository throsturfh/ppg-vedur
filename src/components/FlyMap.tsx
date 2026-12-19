import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { destination, inwardWindArrow } from '../lib/arrow';
import { compassIs } from '../lib/direction';
import { formatMs } from '../lib/format';
import { WindStreamlines } from '../lib/streamlines';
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

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}

function stationHtml(station: StationObservation): string {
  const arrow = station.dirDeg == null
    ? ''
    : `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" style="transform:rotate(${station.dirDeg}deg)"><path d="M8 14.6 4.7 7.6h2.2V1.4h2.2v6.2h2.2L8 14.6Z" fill="#0F172A"/></svg>`;
  const speed = station.windMs == null ? '—' : String(Math.round(station.windMs));
  return `<span class="wx">${arrow}<span>${esc(speed)}</span></span>`;
}

function stationPopup(station: StationObservation): string {
  const gust = station.gustMs == null ? '' : ` · hviða ${formatMs(station.gustMs)}`;
  const dir = station.dirDeg == null ? '' : ` · ${compassIs(station.dirDeg)} ${Math.round(station.dirDeg)}°`;
  const clock = station.time ? station.time.slice(11, 16) : '';
  return `<div class="popup"><strong>${esc(station.name)}</strong><div class="num">${formatMs(station.windMs)} m/s${gust}${dir}</div><div>${esc([clock, station.source].filter(Boolean).join(' · '))}</div></div>`;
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
  onSelect: (id: string) => void;
  onPick: (lat: number, lon: number) => void;
  onBounds: (bounds: MapBounds) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const toLayer = useRef<L.LayerGroup | null>(null);
  const stLayer = useRef<L.LayerGroup | null>(null);
  const markLayer = useRef<L.LayerGroup | null>(null);
  const streamsRef = useRef<WindStreamlines | null>(null);
  const dataRef = useRef({
    spots, stations, showTo, showStations, showStreams, selectedId, selectedDir, selectedSectors, radius, picking, onSelect, onPick, onBounds,
  });
  dataRef.current = {
    spots, stations, showTo, showStations, showStreams, selectedId, selectedDir, selectedSectors, radius, picking, onSelect, onPick, onBounds,
  };

  useEffect(() => {
    const el = host.current;
    if (!el || mapRef.current) return;
    const map = L.map(el, { zoomControl: true, attributionControl: true, zoomSnap: 0.5 });
    map.setView([ICELAND_VIEW.lat, ICELAND_VIEW.lon], ICELAND_VIEW.zoom);
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap, SRTM | &copy; OpenTopoMap (CC-BY-SA)',
      subdomains: 'abc',
      maxZoom: 17,
    }).addTo(map);
    markLayer.current = L.layerGroup().addTo(map);
    toLayer.current = L.layerGroup().addTo(map);
    stLayer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const streams = new WindStreamlines(map);
    streamsRef.current = streams;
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
      toLayer.current = null;
      stLayer.current = null;
      markLayer.current = null;
    };
  }, []);

  const spotSig = spots.map((spot) => `${spot.id}:${spot.status}`).join('|')
    + `#${selectedId ?? ''}:${showTo}:${selectedDir ?? ''}:${radius ? `${radius.lat}:${radius.lon}:${radius.km}` : ''}:${picking}`;
  const stationSig = `${showStations}:${stations.map((station) => `${station.id}:${station.windMs}:${station.dirDeg}`).join(',')}`;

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

  function paint() {
    const map = mapRef.current;
    const takeoffs = toLayer.current;
    const stationLayer = stLayer.current;
    const marks = markLayer.current;
    if (!map || !takeoffs || !stationLayer || !marks) return;
    const data = dataRef.current;
    takeoffs.clearLayers();
    stationLayer.clearLayers();
    marks.clearLayers();

    if (data.radius) {
      L.circle([data.radius.lat, data.radius.lon], {
        radius: data.radius.km * 1000,
        color: '#0369A1',
        weight: 2,
        dashArray: '7 7',
        fillColor: '#0369A1',
        fillOpacity: 0.06,
      }).addTo(marks);
      const center = L.circleMarker([data.radius.lat, data.radius.lon], {
        radius: 7,
        color: '#0369A1',
        weight: 2,
        fillColor: '#FFFFFF',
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
          color: '#0369A1',
          weight: 1.25,
          fillColor: '#0369A1',
          fillOpacity: 0.16,
        }).addTo(marks);
      }
      if (data.selectedDir != null) {
        const arrow = inwardWindArrow(selected.lat, selected.lon, data.selectedDir, arrowKm);
        L.polyline([arrow.start, arrow.tip], { color: '#0F172A', weight: 2.5, lineCap: 'round' }).addTo(marks);
        L.polygon([arrow.tip, arrow.left, arrow.right], {
          color: '#0F172A',
          weight: 1,
          fillColor: '#0F172A',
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
          color: isSelected ? '#0369A1' : '#ffffff',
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
    for (const station of data.stations) {
      if (station.windMs == null) continue;
      if (zoom < 8) {
        const dot = L.circleMarker([station.lat, station.lon], {
          radius: 3.5,
          color: '#0F172A',
          weight: 1,
          fillColor: '#F8FAFC',
          fillOpacity: 1,
        });
        dot.bindPopup(stationPopup(station));
        dot.addTo(stationLayer);
      } else {
        const icon = L.divIcon({
          className: 'wx-icon',
          html: stationHtml(station),
          iconSize: [46, 18],
          iconAnchor: [8, 9],
        });
        const marker = L.marker([station.lat, station.lon], { icon, keyboard: false });
        marker.bindPopup(stationPopup(station));
        marker.addTo(stationLayer);
      }
    }
  }

  return <div ref={host} className={`${visible ? 'map-host' : 'map-host off'}${picking ? ' picking' : ''}`} />;
}
