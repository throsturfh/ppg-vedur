import { useEffect, useMemo, useRef, useState } from 'react';
import { AreaFilterControl } from './components/AreaFilter';
import { CloseButton } from './components/DialogBar';
import { Detail, type TimelineHour } from './components/Detail';
import { FavoritesPanel } from './components/FavoritesPanel';
import { FlyMap, type MapSpot } from './components/FlyMap';
import { FLUGGLUGGAR_HELP, FluggluggarModal } from './components/FluggluggarModal';
import { PixWeatherView } from './components/PixWeatherView';
import { UserMenu, type UserMenuTab } from './components/UserMenu';
import { friendsOnTakeoff, UserModal } from './components/UserModal';
import { Gear, Moon, Sun } from './components/icons';
import { MapSearch } from './components/MapSearch';
import { AboutDialog } from './components/AboutDialog';
import { SettingsDialog } from './components/SettingsDialog';
import { SpotList, type ListRow } from './components/SpotList';
import { TimeSlider } from './components/TimeSlider';
import { StationDetail } from './components/StationDetail';
import { StationDetailModal } from './components/StationDetailModal';
import { ToDetailModal } from './components/ToDetailModal';
import { VedurPane } from './components/VedurPane';
import { WindDirFilter } from './components/WindDirFilter';
import { DEFAULT_SPOT_ID, TAKEOFFS, customTakeoff } from './data/catalog';
import { APP_NAME } from './lib/app';
import { headerAccountLabel } from './lib/accountLabel';
import { isRecoveryUrl } from './lib/authRedirect';
import { deserializeForecasts, forecastAgeLabel, loadForecastCache, saveForecastCache } from './lib/forecastCache';
import {
  currentUser,
  deleteSharedTakeoff,
  insertSharedTakeoff,
  loadFlights,
  loadFriendFlights,
  loadFriendships,
  loadProfile,
  loadProfilesByIds,
  loadIsAdmin,
  loadMyChallengeIds,
  loadPrivateTakeoffs,
  loadSharedTakeoffs,
  loadUserState,
  insertPrivateTakeoff,
  setSharedTakeoffStatus,
  saveFlights,
  saveUserState,
  signOutCloud,
  subscribeMessages,
  subscribeNotifications,
  unreadMessageCount,
  upsertChallengeEntry,
  upsertProfile,
} from './lib/cloud';
import { toggleFavoriteId } from './lib/favorites';
import { attachTakeoff, flownIdsFromFlights, statsForTakeoff, type FlightRecord } from './lib/flights';
import { getSupabase } from './lib/supabase';
import {
  loadLocalUser,
  mergeRemoteUserState,
  saveLocalUser,
  toggleFlownId,
  type LocalProfile,
} from './lib/userLocal';
import { fold, hourKey, reykjavikNow, upcomingDays } from './lib/format';
import { sliderLabel, slotIndex, upcomingHours } from './lib/hours';
import { modelsDisagree, type ModelWind } from './lib/models';
import { applyNearbyWindLimit, nearestLiveWindMs, nearbyStrongWind, nearbyWindReason } from './lib/nearbyWind';
import { filterPeriodTimes, periodPastDays, type ChartPeriod } from './lib/chartPeriod';
import { PUBLIC_WEBCAMS } from './lib/publicWebcams';
import { visibleSharedTakeoff } from './lib/sharedTakeoffs';
import type { SpotSortMode } from './lib/spotSort';
import { loadFlightWindows, saveFlightWindows, type FlightWindowPrefs } from './lib/flightWindows';
import { alertWindows, flyableWindowCount, loadNotifyPrefs, notifySignature, saveNotifyPrefs, type NotifyPrefs } from './lib/notify';
import { spotsToMigrate } from './lib/sharedTakeoffs';
import { onsitePixWeather, takeoffPixWeather } from './lib/onsitePix';
import { buildProfile, detectShear } from './lib/profile';
import { PRESETS, applyOverride, rateConditions } from './lib/rating';
import { haversineKm, inArea, type AreaFilter } from './lib/regions';
import { detectLeeRotor, type RotorHit } from './lib/rotor';
import type { SearchHit } from './lib/search';
import { parseDeepLink } from './lib/share';
import { hourIsDaylight, solarDay } from './lib/solar';
import { sortSpotRows } from './lib/spotSort';
import { loadStore, saveStore, type CustomSpot } from './lib/storage';
import { applyTheme, toggleTheme, type Theme } from './lib/theme';
import { useOverlayDismiss } from './lib/useOverlay';
import { spotsInBounds, type MapBounds } from './lib/viewport';
import { takeoffAllowsWindDir, type WindDirFilter as WindDirValue } from './lib/windDirFilter';
import { summarizeDays, type DaySummary, type HourPoint } from './lib/windows';
import { loadElevationProfile, type ElevationProfile } from './services/elevation';
import { fetchAtmosphere, fetchModels, fetchSurfaceForecastsDetailed, fetchWindForecastGrid, type Atmosphere, type ModelSeries } from './services/openmeteo';
import { LanguageSwitch, useI18n } from './lib/i18n';
import { lapseRateKPerKm } from './lib/profile';
import { loadStations } from './services/stations';
import { forecastWindStations, icelandWindGrid } from './lib/forecastGrid';
import { stationWindForTime } from './lib/mapWind';
import { stationsForWind } from './lib/windField';
import { takeoffHasPixWeather } from './lib/mapStations';
import type { PresetId, Rating, SpotForecast, StationObservation, Status, Takeoff, ThresholdOverride } from './types';

type Tab = 'map' | 'wind';

const LAST_NOTIFY_KEY = 'vedurgluggi-notify-last';

function nearestStationSectors(station: { lat: number; lon: number }, takeoffs: Takeoff[]) {
  let best: { km: number; sectors: Takeoff['sectors'] } | null = null;
  for (const takeoff of takeoffs) {
    if (!takeoff.sectors.length) continue;
    const km = haversineKm(station.lat, station.lon, takeoff.lat, takeoff.lon);
    if (km > 25) continue;
    if (!best || km < best.km) best = { km, sectors: takeoff.sectors };
  }
  return best?.sectors ?? [];
}

function buildSummaries(opts: {
  forecasts: Map<string, SpotForecast> | null;
  areaSpots: Takeoff[];
  favorites: string[];
  days: string[];
  thresholds: ReturnType<typeof applyOverride>;
  today: string;
  minHours: number;
  allowNight: boolean;
  stations: StationObservation[];
  nearbyRadiusKm: number;
  nearbyLimitMs: number;
}): DaySummary[] {
  const { forecasts, areaSpots, favorites, days, thresholds, today, minHours, allowNight, stations, nearbyRadiusKm, nearbyLimitMs } = opts;
  const focus = new Set(favorites.length ? favorites.filter((id) => areaSpots.some((spot) => spot.id === id)) : areaSpots.map((spot) => spot.id));
  if (!forecasts) {
    return days.map((item) => ({
      day: item, status: 'unknown' as Status, from: null, to: null, bestHour: null, topId: null, topName: null, workingCount: 0,
      topWind: null, topGust: null, topDir: null,
    }));
  }
  const names = new Map(areaSpots.map((spot) => [spot.id, spot.name]));
  const points: HourPoint[] = [];
  for (const spot of areaSpots) {
    if (!focus.has(spot.id)) continue;
    const forecast = forecasts.get(spot.id);
    if (!forecast) continue;
    const solar = solarDay(days[0] ?? today, spot.lat, spot.lon);
    for (const sample of forecast.hours) {
      const sampleDay = sample.time.slice(0, 10);
      const sampleHour = Number(sample.time.slice(11, 13));
      if (!days.includes(sampleDay)) continue;
      const daySolar = sampleDay === (days[0] ?? today) ? solar : solarDay(sampleDay, spot.lat, spot.lon);
      points.push({
        spotId: spot.id,
        day: sampleDay,
        hour: sampleHour,
        status: (() => {
          const ratedStatus = rateConditions(sample, spot.sectors, thresholds).status;
          const liveNow = reykjavikNow();
          if (sampleDay === liveNow.day && sampleHour === liveNow.hour) {
            return applyNearbyWindLimit(ratedStatus, nearbyStrongWind(spot.lat, spot.lon, stations, Date.now(), { radiusKm: nearbyRadiusKm, limitMs: nearbyLimitMs }));
          }
          return ratedStatus;
        })(),
        wind: sample.wind,
        gust: sample.gust,
        dir: sample.dir,
        daylight: hourIsDaylight(sampleHour, daySolar),
      });
    }
  }
  return summarizeDays(days, points, names, { minHours, allowNight });
}

