import { useState } from 'react';
import { compassLabel } from '../lib/direction';
import { formatHourClock, formatM, formatMs } from '../lib/format';
import { forecastActualDelta } from '../lib/forecastCompare';
import { directionPhrase } from '../lib/rating';
import { statusLabel, useI18n } from '../lib/i18n';
import type { Theme } from '../lib/theme';
import { daylightLabel, hourSolarMarker, type SolarDay } from '../lib/solar';
import { precipRateLabel, windDirLabel, windSpeedGustLabel } from '../lib/timeControls';
import type { HourSlot } from '../lib/hours';
import { TimeControls } from './TimeControls';
import { stationPhotos } from '../lib/pixPhotos';
import { takeoffWebcam } from '../lib/takeoffWebcam';
import { PhotoCarousel } from './PhotoCarousel';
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

function statusColor(status: Status): string {
  if (status === 'perfect' || status === 'flyable') return '#2F6B4F';
  if (status === 'marginal') return '#B8862F';
  if (status === 'nogo') return '#A24B43';
  return '#6E756F';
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
  onDay,
  onToggleFavorite,
  rows,
  shear,
  profileLoading,
  profileFailed,
  upperAir = false,
  loading,
  nearbyWindNote,
  rotorReady,
  onShowRotor,
  onsitePix,
  stations = [],
  onOpenPix,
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
  slots,
  sliderIndex,
  onSlot,
  viewingNow,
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
  onDay?: (day: string) => void;
  onToggleFavorite: () => void;
  rows: ProfileRow[] | null;
  shear: Shear | null;
  profileLoading: boolean;
  profileFailed: boolean;
  upperAir?: boolean;
  loading: boolean;
  nearbyWindNote: string | null;
  rotorReady: boolean;
  onShowRotor: () => void;
  onsitePix: StationObservation | null;
  stations?: StationObservation[];
  onOpenPix?: () => void;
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
  slots: HourSlot[];
  sliderIndex: number;
  onSlot: (index: number) => void;
  viewingNow: boolean;
}) {
  const { t, lang } = useI18n();
  const [copied, setCopied] = useState(false);
  const [pickedHour, setPickedHour] = useState<number | null>(null);

  const status: Status = rating?.status ?? 'unknown';
  const word = loading && !sample ? t('fetching') : !sample && !loading ? t('missingData') : statusLabel(status, lang);
  const webcam = spot ? takeoffWebcam(spot, onsitePix, stations) : null;
  const pixPhotos = stationPhotos(onsitePix);
  const compare = compareOn ? forecastActualDelta(sample?.wind ?? null, liveMeasuredMs, lang) : null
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
    sample?.cloud != null ? `${t('clouds')} ${Math.round(sample.cloud)}%` : null,
    sample?.cloud != null && sample.cloud < 20 ? t('clearSky') : null,
  ].filter(Boolean).join(' · ');

  return (
    <section className="card detail" aria-label={t('selectedSite')}>
      <TimeControls slots={slots} index={sliderIndex} onIndex={onSlot} day={day} hour={hour} variant="modal" />
      <header className="detail-head">
        <div className="detail-title">
          {spot && (
            <button type="button" className="star" aria-pressed={favorite} aria-label={favorite ? t('unstar') : t('star')} onClick={onToggleFavorite}>
              <Star on={favorite} />
            </button>
          )}
          <h2>{spot?.name ?? t('pickSite')}</h2>
          <span className={`status-pill s-${pillClass(sample ? status : 'unknown')}`}>
            <i />
            {word}
          </span>
          {disagree && <span className="badge">{t('forecastDisagree')}</span>}
        </div>
        {spot && (
          <div className="detail-actions">
            {onsitePix && (
              <button
                type="button"
                className="pix-header-btn"
                aria-label={`${t('openPix')} ${onsitePix.name}`}
                title={`PIXWeather · ${onsitePix.name}`}
                onClick={onOpenPix}
              >
                <img src={PIXWEATHER_ICON_SRC} alt="" width={22} height={22} />
              </button>
            )}
            <button type="button" className={`pill flown-toggle${flown ? ' on' : ''}`} aria-pressed={flown} onClick={onToggleFlown}>
              {flown ? t('flownHereDone') : t('flownHere')}
            </button>
            <button type="button" className="share" onClick={() => void share()}>{copied ? t('copied') : t('share')}</button>
          </div>
        )}
      </header>
      {solar && (
        <p className="when num">
          {daylightLabel(solar, lang)}
        </p>
      )}

      {nearbyWindNote && <p className="safety-note" role="status">{nearbyWindNote}</p>}
      {rotorReady && (
        <button type="button" className="rotor-warn" onClick={onShowRotor}>
          {t('rotorWarn')}
        </button>
      )}

      {spot && (
        <section className="to-hero">
          <div className="to-kaka-block">
            <ToPie sectors={spot.sectors} dir={sample?.dir ?? null} night={theme === 'nott'} />
          </div>
          <div className="to-key-metrics">
            <article className="metric compact">
              <h3>{t('windSpeed')}</h3>
              <p className="metric-value num">{windSpeedGustLabel(sample?.wind ?? null, sample?.gust ?? null, formatMs, lang)}</p>
            </article>
            <article className="metric compact">
              <h3>{t('windDir')}</h3>
              <p className="metric-value num">
                {sample?.dir != null && <WindArrow deg={sample.dir} />}
                {windDirLabel(sample?.dir ?? null, compassLabel, lang)}
              </p>
              {rating && <p className="metric-sub">{directionPhrase(rating.direction, lang)}</p>}
            </article>
            <article className="metric compact">
              <h3>{t('precip')}</h3>
              <p className="metric-value num">{precipRateLabel(sample?.precip ?? null, formatMs, lang)}</p>
            </article>
            <article className="metric compact">
              <h3>{t('cloudBase')}</h3>
              <p className="metric-value num">{rating?.cloudBaseAgl == null ? '—' : formatM(rating.cloudBaseAgl)} <span>m</span></p>
            </article>
          </div>
        </section>
      )}

      {webcam && (
        <section className="takeoff-webcam" aria-label={t('webcamOnTakeoff')}>
          <h3>
            {t('webcamOnTakeoff')} · {webcam.title}
            {!viewingNow && <span className="live-cam-badge">{t('liveCam')}</span>}
          </h3>
          {pixPhotos.length > 0 ? (
            <PhotoCarousel photos={pixPhotos} title={webcam.title} embedded />
          ) : webcam.imageUrl ? (
            <img className="takeoff-webcam-shot" src={webcam.imageUrl} alt={`${t('webcam')} ${webcam.title}`} />
          ) : null}
        </section>
      )}

      {spot && sample && rating && (
        <div className="metrics secondary-metrics">
          <article className="metric">
            <h3>{t('humidity')}</h3>
            <p className="metric-value num">{sample.rh == null ? '—' : `${Math.round(sample.rh)}`}<span>%</span></p>
          </article>
          <article className="metric">
            <h3>{t('clouds')}</h3>
            <p className="metric-value num">{sample.cloud == null ? '—' : `${Math.round(sample.cloud)}`}<span>%</span></p>
            <p className="metric-sub num">{cloudSummary || t('cloudUnknown')}</p>
          </article>
          {sample.temp != null && (
            <article className="metric">
              <h3>{t('temperature')}</h3>
              <p className="metric-value num">{formatMs(sample.temp)} <span>°C</span></p>
            </article>
          )}
        </div>
      )}

      <div className="compare-row">
        <button type="button" className="pill" aria-pressed={compareOn} onClick={onToggleCompare}>
          {t('compare')}
        </button>
        {compare && <p className="compare-line num">{compare.label}</p>}
        {compareOn && !compare && <p className="quiet compare-line">{t('compareMissing')}</p>}
      </div>

      <section className="hours-block">
        <header className="hours-head">
          <h3>{t('hours')}</h3>
          <PeriodSelect value={chartPeriod} onChange={onChartPeriod} />
        </header>
        <p className="chart-legend">
          <span><i className="legend-wind" /> {t('wind')}</span>
          <span><i className="legend-gust legend-gust-dash" /> {t('gust')}</span>
        </p>
        {chartPeriod !== 'today' && chartHours.length > 0 && (
          <LineChart
            height={220}
            xLabel={t('time')}
            yLabel="m/s"
            ariaLabel={t('hours')}
            selectedX={pickedHour}
            onPointClick={(hit) => {
              const slot = chartHours[hit.index];
              if (!slot) return;
              setPickedHour(hit.index);
              if (slot.day) onDay?.(slot.day);
              onHour(slot.hour);
            }}
            xTicks={chartTickIndexes(chartHours.length).map((index) => ({
              value: index,
              label: chartHours[index]?.time ? chartHours[index].time!.slice(5, 13).replace('T', ' ') : formatHourClock(chartHours[index]?.hour ?? 0),
            }))}
            yTicks={speedTicks(Math.max(1, ...chartHours.map((slot) => Math.max(slot.wind ?? 0, slot.gust ?? 0))))}
            xStrip={chartHours.map((slot, index) => ({ x: index, color: statusColor(slot.status) }))}
            series={[
              { id: 'wind', color: '#2F6B4F', points: chartHours.map((slot, index) => ({ x: index, y: slot.wind, color: statusColor(slot.status) })) },
              { id: 'gust', color: '#B8862F', dashed: true, points: chartHours.map((slot, index) => ({ x: index, y: slot.gust })) },
            ]}
          />
        )}
        {chartPeriod !== 'today' && chartHours.length === 0 && (
          <p className="quiet">{t('noWindHistory')}</p>
        )}
        {chartPeriod === 'today' && (
          <LineChart
            height={220}
            xLabel={t('hour')}
            yLabel="m/s"
            ariaLabel={t('hours')}
            selectedX={hour}
            onPointClick={(hit) => {
              const slot = timeline.find((item) => item.hour === hit.x) ?? timeline[hit.index];
              if (!slot) return;
              onHour(slot.hour);
            }}
            xTicks={timeline.filter((slot) => slot.hour % 3 === 0).map((slot) => ({ value: slot.hour, label: formatHourClock(slot.hour) }))}
            yTicks={speedTicks(Math.max(1, ...timeline.map((slot) => Math.max(slot.wind ?? 0, slot.gust ?? 0))))}
            xStrip={timeline.map((slot) => ({ x: slot.hour, color: statusColor(slot.status) }))}
            markers={timeline.flatMap((slot) => {
              const marker = solar ? hourSolarMarker(slot.hour, solar) : null;
              return marker ? [{ x: slot.hour, label: marker === 'sunrise' ? t('sunrise') : t('sunset') }] : [];
            })}
            series={[
              { id: 'wind', color: '#2F6B4F', points: timeline.map((slot) => ({ x: slot.hour, y: slot.wind, color: statusColor(slot.status) })) },
              { id: 'gust', color: '#B8862F', dashed: true, points: timeline.map((slot) => ({ x: slot.hour, y: slot.gust })) },
            ]}
          />
        )}
        {(() => {
          const slot = chartPeriod === 'today'
            ? timeline.find((item) => item.hour === hour)
            : chartHours[pickedHour ?? -1] ?? chartHours.find((item) => item.hour === hour && (!item.day || item.day === day));
          if (!slot) return null;
          return (
            <p className="chart-readout num" role="status">
              {formatHourClock(slot.hour)}
              {' · '}
              {formatMs(slot.wind)} m/s
              {` · ${t('gust')} `}
              {formatMs(slot.gust)} m/s
              {slot.dir != null ? ` · ${compassLabel(slot.dir, lang)} ${Math.round(slot.dir)}°` : ''}
              {' · '}
              {statusLabel(slot.status, lang)}
            </p>
          );
        })()}
        {chartPeriod !== 'today' && availableRangeLabel(chartHours.map((slot) => slot.time ?? '').filter(Boolean), lang) && (
          <p className="quiet-inline">{availableRangeLabel(chartHours.map((slot) => slot.time ?? '').filter(Boolean), lang)}</p>
        )}
      </section>

      {flighttrackOn && flown && flightStats && (
        <section className="flugtrack-card">
          <h3>{t('flightTrack')}</h3>
          <dl>
            <div><dt>{t('longestFlight')}</dt><dd className="num">{formatMs(flightStats.longestKm)}</dd></div>
            <div><dt>{t('longestTime')}</dt><dd className="num">{formatDurationMin(flightStats.longestMin)}</dd></div>
            <div><dt>{t('flightCount')}</dt><dd className="num">{flightStats.flightCount}</dd></div>
            <div><dt>{t('highestAlt')}</dt><dd className="num">{flightStats.highestM == null ? '—' : Math.round(flightStats.highestM)}</dd></div>
            <div><dt>{t('lastFlight')}</dt><dd className="num">{flightStats.lastFlight ?? '—'}</dd></div>
          </dl>
        </section>
      )}
      {flighttrackOn && friendsHere.length > 0 && (
        <section className="friends-here">
          <h3>{t('friendsHere')}</h3>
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

      <WindProfile rows={rows} shear={shear} loading={profileLoading} failed={profileFailed} upperAir={upperAir} />

      <details className="more">
        <summary>{t('more')}</summary>
        {spot?.note && <p className="note">{spot.note}</p>}
        {spot && (
          <p className="quiet">
            {spot.dirLabel !== '—' && <>{t('siteDir')} {spot.dirLabel}. </>}
            {t('modelHeight')} {formatM(elevation)} m.
            {' '}{spot.lat.toFixed(5)}, {spot.lon.toFixed(5)}.
            {spot.source === 'custom' ? ` ${t('customSite')}` : spot.source === 'listed' ? ` ${t('listedSite')}` : ` ${t('hoppSite')}`}
          </p>
        )}
      </details>
    </section>
  );
}
