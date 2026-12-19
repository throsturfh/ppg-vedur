import { useEffect, useRef, useState } from 'react';
import { compassIs } from '../lib/direction';
import { formatHour, formatM, formatMs, formatWhen } from '../lib/format';
import { directionPhrase, STATUS_LABEL } from '../lib/rating';
import { daylightLabel, type SolarDay } from '../lib/solar';
import { deepLinkUrl, shareSummary } from '../lib/share';
import type { ProfileRow, Shear } from '../lib/profile';
import type { FactorState, HourSample, Rating, Status, Takeoff } from '../types';
import { Star, WindArrow } from './icons';
import { WindProfile } from './WindProfile';

export interface TimelineHour {
  hour: number;
  status: Status;
  wind: number | null;
  dir: number | null;
}

function tone(states: FactorState[]): string {
  if (states.includes('fail')) return 'nogo';
  if (states.includes('marginal')) return 'marginal';
  if (states.length > 0 && states.every((state) => state === 'pass')) return 'flyable';
  return 'unknown';
}

export function Detail({
  spot,
  presetLabel,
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
}: {
  spot: Takeoff | null;
  presetLabel: string;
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
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const root = scroller.current;
    const node = root?.querySelector<HTMLElement>(`[data-hour="${hour}"]`);
    if (!root || !node) return;
    root.scrollTo({ left: node.offsetLeft - root.clientWidth / 2 + node.clientWidth / 2, behavior: 'smooth' });
  }, [hour, day, spot?.id]);

  const status: Status = rating?.status ?? 'unknown';
  const word = loading && !sample ? 'Sæki gögn…' : !sample && !loading ? 'Gögn vantar' : STATUS_LABEL[status];

  async function share() {
    if (!spot) return;
    const url = deepLinkUrl(spot.id, day, hour);
    const text = shareSummary({ spot, day, hour, status, sample, url });
    try {
      if (navigator.share) {
        await navigator.share({ title: 'PPG Veður', text, url });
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

  return (
    <section className="card detail" aria-label="Valinn staður">
      <div className={`rating s-${sample ? status : 'unknown'}`}>
        <p className="word">{word}</p>
        {spot && (
          <p className="place">
            <button type="button" className="star" aria-pressed={favorite} aria-label={favorite ? 'Taka stjörnu af' : 'Stjörnumerkja'} onClick={onToggleFavorite}>
              <Star on={favorite} />
            </button>
            <strong>{spot.name}</strong>
            <span>{presetLabel}</span>
            {disagree && <span className="badge">Óvissa í spá</span>}
            <button type="button" className="share" onClick={() => void share()}>{copied ? 'Afritað' : 'Deila'}</button>
          </p>
        )}
        <p className="when">{formatWhen(day, hour)}</p>
        {solar && <p className="when">{daylightLabel(solar)}{solar.civilDawnMin != null && solar.polar == null ? ` · rökkur ${daylightLabel({ ...solar, sunriseMin: solar.civilDawnMin, sunsetMin: solar.civilDuskMin }).replace('Birta ', '')}` : ''}</p>}
      </div>

      <div className="hours" ref={scroller}>
        {timeline.map((slot) => (
          <button
            key={slot.hour}
            type="button"
            data-hour={slot.hour}
            className={`hour s-${slot.status}`}
            aria-pressed={slot.hour === hour}
            onClick={() => onHour(slot.hour)}
          >
            <span className="num">{formatHour(slot.hour)}</span>
            <span className="num">{formatMs(slot.wind)}</span>
            <span>{slot.dir == null ? '—' : compassIs(slot.dir)}</span>
          </button>
        ))}
      </div>

      {spot && sample && rating && (
        <dl className="metrics">
          <div className={`metric ${tone([rating.factors.wind, rating.factors.gust, rating.factors.dir])}`}>
            <dt>Vindur, hviður og vindátt</dt>
            <dd className="num">
              {formatMs(sample.wind)} m/s
              <span> · hviða {formatMs(sample.gust)}</span>
              {sample.dir != null && (
                <span> · <WindArrow deg={sample.dir} /> {compassIs(sample.dir)} {Math.round(sample.dir)}°</span>
              )}
              <span> · {directionPhrase(rating.direction)}</span>
            </dd>
          </div>
          <div className={`metric ${tone([rating.factors.precip, rating.factors.rh])}`}>
            <dt>Rigning og raki</dt>
            <dd className="num">{formatMs(sample.precip)} mm · raki {sample.rh == null ? '—' : `${Math.round(sample.rh)}%`}</dd>
          </div>
          <div className={`metric ${tone([rating.factors.cloud])}`}>
            <dt>Skýjahæð</dt>
            <dd className="num">
              {rating.cloudBaseAgl == null ? '—' : `${formatM(rating.cloudBaseAgl)} m yfir stað`}
              {sample.cloud != null && <span> · ský {Math.round(sample.cloud)}%</span>}
              {sample.cloud != null && sample.cloud < 20 && <span> · heiðskírt</span>}
            </dd>
          </div>
        </dl>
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
            {spot.source === 'custom' ? ' Eigin staður.' : spot.source === 'listed' ? ' Skráður staður.' : ' Tökustaður frá hopp.la.'}
          </p>
        )}
      </details>
    </section>
  );
}
