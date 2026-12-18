import { useEffect, useMemo, useState } from "react";
import { Aloft } from "./components/Aloft";
import { Briefing } from "./components/Briefing";
import { Factors } from "./components/Factors";
import { MapPanel } from "./components/MapPanel";
import { Models } from "./components/Models";
import { SpotPanel } from "./components/SpotPanel";
import { ThresholdDialog } from "./components/ThresholdDialog";
import { Timeline } from "./components/Timeline";
import { WindArrow } from "./components/WindArrow";
import { PRESET_BLURB, PRESET_LABEL, PRESET_ORDER, DEFAULT_THRESHOLDS } from "./data/presets";
import { SPOTS, applySector } from "./data/spots";
import { useWeather } from "./hooks/useWeather";
import { fmt, fmtSpeed, isNum, unitLabel } from "./lib/format";
import { buildShear } from "./lib/shear";
import { levelLabel, rateHour, summarizeWindows } from "./lib/rating";
import { loadSettings, saveSettings } from "./lib/storage";
import { addDays, dayChip, formatFetched, hourKey, icelandNow, isPastHour, weekdayLong } from "./lib/time";
import { compass, sameSector, sectorLabel } from "./lib/wind";
import type { AloftId, ModelId, Sector, Settings, Spot, Thresholds } from "./types";

