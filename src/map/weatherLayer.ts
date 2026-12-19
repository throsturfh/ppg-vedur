import L from 'leaflet';
import { idw, idwDir, precipColor, type FieldSample } from '../lib/overlay';

export type OverlayMode = 'wind' | 'precip' | 'off';

export interface WeatherLayerHandle {
  layer: L.Layer;
  setData: (samples: FieldSample[], mode: OverlayMode) => void;
}

export function createWeatherLayer(): WeatherLayerHandle {
  let samples: FieldSample[] = [];
  let mode: OverlayMode = 'wind';
  let mapRef: L.Map | null = null;
  let canvas: HTMLCanvasElement | null = null;

  const layer = new L.Layer();

  function redraw() {
    const map = mapRef;
    if (!map || !canvas) return;
    const size = map.getSize();
    const topLeft = map.containerPointToLayerPoint([0, 0]);
    L.DomUtil.setPosition(canvas, topLeft);
    canvas.width = size.x;
    canvas.height = size.y;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size.x, size.y);
    if (mode === 'off' || samples.length === 0) return;

    if (mode === 'precip') {
      drawRain(ctx, map, size, samples);
      return;
    }

    const zoom = map.getZoom();
    const stride = zoom < 7 ? 2 : 1;
    const length = zoom >= 8 ? 14 : 11;
    samples.forEach((sample, index) => {
      if (index % stride !== 0) return;
      const dir = sample.dir ?? idwDir(sample.lat, sample.lon, samples);
      if (dir == null) return;
      const point = map.latLngToContainerPoint([sample.lat, sample.lon]);
      if (point.x < -20 || point.y < -20 || point.x > size.x + 20 || point.y > size.y + 20) return;
      drawArrow(ctx, point.x, point.y, dir, length);
    });
  }

  layer.onAdd = (map: L.Map) => {
    mapRef = map;
    canvas = L.DomUtil.create('canvas', 'leaflet-zoom-animated wx-field') as HTMLCanvasElement;
    canvas.style.pointerEvents = 'none';
    map.getPanes().overlayPane?.appendChild(canvas);
    map.on('moveend zoomend viewreset resize', redraw);
    redraw();
    return layer;
  };

  layer.onRemove = (map: L.Map) => {
    map.off('moveend zoomend viewreset resize', redraw);
    if (canvas) L.DomUtil.remove(canvas);
    canvas = null;
    mapRef = null;
    return layer;
  };

  return {
    layer,
    setData(next, nextMode) {
      samples = next;
      mode = nextMode;
      redraw();
    },
  };
}

function drawRain(
  ctx: CanvasRenderingContext2D,
  map: L.Map,
  size: L.Point,
  samples: FieldSample[],
) {
  const scale = 2;
  const width = Math.max(1, Math.ceil(size.x / scale));
  const height = Math.max(1, Math.ceil(size.y / scale));
  const field = document.createElement('canvas');
  field.width = width;
  field.height = height;
  const fieldCtx = field.getContext('2d');
  if (!fieldCtx) return;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const ll = map.containerPointToLatLng([x * scale + scale / 2, y * scale + scale / 2]);
      if (ll.lat < 62.8 || ll.lat > 67.1 || ll.lng < -25.2 || ll.lng > -12.8) continue;
      const mm = idw(ll.lat, ll.lng, samples, (sample) => sample.precip);
      if (mm == null || mm < 0.1) continue;
      const [r, g, b, a] = precipColor(mm);
      if (a === 0) continue;
      fieldCtx.fillStyle = `rgba(${r},${g},${b},${a / 255})`;
      fieldCtx.fillRect(x, y, 1, 1);
    }
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(field, 0, 0, size.x, size.y);
}

function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, fromDeg: number, length: number) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3.4;
  strokeArrow(ctx, x, y, fromDeg, length);
  ctx.strokeStyle = 'rgba(17,24,39,0.92)';
  ctx.fillStyle = 'rgba(17,24,39,0.92)';
  ctx.lineWidth = 1.5;
  strokeArrow(ctx, x, y, fromDeg, length);
  ctx.restore();
}

function strokeArrow(ctx: CanvasRenderingContext2D, x: number, y: number, fromDeg: number, length: number) {
  const rad = ((fromDeg + 180) * Math.PI) / 180;
  const dx = Math.sin(rad) * length;
  const dy = -Math.cos(rad) * length;
  ctx.beginPath();
  ctx.moveTo(x - dx * 0.45, y - dy * 0.45);
  ctx.lineTo(x + dx * 0.55, y + dy * 0.55);
  ctx.stroke();
  const hx = x + dx * 0.55;
  const hy = y + dy * 0.55;
  const angle = Math.atan2(dy, dx);
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx - 5 * Math.cos(angle - 0.4), hy - 5 * Math.sin(angle - 0.4));
  ctx.lineTo(hx - 5 * Math.cos(angle + 0.4), hy - 5 * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();
}
