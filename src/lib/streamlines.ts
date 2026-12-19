import L from 'leaflet';
import { STREAM_PANE, STREAM_PANE_Z } from './mapPanes';
import { clampFrameDt, particleLife, particleStepPx, trailKeep } from './streamConfig';
import { mapHasDrawSize, streamCanvasCssSize, streamCanvasPixelSize } from './streamPane';
import type { Theme } from './theme';
import { windParticleColor, windParticleOutline } from './windColor';
import { buildWindGrid, sampleWindGrid, stationsForWind, type WindGrid, type WindStation } from './windField';
import type { StationObservation } from '../types';

interface Particle {
  lat: number;
  lon: number;
  age: number;
  life: number;
}

export class WindStreamlines {
  private readonly map: L.Map;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private stations: WindStation[] = [];
  private grid: WindGrid | null = null;
  private particles: Particle[] = [];
  private frame = 0;
  private lastDrawMs = 0;
  private running = false;
  private paused = false;
  private enabled = true;
  private tabVisible = true;
  private theme: Theme = 'dagur';

  constructor(map: L.Map) {
    this.map = map;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'wind-streamlines';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.style.border = '0';
    this.canvas.style.outline = 'none';
    this.canvas.style.position = 'absolute';
    this.canvas.style.pointerEvents = 'none';
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    this.ctx = ctx;
    const pane = map.getPane(STREAM_PANE) ?? map.createPane(STREAM_PANE);
    pane.style.zIndex = String(STREAM_PANE_Z);
    pane.style.pointerEvents = 'none';
    pane.appendChild(this.canvas);
    this.resize();
    map.on('movestart', this.onMoveStart);
    map.on('zoomstart', this.onMoveStart);
    map.on('move', this.onViewChange);
    map.on('zoom', this.onViewChange);
    map.on('viewreset', this.onViewChange);
    map.on('moveend', this.onMoveEnd);
    map.on('zoomend', this.onMoveEnd);
    map.on('resize', this.onResize);
  }

  setStations(rows: StationObservation[]): void {
    this.stations = stationsForWind(rows);
    this.rebuild();
    this.sync();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.sync();
  }

  setTabVisible(visible: boolean): void {
    this.tabVisible = visible;
    if (visible) {
      this.map.invalidateSize();
      this.resize();
    }
    this.sync();
  }

  setTheme(theme: Theme): void {
    this.theme = theme;
  }

  destroy(): void {
    this.stop();
    this.map.off('movestart', this.onMoveStart);
    this.map.off('zoomstart', this.onMoveStart);
    this.map.off('move', this.onViewChange);
    this.map.off('zoom', this.onViewChange);
    this.map.off('viewreset', this.onViewChange);
    this.map.off('moveend', this.onMoveEnd);
    this.map.off('zoomend', this.onMoveEnd);
    this.map.off('resize', this.onResize);
    this.canvas.remove();
  }

  private readonly onMoveStart = () => {
    this.paused = true;
    this.lastDrawMs = 0;
    this.clear();
  };

  private readonly onViewChange = () => {
    this.syncPosition();
  };

  private readonly onMoveEnd = () => {
    this.paused = false;
    this.resize();
    this.rebuild();
    this.sync();
  };

  private readonly onResize = () => {
    this.resize();
    this.rebuild();
    if (!this.paused) this.sync();
  };

  /** Keep the pane canvas locked to the visible map viewport after pan/zoom. */
  private syncPosition(): void {
    const origin = this.map.containerPointToLayerPoint([0, 0]);
    L.DomUtil.setPosition(this.canvas, origin);
  }

  private active(): boolean {
    return this.enabled && this.tabVisible && this.stations.length > 0;
  }

  private sync(): void {
    if (this.active()) {
      this.canvas.style.display = 'block';
      this.syncPosition();
      this.start();
    } else {
      this.stop();
      this.clear();
      this.canvas.style.display = 'none';
    }
  }

