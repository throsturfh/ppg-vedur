import { useEffect, useMemo, useRef, useState } from 'react';
import { AreaFilterBar } from './components/AreaFilter';
import { DayStrip } from './components/DayStrip';
import { Detail, type TimelineHour } from './components/Detail';
import { FlyMap, type MapSpot } from './components/FlyMap';
import { InstallButton } from './components/InstallButton';
import { SettingsDialog } from './components/SettingsDialog';
import { SpotList, type ListRow } from './components/SpotList';
import { TimeSlider } from './components/TimeSlider';
import { VedurPane } from './components/VedurPane';
import { DEFAULT_SPOT_ID, TAKEOFFS, customTakeoff } from './data/catalog';
import { fold, hourKey, reykjavikNow, upcomingDays } from './lib/format';
import { icelandGrid } from './lib/grid';
import { slotIndex, upcomingHours } from './lib/hours';
import { modelsDisagree, type ModelWind } from './lib/models';
import type { FieldSample } from './lib/overlay';
import { buildProfile, detectShear } from './lib/profile';
import { PRESETS, applyOverride, rateConditions } from './lib/rating';
import { inArea, type AreaFilter } from './lib/regions';
import { parseDeepLink } from './lib/share';
import { hourIsDaylight, solarDay } from './lib/solar';
import { loadStore, saveStore, type CustomSpot } from './lib/storage';
import { summarizeDays, type HourPoint } from './lib/windows';
import type { OverlayMode } from './map/weatherLayer';
import { fetchAtmosphere, fetchGridForecast, fetchModels, fetchSurfaceForecasts, type Atmosphere, type GridForecast, type ModelSeries } from './services/openmeteo';
import { loadStations } from './services/stations';
import type { PresetId, StationObservation, Status, Takeoff, ThresholdOverride } from './types';

const PRESET_LABEL: Record<PresetId, string> = {
  kennsla: 'Kennsla',
  byrjandi: 'Byrjandi',
  medal: 'Meðal',
  lengra: 'Lengra komnir',
};

const STATUS_ORDER: Record<Status, number> = {
  perfect: 0,
  flyable: 1,
  marginal: 2,
  nogo: 3,
  unknown: 4,
};

type Tab = 'map' | 'wind';

const GRID = icelandGrid();

