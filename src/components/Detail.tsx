import { useEffect, useRef, useState } from 'react';
import { compassIs } from '../lib/direction';
import { formatHourClock, formatM, formatMs } from '../lib/format';
import { forecastActualDelta } from '../lib/forecastCompare';
import { lclCloudBaseM } from '../lib/pixweather';
import { directionPhrase, STATUS_LABEL } from '../lib/rating';
import type { Theme } from '../lib/theme';
import { daylightLabel, hourIsDaylight, hourSolarMarker, twilightLabel, type SolarDay } from '../lib/solar';
import { deepLinkUrl, shareSummary } from '../lib/share';
import type { ProfileRow, Shear } from '../lib/profile';
import { formatDurationMin, type ToFlightStats } from '../lib/flights';
import type { HourSample, Rating, StationObservation, Status, Takeoff } from '../types';
import { Star, WindArrow } from './icons';
import { PIXWEATHER_ICON_SRC } from '../lib/toMarker';
import type { ChartPeriod } from '../lib/chartPeriod';
import { availableRangeLabel } from '../lib/chartPeriod';
import { LineChart, speedTicks } from './LineChart';
import { PeriodSelect } from './PeriodSelect';
import { PixStationDetail } from './PixStationDetail';
import { ToPie } from './ToPie';
import { WindProfile } from './WindProfile';

export interface TimelineHour {
  hour: number;
  status: Status;
  wind: number | null;
  gust: number | null;
  dir: number | null;
}

function chartTickIndexes(length: number): number[] {
  if (length <= 1) return length === 1 ? [0] : [];
  const step = Math.max(1, Math.round(length / 8));
  const ticks = [];
  for (let index = 0; index < length; index += step) ticks.push(index);
  if (ticks[ticks.length - 1] !== length - 1) ticks.push(length - 1);
  return ticks;
}

function pillClass(status: Status): string {
  if (status === 'perfect' || status === 'flyable') return 'flyable';
  if (status === 'marginal') return 'marginal';
  if (status === 'nogo') return 'nogo';
  return 'unknown';
}

