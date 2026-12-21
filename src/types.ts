export type Status = 'perfect' | 'flyable' | 'marginal' | 'nogo' | 'unknown';

export type PresetId = 'kennsla' | 'flugmadur' | 'reyndur';

export interface Sector {
  /** Degrees clockwise from north, inclusive. */
  start: number;
  /** Degrees clockwise from north, exclusive. An interval of 0–360 is every direction. */
  end: number;
}

export interface Takeoff {
  id: string;
  name: string;
  lat: number;
  lon: number;
  sectors: Sector[];
  /** Icelandic compass list, e.g. "NV·V". */
  dirLabel: string;
  /** Original hopp.la direction string, kept so custom spots round-trip. */
  dir: string;
  note: string;
  source: 'hopp' | 'listed' | 'custom';
}

export interface HourSample {
  time: string;
  wind: number | null;
  gust: number | null;
  dir: number | null;
  precip: number | null;
  rh: number | null;
  temp: number | null;
  dew: number | null;
  cloud: number | null;
}

export interface SpotForecast {
  id: string;
  elevation: number | null;
  hours: HourSample[];
}

export interface Thresholds {
  windIdealMax: number;
  windMax: number;
  gustIdealMax: number;
  gustMax: number;
  gustSpreadMax: number;
  precipMax: number;
  precipMarginal: number;
  rhMarginal: number;
  rhMax: number;
  cloudClearanceMin: number;
  cloudClearanceGood: number;
  dirMarginDeg: number;
}

export type ThresholdOverride = Partial<
  Pick<Thresholds, 'windIdealMax' | 'windMax' | 'gustIdealMax' | 'gustMax' | 'gustSpreadMax' | 'precipMax' | 'cloudClearanceMin' | 'dirMarginDeg'>
>;

export type FactorId = 'wind' | 'gust' | 'dir' | 'precip' | 'rh' | 'cloud';
export type FactorState = 'pass' | 'marginal' | 'fail' | 'unknown';

export interface Rating {
  status: Status;
  factors: Record<FactorId, FactorState>;
  cloudBaseAgl: number | null;
  direction: 'in' | 'edge' | 'out' | 'unknown';
}

export interface PixCamera {
  id: number;
  photoUrl: string;
  thumbnailUrl: string;
  timestampUtc: string;
}

export interface PixPhoto {
  cameraId: 1 | 2;
  photoUrl: string;
  thumbnailUrl: string;
  timestampUtc: string;
}

export interface PixObservation {
  timestampUtc: string;
  temperatureC: number | null;
  pressureQnhHpa: number | null;
  pressureHpa: number | null;
  windDirDeg: number | null;
  windSpeedKts: number | null;
  windGustKts: number | null;
}

export interface StationObservation {
  id: string;
  name: string;
  lat: number;
  lon: number;
  windMs: number | null;
  gustMs: number | null;
  dirDeg: number | null;
  tempC: number | null;
  time: string | null;
  source: string;
  kind?: 'vedur' | 'vegagerdin' | 'pixweather';
  shortName?: string;
  lullMs?: number | null;
  humidityPct?: number | null;
  pressureHpa?: number | null;
  dewpointC?: number | null;
  cameras?: PixCamera[];
  numCameras?: number;
  photos?: PixPhoto[];
  observations?: PixObservation[];
}

export interface StationProvider {
  readonly id: string;
  readonly label: string;
  /** False when the feed has no CORS header and must not be called from the browser. */
  readonly browserAccessible: boolean;
  fetchStations(): Promise<StationObservation[]>;
}
