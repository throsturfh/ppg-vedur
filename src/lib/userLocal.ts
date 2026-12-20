import type { FlightRecord } from './flights';
import type { PresetId } from '../types';

const KEY = 'vedurgluggi-v10-user';

export interface LocalProfile {
  username: string;
  displayName: string;
  flighttrackEnabled: boolean;
  flightlogUserId: string;
  syrideUsername: string;
  shareFlightsWithFriends: boolean;
  challengeNotificationsEnabled: boolean;
}

export interface LocalUserState {
  flownToIds: string[];
  favoritePixweatherIds: string[];
  flights: FlightRecord[];
  profile: LocalProfile;
}

export const EMPTY_PROFILE: LocalProfile = {
  username: '',
  displayName: '',
  flighttrackEnabled: false,
  flightlogUserId: '',
  syrideUsername: '',
  shareFlightsWithFriends: false,
  challengeNotificationsEnabled: true,
};

const EMPTY: LocalUserState = {
  flownToIds: [],
  favoritePixweatherIds: [],
  flights: [],
  profile: { ...EMPTY_PROFILE },
};

function asIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
}

function asFlight(value: unknown): FlightRecord | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Partial<FlightRecord>;
  if (typeof row.id !== 'string') return null;
  return {
    id: row.id,
    source: row.source === 'igc' || row.source === 'csv' || row.source === 'flightlog' || row.source === 'syride' ? row.source : 'manual',
    flownOn: typeof row.flownOn === 'string' ? row.flownOn : null,
    startedAt: typeof row.startedAt === 'string' ? row.startedAt : null,
    durationMin: typeof row.durationMin === 'number' ? row.durationMin : null,
    maxAltM: typeof row.maxAltM === 'number' ? row.maxAltM : null,
    maxDistanceKm: typeof row.maxDistanceKm === 'number' ? row.maxDistanceKm : null,
    launchLat: typeof row.launchLat === 'number' ? row.launchLat : null,
    launchLon: typeof row.launchLon === 'number' ? row.launchLon : null,
    toId: typeof row.toId === 'string' ? row.toId : null,
    toName: typeof row.toName === 'string' ? row.toName : null,
    notes: typeof row.notes === 'string' ? row.notes : '',
    visibility: row.visibility === 'public' ? 'public' : 'private',
  };
}

export function loadLocalUser(): LocalUserState {
  if (typeof localStorage === 'undefined') return { ...EMPTY, profile: { ...EMPTY_PROFILE }, flownToIds: [], favoritePixweatherIds: [], flights: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY, profile: { ...EMPTY_PROFILE }, flownToIds: [], favoritePixweatherIds: [], flights: [] };
    const parsed = JSON.parse(raw) as Partial<LocalUserState>;
    const profile = parsed.profile && typeof parsed.profile === 'object' ? parsed.profile as Partial<LocalProfile> : {};
    return {
      flownToIds: asIds(parsed.flownToIds),
      favoritePixweatherIds: asIds(parsed.favoritePixweatherIds),
      flights: Array.isArray(parsed.flights) ? parsed.flights.map(asFlight).filter((item): item is FlightRecord => item != null) : [],
      profile: {
        username: typeof profile.username === 'string' ? profile.username : '',
        displayName: typeof profile.displayName === 'string' ? profile.displayName : '',
        flighttrackEnabled: profile.flighttrackEnabled === true,
        flightlogUserId: typeof profile.flightlogUserId === 'string' ? profile.flightlogUserId : '',
        syrideUsername: typeof profile.syrideUsername === 'string' ? profile.syrideUsername : '',
        shareFlightsWithFriends: profile.shareFlightsWithFriends === true,
        challengeNotificationsEnabled: profile.challengeNotificationsEnabled !== false,
      },
    };
  } catch {
    return { ...EMPTY, profile: { ...EMPTY_PROFILE }, flownToIds: [], favoritePixweatherIds: [], flights: [] };
  }
}

export function saveLocalUser(state: LocalUserState): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function toggleFlownId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

export function flownProgressLabel(flownCount: number, total: number): string {
  return `${flownCount} / ${total} flugstaðir flognir`;
}

export function mergeIdLists(local: string[], remote: string[]): string[] {
  return [...new Set([...remote, ...local])];
}

export interface RemoteUserState {
  flown_to_ids: string[] | null;
  favorite_to_ids: string[] | null;
  favorite_station_ids: string[] | null;
  favorite_pixweather_ids: string[] | null;
  pilot_preset: string | null;
  show_forecast_vs_actual: boolean | null;
}

export function mergeRemoteUserState(opts: {
  localFlown: string[];
  localFavoriteTos: string[];
  localFavoriteStations: string[];
  localFavoritePix: string[];
  localPreset: PresetId;
  localCompare: boolean;
  remote: RemoteUserState | null;
}): {
  flownToIds: string[];
  favoriteToIds: string[];
  favoriteStationIds: string[];
  favoritePixweatherIds: string[];
  preset: PresetId;
  compareForecast: boolean;
} {
  const remote = opts.remote;
  const preset = remote?.pilot_preset === 'kennsla' || remote?.pilot_preset === 'flugmadur' || remote?.pilot_preset === 'reyndur'
    ? remote.pilot_preset
    : opts.localPreset;
  return {
    flownToIds: mergeIdLists(opts.localFlown, asIds(remote?.flown_to_ids)),
    favoriteToIds: mergeIdLists(opts.localFavoriteTos, asIds(remote?.favorite_to_ids)),
    favoriteStationIds: mergeIdLists(opts.localFavoriteStations, asIds(remote?.favorite_station_ids)),
    favoritePixweatherIds: mergeIdLists(opts.localFavoritePix, asIds(remote?.favorite_pixweather_ids)),
    preset,
    compareForecast: remote?.show_forecast_vs_actual ?? opts.localCompare,
  };
}
