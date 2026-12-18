import { useEffect, useRef } from 'react';
import { compassIs } from '../lib/direction';
import { formatHour, formatM, formatMs, formatWhen } from '../lib/format';
import { directionPhrase, STATUS_LABEL } from '../lib/rating';
import type { ModelWind } from '../lib/models';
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

const MODEL_ORDER = ['ECMWF', 'GFS', 'ICON'];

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
  onHour,
  onToggleFavorite,
  rows,
  shear,
  profileLoading,
  profileFailed,
  models,
  disagree,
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
  onHour: (hour: number) => void;
  onToggleFavorite: () => void;
  rows: ProfileRow[] | null;
  shear: Shear | null;
  profileLoading: boolean;
  profileFailed: boolean;
  models: ModelWind[];
  disagree: boolean;
  loading: boolean;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = scroller.current;
    const node = root?.querySelector<HTMLElement>(`[data-hour="${hour}"]`);
    if (!root || !node) return;
    root.scrollTo({ left: node.offsetLeft - root.clientWidth / 2 + node.clientWidth / 2, behavior: 'smooth' });
  }, [hour, day, spot?.id]);

  const status: Status = rating?.status ?? 'unknown';
  const word = loading && !sample ? 'Sæki gögn…' : !sample && !loading ? 'Gögn vantar' : STATUS_LABEL[status];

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
          </p>
        )}
        <p className="when">{formatWhen(day, hour)}</p>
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

      {disagree && (
        <p className="disagree">
          Líkön greinir á
          {models.map((model) => (
            <span key={model.label}> · {model.label} {formatMs(model.wind)}{model.dir != null ? ` ${compassIs(model.dir)}` : ''}</span>
          ))}
          {' '}m/s
        </p>
      )}

      <details className="more">
        <summary>Nánar</summary>
        <table className="models">
          <thead>
            <tr><th>Líkan</th><th>Vindur</th><th>Hviða</th><th>Átt</th></tr>
          </thead>
          <tbody>
            <tr>
              <th>Open-Meteo</th>
              <td className="num">{formatMs(sample?.wind ?? null)}</td>
              <td className="num">{formatMs(sample?.gust ?? null)}</td>
              <td className="num">{sample?.dir == null ? '—' : `${compassIs(sample.dir)} ${Math.round(sample.dir)}°`}</td>
            </tr>
            {MODEL_ORDER.map((label) => {
              const model = models.find((item) => item.label === label);
              return (
                <tr key={label}>
                  <th>{label}</th>
                  <td className="num">{formatMs(model?.wind ?? null)}</td>
                  <td className="num">{formatMs(model?.gust ?? null)}</td>
                  <td className="num">{model?.dir == null ? '—' : `${compassIs(model.dir)} ${Math.round(model.dir)}°`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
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
