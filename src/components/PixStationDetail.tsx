import { compassIs } from '../lib/direction';
import { formatMs } from '../lib/format';
import { observationsOrLatest } from '../lib/pixweather';
import { stationPhotos } from '../lib/pixPhotos';
import { formatStationAge } from '../lib/stationAge';
import type { Theme } from '../lib/theme';
import type { StationObservation } from '../types';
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
}: {
  station: StationObservation;
  theme: Theme;
}) {
  const photos = stationPhotos(station);
  const observations = stationObservationRows(station);
  return (
    <div className="pix-station-detail">
      <h3>{station.name}</h3>
      <p className="num">
        {formatMs(station.windMs)} m/s
        {station.dirDeg != null ? ` · ${compassIs(station.dirDeg)} ${Math.round(station.dirDeg)}°` : ''}
        {station.time ? ` · ${formatStationAge(station.time)}` : ''}
      </p>
      <PhotoCarousel photos={photos} title={station.name} embedded />
      <h3>Nýlegar mælingar</h3>
      <PixReadings rows={observations} />
      <h3>Stöð á korti</h3>
      <PixStationMiniMap lat={station.lat} lon={station.lon} dirDeg={station.dirDeg} windMs={station.windMs} theme={theme} />
      <p className="popup-attr">
        <a href="https://pixweather.io" target="_blank" rel="noreferrer">Gögn og myndir: PIXWeather</a>
      </p>
    </div>
  );
}