export function Detail({
  spot,
  rating,
  sample,
  elevation,
  day,
  hour,
  timeline,
  favorite,
  solar,
  disagree,
  onHour,
  onToggleFavorite,
  rows,
  shear,
  profileLoading,
  profileFailed,
  loading,
  nearbyWindNote,
  rotorReady,
  onShowRotor,
  onsitePix,
  viewingNow,
  selectedWhen,
  compareOn,
  onToggleCompare,
  liveMeasuredMs,
  flown,
  onToggleFlown,
  flighttrackOn,
  flightStats,
  friendsHere,
  theme,
  chartPeriod,
  onChartPeriod,
  chartHours,
}: {
  spot: Takeoff | null;
  rating: Rating | null;
  sample: HourSample | null;
  elevation: number | null;
  day: string;
  hour: number;
  timeline: TimelineHour[];
  favorite: boolean;
  solar: SolarDay | null;
  disagree: boolean;
  onHour: (hour: number) => void;
  onToggleFavorite: () => void;
  rows: ProfileRow[] | null;
  shear: Shear | null;
  profileLoading: boolean;
  profileFailed: boolean;
  loading: boolean;
  nearbyWindNote: string | null;
  rotorReady: boolean;
  onShowRotor: () => void;
  onsitePix: StationObservation | null;
  viewingNow: boolean;
  selectedWhen: string;
  compareOn: boolean;
  onToggleCompare: () => void;
  liveMeasuredMs: number | null;
  flown: boolean;
  onToggleFlown: () => void;
  flighttrackOn: boolean;
  flightStats: ToFlightStats | null;
  friendsHere: Array<{ id: string; name: string; bestKm: number | null; bestMin: number | null }>;
  theme: Theme;
  chartPeriod: ChartPeriod;
  onChartPeriod: (period: ChartPeriod) => void;
  chartHours: Array<TimelineHour & { day?: string; time?: string }>;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const root = scroller.current;
    const node = root?.querySelector<HTMLElement>(`[data-hour="${hour}"]`);
    if (!root || !node) return;
    const frame = requestAnimationFrame(() => {
      const left = node.offsetLeft - root.clientWidth / 2 + node.clientWidth / 2;
      root.scrollTo({ left: Math.max(0, left), behavior: 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [hour, day, spot?.id]);

  const status: Status = rating?.status ?? 'unknown';
  const word = loading && !sample ? 'Sæki gögn…' : !sample && !loading ? 'Gögn vantar' : STATUS_LABEL[status];
  const twilight = solar ? twilightLabel(solar) : null;
  const compare = compareOn ? forecastActualDelta(sample?.wind ?? null, liveMeasuredMs) : null;
  const pixLcl = onsitePix ? lclCloudBaseM(onsitePix.tempC, onsitePix.dewpointC) : null;

  async function share() {
    if (!spot) return;
    const url = deepLinkUrl(spot.id, day, hour);
    const text = shareSummary({ spot, day, hour, status, sample, url });
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Veðurgluggi', text, url });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  const cloudSummary = [
    sample?.cloud != null ? `ský ${Math.round(sample.cloud)}%` : null,
    sample?.cloud != null && sample.cloud < 20 ? 'heiðskírt' : null,
  ].filter(Boolean).join(' · ');

  return (
    <section className="card detail" aria-label="Valinn staður">
      <header className="detail-head">
        <div className="detail-title">
          {spot && (
            <button type="button" className="star" aria-pressed={favorite} aria-label={favorite ? 'Taka stjörnu af' : 'Stjörnumerkja'} onClick={onToggleFavorite}>
              <Star on={favorite} />
            </button>
          )}
          <h2>{spot?.name ?? 'Veldu stað'}</h2>
          <span className={`status-pill s-${pillClass(sample ? status : 'unknown')}`}>
            <i />
            {word}
          </span>
          {disagree && <span className="badge">Óvissa í spá</span>}
        </div>
        {spot && (
          <div className="detail-actions">
            <button type="button" className={`pill flown-toggle${flown ? ' on' : ''}`} aria-pressed={flown} onClick={onToggleFlown}>
              {flown ? '✓ Flogið hér' : 'Flogið hér'}
            </button>
            <button type="button" className="share" onClick={() => void share()}>{copied ? 'Afritað' : 'Deila'}</button>
          </div>
        )}
      </header>
      {solar && (
        <p className="when num">
          {daylightLabel(solar)}
          {twilight ? ` · ${twilight}` : ''}
        </p>
      )}

      {nearbyWindNote && <p className="safety-note" role="status">{nearbyWindNote}</p>}
      {rotorReady && (
        <button type="button" className="rotor-warn" onClick={onShowRotor}>
          Rótor-viðvörun
        </button>
      )}

      {spot && (
        <section className="to-kaka-block">
          <ToPie sectors={spot.sectors} dir={sample?.dir ?? null} night={theme === 'nott'} />
        </section>
      )}

      {spot && sample && rating && (
        <div className="metrics">
          <article className="metric">
            <h3>Vindur</h3>
            <p className="metric-value num">{formatMs(sample.wind)} <span>m/s</span></p>
            <p className="metric-sub num">
              hviða {formatMs(sample.gust)}
              {sample.dir != null && (
                <> · <WindArrow deg={sample.dir} /> {compassIs(sample.dir)} {Math.round(sample.dir)}°</>
              )}
              {' · '}{directionPhrase(rating.direction)}
            </p>
          </article>
          <article className="metric">
            <h3>Úrkoma</h3>
            <p className="metric-value num">{formatMs(sample.precip)} <span>mm</span></p>
            <p className="metric-sub num">raki {sample.rh == null ? '—' : `${Math.round(sample.rh)}%`}</p>
          </article>
          <article className="metric">
            <h3>Skýjahæð</h3>
            <p className="metric-value num">{rating.cloudBaseAgl == null ? '—' : formatM(rating.cloudBaseAgl)} <span>m</span></p>
            <p className="metric-sub num">{cloudSummary || 'skýjahula óþekkt'}</p>
          </article>
        </div>
      )}

      <div className="compare-row">
        <button type="button" className="pill" aria-pressed={compareOn} onClick={onToggleCompare}>
          Spá vs. raunveruleiki
        </button>
        {compare && <p className="compare-line num">{compare.label}</p>}
        {compareOn && !compare && <p className="quiet compare-line">Raunmæling vantar fyrir þennan tíma.</p>}
      </div>

      {onsitePix && (
        <section className="pix-live">
          <h3 className="pix-live-title">
            <img className="pix-live-logo" src={PIXWEATHER_ICON_SRC} alt="" width={22} height={22} />
            PIXWeather á staðnum · {onsitePix.name}
          </h3>
          {!viewingNow && (
            <p className="quiet pix-measure-note">Mælingar og myndir hér eru núverandi athuganir, ekki spá fyrir {selectedWhen}.</p>
          )}
          {pixLcl != null && <p className="metric-sub num">skýjahæð {pixLcl} m</p>}
          <PixStationDetail station={onsitePix} theme={theme} hideName viewingNow={viewingNow} />
        </section>
      )}

      <section className="hours-block">
        <header className="hours-head">
          <h3>Klukkustundir</h3>
          <PeriodSelect value={chartPeriod} onChange={onChartPeriod} />
        </header>
        <p className="chart-legend">
          <span><i className="legend-wind" /> Vindur</span>
          <span><i className="legend-gust" /> Hviða</span>
        </p>
        {chartPeriod !== 'today' && chartHours.length > 0 && (
          <LineChart
            height={220}
            xLabel="Tími"
            yLabel="m/s"
            xTicks={chartTickIndexes(chartHours.length).map((index) => ({
              value: index,
              label: chartHours[index]?.time ? chartHours[index].time!.slice(5, 13).replace('T', ' ') : formatHourClock(chartHours[index]?.hour ?? 0),
            }))}
            yTicks={speedTicks(Math.max(1, ...chartHours.map((slot) => Math.max(slot.wind ?? 0, slot.gust ?? 0))))}
            series={[
              { id: 'wind', color: '#38BDF8', points: chartHours.map((slot, index) => ({ x: index, y: slot.wind })) },
              { id: 'gust', color: '#FBBF24', dashed: true, points: chartHours.map((slot, index) => ({ x: index, y: slot.gust })) },
            ]}
          />
        )}
        {chartPeriod !== 'today' && chartHours.length === 0 && (
          <p className="quiet">Engin vindasaga fyrir þetta tímabil.</p>
        )}
        {chartPeriod === 'today' && (
          <LineChart
            height={220}
            xLabel="Klukkustund"
            yLabel="m/s"
            xTicks={timeline.filter((slot) => slot.hour % 3 === 0).map((slot) => ({ value: slot.hour, label: formatHourClock(slot.hour) }))}
            yTicks={speedTicks(Math.max(1, ...timeline.map((slot) => Math.max(slot.wind ?? 0, slot.gust ?? 0))))}
            series={[
              { id: 'wind', color: '#38BDF8', points: timeline.map((slot) => ({ x: slot.hour, y: slot.wind })) },
              { id: 'gust', color: '#FBBF24', dashed: true, points: timeline.map((slot) => ({ x: slot.hour, y: slot.gust })) },
            ]}
          />
        )}
        {chartPeriod !== 'today' && availableRangeLabel(chartHours.map((slot) => slot.time ?? '').filter(Boolean)) && (
          <p className="quiet-inline">{availableRangeLabel(chartHours.map((slot) => slot.time ?? '').filter(Boolean))}</p>
        )}
        <div className="hours" ref={scroller}>
          {timeline.map((slot) => {
            const daylight = solar ? hourIsDaylight(slot.hour, solar) : true;
            const marker = solar ? hourSolarMarker(slot.hour, solar) : null;
            return (
              <button
                key={slot.hour}
                type="button"
                data-hour={slot.hour}
                className={`hour s-${pillClass(slot.status)}${daylight ? '' : ' hour-night'}`}
                aria-pressed={slot.hour === hour}
                onClick={() => onHour(slot.hour)}
              >
                <span className="num">{formatHourClock(slot.hour)}</span>
                {marker && <span className="hour-sun">{marker === 'sunrise' ? 'Sólarupprás' : 'Sólsetur'}</span>}
                {slot.dir == null ? <span className="arrow-slot">—</span> : <WindArrow deg={slot.dir} size={13} />}
                <strong className="num">{formatMs(slot.wind)} m/s</strong>
                <span className="gust num">Hviða {formatMs(slot.gust)} m/s</span>
              </button>
            );
          })}
        </div>
      </section>

      {flighttrackOn && flown && flightStats && (
        <section className="flugtrack-card">
          <h3>Flugtrack (þín met)</h3>
          <dl>
            <div><dt>Lengsta flug (km)</dt><dd className="num">{formatMs(flightStats.longestKm)}</dd></div>
            <div><dt>Lengsti flugtími</dt><dd className="num">{formatDurationMin(flightStats.longestMin)}</dd></div>
            <div><dt>Fjöldi fluga</dt><dd className="num">{flightStats.flightCount}</dd></div>
            <div><dt>Hæsta hæð (m)</dt><dd className="num">{flightStats.highestM == null ? '—' : Math.round(flightStats.highestM)}</dd></div>
            <div><dt>Síðasta flug</dt><dd className="num">{flightStats.lastFlight ?? '—'}</dd></div>
          </dl>
        </section>
      )}
      {flighttrackOn && friendsHere.length > 0 && (
        <section className="friends-here">
          <h3>Vinir á þessum TO</h3>
          <ul>
            {friendsHere.map((friend) => (
              <li key={friend.id}>
                {friend.name}
                {' · '}
                {formatMs(friend.bestKm)} km
                {' · '}
                {formatDurationMin(friend.bestMin)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <WindProfile rows={rows} shear={shear} loading={profileLoading} failed={profileFailed} />

      <details className="more">
        <summary>Nánar</summary>
        {spot?.note && <p className="note">{spot.note}</p>}
        {spot && (
          <p className="quiet">
            {spot.dirLabel !== '—' && <>Átt staðar {spot.dirLabel}. </>}
            Hæð líkans {formatM(elevation)} m.
            {' '}{spot.lat.toFixed(5)}, {spot.lon.toFixed(5)}.
            {spot.source === 'custom' ? ' Flugstaður frá notanda.' : spot.source === 'listed' ? ' Skráður staður.' : ' Tökustaður frá hopp.la.'}
          </p>
        )}
      </details>
    </section>
  );
}
