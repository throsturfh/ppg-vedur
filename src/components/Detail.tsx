import { useEffect, useRef, useState } from 'react';
import { compassIs } from '../lib/direction';
import { formatHourClock, formatM, formatMs } from '../lib/format';
import { forecastActualDelta } from '../lib/forecastCompare';
import { lclCloudBaseM } from '../lib/pixweather';
import { directionPhrase, STATUS_LABEL } from '../lib/rating';
import { formatStationAge } from '../lib/stationAge';
import { daylightLabel, hourIsDaylight, hourSolarMarker, twilightLabel, type SolarDay } from '../lib/solar';
import { deepLinkUrl, shareSummary } from '../lib/share';
import type { ProfileRow, Shear } from '../lib/profile';
import { formatDurationMin, type ToFlightStats } from '../lib/flights';
import { stationPhotos } from '../lib/pixPhotos';
import type { HourSample, Rating, StationObservation, Status, Takeoff } from '../types';
import { Star, WindArrow } from './icons';
import { PhotoCarousel } from './PhotoCarousel';
import { WebcamLightbox } from './WebcamLightbox';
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
  onsitePix,
  compareOn,
  onToggleCompare,
  liveMeasuredMs,
  flown,
  onToggleFlown,
  flighttrackOn,
  flightStats,
  friendsHere,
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
  compareOn: boolean;
  onToggleCompare: () => void;
  liveMeasuredMs: number | null;
  flown: boolean;
  onToggleFlown: () => void;
  flighttrackOn: boolean;
  flightStats: ToFlightStats | null;
  friendsHere: Array<{ id: string; name: string; bestKm: number | null; bestMin: number | null }>;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [camId, setCamId] = useState(1);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);
  const [carousel, setCarousel] = useState(false);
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

  useEffect(() => {
    setCamId(onsitePix?.cameras?.[0]?.id ?? 1);
  }, [onsitePix?.id]);

  const status: Status = rating?.status ?? 'unknown';
  const word = loading && !sample ? 'Sæki gögn…' : !sample && !loading ? 'Gögn vantar' : STATUS_LABEL[status];
  const twilight = solar ? twilightLabel(solar) : null;
  const compare = compareOn ? forecastActualDelta(sample?.wind ?? null, liveMeasuredMs) : null;
  const cameras = onsitePix?.cameras?.slice().sort((a, b) => a.id - b.id) ?? [];
  const activeCam = cameras.find((camera) => camera.id === camId) ?? cameras[0] ?? null;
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
          <h3>PIXWeather á staðnum · {onsitePix.name}</h3>
          <p className="num">
            {formatMs(onsitePix.windMs)} m/s
            {onsitePix.gustMs != null ? ` · hviða ${formatMs(onsitePix.gustMs)} m/s` : ''}
            {onsitePix.dirDeg != null ? ` · ${compassIs(onsitePix.dirDeg)} ${Math.round(onsitePix.dirDeg)}°` : ''}
          </p>
          <p className="metric-sub num">
            {onsitePix.tempC != null ? `${formatMs(onsitePix.tempC)} °C` : '—'}
            {pixLcl != null ? ` · skýjahæð ${pixLcl} m` : ''}
            {onsitePix.time ? ` · ${formatStationAge(onsitePix.time)}` : ''}
          </p>
          {cameras.length > 1 && (
            <div className="cam-switch" role="tablist" aria-label="Myndavélar">
              {cameras.map((camera, index) => (
                <span key={camera.id}>
                  {index > 0 && <span className="cam-switch-sep">|</span>}
                  <button
                    type="button"
                    className="cam-switch-btn"
                    role="tab"
                    aria-selected={camera.id === (activeCam?.id ?? camId)}
                    onClick={() => setCamId(camera.id)}
                  >
                    Myndavél {camera.id}
                  </button>
                </span>
              ))}
            </div>
          )}
          {activeCam && (
            <button
              type="button"
              className="webcam-open"
              onClick={() => setCarousel(true)}
            >
              <span className="webcam-frame">
                <img className="webcam-shot" src={activeCam.photoUrl} alt={`Vefmyndavél ${onsitePix.name}`} />
              </span>
            </button>
          )}
          <p className="popup-attr">
            <a href="https://pixweather.io" target="_blank" rel="noreferrer">Gögn og myndir: PIXWeather</a>
          </p>
        </section>
      )}

      <section className="hours-block">
        <h3>Klukkustundir</h3>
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
            {spot.source === 'custom' ? ' Eigin staður.' : spot.source === 'listed' ? ' Skráður staður.' : ' Tökustaður frá hopp.la.'}
          </p>
        )}
      </details>
      {lightbox && <WebcamLightbox src={lightbox.src} title={lightbox.title} onClose={() => setLightbox(null)} />}
      {carousel && onsitePix && (
        <PhotoCarousel
          photos={stationPhotos(onsitePix)}
          title={`${onsitePix.name} · 24 klst`}
          onClose={() => setCarousel(false)}
        />
      )}
    </section>
  );
}