  private start(): void {
    if (this.running) return;
    this.running = true;
    const tick = () => {
      if (!this.running) return;
      this.frame = requestAnimationFrame(tick);
      if (this.paused || !this.active()) return;
      this.draw();
    };
    this.frame = requestAnimationFrame(tick);
  }

  private stop(): void {
    this.running = false;
    this.lastDrawMs = 0;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private resize(): void {
    const size = this.map.getSize();
    const width = streamCanvasCssSize(size.x);
    const height = streamCanvasCssSize(size.y);
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    this.canvas.width = streamCanvasPixelSize(size.x, dpr);
    this.canvas.height = streamCanvasPixelSize(size.y, dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.syncPosition();
    this.spawn();
  }

  private rebuild(): void {
    const bounds = this.map.getBounds();
    this.grid = buildWindGrid({
      south: bounds.getSouth(),
      west: bounds.getWest(),
      north: bounds.getNorth(),
      east: bounds.getEast(),
    }, this.stations);
    this.spawn();
  }

  private spawn(): void {
    const size = this.map.getSize();
    const zoom = this.map.getZoom();
    const density = zoom >= 10 ? 1400 : zoom >= 8 ? 900 : 620;
    const count = Math.max(160, Math.min(780, Math.round((Math.max(size.x, 1) * Math.max(size.y, 1)) / density)));
    this.particles = Array.from({ length: count }, () => this.fresh());
  }

  private fresh(): Particle {
    const bounds = this.map.getBounds();
    const lat = bounds.getSouth() + Math.random() * (bounds.getNorth() - bounds.getSouth());
    const lon = bounds.getWest() + Math.random() * (bounds.getEast() - bounds.getWest());
    return { lat, lon, age: 0, life: particleLife() };
  }

  private clear(): void {
    const size = this.map.getSize();
    this.ctx.clearRect(0, 0, streamCanvasCssSize(size.x), streamCanvasCssSize(size.y));
  }

  private draw(): void {
    const size = this.map.getSize();
    if (!mapHasDrawSize(size)) return;
    this.syncPosition();
    const ctx = this.ctx;
    const now = performance.now();
    const dt = clampFrameDt(this.lastDrawMs ? (now - this.lastDrawMs) / 1000 : 1 / 60);
    this.lastDrawMs = now;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = `rgba(0,0,0,${trailKeep(dt)})`;
    ctx.fillRect(0, 0, size.x, size.y);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const bounds = this.map.getBounds();
    const night = this.theme === 'nott';

    for (const particle of this.particles) {
      const wind = this.grid ? sampleWindGrid(this.grid, particle.lat, particle.lon) : null;
      if (!wind || wind.speed < 0.15) {
        Object.assign(particle, this.fresh());
        continue;
      }
      const from = this.map.latLngToContainerPoint([particle.lat, particle.lon]);
      const mag = Math.hypot(wind.u, wind.v) || 1;
      const px = particleStepPx(wind.speed, dt, this.map.getZoom());
      const to = {
        x: from.x + (wind.u / mag) * px,
        y: from.y - (wind.v / mag) * px,
      };
      const color = windParticleColor(wind.speed, night);
      const outline = windParticleOutline(wind.speed, night);
      ctx.lineWidth = wind.speed >= 10 ? 1.85 : 1.35;
      if (outline) {
        ctx.strokeStyle = outline;
        ctx.lineWidth += 1.1;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.lineWidth -= 1.1;
      }
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      const next = this.map.containerPointToLatLng([to.x, to.y]);
      particle.lat = next.lat;
      particle.lon = next.lng;
      particle.age += dt;
      const off = particle.lat < bounds.getSouth() || particle.lat > bounds.getNorth()
        || particle.lon < bounds.getWest() || particle.lon > bounds.getEast()
        || to.x < -8 || to.y < -8 || to.x > size.x + 8 || to.y > size.y + 8;
      if (off || particle.age > particle.life) Object.assign(particle, this.fresh());
    }
  }
}
