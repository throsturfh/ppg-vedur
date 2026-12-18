import { useEffect, useMemo, useRef, useState } from 'react';
import { DayStrip } from './components/DayStrip';
import { Detail, type TimelineHour } from './components/Detail';
import { FlyMap, type MapSpot } from './components/FlyMap';
import { InstallButton } from './components/InstallButton';
import { SettingsDialog } from './components/SettingsDialog';
import { SpotList, type ListRow } from './components/SpotList';
import { VedurPane } from './components/VedurPane';
import { DEFAULT_SPOT_ID, TAKEOFFS, customTakeoff } from './data/catalog';
import { fold, hourKey, reykjavikNow, upcomingDays } from './lib/format';
import { modelsDisagree, type ModelWind } from './lib/models';
import { buildProfile, detectShear } from './lib/profile';
import { PRESETS, applyOverride, rateConditions } from './lib/rating';
import { loadStore, saveStore, type CustomSpot } from './lib/storage';
import { WINDOW_HOURS, summarizeDays, type HourPoint } from './lib/windows';
import { fetchAtmosphere, fetchModels, fetchSurfaceForecasts, type Atmosphere, type ModelSeries } from './services/openmeteo';
import { loadStations } from './services/stations';
import type { PresetId, StationObservation, Status, Takeoff, ThresholdOverride } from './types';

const PRESET_LABEL: Record<PresetId, string> = {
  kennsla: 'Kennsla',
  midlungs: 'Miðlungs',
  reyndur: 'Reyndur',
};

const STATUS_ORDER: Record<Status, number> = {
  perfect: 0,
  flyable: 1,
  marginal: 2,
  nogo: 3,
  unknown: 4,
};

type Tab = 'map' | 'wind' | 'rain';

