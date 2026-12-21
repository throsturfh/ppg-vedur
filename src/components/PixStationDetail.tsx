import { compassIs } from '../lib/direction';
import { formatMs } from '../lib/format';
import { observationsOrLatest } from '../lib/pixweather';
import { stationPhotos } from '../lib/pixPhotos';
import { formatStationAge } from '../lib/stationAge';
import { photoHonestyLabel } from '../lib/pixPhotos';
import type { Theme } from '../lib/theme';
import type { StationObservation } from '../types';
import { useState } from 'react';
import type { ChartPeriod } from '../lib/chartPeriod';
import { PhotoCarousel } from './PhotoCarousel';
import { PixReadings } from './PixReadings';
import { PixStationMiniMap } from './PixStationMiniMap';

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
}: {
  station: StationObservation;
  theme: Theme;
  hideName?: boolean;
  viewingNow?: boolean;
}) {
  const photos = stationPhotos(station);
  const observations = stationObservationRows(station);
  const latestPhoto = photos[0]?.timestampUtc ?? '';
  const [period, setPeriod] = useState<ChartPeriod>('today');
  return (
    <div className="pix-station-detail">
      {!hideName && <h3>{station.name}</h3>}
      <p className="measure-lead">Mæling{viewingNow ? '' : ', ekki spá'}</p>
      <p className="num">
        {formatMs(station.windMs)} m/s
        {station.dirDeg != null ? ` · ${compassIs(station.dirDeg)} ${Math.round(station.dirDeg)}°` : ''}
        {station.time ? ` · ${formatStationAge(station.time)}` : ''}
      </p>
      {latestPhoto && <p className="quiet-inline num">{photoHonestyLabel(latestPhoto)}</p>}
      <PhotoCarousel photos={photos} title={station.name} embedded />
      <h3>Nýlegar mælingar</h3>
      <PixReadings rows={observations} period={period} onPeriod={setPeriod} />
      <h3>Stöð á korti</h3>
      <PixStationMiniMap lat={station.lat} lon={station.lon} dirDeg={station.dirDeg} windMs={station.windMs} theme={theme} measured />
      <p className="popup-attr quiet-attr">
        <a href="https://pixweather.io" target="_blank" rel="noreferrer">PIXWeather</a>
      </p>
    </div>
  );
}