function layerLabel(active: boolean, label: string): string {
  return active ? `✓ ${label}` : label;
}

export default function App() {
  const { t, lang } = useI18n();
  const stored = useRef(loadStore());
  const now = useRef(reykjavikNow());
  const link = useRef(typeof window === 'undefined' ? { spot: null, day: null, hour: null } : parseDeepLink(window.location.search));
  const [preset, setPreset] = useState<PresetId>(stored.current.preset);
  const [overrides, setOverrides] = useState(stored.current.overrides);
  const [favorites, setFavorites] = useState<string[]>(stored.current.favorites);
  const [stationFavorites, setStationFavorites] = useState<string[]>(stored.current.stationFavorites);
  const [compareForecast, setCompareForecast] = useState(stored.current.compareForecast);
  const [custom, setCustom] = useState<CustomSpot[]>(stored.current.custom);
  const [sharedReady, setSharedReady] = useState(false);
  const [selectedId, setSelectedId] = useState(link.current.spot ?? stored.current.selectedId ?? DEFAULT_SPOT_ID);
  const [detailOpen, setDetailOpen] = useState(Boolean(link.current.spot));
  const [panToken, setPanToken] = useState(0);
  const [resetToken, setResetToken] = useState(0);
  const [stationFocusId, setStationFocusId] = useState<string | null>(null);
  const [stationFocusToken, setStationFocusToken] = useState(0);
  const [day, setDay] = useState(link.current.day ?? now.current.day);
  const [hour, setHour] = useState(link.current.hour ?? now.current.hour);
  const [onlyFlyable, setOnlyFlyable] = useState(false);
  const [showTo, setShowTo] = useState(true);
  const [showStations, setShowStations] = useState(true);
  const [pixStationsOnly, setPixStationsOnly] = useState(stored.current.pixStationsOnly);
  const [favoritesOnlyMap, setFavoritesOnlyMap] = useState(stored.current.favoritesOnlyMap);
  const [showPublicWebcams, setShowPublicWebcams] = useState(stored.current.showPublicWebcams);
  const [spotSortMode, setSpotSortMode] = useState<SpotSortMode>(stored.current.spotSortMode);
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('today');
  const [aboutOpen, setAboutOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [joinedChallengeIds, setJoinedChallengeIds] = useState<string[]>([]);
  const [toastNote, setToastNote] = useState<{ body: string; challengeId: string | null } | null>(null);
  const [showStreams, setShowStreams] = useState(true);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('map');
  const [area, setArea] = useState<AreaFilter>(stored.current.area);
  const [theme, setTheme] = useState<Theme>(stored.current.theme);
  const [areaOpen, setAreaOpen] = useState(false);
  const [dirFilter, setDirFilter] = useState<WindDirValue>('all');
  const [dirOpen, setDirOpen] = useState(false);
  const [favOpen, setFavOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [pickingTakeoff, setPickingTakeoff] = useState(false);
  const [pickedLat, setPickedLat] = useState<number | null>(null);
  const [pickedLon, setPickedLon] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [flightWindows, setFlightWindows] = useState<FlightWindowPrefs>(() => loadFlightWindows());
  const [flugOpen, setFlugOpen] = useState(false);
  const [notify, setNotify] = useState<NotifyPrefs>(() => loadNotifyPrefs());
  const [notifyNote, setNotifyNote] = useState('');
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [forecasts, setForecasts] = useState<Map<string, SpotForecast> | null>(null);
  const [forecastFallback, setForecastFallback] = useState<{ source: string; cloudLimited: boolean } | null>(null);
  const [windForecast, setWindForecast] = useState<Awaited<ReturnType<typeof fetchWindForecastGrid>> | null>(null);
  const [windForecastError, setWindForecastError] = useState('');
  const [windForecastLoading, setWindForecastLoading] = useState(true);
  const [forecastError, setForecastError] = useState('');
  const [forecastStale, setForecastStale] = useState(false);
  const [forecastFetchedAt, setForecastFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [stations, setStations] = useState<StationObservation[]>([]);
  const [atmosphere, setAtmosphere] = useState<Atmosphere | null>(null);
  const [modelSeries, setModelSeries] = useState<ModelSeries[]>([]);
  const [profileFailed, setProfileFailed] = useState(false);
  const [elevationProfile, setElevationProfile] = useState<ElevationProfile | null>(null);
  const [rotor, setRotor] = useState<RotorHit | null>(null);
  const [rotorToken, setRotorToken] = useState(0);
  const localUser = useRef(loadLocalUser());
  const [flownToIds, setFlownToIds] = useState<string[]>(localUser.current.flownToIds);
  const [pixFavorites, setPixFavorites] = useState<string[]>(localUser.current.favoritePixweatherIds);
  const [flights, setFlights] = useState<FlightRecord[]>(localUser.current.flights);
  const [profile, setProfile] = useState<LocalProfile>(localUser.current.profile);
  const [pixOpen, setPixOpen] = useState(false);
  const [pixStationId, setPixStationId] = useState<string | null>(null);
  const [stationDetailId, setStationDetailId] = useState<string | null>(null);
  const [layoutToken, setLayoutToken] = useState(0);
  const [menuDismiss, setMenuDismiss] = useState(0);
  const [userOpen, setUserOpen] = useState(false);
  const [userTab, setUserTab] = useState<'adgangur' | 'flugbok' | 'vinalisti' | 'skilabod' | 'askoranir'>('adgangur');
  const [chatFriendId, setChatFriendId] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [recovery, setRecovery] = useState(() => typeof window !== 'undefined' && isRecoveryUrl(window.location.href));
  const [schemaNote, setSchemaNote] = useState('');
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState('');
  const [friendFlights, setFriendFlights] = useState<Array<{ id: string; name: string; flights: FlightRecord[] }>>([]);
  const [cloudReady, setCloudReady] = useState(false);

  const spots = useMemo(
    () => [...TAKEOFFS, ...custom.filter((spot) => visibleSharedTakeoff(spot, authUserId, isAdmin)).map(customTakeoff)],
    [custom, authUserId, isAdmin],
  );
  const spotKey = spots.map((spot) => `${spot.id}:${spot.lat.toFixed(4)}:${spot.lon.toFixed(4)}`).join('|');
  const spotsRef = useRef(spots);
  spotsRef.current = spots;

  const today = reykjavikNow().day;
  const days = useMemo(() => upcomingDays(7, today), [today]);
  const slots = useMemo(() => upcomingHours(72, now.current), []);
  const thresholds = useMemo(() => applyOverride(PRESETS[preset], overrides[preset]), [preset, overrides]);
  const watchThresholds = useMemo(() => applyOverride(PRESETS[notify.watch], overrides[notify.watch]), [notify.watch, overrides]);
  const selected = spots.find((spot) => spot.id === selectedId) ?? spots[0] ?? null;
  const sliderIndex = Math.max(0, slotIndex(slots, day, hour));
  const favCount = favorites.length + stationFavorites.length;
  const overlayOpen = Boolean(
    (detailOpen && selected != null)
    || favOpen
    || flugOpen
    || pixOpen
    || userOpen
    || (settingsOpen && !pickingTakeoff)
    || stationDetailId != null,
  );

  function closeFloatingMenus() {
    setDirOpen(false);
    setUserMenuOpen(false);
    setMenuDismiss((token) => token + 1);
  }

  useEffect(() => {
    saveStore({
      preset, overrides, favorites, stationFavorites, custom, selectedId: selected?.id ?? null, area, theme, compareForecast, pixStationsOnly, favoritesOnlyMap, showPublicWebcams, spotSortMode,
    });
  }, [preset, overrides, favorites, stationFavorites, custom, selected, area, theme, compareForecast, pixStationsOnly, favoritesOnlyMap, showPublicWebcams, spotSortMode]);

  useEffect(() => {
    saveNotifyPrefs(notify);
  }, [notify]);

  useEffect(() => {
    saveFlightWindows(flightWindows);
  }, [flightWindows]);

  useEffect(() => {
    setNotify((current) => ({ ...current, watch: preset, minHours: flightWindows.minHours }));
  }, [preset, flightWindows.minHours]);

  useEffect(() => {
    saveLocalUser({ flownToIds, favoritePixweatherIds: pixFavorites, flights, profile });
  }, [flownToIds, pixFavorites, flights, profile]);

  useEffect(() => {
    let alive = true;
    const applySession = async () => {
      const user = await currentUser();
      if (!alive) return;
      setAuthUserId(user?.id ?? null);
      setAuthEmail(user?.email ?? null);
      if (!user) {
        setCloudReady(false);
        return;
      }
      const [remoteProfile, remoteState, remoteFlights] = await Promise.all([
        loadProfile(user.id),
        loadUserState(user.id),
        loadFlights(user.id),
      ]);
      if (!alive) return;
      if (remoteProfile.schemaMissing || remoteState.schemaMissing || remoteFlights.schemaMissing) {
        setSchemaNote(remoteProfile.error || remoteState.error || remoteFlights.error);
      } else {
        setSchemaNote('');
      }
      if (remoteProfile.data) {
        setProfile((current) => ({
          username: remoteProfile.data?.username || current.username,
          displayName: remoteProfile.data?.display_name || current.displayName,
          flighttrackEnabled: remoteProfile.data?.flighttrack_enabled ?? current.flighttrackEnabled,
          flightlogUserId: remoteProfile.data?.flightlog_user_id ?? current.flightlogUserId,
          syrideUsername: remoteProfile.data?.syride_username ?? current.syrideUsername,
          shareFlightsWithFriends: remoteProfile.data?.share_flights_with_friends ?? current.shareFlightsWithFriends,
          challengeNotificationsEnabled: remoteProfile.data?.challenge_notifications_enabled ?? current.challengeNotificationsEnabled,
        }));
      }
      const merged = mergeRemoteUserState({
        localFlown: flownToIds,
        localFavoriteTos: favorites,
        localFavoriteStations: stationFavorites,
        localFavoritePix: pixFavorites,
        localPreset: preset,
        localCompare: compareForecast,
        remote: remoteState.data,
      });
      setFlownToIds(merged.flownToIds);
      setFavorites(merged.favoriteToIds);
      setStationFavorites(merged.favoriteStationIds);
      setPixFavorites(merged.favoritePixweatherIds);
      setPreset(merged.preset);
      setCompareForecast(merged.compareForecast);
      if (remoteFlights.data.length) {
        setFlights((current) => {
          const ids = new Set(remoteFlights.data.map((item) => item.id));
          return [...remoteFlights.data, ...current.filter((item) => !ids.has(item.id))];
        });
      }
      const friendships = await loadFriendships(user.id);
      const accepted = friendships.data
        .filter((row) => row.status === 'accepted')
        .map((row) => (row.requester_id === user.id ? row.addressee_id : row.requester_id));
      const [people, shared] = await Promise.all([loadProfilesByIds(accepted), loadFriendFlights(accepted)]);
      if (!alive) return;
      setFriendFlights(accepted.map((id) => ({
        id,
        name: people.data.find((item) => item.id === id)?.display_name || people.data.find((item) => item.id === id)?.username || 'Vinur',
        flights: shared.data.filter((flight) => flight.userId === id),
      })));
      setUnread(await unreadMessageCount(user.id));
      setCloudReady(true);
    };
    void applySession();
    const { data } = getSupabase().auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true);
        setUserOpen(true);
      }
      void applySession();
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authUserId || !cloudReady) return;
    void saveUserState(authUserId, {
      flownToIds,
      favoriteToIds: favorites,
      favoriteStationIds: stationFavorites,
      favoritePixweatherIds: pixFavorites,
      preset,
      compareForecast,
    }).then((result) => { if (result.schemaMissing) setSchemaNote(result.error); });
    void upsertProfile({
      id: authUserId,
      username: profile.username || `flugmadur_${authUserId.slice(0, 8)}`,
      display_name: profile.displayName || profile.username || 'Flugmaður',
      flighttrack_enabled: profile.flighttrackEnabled,
      flightlog_user_id: profile.flightlogUserId || null,
      syride_username: profile.syrideUsername || null,
      share_flights_with_friends: profile.shareFlightsWithFriends,
      challenge_notifications_enabled: profile.challengeNotificationsEnabled,
    }).then((result) => { if (result.schemaMissing) setSchemaNote(result.error); });
    void saveFlights(authUserId, flights);
  }, [authUserId, cloudReady, flownToIds, favorites, stationFavorites, pixFavorites, preset, compareForecast, profile, flights]);

  useEffect(() => {
    if (!authUserId) return;
    const messages = subscribeMessages(authUserId, () => {
      void unreadMessageCount(authUserId).then(setUnread);
    });
    const notes = subscribeNotifications(authUserId, (row) => {
      setToast(row.body);
      setToastNote({ body: row.body, challengeId: row.challenge_id });
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try { new Notification(APP_NAME, { body: row.body, lang: 'is' }); } catch { /* optional */ }
      }
    });
    return () => {
      void getSupabase().removeChannel(messages);
      void getSupabase().removeChannel(notes);
    };
  }, [authUserId]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const bump = () => setLayoutToken((token) => token + 1);
    const media = window.matchMedia('(min-width: 1024px)');
    media.addEventListener('change', bump);
    window.addEventListener('resize', bump);
    return () => {
      media.removeEventListener('change', bump);
      window.removeEventListener('resize', bump);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    loadSharedTakeoffs().then(async (result) => {
      if (!alive) return;
      if (result.schemaMissing) {
        setSharedReady(false);
        return;
      }
      const priv = authUserId ? await loadPrivateTakeoffs(authUserId) : { data: [] as typeof result.data, schemaMissing: false, error: '' };
      if (!alive) return;
      const remote = [...result.data, ...(priv.schemaMissing ? [] : priv.data)];
      setCustom((current) => {
        const remoteIds = new Set(remote.map((spot) => spot.id));
        return [...remote, ...current.filter((spot) => !remoteIds.has(spot.id))];
      });
      setSharedReady(true);
    });
    return () => { alive = false; };
  }, [authUserId]);

  useEffect(() => {
    if (!authUserId) {
      setIsAdmin(false);
      setJoinedChallengeIds([]);
      return;
    }
    void loadIsAdmin(authUserId).then(setIsAdmin);
    void loadMyChallengeIds(authUserId).then((result) => setJoinedChallengeIds(result.data));
  }, [authUserId]);

  useEffect(() => {
    if (!authUserId || !sharedReady) return;
    const pending = spotsToMigrate(stored.current.custom, custom);
    if (!pending.length) return;
    void Promise.all(pending.map((spot) => insertPrivateTakeoff({ ...spot, userId: authUserId, visibility: 'private' }, authUserId))).then(async () => {
      const [shared, priv] = await Promise.all([loadSharedTakeoffs(), loadPrivateTakeoffs(authUserId)]);
      if (!shared.schemaMissing) setCustom([...shared.data, ...(priv.schemaMissing ? [] : priv.data)]);
      stored.current = { ...stored.current, custom: [] };
    });
  }, [authUserId, sharedReady]);

  useEffect(() => {
    if (recovery) setUserOpen(true);
  }, [recovery]);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    setForecastError('');
    const cached = loadForecastCache();
    if (cached) {
      const restored = deserializeForecasts(cached);
      if (restored.size) {
        setForecasts(restored);
        setForecastFetchedAt(cached.fetchedAt);
        setForecastStale(true);
      }
    }
    fetchSurfaceForecastsDetailed(spotsRef.current.map((spot) => ({ id: spot.id, lat: spot.lat, lon: spot.lon })), periodPastDays(chartPeriod))
      .then((result) => {
        if (cancel) return;
        setForecasts(result.forecasts);
        const fetchedAt = new Date().toISOString();
        saveForecastCache(result.forecasts, localStorage, fetchedAt);
        setForecastFetchedAt(fetchedAt);
        setForecastStale(false);
        setForecastFallback(result.fallback ? { source: result.source, cloudLimited: result.cloudLimited } : null);
      })
      .catch(() => {
        if (cancel) return;
        const fallback = loadForecastCache();
        const restored = deserializeForecasts(fallback);
        if (restored.size) {
          setForecasts(restored);
          setForecastFetchedAt(fallback?.fetchedAt ?? null);
          setForecastStale(true);
          setForecastError('');
        } else {
          setForecastError(t('forecastFailed'));
        }
      })
      .finally(() => { if (!cancel) setLoading(false); });
    return () => { cancel = true; };
  }, [spotKey, reload, chartPeriod]);

  useEffect(() => {
    let cancel = false;
    setWindForecastError('');
    setWindForecastLoading(true);
    fetchWindForecastGrid(icelandWindGrid())
      .then((data) => {
        if (cancel) return;
        setWindForecast(data);
        setWindForecastError('');
      })
      .catch(() => {
        if (cancel) return;
        setWindForecast(null);
        setWindForecastError(t('windGridFailed'));
      })
      .finally(() => { if (!cancel) setWindForecastLoading(false); });
    return () => { cancel = true; };
  }, [reload]);

  useEffect(() => {
    let cancel = false;
    const pull = () => {
      loadStations().then((rows) => { if (!cancel) setStations(rows); }).catch(() => { if (!cancel) setStations([]); });
    };
    pull();
    const timer = window.setInterval(pull, 10 * 60 * 1000);
    return () => {
      cancel = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    let cancel = false;
    setAtmosphere(null);
    setModelSeries([]);
    setProfileFailed(false);
    Promise.all([
      fetchAtmosphere(selected.lat, selected.lon),
      fetchModels(selected.lat, selected.lon),
    ]).then(([air, models]) => {
      if (cancel) return;
      setAtmosphere(air);
      setModelSeries(models);
    }).catch(() => { if (!cancel) setProfileFailed(true); });
    return () => { cancel = true; };
  }, [selected?.id, selected?.lat, selected?.lon]);

  const areaSpots = useMemo(
    () => spots.filter((spot) => inArea(spot.lat, spot.lon, area)),
    [spots, area],
  );

  const summaries = useMemo(
    () => buildSummaries({ forecasts, areaSpots, favorites, days, thresholds, today, minHours: flightWindows.minHours, allowNight: flightWindows.allowNight, stations, nearbyRadiusKm: flightWindows.nearbyWindRadiusKm, nearbyLimitMs: flightWindows.nearbyWindLimitMs }),
    [forecasts, areaSpots, favorites, days, thresholds, today, flightWindows.minHours, flightWindows.allowNight, stations, flightWindows.nearbyWindRadiusKm, flightWindows.nearbyWindLimitMs],
  );

  const watchSummaries = useMemo(
    () => buildSummaries({ forecasts, areaSpots, favorites, days, thresholds: watchThresholds, today, minHours: flightWindows.minHours, allowNight: flightWindows.allowNight, stations, nearbyRadiusKm: flightWindows.nearbyWindRadiusKm, nearbyLimitMs: flightWindows.nearbyWindLimitMs }),
    [forecasts, areaSpots, favorites, days, watchThresholds, today, flightWindows.minHours, flightWindows.allowNight, stations, flightWindows.nearbyWindRadiusKm, flightWindows.nearbyWindLimitMs],
  );

  const windowCount = flyableWindowCount(summaries, flightWindows.minHours);

  useEffect(() => {
    if (!notify.enabled || !forecasts) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const windows = alertWindows(watchSummaries, notify.minHours);
    if (!windows.length) return;
    const signature = notifySignature(watchSummaries, notify);
    try {
      if (localStorage.getItem(LAST_NOTIFY_KEY) === signature) return;
      localStorage.setItem(LAST_NOTIFY_KEY, signature);
    } catch {
      /* Persistence is optional; still show the alert. */
    }
    const first = windows[0];
    const body = windows.length === 1
      ? `${first.topName ?? 'Tökustaður'} · ${first.from}–${(first.to ?? 0) + 1}`
      : `${windows.length} fljúganlegir gluggar næstu daga`;
    try {
      new Notification(APP_NAME, { body, lang: 'is' });
    } catch {
      /* Some browsers block Notification construction even after permission. */
    }
  }, [notify, forecasts, watchSummaries]);

  function sampleFor(spot: Takeoff) {
    return forecasts?.get(spot.id)?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
  }

  const liveNow = reykjavikNow();
  const viewingNow = day === liveNow.day && hour === liveNow.hour;
  const forecastField = useMemo(
    () => forecastWindStations(windForecast, day, hour),
    [windForecast, day, hour],
  );
  const streamField = useMemo(() => {
    if (viewingNow) return stationsForWind(stations);
    return forecastField;
  }, [viewingNow, stations, forecastField]);
  const selectedWhen = sliderLabel({ day, hour, key: `${day}T${String(hour).padStart(2, '0')}` });

  const rated = useMemo(() => spots.map((spot) => {
    const sample = forecasts?.get(spot.id)?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
    const rating = sample ? rateConditions(sample, spot.sectors, thresholds) : null;
    const nearby = viewingNow ? nearbyStrongWind(spot.lat, spot.lon, stations, Date.now(), { radiusKm: flightWindows.nearbyWindRadiusKm, limitMs: flightWindows.nearbyWindLimitMs }) : null;
    const status = applyNearbyWindLimit(rating?.status ?? ('unknown' as Status), nearby);
    return { spot, sample, rating, nearby, status };
  }), [spots, forecasts, day, hour, thresholds, stations, viewingNow, flightWindows.nearbyWindRadiusKm, flightWindows.nearbyWindLimitMs]);

  const needle = fold(query.trim());
  const visible = rated.filter((row) => {
    if (!takeoffAllowsWindDir(row.spot.sectors, dirFilter)) return false;
    if (needle && row.spot.id !== selected?.id && !fold(row.spot.name).includes(needle)) return false;
    if (onlyFlyable && row.spot.id !== selected?.id && row.status !== 'perfect' && row.status !== 'flyable') return false;
    return true;
  });

  const favoriteVisible = favoritesOnlyMap ? visible.filter((row) => favorites.includes(row.spot.id)) : visible;
  const mapVisible = pixStationsOnly
    ? favoriteVisible.filter((row) => takeoffHasPixWeather(row.spot, stations))
    : favoriteVisible;
  const mapSpots: MapSpot[] = mapVisible.map((row) => ({ ...row.spot, status: row.status }));
  const viewportRows = spotsInBounds(mapVisible, bounds, (row) => row.spot);
  const listRows: ListRow[] = sortSpotRows(viewportRows, favorites, spotSortMode)
    .map((row) => ({ spot: row.spot, status: row.status, wind: row.sample?.wind ?? null, dir: row.sample?.dir ?? null }));

  const current = selected ? rated.find((row) => row.spot.id === selected.id) : undefined;
  const selectedSample = current?.sample ?? (selected ? sampleFor(selected) : null);
  const selectedNearby = current?.nearby ?? (selected && viewingNow ? nearbyStrongWind(selected.lat, selected.lon, stations, Date.now(), { radiusKm: flightWindows.nearbyWindRadiusKm, limitMs: flightWindows.nearbyWindLimitMs }) : null);
  const selectedOnsite = selected && viewingNow ? onsitePixWeather(selected, stations) : null;
  const selectedPix = selected ? takeoffPixWeather(selected, stations) : null;
  const selectedRatingRaw = current?.rating ?? (selected && selectedSample ? rateConditions(selectedSample, selected.sectors, thresholds) : null);
  const selectedRating: Rating | null = selectedRatingRaw
    ? { ...selectedRatingRaw, status: applyNearbyWindLimit(selectedRatingRaw.status, selectedNearby) }
    : selectedNearby
      ? {
        status: 'nogo',
        factors: { wind: 'fail', gust: 'unknown', dir: 'unknown', precip: 'unknown', rh: 'unknown', cloud: 'unknown' },
        cloudBaseAgl: null,
        direction: 'unknown',
      }
      : null;
  const timeline: TimelineHour[] = useMemo(() => {
    if (!selected) return [];
    const forecast = forecasts?.get(selected.id);
    return Array.from({ length: 24 }, (_, hourOfDay) => {
      const sample = forecast?.hours.find((item) => item.time.startsWith(hourKey(day, hourOfDay))) ?? null;
      const rating = sample ? rateConditions(sample, selected.sectors, thresholds) : null;
      return {
        hour: hourOfDay,
        status: rating?.status ?? 'unknown',
        wind: sample?.wind ?? null,
        gust: sample?.gust ?? null,
        dir: sample?.dir ?? null,
      };
    });
  }, [selected, forecasts, day, thresholds]);

  const profileSlot = atmosphere?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
  const elevation = atmosphere?.elevation ?? (selected ? forecasts?.get(selected.id)?.elevation ?? null : null);
  const profileRows = atmosphere ? buildProfile(profileSlot?.levels ?? [], elevation) : null;
  const shear = profileRows ? detectShear(profileRows, elevation) : null;
  const solar = selected ? solarDay(day, selected.lat, selected.lon) : null;
  const selectedRotor = selected && elevationProfile
    ? detectLeeRotor({
      takeoffLat: selected.lat,
      takeoffLon: selected.lon,
      takeoffElevationM: elevationProfile.takeoffElevationM,
      windMs: selectedSample?.wind ?? null,
      fromDeg: selectedSample?.dir ?? null,
      samples: elevationProfile.samples,
      profileRows,
      tempC: selectedSample?.temp ?? profileSlot?.levels.find((level) => level.tempC != null)?.tempC ?? null,
      lapseKPerKm: lapseRateKPerKm(profileSlot?.levels ?? []),
    })
    : null;
  const liveMeasuredMs = selected && viewingNow
    ? (selectedOnsite?.windMs ?? nearestLiveWindMs(selected.lat, selected.lon, stations))
    : null;
  const mapDir = viewingNow && selectedOnsite?.dirDeg != null ? selectedOnsite.dirDeg : (selectedSample?.dir ?? null);

  useEffect(() => {
    if (!selected || selectedSample?.dir == null) {
      setElevationProfile(null);
      return;
    }
    let cancel = false;
    setElevationProfile(null);
    loadElevationProfile(selected.id, selected.lat, selected.lon, selectedSample.dir)
      .then((profile) => { if (!cancel) setElevationProfile(profile); })
      .catch(() => { if (!cancel) setElevationProfile(null); });
    return () => { cancel = true; };
  }, [selected?.id, selected?.lat, selected?.lon, selectedSample?.dir]);

  const models: ModelWind[] = ['ECMWF', 'GFS', 'ICON'].map((label) => {
    const series = modelSeries.find((item) => item.label === label);
    const slot = series?.hours.find((item) => item.time.startsWith(hourKey(day, hour)));
    return { id: label.toLowerCase(), label, wind: slot?.wind ?? null, gust: slot?.gust ?? null, dir: slot?.dir ?? null };
  });

  function choose(id: string) {
    closeFloatingMenus();
    setSelectedId(id);
    setDetailOpen(true);
    setPanToken((token) => token + 1);
    setTab('map');
  }

  function closeDetail() {
    setDetailOpen(false);
  }

  function cancelPicking() {
    if (pickingTakeoff) {
      setPickingTakeoff(false);
      setSettingsOpen(true);
      return;
    }
    if (picking) {
      setPicking(false);
      setFlugOpen(true);
    }
  }

  useOverlayDismiss(picking || pickingTakeoff, cancelPicking, 'map-pick');

  function showRotor() {
    if (!selectedRotor) return;
    setRotor(selectedRotor);
    setRotorToken((token) => token + 1);
    setDetailOpen(false);
  }

  function toggleFavorite(id: string) {
    setFavorites((currentFav) => toggleFavoriteId(currentFav, id));
  }

  function toggleStationFavorite(id: string) {
    setStationFavorites((currentFav) => toggleFavoriteId(currentFav, id));
  }

  function toggleFlown(id: string) {
    setFlownToIds((current) => toggleFlownId(current, id));
  }

  function togglePixFavorite(id: string) {
    setPixFavorites((currentFav) => toggleFavoriteId(currentFav, id));
  }

  function applyFlights(next: FlightRecord[]) {
    const matched = next.map((flight) => attachTakeoff(flight, spotsRef.current));
    setFlights(matched);
    const extra = flownIdsFromFlights(matched);
    if (extra.length) setFlownToIds((current) => [...new Set([...current, ...extra])]);
  }

  function jumpStation(id: string) {
    setShowStations(true);
    setStationFocusId(id);
    setStationFocusToken((token) => token + 1);
    setStationDetailId(id);
    setTab('map');
    setFavOpen(false);
    setDetailOpen(false);
  }

  function openStation(id: string) {
    closeFloatingMenus();
    setStationDetailId(id);
    setDetailOpen(false);
  }

  function onSearchPick(hit: SearchHit) {
    if (hit.kind === 'to') {
      choose(hit.id);
      return;
    }
    jumpStation(hit.id);
  }

  function setSlot(index: number) {
    const slot = slots[index];
    if (!slot) return;
    setDay(slot.day);
    setHour(slot.hour);
  }

  function locate() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((position) => {
      setArea((currentArea) => ({
        ...currentArea,
        mode: 'radius',
        centerLat: position.coords.latitude,
        centerLon: position.coords.longitude,
        centerLabel: 'Mín staðsetning',
      }));
    });
  }

  async function updateNotify(next: NotifyPrefs) {
    if (next.enabled && !notify.enabled) {
      if (typeof Notification === 'undefined') {
        setNotifyNote('Tilkynningar eru ekki í boði í þessum vafra.');
        setNotify({ ...next, enabled: false });
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setNotifyNote('Tilkynningar voru ekki leyfðar.');
        setNotify({ ...next, enabled: false });
        return;
      }
      setNotifyNote('Tilkynningar eru virkar.');
    } else if (!next.enabled) {
      setNotifyNote('');
    }
    setNotify(next);
  }

  const radius = area.mode === 'radius' && area.centerLat != null && area.centerLon != null
    ? { lat: area.centerLat, lon: area.centerLon, km: area.radiusKm }
    : null;

  const daylightLat = selected?.lat ?? 64.9;
  const daylightLon = selected?.lon ?? -18.6;

  const areaControl = (
    <AreaFilterControl
      area={area}
      open={areaOpen}
      picking={picking}
      onToggle={() => setAreaOpen((value) => !value)}
      onClose={() => setAreaOpen(false)}
      onChange={(next) => { setArea(next); if (next.mode !== 'radius') setPicking(false); }}
      onPickMap={() => {
        setArea((currentArea) => ({ ...currentArea, mode: 'radius' }));
        setPicking(true);
        setAreaOpen(false);
        setFlugOpen(false);
        setTab('map');
      }}
      onGps={locate}
    />
  );

  return (
    <div className="shell">
      <header className="top">
        <div className="brand">
          <img className="brand-mark brand-mark-light" src="./brand/vedurgluggi-mark.svg" alt="" width={36} height={36} />
          <img className="brand-mark brand-mark-dark" src="./brand/vedurgluggi-mark-dark.svg" alt="" width={36} height={36} />
          <h1>{APP_NAME}</h1>
        </div>
        <div className="header-actions">
          <LanguageSwitch />
          <button type="button" className="flug-btn" title={FLUGGLUGGAR_HELP} onClick={() => { closeFloatingMenus(); setFlugOpen(true); }}>
            {t('flightWindows')}
            {windowCount > 0 && <span className="flug-badge num">{windowCount}</span>}
          </button>
          <button type="button" className="flug-btn" onClick={() => { closeFloatingMenus(); setPixStationId(null); setPixOpen(true); }}>PIXWeather</button>
          <div className="header-user-wrap">
            <button
              type="button"
              className="flug-btn header-user"
              aria-expanded={authUserId ? userMenuOpen : undefined}
              aria-haspopup={authUserId ? 'menu' : undefined}
              onClick={() => {
                if (!authUserId) {
                  closeFloatingMenus();
                  setUserTab('adgangur');
                  setUserOpen(true);
                  return;
                }
                setUserMenuOpen((value) => {
                  const next = !value;
                  if (next) {
                    setDirOpen(false);
                    setMenuDismiss((token) => token + 1);
                  }
                  return next;
                });
              }}
            >
              {headerAccountLabel({ signedIn: Boolean(authUserId), username: profile.username, displayName: profile.displayName, lang })}
              {unread > 0 && <span className="flug-badge num">{unread}</span>}
            </button>
            {authUserId && userMenuOpen && (
              <UserMenu
                displayName={profile.displayName}
                username={profile.username}
                unread={unread}
                onOpen={(tab: UserMenuTab) => {
                  setUserTab(tab);
                  setUserOpen(true);
                  setUserMenuOpen(false);
                }}
                onSignOut={() => {
                  setUserMenuOpen(false);
                  void signOutCloud().then(() => {
                    setAuthUserId(null);
                    setAuthEmail(null);
                    setUnread(0);
                    setCloudReady(false);
                  });
                }}
                onClose={() => setUserMenuOpen(false)}
              />
            )}
          </div>
          <button
            type="button"
            className="theme-toggle"
            aria-label={theme === 'dagur' ? t('night') : t('day')}
            title={theme === 'dagur' ? t('night') : t('day')}
            onClick={() => setTheme((current) => toggleTheme(current))}
          >
            {theme === 'dagur' ? <Moon /> : <Sun />}
          </button>
          <button type="button" className="ghost header-settings" aria-label={t('settings')} onClick={() => { closeFloatingMenus(); setSettingsOpen(true); }}>
            <Gear />
            <span className="header-settings-label">{t('settings')}</span>
          </button>
        </div>
      </header>

      {forecastError && (
        <p className="banner">
          {forecastError}
          <button type="button" onClick={() => setReload((value) => value + 1)}>{t('retry')}</button>
        </p>
      )}
      {forecastFallback && (
        <p className="banner" role="status">
          {t('fallbackForecast')}: {forecastFallback.source}.
          {forecastFallback.cloudLimited ? ` ${t('fallbackCloud')}` : ''}
        </p>
      )}
      {forecastStale && forecasts && (
        <p className="quiet forecast-stale" role="status">{forecastAgeLabel(forecastFetchedAt, Date.now(), lang)}</p>
      )}
      {toast && (
        <p className="banner toast-banner" role="status">
          {toast}
          {toastNote?.challengeId && authUserId && !joinedChallengeIds.includes(toastNote.challengeId) && (
            <button
              type="button"
              onClick={() => {
                const challengeId = toastNote.challengeId;
                if (!challengeId || !authUserId) return;
                setJoinedChallengeIds((current) => [...current, challengeId]);
                void upsertChallengeEntry(challengeId, authUserId, 0, true);
              }}
            >
              {t('join')}
            </button>
          )}
          <button type="button" onClick={() => { setToast(''); setToastNote(null); }}>{t('close')}</button>
        </p>
      )}

      <div className="stage">
        <section className="card map-card">
          <div className="map-toolbar">
            <div className="tool-group">
              <span className="tool-label">{t('map')}</span>
              <div className="seg tabs" role="tablist" aria-label={t('map')}>
                <button type="button" role="tab" aria-selected={tab === 'map'} onClick={() => setTab('map')}>{t('observations')}</button>
                <button type="button" role="tab" aria-selected={tab === 'wind'} onClick={() => { closeFloatingMenus(); setTab('wind'); }}>{t('windForecast')}</button>
              </div>
            </div>
            {tab === 'map' && (
            <div className="map-toolbar-extra">
              <div className="tool-group">
                <span className="tool-label">{t('layers')}</span>
                <button type="button" className={`pill layer${showStreams ? ' on' : ''}`} aria-pressed={showStreams} onClick={() => setShowStreams((value) => !value)}>{layerLabel(showStreams, t('windStreams'))}</button>
                <button type="button" className={`pill layer${showTo ? ' on' : ''}`} aria-pressed={showTo} onClick={() => setShowTo((value) => !value)}>{layerLabel(showTo, t('takeoffs'))}</button>
                <button type="button" className={`pill layer${showStations ? ' on' : ''}`} aria-pressed={showStations} onClick={() => setShowStations((value) => !value)}>{layerLabel(showStations, t('weatherStations'))}</button>
                <button
                  type="button"
                  className={`pill layer${pixStationsOnly ? ' on' : ''}`}
                  aria-pressed={pixStationsOnly}
                  onClick={() => setPixStationsOnly((value) => !value)}
                >
                  {layerLabel(pixStationsOnly, t('pixOnly'))}
                </button>
                <button
                  type="button"
                  className={`pill layer${favoritesOnlyMap ? ' on' : ''}`}
                  aria-pressed={favoritesOnlyMap}
                  onClick={() => setFavoritesOnlyMap((value) => !value)}
                >
                  {layerLabel(favoritesOnlyMap, t('favoritesOnly'))}
                </button>
                <button
                  type="button"
                  className={`pill layer${showPublicWebcams ? ' on' : ''}`}
                  aria-pressed={showPublicWebcams}
                  onClick={() => setShowPublicWebcams((value) => !value)}
                >
                  {layerLabel(showPublicWebcams, t('webcams'))}
                </button>
              </div>
              <div className="tool-group">
                <span className="tool-label">{t('filters')}</span>
                <button type="button" className="pill go" aria-pressed={onlyFlyable} onClick={() => setOnlyFlyable((value) => !value)}>{t('flyableOnly')}</button>
                <WindDirFilter
                  value={dirFilter}
                  open={dirOpen}
                  onToggle={() => {
                    setDirOpen((value) => {
                      const next = !value;
                      if (next) {
                        setUserMenuOpen(false);
                        setMenuDismiss((token) => token + 1);
                      }
                      return next;
                    });
                  }}
                  onClose={() => setDirOpen(false)}
                  onChange={setDirFilter}
                />
                <button type="button" className={`pill fav-pill${favCount ? ' on' : ''}`} aria-pressed={favOpen} onClick={() => { closeFloatingMenus(); setFavOpen(true); }}>
                  ★ {t('favorites')}{favCount ? ` · ${favCount}` : ''}
                </button>
              </div>
              <MapSearch
                takeoffs={spots}
                stations={stations}
                onPick={onSearchPick}
                dismissToken={menuDismiss}
                onOpen={() => {
                  setDirOpen(false);
                  setUserMenuOpen(false);
                }}
              />
            </div>
            )}
          </div>
          {(picking || pickingTakeoff) && tab === 'map' && (
            <div className="pick-bar">
              <p className="quiet pick-hint">{pickingTakeoff ? t('pickTakeoffHint') : t('pickRadiusHint')}</p>
              <CloseButton onClick={cancelPicking} />
            </div>
          )}
          <div className={`map-split${tab === 'map' ? ' with-list' : ''}`}>
          <div className={`map-wrap${tab === 'wind' ? ' wind-mode' : ''}`}>
            <FlyMap
              spots={mapSpots}
              stations={stations}
              streamField={streamField}
              showTo={showTo}
              showStations={showStations}
              pixStationsOnly={pixStationsOnly}
              showPublicWebcams={showPublicWebcams}
              publicWebcams={PUBLIC_WEBCAMS}
              showStreams={showStreams}
              viewingNow={viewingNow}
              forecastField={forecastField}
              selectedWhen={selectedWhen}
              selectedId={selected?.id ?? null}
              selectedDir={mapDir}
              selectedSectors={selected?.sectors ?? []}
              panToken={panToken}
              resetToken={resetToken}
              visible={tab === 'map'}
              radius={radius}
              picking={picking || pickingTakeoff}
              theme={theme}
              rotor={rotor}
              rotorToken={rotorToken}
              stationFavorites={stationFavorites}
              stationFocusId={stationFocusId}
              stationFocusToken={stationFocusToken}
              flownIds={flownToIds}
              onSelect={choose}
              onStationSelect={openStation}
              layoutToken={layoutToken}
              onBounds={setBounds}
              onHideRotor={() => setRotor(null)}
              onToggleStationFavorite={toggleStationFavorite}
              overlayOpen={overlayOpen}
              onPick={(lat, lon) => {
                if (pickingTakeoff) {
                  setPickedLat(lat);
                  setPickedLon(lon);
                  setPickingTakeoff(false);
                  setSettingsOpen(true);
                  return;
                }
                setArea((currentArea) => ({
                  ...currentArea,
                  mode: 'radius',
                  centerLat: lat,
                  centerLon: lon,
                  centerLabel: 'Velja á korti',
                }));
                setPicking(false);
              }}
            />
            {tab === 'wind' && <VedurPane spot={selected} theme={theme} />}
          </div>
          {tab === 'map' && (
            <SpotList
              rows={listRows}
              selectedId={selected?.id ?? null}
              favorites={favorites}
              flownIds={flownToIds}
              flownCount={flownToIds.filter((id) => spots.some((spot) => spot.id === id)).length}
              totalCount={spots.length}
              query={query}
              onQuery={setQuery}
              onSelect={choose}
              onToggleFavorite={toggleFavorite}
              onToggleFlown={toggleFlown}
              onShowAll={() => setResetToken((token) => token + 1)}
              sortMode={spotSortMode}
              onSortMode={setSpotSortMode}
            />
          )}
          </div>
          {tab === 'map' && !viewingNow && windForecastLoading && !forecastField.length && (
            <p className="quiet forecast-stale" role="status">{t('fetchingMapWind')}</p>
          )}
          {tab === 'map' && !viewingNow && windForecastError && (
            <p className="banner forecast-fail" role="alert">
              {windForecastError} {t('mapWindNote')}
              <button type="button" onClick={() => setReload((value) => value + 1)}>{t('retry')}</button>
            </p>
          )}
          {tab === 'map' && <TimeSlider slots={slots} index={sliderIndex} onIndex={setSlot} day={day} hour={hour} />}
          {loading && tab === 'map' && <p className="quiet loading">{t('fetching')}</p>}
        </section>
      </div>

      <ToDetailModal open={detailOpen && selected != null} title={selected?.name ?? 'Tökustaður'} onClose={closeDetail}>
        <Detail
          spot={selected}
          rating={selectedRating}
          sample={selectedSample}
          elevation={elevation}
          day={day}
          hour={hour}
          timeline={timeline}
          favorite={selected ? favorites.includes(selected.id) : false}
          solar={solar}
          disagree={modelsDisagree(models)}
          onHour={setHour}
          onDay={setDay}
          onToggleFavorite={() => { if (selected) toggleFavorite(selected.id); }}
          rows={profileRows}
          shear={shear}
          profileLoading={!atmosphere && !profileFailed && selected != null}
          profileFailed={profileFailed}
          loading={loading}
          nearbyWindNote={selectedNearby ? nearbyWindReason(selectedNearby, { radiusKm: flightWindows.nearbyWindRadiusKm, limitMs: flightWindows.nearbyWindLimitMs }) : null}
          rotorReady={selectedRotor != null}
          onShowRotor={showRotor}
          onsitePix={selectedPix}
          stations={stations}
          upperAir={Boolean(atmosphere?.pressureLevels)}
          onOpenPix={() => {
            if (!selectedPix) return;
            setPixStationId(selectedPix.id);
            setPixOpen(true);
          }}
          theme={theme}
          compareOn={compareForecast}
          onToggleCompare={() => setCompareForecast((value) => !value)}
          liveMeasuredMs={liveMeasuredMs}
          flown={selected ? flownToIds.includes(selected.id) : false}
          onToggleFlown={() => { if (selected) toggleFlown(selected.id); }}
          flighttrackOn={profile.flighttrackEnabled}
          flightStats={selected ? statsForTakeoff(flights, selected.id) : null}
          friendsHere={selected ? friendsOnTakeoff(selected.id, friendFlights) : []}
          chartPeriod={chartPeriod}
          onChartPeriod={setChartPeriod}
          chartHours={selected ? filterPeriodTimes(forecasts?.get(selected.id)?.hours ?? [], chartPeriod).map((sample) => ({
            hour: Number(sample.time.slice(11, 13)),
            status: rateConditions(sample, selected.sectors, thresholds).status,
            wind: sample.wind,
            gust: sample.gust,
            dir: sample.dir,
            day: sample.time.slice(0, 10),
            time: sample.time,
          })) : []}
          slots={slots}
          sliderIndex={sliderIndex}
          onSlot={setSlot}
          viewingNow={viewingNow}
        />
      </ToDetailModal>

      {(() => {
        const station = stationDetailId ? stations.find((item) => item.id === stationDetailId) ?? null : null;
        if (!station) return null;
        return (
          <StationDetailModal open title={station.name} onClose={() => setStationDetailId(null)}>
            <StationDetail
              station={station}
              theme={theme}
              sectors={nearestStationSectors(station, spots)}
              viewingNow={viewingNow}
              windView={stationWindForTime(station, viewingNow, forecastField)}
              day={day}
              hour={hour}
              slots={slots}
              sliderIndex={sliderIndex}
              onSlot={setSlot}
            />
          </StationDetailModal>
        );
      })()}

      <footer>
        <p>
          {lang === 'en' ? 'Forecast' : 'Spá'}: <a href="https://open-meteo.com/">Open-Meteo</a>.
          {lang === 'en' ? 'Observations' : 'Athuganir'}: <a href="https://www.vedur.is/">Veðurstofa Íslands</a>.
          PIXWeather: <a href="https://pixweather.io">PIXWeather</a>.
          {t('webcams')}: <a href="https://www.vegagerdin.is/">Vegagerðin</a>.
          {t('map')}: <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://opentopomap.org/">OpenTopoMap</a>.
          {t('takeoffs')}: <a href="https://hopp.la/ice/">hopp.la</a>.
          {' '}
          <button type="button" className="texty" onClick={() => setAboutOpen(true)}>{t('about')}</button>
        </p>
      </footer>

      {favOpen && (
        <FavoritesPanel
          takeoffs={spots}
          stations={stations}
          favoriteTakeoffs={favorites}
          favoriteStations={stationFavorites}
          liveWind={(spot) => {
            const onsite = onsitePixWeather(spot, stations);
            return onsite?.windMs ?? nearestLiveWindMs(spot.lat, spot.lon, stations) ?? sampleFor(spot)?.wind ?? null;
          }}
          onJumpTakeoff={(id) => { choose(id); setFavOpen(false); }}
          onJumpStation={jumpStation}
          onRemoveTakeoff={toggleFavorite}
          onRemoveStation={toggleStationFavorite}
          onClose={() => setFavOpen(false)}
        />
      )}

      {flugOpen && (
        <FluggluggarModal
          days={summaries}
          favoritesOnly={favorites.length > 0}
          selectedDay={day}
          lat={daylightLat}
          lon={daylightLon}
          areaControl={areaControl}
          preset={preset}
          override={overrides[preset]}
          windows={flightWindows}
          allowNight={flightWindows.allowNight}
          notify={notify}
          notifyNote={notifyNote}
          takeoffs={spots}
          theme={theme}
          onPreset={(next) => {
            setPreset(next);
            setOverrides((currentOverrides) => ({ ...currentOverrides, [next]: {} }));
            setFlightWindows({ minHours: 2, allowNight: false, nearbyWindRadiusKm: 20, nearbyWindLimitMs: 14 });
          }}
          onOverride={(next: ThresholdOverride) => setOverrides((currentOverrides) => ({ ...currentOverrides, [preset]: next }))}
          onWindows={setFlightWindows}
          onResetLimits={() => {
            setOverrides((currentOverrides) => ({ ...currentOverrides, [preset]: {} }));
            setFlightWindows({ minHours: 2, allowNight: false, nearbyWindRadiusKm: 20, nearbyWindLimitMs: 14 });
          }}
          onNotify={(next) => { void updateNotify(next); }}
          onSelect={(summary) => {
            setDay(summary.day);
            if (summary.bestHour != null) setHour(summary.bestHour);
            if (summary.topId) choose(summary.topId);
            setFlugOpen(false);
            setTab('map');
          }}
          onClose={() => { setFlugOpen(false); setAreaOpen(false); }}
        />
      )}

      {pixOpen && (
        <PixWeatherView
          key={pixStationId ?? 'pix-list'}
          stations={stations}
          favorites={pixFavorites}
          theme={theme}
          takeoffs={spots}
          initialStationId={pixStationId}
          day={day}
          hour={hour}
          slots={slots}
          sliderIndex={sliderIndex}
          viewingNow={viewingNow}
          onSlot={setSlot}
          onToggleFavorite={togglePixFavorite}
          onClose={() => { setPixOpen(false); setPixStationId(null); }}
        />
      )}

      {userOpen && (
        <UserModal
          open={userOpen}
          userId={authUserId}
          email={authEmail}
          schemaNote={schemaNote}
          profile={profile}
          flights={flights}
          takeoffs={spots}
          today={today}
          unread={unread}
          startTab={userTab}
          startFriendId={chatFriendId}
          recovery={recovery}
          onProfile={setProfile}
          onFlights={applyFlights}
          onSignedIn={() => { setUserOpen(false); }}
          onRecoveryDone={() => { setRecovery(false); setUserOpen(false); }}
          onSignedOut={() => { setAuthUserId(null); setAuthEmail(null); setUnread(0); setCloudReady(false); }}
          onClose={() => { setUserOpen(false); setChatFriendId(null); }}
        />
      )}

      {settingsOpen && !pickingTakeoff && (
        <SettingsDialog
          theme={theme}
          custom={custom}
          compareForecast={compareForecast}
          signedIn={Boolean(authUserId)}
          userId={authUserId}
          pickedLat={pickedLat}
          pickedLon={pickedLon}
          onTheme={setTheme}
          isAdmin={isAdmin}
          pendingShared={custom.filter((spot) => spot.status === 'pending' && spot.visibility !== 'private')}
          onApprove={(id) => {
            void setSharedTakeoffStatus(id, 'approved').then(async () => {
              const [shared, priv] = await Promise.all([
                loadSharedTakeoffs(),
                authUserId ? loadPrivateTakeoffs(authUserId) : Promise.resolve({ data: [], schemaMissing: false, error: '' }),
              ]);
              if (!shared.schemaMissing) setCustom([...shared.data, ...(priv.schemaMissing ? [] : priv.data)]);
            });
          }}
          onReject={(id) => {
            void setSharedTakeoffStatus(id, 'rejected').then(async () => {
              const [shared, priv] = await Promise.all([
                loadSharedTakeoffs(),
                authUserId ? loadPrivateTakeoffs(authUserId) : Promise.resolve({ data: [], schemaMissing: false, error: '' }),
              ]);
              if (!shared.schemaMissing) setCustom([...shared.data, ...(priv.schemaMissing ? [] : priv.data)]);
            });
          }}
          onAdd={(spot) => {
            if (!authUserId) return;
            const save = spot.visibility === 'shared' ? insertSharedTakeoff(spot, authUserId) : insertPrivateTakeoff(spot, authUserId);
            void save.then((result) => {
              if (result.schemaMissing) {
                setSchemaNote(result.error);
                setCustom((currentCustom) => [...currentCustom, spot]);
              } else if (result.data) {
                setCustom((currentCustom) => [...currentCustom.filter((item) => item.id !== spot.id), result.data!]);
              } else {
                setSchemaNote(result.error);
              }
              choose(spot.id);
            });
          }}
          onRemove={(id) => {
            if (!authUserId) return;
            void deleteSharedTakeoff(id, authUserId).then((result) => {
              if (result.schemaMissing) setSchemaNote(result.error);
              setCustom((currentCustom) => currentCustom.filter((spot) => spot.id !== id));
              setFavorites((currentFav) => currentFav.filter((item) => item !== id));
              if (selectedId === id) setSelectedId(DEFAULT_SPOT_ID);
            });
          }}
          onCompareForecast={setCompareForecast}
          onPickMap={() => {
            setPickingTakeoff(true);
            setTab('map');
          }}
          onNeedSignIn={() => {
            setSettingsOpen(false);
            setUserTab('adgangur');
            setUserOpen(true);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} />}
    </div>
  );
}