export function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [thresholdsOpen, setThresholdsOpen] = useState(false);
  const [date, setDate] = useState(() => icelandNow().iso);
  const [hour, setHour] = useState(() => icelandNow().hour);
  const clock = icelandNow();

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const spots = useMemo(
    () => [...SPOTS.map((spot) => applySector(spot, settings.sectorOverrides)), ...settings.customSpots],
    [settings.customSpots, settings.sectorOverrides],
  );
  const spot = spots.find((item) => item.id === settings.spotId) ?? SPOTS[0];
  const thresholds = settings.thresholds[settings.presetId];
  const weather = useWeather(spot.lat, spot.lon);

  useEffect(() => {
    if (!spots.some((item) => item.id === settings.spotId) && spots[0]) {
      setSettings((current) => ({ ...current, spotId: spots[0].id }));
    }
  }, [settings.spotId, spots]);

  const day = useMemo(() => {
    const bundle = weather.bundle;
    const chosen = bundle?.surface.find((model) => model.id === settings.primaryModel);
    const primary = chosen?.status === "ok" ? chosen : undefined;
    const chosenAloft = bundle?.aloft.find((model) => model.id === settings.aloftModel);
    const aloft = chosenAloft?.status === "ok" ? chosenAloft : undefined;
    return Array.from({ length: 24 }, (_, hourOfDay) => {
      const key = hourKey(date, hourOfDay);
      const point = primary?.hours.find((item) => item.time === key) ?? null;
      const peers = (bundle?.surface ?? []).map((model) => {
        const row = model.hours.find((item) => item.time === key);
        return { label: model.label, speed: row?.wind_speed_10m ?? null, direction: row?.wind_direction_10m ?? null };
      });
      const aloftHour = aloft?.hours.find((item) => item.time === key) ?? null;
      const shear = buildShear(aloftHour, aloft?.elevation ?? null, thresholds.shearSpeedMarginal, thresholds.shearDirMarginal);
      const rating = rateHour({
        hour: point,
        sector: spot.sector,
        thresholds,
        presetLabel: PRESET_LABEL[settings.presetId],
        unit: settings.unit,
        peers,
        shear,
      });
      return {
        hour: hourOfDay,
        past: isPastHour(date, hourOfDay, clock),
        point,
        rating,
        shear,
        primary,
        aloft,
      };
    });
  }, [weather.bundle, date, settings.primaryModel, settings.aloftModel, settings.presetId, settings.unit, thresholds, spot, clock.iso, clock.hour]);

  const selected = day.find((item) => item.hour === hour) ?? day[0];
  const windows = summarizeWindows(day.map((item) => item.rating.level));
  const requested = weather.bundle?.surface.find((model) => model.id === settings.primaryModel);
  const awaiting = weather.loading && !weather.bundle;
  const sunModel =
    weather.bundle?.surface.find((model) => model.id === "ecmwf" && model.status === "ok") ??
    weather.bundle?.surface.find((model) => model.status === "ok");
  const sun = sunModel?.sun.find((item) => item.date === date) ?? null;
  const dates = Array.from({ length: 8 }, (_, index) => addDays(clock.iso, index));

  function patch(partial: Partial<Settings>) {
    setSettings((current) => ({ ...current, ...partial }));
  }

  function saveSpot(next: Spot) {
    setSettings((current) => {
      const exists = current.customSpots.some((item) => item.id === next.id);
      const customSpots = exists
        ? current.customSpots.map((item) => (item.id === next.id ? next : item))
        : [...current.customSpots, next];
      return { ...current, customSpots, spotId: next.id };
    });
    setPickerOpen(false);
  }

  function saveSector(id: string, sector: Sector) {
    const original = SPOTS.find((item) => item.id === id);
    setSettings((current) => {
      const sectorOverrides = { ...current.sectorOverrides };
      if (original && sameSector(original.sector, sector)) delete sectorOverrides[id];
      else sectorOverrides[id] = sector;
      return { ...current, sectorOverrides };
    });
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="36" height="36" />
          <div>
            <p className="eyebrow">Svifvængir og paramotor</p>
            <h1>PPG Veður</h1>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="btn ghost only-mobile" onClick={() => setPickerOpen(true)}>
            Staðir
          </button>
          <div className="seg" role="group" aria-label="Eining vinds">
            <button type="button" aria-pressed={settings.unit === "ms"} onClick={() => patch({ unit: "ms" })}>
              m/s
            </button>
            <button type="button" aria-pressed={settings.unit === "kt"} onClick={() => patch({ unit: "kt" })}>
              kt
            </button>
          </div>
          <button type="button" className="btn" onClick={weather.reload} disabled={weather.loading}>
            {weather.loading ? "Sæki…" : "Endurnýja"}
          </button>
        </div>
      </header>

      <div className="layout">
        <aside className={pickerOpen ? "side open" : "side"}>
          <button type="button" className="btn ghost only-mobile close-picker" onClick={() => setPickerOpen(false)}>
            Loka staðalista
          </button>
          <SpotPanel
            spots={spots}
            selectedId={spot.id}
            favorites={settings.favorites}
            onSelect={(id) => {
              patch({ spotId: id });
              setPickerOpen(false);
            }}
            onToggleFavorite={(id) =>
              patch({
                favorites: settings.favorites.includes(id)
                  ? settings.favorites.filter((item) => item !== id)
                  : [...settings.favorites, id],
              })
            }
            onSave={saveSpot}
            onDelete={(id) =>
              setSettings((current) => ({
                ...current,
                customSpots: current.customSpots.filter((item) => item.id !== id),
                favorites: current.favorites.filter((item) => item !== id),
                spotId: current.spotId === id ? SPOTS[0].id : current.spotId,
              }))
            }
            onSaveSector={saveSector}
          />
        </aside>

        <main>
          <section className="hero" data-level={awaiting ? "ENGIN GÖGN" : (selected?.rating.level ?? "ENGIN GÖGN")}>
            <div className="hero-copy">
              <p className="eyebrow">{PRESET_LABEL[settings.presetId]}</p>
              <p className="rating-word">{awaiting ? "Sæki…" : (selected?.rating.level ?? "ENGIN GÖGN")}</p>
              <p className="rating-meaning">{awaiting ? "Bíð eftir lifandi svari" : selected ? levelLabel(selected.rating.level) : "Engin gögn"}</p>
              <p className="summary">
                {awaiting ? "Engin tala er sýnd fyrr en svar berst frá veðurlíkönunum." : (selected?.rating.summary ?? weather.problem ?? "Engin tala er sýnd fyrr en svar berst.")}
              </p>
              {requested?.status === "error" && (
                <p className="callout">
                  {requested.label}: {requested.message} Veldu annað líkan í töflunni til að reikna einkunn.
                </p>
              )}
              {selected?.past && <p className="callout">Þessi klukkustund er liðin. Tölurnar eru úr veðurlíkani, ekki athugun.</p>}
            </div>
            <div className="hero-readout">
              <div className="wind-readout">
                <WindArrow direction={selected?.point?.wind_direction_10m ?? null} size={42} />
                <div>
                  <strong>
                    {fmtSpeed(selected?.point?.wind_speed_10m, settings.unit)} <small>{unitLabel(settings.unit)}</small>
                  </strong>
                  <span>
                    {isNum(selected?.point?.wind_direction_10m)
                      ? `frá ${compass(selected.point.wind_direction_10m)} ${fmt(selected.point.wind_direction_10m, 0)}°`
                      : "átt vantar"}
                    {isNum(selected?.point?.wind_gusts_10m)
                      ? ` · hviða ${fmtSpeed(selected.point.wind_gusts_10m, settings.unit)}`
                      : ""}
                  </span>
                </div>
              </div>
              <dl>
                <div>
                  <dt>Staður</dt>
                  <dd>
                    {spot.name}
                    <small>
                      {spot.lat.toFixed(3)}, {spot.lon.toFixed(3)} · {sectorLabel(spot.sector)}
                    </small>
                  </dd>
                </div>
                <div>
                  <dt>Tími</dt>
                  <dd>
                    {date === clock.iso ? "Í dag" : weekdayLong(date)} {Number(date.slice(8))} kl. {String(hour).padStart(2, "0")} GMT
                  </dd>
                </div>
                <div>
                  <dt>Hiti</dt>
                  <dd>{isNum(selected?.point?.temperature_2m) ? `${fmt(selected.point.temperature_2m, 1)} °C` : "—"}</dd>
                </div>
                <div>
                  <dt>Aðallíkan</dt>
                  <dd>
                    {selected?.primary ? selected.primary.label : "—"}
                    {isNum(selected?.primary?.elevation) ? <small>Landhæð líkans {fmt(selected.primary.elevation, 0)} m</small> : null}
                  </dd>
                </div>
              </dl>
              <p className="fetched">{weather.fetchedAt ? `Síðast sótt ${formatFetched(weather.fetchedAt)}` : "Engin sókn enn"}</p>
            </div>
          </section>

          {spot.note && <p className="spot-note">{spot.note}</p>}

          <div className="seg presets" role="group" aria-label="Reynslustig">
            {PRESET_ORDER.map((id) => (
              <button key={id} type="button" aria-pressed={settings.presetId === id} onClick={() => patch({ presetId: id })}>
                {PRESET_LABEL[id]}
              </button>
            ))}
          </div>
          <div className="preset-row">
            <p>{PRESET_BLURB[settings.presetId]}</p>
            <button type="button" className="btn ghost small" onClick={() => setThresholdsOpen(true)}>
              Breyta mörkum
            </button>
          </div>

          <div className="day-row" role="list">
            {dates.map((iso) => {
              const chip = dayChip(iso, clock.iso);
              return (
                <button key={iso} type="button" className="day-chip" aria-pressed={iso === date} onClick={() => setDate(iso)}>
                  <span>{chip.kicker}</span>
                  <strong>{chip.date}</strong>
                </button>
              );
            })}
            <button
              type="button"
              className="btn ghost small"
              onClick={() => {
                const now = icelandNow();
                setDate(now.iso);
                setHour(now.hour);
              }}
            >
              Núna
            </button>
          </div>

          <Timeline
            items={day.map((item) => ({ hour: item.hour, past: item.past, level: item.rating.level, point: item.point }))}
            selected={hour}
            unit={settings.unit}
            windows={windows}
            onSelect={setHour}
          />

          {selected && <Factors rating={selected.rating} />}

          <Models
            models={weather.bundle?.surface ?? []}
            date={date}
            hour={hour}
            primaryId={settings.primaryModel}
            unit={settings.unit}
            onSelect={(id: ModelId) => patch({ primaryModel: id })}
          />

          <Aloft
            models={weather.bundle?.aloft ?? []}
            selectedId={settings.aloftModel}
            shear={selected?.shear ?? emptyShear}
            elevation={selected?.aloft?.elevation ?? null}
            statusMessage={
              weather.bundle?.aloft.find((model) => model.id === settings.aloftModel)?.status === "error"
                ? weather.bundle.aloft.find((model) => model.id === settings.aloftModel)?.message
                : undefined
            }
            unit={settings.unit}
            roughSpeed={thresholds.shearSpeedMarginal}
            roughDir={thresholds.shearDirMarginal}
            onSelect={(id: AloftId) => patch({ aloftModel: id })}
          />

          <Briefing
            sun={sun}
            sunSource={sunModel?.label ?? null}
            hour={hour}
            vedur={weather.vedur}
            reports={weather.reports}
            spot={spot}
            unit={settings.unit}
          />

          <MapPanel lat={spot.lat} lon={spot.lon} name={spot.name} />

          <footer className="disclaimer">
            Ákvörðun um flug er alltaf flugmannsins. PPG Veður reiknar einkunn í vafranum úr lifandi svörum Open-Meteo,
            Veðurstofu Íslands og MET Norway og úr mörkunum sem þú stillir. Hún er ekki opinber flugveðurspá. Berðu
            saman við vedur.is, METAR/TAF og aðstæður á staðnum.
          </footer>
        </main>
      </div>

      <ThresholdDialog
        open={thresholdsOpen}
        presetId={settings.presetId}
        thresholds={thresholds}
        onClose={() => setThresholdsOpen(false)}
        onChange={(key: keyof Thresholds, value: number) =>
          setSettings((current) => ({
            ...current,
            thresholds: {
              ...current.thresholds,
              [current.presetId]: { ...current.thresholds[current.presetId], [key]: value },
            },
          }))
        }
        onReset={() =>
          setSettings((current) => ({
            ...current,
            thresholds: {
              ...current.thresholds,
              [current.presetId]: { ...DEFAULT_THRESHOLDS[current.presetId] },
            },
          }))
        }
      />
    </div>
  );
}

const emptyShear = buildShear(null, null, 0, 0);