export default function App() {
  const stored = useRef(loadStore());
  const now = useRef(reykjavikNow());
  const link = useRef(typeof window === 'undefined' ? { spot: null, day: null, hour: null } : parseDeepLink(window.location.search));
  const [preset, setPreset] = useState<PresetId>(stored.current.preset);
  const [overrides, setOverrides] = useState(stored.current.overrides);
  const [favorites, setFavorites] = useState<string[]>(stored.current.favorites);
  const [custom, setCustom] = useState<CustomSpot[]>(stored.current.custom);
  const [selectedId, setSelectedId] = useState(link.current.spot ?? stored.current.selectedId ?? DEFAULT_SPOT_ID);
  const [panToken, setPanToken] = useState(0);
  const [day, setDay] = useState(link.current.day ?? now.current.day);
  const [hour, setHour] = useState(link.current.hour ?? now.current.hour);
  const [onlyFlyable, setOnlyFlyable] = useState(false);
  const [showTo, setShowTo] = useState(true);
  const [showStations, setShowStations] = useState(true);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('map');
  const [overlay, setOverlay] = useState<OverlayMode>('wind');
  const [area, setArea] = useState<AreaFilter>(stored.current.area);
  const [picking, setPicking] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [forecasts, setForecasts] = useState<Awaited<ReturnType<typeof fetchSurfaceForecasts>> | null>(null);
  const [forecastError, setForecastError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [stations, setStations] = useState<StationObservation[]>([]);
  const [atmosphere, setAtmosphere] = useState<Atmosphere | null>(null);
  const [modelSeries, setModelSeries] = useState<ModelSeries[]>([]);
  const [profileFailed, setProfileFailed] = useState(false);
  const [grid, setGrid] = useState<GridForecast[]>([]);

  const spots = useMemo(() => [...TAKEOFFS, ...custom.map(customTakeoff)], [custom]);
  const spotKey = spots.map((spot) => `${spot.id}:${spot.lat.toFixed(4)}:${spot.lon.toFixed(4)}`).join('|');
  const spotsRef = useRef(spots);
  spotsRef.current = spots;

  const today = reykjavikNow().day;
  const days = useMemo(() => upcomingDays(7, today), [today]);
  const slots = useMemo(() => upcomingHours(72, now.current), []);
  const thresholds = useMemo(() => applyOverride(PRESETS[preset], overrides[preset]), [preset, overrides]);
  const selected = spots.find((spot) => spot.id === selectedId) ?? spots[0] ?? null;
  const sliderIndex = Math.max(0, slotIndex(slots, day, hour));

  useEffect(() => {
    saveStore({ preset, overrides, favorites, custom, selectedId: selected?.id ?? null, area });
  }, [preset, overrides, favorites, custom, selected, area]);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    setForecastError('');
    fetchSurfaceForecasts(spotsRef.current.map((spot) => ({ id: spot.id, lat: spot.lat, lon: spot.lon })))
      .then((data) => { if (!cancel) setForecasts(data); })
      .catch(() => { if (!cancel) setForecastError('Ekki tókst að sækja spá.'); })
      .finally(() => { if (!cancel) setLoading(false); });
    return () => { cancel = true; };
  }, [spotKey, reload]);

  useEffect(() => {
    let cancel = false;
    fetchGridForecast(GRID).then((rows) => { if (!cancel) setGrid(rows); }).catch(() => { if (!cancel) setGrid([]); });
    return () => { cancel = true; };
  }, [reload]);

  useEffect(() => {
    let cancel = false;
    loadStations().then((rows) => { if (!cancel) setStations(rows); }).catch(() => { if (!cancel) setStations([]); });
    return () => { cancel = true; };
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

  const summaries = useMemo(() => {
    const pool = areaSpots;
    const focus = new Set(favorites.length ? favorites.filter((id) => pool.some((spot) => spot.id === id)) : pool.map((spot) => spot.id));
    if (!forecasts) {
      return days.map((item) => ({
        day: item, status: 'unknown' as Status, from: null, to: null, bestHour: null, topId: null, topName: null, workingCount: 0,
      }));
    }
    const names = new Map(pool.map((spot) => [spot.id, spot.name]));
    const points: HourPoint[] = [];
    for (const spot of pool) {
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
          status: rateConditions(sample, spot.sectors, thresholds).status,
          wind: sample.wind,
          daylight: hourIsDaylight(sampleHour, daySolar),
        });
      }
    }
    return summarizeDays(days, points, names);
  }, [forecasts, areaSpots, favorites, days, thresholds, today]);

  function sampleFor(spot: Takeoff) {
    return forecasts?.get(spot.id)?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
  }

  const rated = useMemo(() => areaSpots.map((spot) => {
    const sample = forecasts?.get(spot.id)?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
    const rating = sample ? rateConditions(sample, spot.sectors, thresholds) : null;
    return { spot, sample, rating, status: rating?.status ?? ('unknown' as Status) };
  }), [areaSpots, forecasts, day, hour, thresholds]);

  const needle = fold(query.trim());
  const visible = rated.filter((row) => {
    if (needle && row.spot.id !== selected?.id && !fold(row.spot.name).includes(needle)) return false;
    if (onlyFlyable && row.spot.id !== selected?.id && row.status !== 'perfect' && row.status !== 'flyable') return false;
    return true;
  });

  const mapSpots: MapSpot[] = visible.map((row) => ({ ...row.spot, status: row.status }));
  const listRows: ListRow[] = visible
    .slice()
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.spot.name.localeCompare(b.spot.name, 'is'))
    .map((row) => ({ spot: row.spot, status: row.status, wind: row.sample?.wind ?? null, dir: row.sample?.dir ?? null }));

  const current = selected ? rated.find((row) => row.spot.id === selected.id) : undefined;
  const selectedSample = current?.sample ?? (selected ? sampleFor(selected) : null);
  const selectedRating = current?.rating ?? (selected && selectedSample ? rateConditions(selectedSample, selected.sectors, thresholds) : null);
  const timeline: TimelineHour[] = useMemo(() => {
    if (!selected) return [];
    const forecast = forecasts?.get(selected.id);
    return Array.from({ length: 24 }, (_, hourOfDay) => {
      const sample = forecast?.hours.find((item) => item.time.startsWith(hourKey(day, hourOfDay))) ?? null;
      const rating = sample ? rateConditions(sample, selected.sectors, thresholds) : null;
      return { hour: hourOfDay, status: rating?.status ?? 'unknown', wind: sample?.wind ?? null, dir: sample?.dir ?? null };
    });
  }, [selected, forecasts, day, thresholds]);

  const field: FieldSample[] = useMemo(() => {
    const key = hourKey(day, hour);
    return grid.map((point) => {
      const sample = point.hours.find((item) => item.time.startsWith(key));
      return {
        lat: point.lat,
        lon: point.lon,
        wind: sample?.wind ?? null,
        dir: sample?.dir ?? null,
        precip: sample?.precip ?? null,
      };
    });
  }, [grid, day, hour]);

  const profileSlot = atmosphere?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
  const elevation = atmosphere?.elevation ?? (selected ? forecasts?.get(selected.id)?.elevation ?? null : null);
  const profileRows = atmosphere ? buildProfile(profileSlot?.levels ?? [], elevation) : null;
  const shear = profileRows ? detectShear(profileRows, elevation) : null;
  const solar = selected ? solarDay(day, selected.lat, selected.lon) : null;

  const models: ModelWind[] = ['ECMWF', 'GFS', 'ICON'].map((label) => {
    const series = modelSeries.find((item) => item.label === label);
    const slot = series?.hours.find((item) => item.time.startsWith(hourKey(day, hour)));
    return { id: label.toLowerCase(), label, wind: slot?.wind ?? null, gust: slot?.gust ?? null, dir: slot?.dir ?? null };
  });

  function choose(id: string) {
    setSelectedId(id);
    setPanToken((token) => token + 1);
  }

  function toggleFavorite(id: string) {
    setFavorites((currentFav) => currentFav.includes(id) ? currentFav.filter((item) => item !== id) : [...currentFav, id]);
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

  const radius = area.mode === 'radius' && area.centerLat != null && area.centerLon != null
    ? { lat: area.centerLat, lon: area.centerLon, km: area.radiusKm }
    : null;

  return (
    <div className="shell">
      <header className="top">
        <h1>PPG Veður</h1>
        <div className="presets" role="group" aria-label="Reynsla">
          {(Object.keys(PRESET_LABEL) as PresetId[]).map((id) => (
            <button key={id} type="button" aria-pressed={preset === id} onClick={() => setPreset(id)}>{PRESET_LABEL[id]}</button>
          ))}
        </div>
        <button type="button" onClick={() => setSettingsOpen(true)}>Stillingar</button>
        <InstallButton />
      </header>

      <DayStrip
        days={summaries}
        favoritesOnly={favorites.length > 0}
        selectedDay={day}
        onSelect={(summary) => {
          setDay(summary.day);
          if (summary.bestHour != null) setHour(summary.bestHour);
          if (summary.topId) choose(summary.topId);
        }}
      />

      {forecastError && (
        <p className="banner">
          {forecastError}
          <button type="button" onClick={() => setReload((value) => value + 1)}>Reyna aftur</button>
        </p>
      )}

      <div className="stage">
        <section className="card map-card">
          <div className="tabs" role="tablist" aria-label="Kort">
            <button type="button" role="tab" aria-selected={tab === 'map'} onClick={() => setTab('map')}>Kort</button>
            <button type="button" role="tab" aria-selected={tab === 'wind'} onClick={() => setTab('wind')}>Vindkort</button>
          </div>
          {tab === 'map' && (
            <>
              <div className="toolbar">
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Leita" aria-label="Leita að stað" type="search" />
                <button type="button" className="go" aria-pressed={onlyFlyable} onClick={() => setOnlyFlyable((value) => !value)}>Bara fljúganleg</button>
                <button type="button" aria-pressed={showTo} onClick={() => setShowTo((value) => !value)}>Tökustaðir</button>
                <button type="button" aria-pressed={showStations} onClick={() => setShowStations((value) => !value)}>Veðurstöðvar</button>
              </div>
              <div className="toolbar overlay-bar">
                <div className="switcher" role="group" aria-label="Yfirlag">
                  <button type="button" aria-pressed={overlay === 'wind'} onClick={() => setOverlay('wind')}>Vindur</button>
                  <button type="button" aria-pressed={overlay === 'precip'} onClick={() => setOverlay('precip')}>Úrkoma</button>
                  <button type="button" aria-pressed={overlay === 'off'} onClick={() => setOverlay('off')}>Slökkt</button>
                </div>
              </div>
              <AreaFilterBar
                area={area}
                spots={spots}
                selected={selected}
                picking={picking}
                onChange={(next) => { setArea(next); setPicking(false); }}
                onPickMap={() => setPicking((value) => !value)}
                onGps={locate}
              />
            </>
          )}
          <div className="map-wrap">
            <FlyMap
              spots={mapSpots}
              stations={stations}
              showTo={showTo}
              showStations={showStations}
              selectedId={selected?.id ?? null}
              selectedDir={selectedSample?.dir ?? null}
              selectedSectors={selected?.sectors ?? []}
              panToken={panToken}
              visible={tab === 'map'}
              overlay={overlay}
              field={field}
              radius={radius}
              picking={picking}
              onSelect={choose}
              onPick={(lat, lon) => {
                setArea((currentArea) => ({
                  ...currentArea,
                  mode: 'radius',
                  centerLat: lat,
                  centerLon: lon,
                  centerLabel: 'Punktur á korti',
                }));
                setPicking(false);
              }}
            />
            {tab === 'map' && overlay !== 'off' && (
              <div className="legend" aria-hidden="true">
                {overlay === 'wind' ? (
                  <>
                    <span>m/s</span>
                    <i className="w0" /><i className="w1" /><i className="w2" /><i className="w3" /><i className="w4" /><i className="w5" />
                    <span>0</span><span>4</span><span>8</span><span>12+</span>
                  </>
                ) : (
                  <>
                    <span>mm/klst</span>
                    <i className="p0" /><i className="p1" /><i className="p2" /><i className="p3" />
                    <span>0</span><span>1</span><span>2,5+</span>
                  </>
                )}
              </div>
            )}
          </div>
          {tab === 'wind' && <VedurPane spot={selected} />}
          {tab === 'map' && <TimeSlider slots={slots} index={sliderIndex} onIndex={setSlot} />}
          {tab === 'map' && (
            <SpotList
              rows={listRows}
              selectedId={selected?.id ?? null}
              favorites={favorites}
              onSelect={choose}
              onToggleFavorite={toggleFavorite}
            />
          )}
          {loading && tab === 'map' && <p className="quiet loading">Sæki gögn…</p>}
        </section>

        <Detail
          spot={selected}
          presetLabel={PRESET_LABEL[preset]}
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
          onToggleFavorite={() => { if (selected) toggleFavorite(selected.id); }}
          rows={profileRows}
          shear={shear}
          profileLoading={!atmosphere && !profileFailed && selected != null}
          profileFailed={profileFailed}
          loading={loading}
        />
      </div>

      <footer>
        <p>
          Spá: <a href="https://open-meteo.com/">Open-Meteo</a>.
          Athuganir: <a href="https://www.vedur.is/">Veðurstofa Íslands</a>.
          Kort: <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://opentopomap.org/">OpenTopoMap</a>.
          Tökustaðir: <a href="https://hopp.la/ice/">hopp.la</a>.
        </p>
      </footer>

      {settingsOpen && (
        <SettingsDialog
          preset={preset}
          override={overrides[preset]}
          custom={custom}
          onPreset={setPreset}
          onOverride={(next: ThresholdOverride) => setOverrides((currentOverrides) => ({ ...currentOverrides, [preset]: next }))}
          onReset={() => setOverrides((currentOverrides) => ({ ...currentOverrides, [preset]: {} }))}
          onAdd={(spot) => {
            setCustom((currentCustom) => [...currentCustom, spot]);
            choose(spot.id);
          }}
          onRemove={(id) => {
            setCustom((currentCustom) => currentCustom.filter((spot) => spot.id !== id));
            setFavorites((currentFav) => currentFav.filter((item) => item !== id));
            if (selectedId === id) setSelectedId(DEFAULT_SPOT_ID);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
