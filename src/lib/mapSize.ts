/** True while Leaflet is animating a zoom, so resize handlers should wait. */
export function shouldSkipMapResize(zooming: boolean): boolean {
  return zooming;
}

/** Pixel size Leaflet should use so the map fills its fixed container. */
export function mapContainerSize(width: number, height: number): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
  };
}

/** Always measure the outer map frame, never a Leaflet node that may already have shrunk. */
export function mapFrameSize(frame: { clientWidth: number; clientHeight: number } | null | undefined): { width: number; height: number } {
  return mapContainerSize(frame?.clientWidth ?? 0, frame?.clientHeight ?? 0);
}

export function mapPaneNeedsReset(transform: string | null | undefined): boolean {
  if (!transform) return false;
  const value = transform.replace(/\s+/g, '');
  return value !== 'none' && value !== 'matrix(1,0,0,1,0,0)' && value !== 'translate3d(0px,0px,0px)';
}
