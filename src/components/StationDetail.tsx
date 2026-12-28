import { compassLabel } from '../lib/direction';
import { formatM, formatMs } from '../lib/format';
import type { HourSlot } from '../lib/hours';
import { useI18n } from '../lib/i18n';
import { stationPhotos } from '../lib/pixPhotos';
import { formatStationAge } from '../lib/stationAge';
import type { Theme } from '../lib/theme';
import { lclCloudBaseM } from '../lib/pixweather';
import { windDirLabel, windSpeedGustLabel } from '../lib/timeControls';
import { webcamForStation, webcamImageUrl } from '../lib/webcams';
import type { Sector, StationObservation } from '../types';
import type { StationWindView } from '../lib/mapWind';
import { PhotoCarousel } from './PhotoCarousel';
import { TimeControls } from './TimeControls';
import { ToPie } from './ToPie';

export function StationDetail({
  station,
  theme,
  sectors,
  viewingNow,
  windView,
  day,
  hour,
  slots,
  sliderIndex,
  onSlot,
}: {
  station: StationObservation;
  theme: Theme;
  sectors: Sector[];
  viewingNow: boolean;
  windView: StationWindView;
  day: string;
  hour: number;
  slots: HourSlot[];
  sliderIndex: number;
  onSlot: (index: number) => void;
}) {
  const { t, lang } = useI18n();
  const photos = stationPhotos(station);
  const webcam = webcamForStation(station.id);
  const windMs = viewingNow ? station.windMs : windView.windMs;
  const dirDeg = viewingNow ? station.dirDeg : windView.dirDeg;
  const gustMs = viewingNow ? station.gustMs : null;
  const hasCam = photos.length > 0 || webcam != null;
  const cloudBase = lclCloudBaseM(station.tempC, station.dewpointC);

  return (
    <section className="station-detail" aria-label={station.name}>
      <TimeControls slots={slots} index={sliderIndex} onIndex={onSlot} day={day} hour={hour} variant="modal" />
      <div className="to-hero">
        <div className="to-kaka-block">
          <ToPie sectors={sectors} dir={dirDeg} size={148} night={theme === 'nott'} showSlice={sectors.length > 0} />
        </div>
        <div className="to-key-metrics">
          <article className="metric compact">
            <h3>{t('windSpeed')}</h3>
            <p className="metric-value num">{windSpeedGustLabel(windMs, gustMs, formatMs, lang)}</p>
          </article>
          <article className="metric compact">
            <h3>{t('windDir')}</h3>
            <p className="metric-value num">{windDirLabel(dirDeg, compassLabel, lang)}</p>
          </article>
          <article className="metric compact">
            <h3>{t('temperature')}</h3>
            <p className="metric-value num">{station.tempC == null ? '—' : `${formatMs(station.tempC)} °C`}</p>
          </article>
          <article className="metric compact">
            <h3>{t('cloudBase')}</h3>
            <p className="metric-value num">{cloudBase == null ? '—' : formatM(cloudBase)} <span>m</span></p>
          </article>
        </div>
      </div>
      {viewingNow ? (
        <p className="quiet-inline num">{formatStationAge(station.time, Date.now(), lang)}</p>
      ) : (
        <p className="quiet-inline">{t('forecastPrefix')} · {t('measurement')}{t('notForecast')}</p>
      )}
      {hasCam && (
        <section className="takeoff-webcam" aria-label={t('webcam')}>
          <h3>
            {t('webcam')} · {station.name}
            {!viewingNow && <span className="live-cam-badge">{t('liveCam')}</span>}
          </h3>
          {photos.length > 0 ? (
            <PhotoCarousel photos={photos} title={station.name} embedded />
          ) : webcam ? (
            <img className="takeoff-webcam-shot" src={webcamImageUrl(webcam.url)} alt={`${t('webcam')} ${webcam.camera}`} />
          ) : null}
        </section>
      )}
      {station.humidityPct != null && (
        <p className="quiet-inline num">{t('humidity')} {Math.round(station.humidityPct)}%</p>
      )}
      {station.pressureHpa != null && (
        <p className="quiet-inline num">{formatMs(station.pressureHpa)} hPa</p>
      )}
    </section>
  );
}
