import { useEffect, useRef, useState } from 'react';
import { compassIs } from '../lib/direction';
import { formatHour, formatM, formatMs } from '../lib/format';
import { directionPhrase, STATUS_LABEL } from '../lib/rating';
import { daylightLabel, twilightLabel, type SolarDay } from '../lib/solar';
import { deepLinkUrl, shareSummary } from '../lib/share';
import type { ProfileRow, Shear } from '../lib/profile';
import type { HourSample, Rating, Status, Takeoff } from '../types';
import { Star, WindArrow } from './icons';
import { WindProfile } from './WindProfile';

export interface TimelineHour {
  hour: number;
  status: Status;
  wind: number | null;
  gust: number | null;
  dir: number | null;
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
          <button type="button" className="share" onClick={() => void share()}>{copied ? 'Afritað' : 'Deila'}</button>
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

      <section className="hours-block">
        <h3>Klukkustundir</h3>
        <div className="hours" ref={scroller}>
          {timeline.map((slot) => (
            <button
              key={slot.hour}
              type="button"
              data-hour={slot.hour}
              className={`hour s-${pillClass(slot.status)}`}
              aria-pressed={slot.hour === hour}
              onClick={() => onHour(slot.hour)}
            >
              <span className="num">{formatHour(slot.hour)}</span>
              {slot.dir == null ? <span className="arrow-slot">—</span> : <WindArrow deg={slot.dir} size={13} />}
              <strong className="num">{formatMs(slot.wind)}</strong>
              <span className="gust num">{formatMs(slot.gust)}</span>
            </button>
          ))}
        </div>
      </section>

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