export default function App() {
  const stored = useRef(loadStore());
  const now = useRef(reykjavikNow());
  const [preset, setPreset] = useState<PresetId>(stored.current.preset);
  const [overrides, setOverrides] = useState(stored.current.overrides);
  const [favorites, setFavorites] = useState<string[]>(stored.current.favorites);
  const [custom, setCustom] = useState<CustomSpot[]>(stored.current.custom);
  const [selectedId, setSelectedId] = useState(stored.current.selectedId ?? DEFAULT_SPOT_ID);
  const [panToken, setPanToken] = useState(0);
  const [day, setDay] = useState(now.current.day);
  const [hour, setHour] = useState(now.current.hour);
  const [onlyFlyable, setOnlyFlyable] = useState(false);
  const [showTo, setShowTo] = useState(true);
  const [showStations, setShowStations] = useState(true);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('map');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [forecasts, setForecasts] = useState<Awaited<ReturnType<typeof fetchSurfaceForecasts>> | null>(null);
  const [forecastError, setForecastError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [stations, setStations] = useState<StationObservation[]>([]);
  const [atmosphere, setAtmosphere] = useState<Atmosphere | null>(null);
  const [modelSeries, setModelSeries] = useState<ModelSeries[]>([]);
  const [profileFailed, setProfileFailed] = useState(false);

  const spots = useMemo(() => [...TAKEOFFS, ...custom.map(customTakeoff)], [custom]);
  const spotKey = spots.map((spot) => `${spot.id}:${spot.lat.toFixed(4)}:${spot.lon.toFixed(4)}`).join('|');
  const spotsRef = useRef(spots);
  spotsRef.current = spots;

  const today = reykjavikNow().day;
  const days = useMemo(() => upcomingDays(7, today), [today]);
  const thresholds = useMemo(() => applyOverride(PRESETS[preset], overrides[preset]), [preset, overrides]);
  const selected = spots.find((spot) => spot.id === selectedId) ?? spots[0] ?? null;

  useEffect(() => {
    saveStore({ preset, overrides, favorites, custom, selectedId: selected?.id ?? null });
  }, [preset, overrides, favorites, custom, selected]);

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

  const summaries = useMemo(() => {
    const focus = new Set(favorites.length ? favorites.filter((id) => spots.some((spot) => spot.id === id)) : spots.map((spot) => spot.id));
    if (!forecasts) {
      return days.map((item) => ({
        day: item, status: 'unknown' as Status, from: null, to: null, bestHour: null, topId: null, topName: null, workingCount: 0,
      }));
    }
    const names = new Map(spots.map((spot) => [spot.id, spot.name]));
    const points: HourPoint[] = [];
    for (const spot of spots) {
      if (!focus.has(spot.id)) continue;
      const forecast = forecasts.get(spot.id);
      if (!forecast) continue;
      for (const sample of forecast.hours) {
        const sampleDay = sample.time.slice(0, 10);
        const sampleHour = Number(sample.time.slice(11, 13));
        if (!days.includes(sampleDay) || !WINDOW_HOURS.includes(sampleHour)) continue;
        points.push({
          spotId: spot.id,
          day: sampleDay,
          hour: sampleHour,
          status: rateConditions(sample, spot.sectors, thresholds).status,
          wind: sample.wind,
        });
      }
    }
    return summarizeDays(days, points, names);
  }, [forecasts, spots, favorites, days, thresholds]);

  function sampleFor(spot: Takeoff) {
    return forecasts?.get(spot.id)?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
  }

  const rated = useMemo(() => spots.map((spot) => {
    const sample = forecasts?.get(spot.id)?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
    const rating = sample ? rateConditions(sample, spot.sectors, thresholds) : null;
    return { spot, sample, rating, status: rating?.status ?? ('unknown' as Status) };
  }), [spots, forecasts, day, hour, thresholds]);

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
  const timeline: TimelineHour[] = useMemo(() => {
    if (!selected) return [];
    const forecast = forecasts?.get(selected.id);
    return Array.from({ length: 24 }, (_, hourOfDay) => {
      const sample = forecast?.hours.find((item) => item.time.startsWith(hourKey(day, hourOfDay))) ?? null;
      const rating = sample ? rateConditions(sample, selected.sectors, thresholds) : null;
      return { hour: hourOfDay, status: rating?.status ?? 'unknown', wind: sample?.wind ?? null, dir: sample?.dir ?? null };
    });
  }, [selected, forecasts, day, thresholds]);

  const profileSlot = atmosphere?.hours.find((item) => item.time.startsWith(hourKey(day, hour))) ?? null;
  const elevation = atmosphere?.elevation ?? (selected ? forecasts?.get(selected.id)?.elevation ?? null : null);
  const profileRows = atmosphere ? buildProfile(profileSlot?.levels ?? [], elevation) : null;
  const shear = profileRows ? detectShear(profileRows, elevation) : null;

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
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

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
            <button type="button" role="tab" aria-selected={tab === 'rain'} onClick={() => setTab('rain')}>Úrkomukort</button>
          </div>
          {tab === 'map' && (
            <div className="toolbar">
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Leita" aria-label="Leita að stað" type="search" />
              <button type="button" className="go" aria-pressed={onlyFlyable} onClick={() => setOnlyFlyable((value) => !value)}>Bara fljúganleg</button>
              <button type="button" aria-pressed={showTo} onClick={() => setShowTo((value) => !value)}>Tökustaðir</button>
              <button type="button" aria-pressed={showStations} onClick={() => setShowStations((value) => !value)}>Veðurstöðvar</button>
            </div>
          )}
          <FlyMap
            spots={mapSpots}
            stations={stations}
            showTo={showTo}
            showStations={showStations}
            selectedId={selected?.id ?? null}
            panToken={panToken}
            visible={tab === 'map'}
            onSelect={choose}
          />
          {tab === 'wind' && <VedurPane kind="wind" spot={selected} />}
          {tab === 'rain' && <VedurPane kind="precipitation" spot={selected} />}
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
          rating={current?.rating ?? null}
          sample={current?.sample ?? (selected ? sampleFor(selected) : null)}
          elevation={elevation}
          day={day}
          hour={hour}
          timeline={timeline}
          favorite={selected ? favorites.includes(selected.id) : false}
          onHour={setHour}
          onToggleFavorite={() => { if (selected) toggleFavorite(selected.id); }}
          rows={profileRows}
          shear={shear}
          profileLoading={!atmosphere && !profileFailed && selected != null}
          profileFailed={profileFailed}
          models={models}
          disagree={modelsDisagree(models)}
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
          onOverride={(next: ThresholdOverride) => setOverrides((current) => ({ ...current, [preset]: next }))}
          onReset={() => setOverrides((current) => ({ ...current, [preset]: {} }))}
          onAdd={(spot) => {
            setCustom((current) => [...current, spot]);
            choose(spot.id);
          }}
          onRemove={(id) => {
            setCustom((current) => current.filter((spot) => spot.id !== id));
            setFavorites((current) => current.filter((item) => item !== id));
            if (selectedId === id) setSelectedId(DEFAULT_SPOT_ID);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
