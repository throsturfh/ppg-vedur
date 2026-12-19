/** Leaflet pane names and z-index values for Veðurgluggi map stacking. */
export const STREAM_PANE = 'streamPane';
export const STATION_PANE = 'stationPane';
export const TAKEOFF_PANE = 'takeoffPane';
export const ROTOR_PANE = 'rotorPane';

/** Default Leaflet panes: tiles 200, overlay 400, marker 600, tooltip 650, popup 700. */
export const STREAM_PANE_Z = 350;
export const STATION_PANE_Z = 610;
export const TAKEOFF_PANE_Z = 630;
export const ROTOR_PANE_Z = 640;

export const MAP_PANE_ORDER = [
  { name: 'tilePane', zIndex: 200 },
  { name: STREAM_PANE, zIndex: STREAM_PANE_Z },
  { name: STATION_PANE, zIndex: STATION_PANE_Z },
  { name: TAKEOFF_PANE, zIndex: TAKEOFF_PANE_Z },
  { name: ROTOR_PANE, zIndex: ROTOR_PANE_Z },
  { name: 'tooltipPane', zIndex: 650 },
  { name: 'popupPane', zIndex: 700 },
] as const;

export function paneZIndex(name: string): number | null {
  return MAP_PANE_ORDER.find((pane) => pane.name === name)?.zIndex ?? null;
}

/** True when every named pane sits strictly above the previous one. */
export function panesAreStacked(order = MAP_PANE_ORDER): boolean {
  for (let i = 1; i < order.length; i += 1) {
    if (order[i].zIndex <= order[i - 1].zIndex) return false;
  }
  return true;
}
