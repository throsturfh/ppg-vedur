import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { compassIs } from '../lib/direction';
import { formatMs } from '../lib/format';
import type { StationObservation, Status, Takeoff } from '../types';

const STATUS_COLOR: Record<Status, string> = {
  perfect: '#15803D',
  flyable: '#15803D',
  marginal: '#B45309',
  nogo: '#B91C1C',
  unknown: '#64748B',
};

export interface MapSpot extends Takeoff {
  status: Status;
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}

function stationHtml(station: StationObservation): string {
  const arrow = station.dirDeg == null
    ? ''
    : `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" style="transform:rotate(${station.dirDeg}deg)"><path d="M8 14.6 4.7 7.6h2.2V1.4h2.2v6.2h2.2L8 14.6Z" fill="#111827"/></svg>`;
  const speed = station.windMs == null ? '—' : String(Math.round(station.windMs));
  return `<span class="wx">${arrow}<span>${esc(speed)}</span></span>`;
}

function stationPopup(station: StationObservation): string {
  const gust = station.gustMs == null ? '' : ` · hviða ${formatMs(station.gustMs)}`;
  const dir = station.dirDeg == null ? '' : ` · ${compassIs(station.dirDeg)} ${Math.round(station.dirDeg)}°`;
  const clock = station.time ? station.time.slice(11, 16) : '';
  return `<div class="popup"><strong>${esc(station.name)}</strong><div class="num">${formatMs(station.windMs)} m/s${gust}${dir}</div><div>${esc([clock, station.source].filter(Boolean).join(' · '))}</div></div>`;
}

export function FlyMap({
  spots,
  stations,
  showTo,
  showStations,
  selectedId,
  panToken,
  visible,
  onSelect,
}: {
  spots: MapSpot[];
  stations: StationObservation[];
  showTo: boolean;
  showStations: boolean;
  selectedId: string | null;
  panToken: number;
  visible: boolean;
  onSelect: (id: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const toLayer = useRef<L.LayerGroup | null>(null);
  const stLayer = useRef<L.LayerGroup | null>(null);
  const dataRef = useRef({ spots, stations, showTo, showStations, selectedId, onSelect });
  dataRef.current = { spots, stations, showTo, showStations, selectedId, onSelect };

  useEffect(() => {
    const el = host.current;
    if (!el || mapRef.current) return;
    const map = L.map(el, { zoomControl: true, attributionControl: true, zoomSnap: 0.5 });
    map.setView([64.9, -18.6], 6);
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap, SRTM | &copy; OpenTopoMap (CC-BY-SA)',
      subdomains: 'abc',
      maxZoom: 17,
    }).addTo(map);
    toLayer.current = L.layerGroup().addTo(map);
    stLayer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const redraw = () => paint();
    map.on('zoomend', redraw);
    requestAnimationFrame(() => {
      map.invalidateSize();
      paint();
    });
    return () => {
      map.off('zoomend', redraw);
      map.remove();
      mapRef.current = null;
      toLayer.current = null;
      stLayer.current = null;
    };
  }, []);

  const spotSig = spots.map((spot) => `${spot.id}:${spot.status}`).join('|') + `#${selectedId ?? ''}:${showTo}`;
  const stationSig = `${showStations}:${stations.map((station) => station.id).join(',')}`;

  useEffect(() => {
    paint();
  }, [spotSig, stationSig, visible]);

  useEffect(() => {
    if (!visible) return;
    const map = mapRef.current;
    if (!map) return;
    requestAnimationFrame(() => map.invalidateSize());
  }, [visible]);

  useEffect(() => {
    if (panToken === 0) return;
    const map = mapRef.current;
    const spot = dataRef.current.spots.find((item) => item.id === selectedId);
    if (!map || !spot) return;
    map.flyTo([spot.lat, spot.lon], Math.max(map.getZoom(), 8), { duration: 0.45 });
  }, [panToken, selectedId]);

  function paint() {
    const map = mapRef.current;
    const takeoffs = toLayer.current;
    const stationLayer = stLayer.current;
    if (!map || !takeoffs || !stationLayer) return;
    const data = dataRef.current;
    takeoffs.clearLayers();
    stationLayer.clearLayers();
    if (data.showTo) {
      const ordered = data.spots.slice().sort((a, b) => Number(a.id === data.selectedId) - Number(b.id === data.selectedId));
      for (const spot of ordered) {
        const selected = spot.id === data.selectedId;
        const marker = L.circleMarker([spot.lat, spot.lon], {
          radius: selected ? 8 : 6,
          color: selected ? '#111827' : '#ffffff',
          weight: 2,
          fillColor: STATUS_COLOR[spot.status],
          fillOpacity: 1,
        });
        marker.bindTooltip(spot.name, { direction: 'top', opacity: 1, sticky: true });
        marker.on('click', () => dataRef.current.onSelect(spot.id));
        marker.addTo(takeoffs);
      }
    }
    if (!data.showStations) return;
    const zoom = map.getZoom();
    for (const station of data.stations) {
      if (station.windMs == null) continue;
      if (zoom < 8) {
        const dot = L.circleMarker([station.lat, station.lon], {
          radius: 3.5,
          color: '#111827',
          weight: 1,
          fillColor: '#F7F8FA',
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

  return <div ref={host} className={visible ? 'map-host' : 'map-host off'} />;
}
