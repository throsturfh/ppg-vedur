import { compassLabel } from '../lib/direction';
import { useI18n } from '../lib/i18n';
import { formatMs } from '../lib/format';
import { observationsOrLatest } from '../lib/pixweather';
import { stationPhotos } from '../lib/pixPhotos';
import { formatStationAge } from '../lib/stationAge';
import { photoHonestyLabel } from '../lib/pixPhotos';
import type { Theme } from '../lib/theme';
import type { Sector, StationObservation } from '../types';
import { useState } from 'react';
import type { ChartPeriod } from '../lib/chartPeriod';
import type { HourSlot } from '../lib/hours';
import { PhotoCarousel } from './PhotoCarousel';
import { PixReadings } from './PixReadings';
import { PixStationMiniMap } from './PixStationMiniMap';
import { TimeControls } from './TimeControls';
import { ToPie } from './ToPie';

export function stationObservationRows(station: StationObservation) {
  return station.observations?.length
    ? station.observations
    : observationsOrLatest([], {
      timestampUtc: station.time ?? '',
      windSpeedKts: station.windMs == null ? null : station.windMs / 0.514444,
      windGustKts: station.gustMs == null ? null : station.gustMs / 0.514444,
      windMinKts: null,
      windDirDeg: station.dirDeg,
      temperatureC: station.tempC,
      humidityPct: station.humidityPct ?? null,
      pressureHpa: station.pressureHpa ?? null,
      dewpointC: station.dewpointC ?? null,
    });
}

export function PixStationDetail({
  station,
  theme,
  hideName = false,
  viewingNow = true,
  sectors = [],
  day,
  hour,
  slots,
  sliderIndex,
  onSlot,
}: {
  station: StationObservation;
  theme: Theme;
  hideName?: boolean;
  viewingNow?: boolean;
  sectors?: Sector[];
  day?: string;
  hour?: number;
  slots?: HourSlot[];
  sliderIndex?: number;
  onSlot?: (index: number) => void;
}) {
  const { t, lang } = useI18n();
  const photos = stationPhotos(station);
  const observations = stationObservationRows(station);
  const latestPhoto = photos[0]?.timestampUtc ?? '';
  const [period, setPeriod] = useState<ChartPeriod>('today');
  return (
    <div className="pix-station-detail">
      {!hideName && <h3>{station.name}</h3>}
      {slots && day != null && hour != null && sliderIndex != null && onSlot && (
        <TimeControls slots={slots} index={sliderIndex} onIndex={onSlot} day={day} hour={hour} variant="modal" />
      )}
      <div className="pix-detail-lead">
        <ToPie sectors={sectors} dir={station.dirDeg} size={148} night={theme === 'nott'} showSlice={sectors.length > 0} />
        <div className="pix-detail-summary">
          <p className="measure-lead">{t('measurement')}{viewingNow ? '' : t('notForecast')}</p>
          <p className="num pix-detail-wind">
            {formatMs(station.windMs)} m/s
            {station.dirDeg != null ? ` · ${compassLabel(station.dirDeg, lang)} ${Math.round(station.dirDeg)}°` : ''}
            {station.time ? ` · ${formatStationAge(station.time, Date.now(), lang)}` : ''}
          </p>
          <p className="quiet-inline num">
            {station.tempC == null ? '—' : `${formatMs(station.tempC)} °C`}
            {station.pressureHpa == null ? '' : ` · ${formatMs(station.pressureHpa)} hPa`}
          </p>
        </div>
      </div>
      {latestPhoto && <p className="quiet-inline num">{photoHonestyLabel(latestPhoto, Date.now(), lang)}</p>}
      {photos.length > 0 && (
        <section className="takeoff-webcam">
          <h3>
            {t('webcam')} · {station.name}
            {!viewingNow && <span className="live-cam-badge">{t('liveCam')}</span>}
          </h3>
          <PhotoCarousel photos={photos} title={station.name} embedded />
        </section>
      )}
      <h3>{t('recentReadings')}</h3>
      <PixReadings rows={observations} period={period} onPeriod={setPeriod} />
      <h3>{t('stationOnMap')}</h3>
      <PixStationMiniMap lat={station.lat} lon={station.lon} dirDeg={station.dirDeg} windMs={station.windMs} theme={theme} measured />
      <p className="popup-attr quiet-attr">
        <a href="https://pixweather.io" target="_blank" rel="noreferrer">PIXWeather</a>
      </p>
    </div>
  );
}
