/** Keep a viewport-sized overlay canvas from collapsing to a 0×0 map host. */
export function streamCanvasCssSize(cssPx: number): number {
  if (!Number.isFinite(cssPx) || cssPx < 1) return 1;
  return cssPx;
}

export function streamCanvasPixelSize(cssPx: number, dpr: number): number {
  const ratio = Number.isFinite(dpr) && dpr > 0 ? Math.max(1, dpr) : 1;
  return Math.max(1, Math.round(streamCanvasCssSize(cssPx) * ratio));
}

export function mapHasDrawSize(size: { x: number; y: number }): boolean {
  return size.x >= 1 && size.y >= 1;
}
