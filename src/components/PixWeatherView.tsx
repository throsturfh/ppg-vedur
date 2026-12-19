import { useMemo, useState } from 'react';
import { compassIs } from '../lib/direction';
import { formatMs } from '../lib/format';
import { knotsToMs, observationsOrLatest } from '../lib/pixweather';
import { stationPhotos } from '../lib/pixPhotos';
import { formatStationAge } from '../lib/stationAge';
import type { Theme } from '../lib/theme';
import type { PixObservation, StationObservation } from '../types';
import { PhotoCarousel } from './PhotoCarousel';
import { PixStationMiniMap } from './PixStationMiniMap';

function clockLabel(value: string): string {
  if (!value) return '—';
  const parsed = Date.parse(value.endsWith('Z') || value.includes('+') ? value : `${value}Z`);
  if (!Number.isFinite(parsed)) return value;
  const date = new Date(parsed);
  return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
}

function ReadingsTable({ rows }: { rows: PixObservation[] }) {
  const shown = rows.slice(0, 10);
  if (!shown.length) return <p className="quiet">Engar nýlegar mælingar.</p>;
  return (
    <div className="pix-readings-wrap">
      <table className="pix-readings">
        <thead>
          <tr>
            <th>Klukka</th>
            <th>Hiti °C</th>
            <th>QNH hPa</th>
            <th>Vindátt° / hraði m/s</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => (
            <tr key={`${row.timestampUtc}-${row.windSpeedKts}`}>
              <td className="num">{clockLabel(row.timestampUtc)}</td>
              <td className="num">{row.temperatureC == null ? '—' : formatMs(row.temperatureC)}</td>
              <td className="num">{row.pressureQnhHpa == null && row.pressureHpa == null ? '—' : formatMs(row.pressureQnhHpa ?? row.pressureHpa)}</td>
              <td className="num">
                {row.windDirDeg == null ? '—' : `${Math.round(row.windDirDeg)}°`}
                {' / '}
                {formatMs(knotsToMs(row.windSpeedKts))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PixWeatherView({
  stations,
  favorites,
  theme,
  onToggleFavorite,
  onClose,
}: {
  stations: StationObservation[];
  favorites: string[];
  theme: Theme;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}) {
  const pix = useMemo(
    () => stations.filter((station) => station.kind === 'pixweather' || station.id.startsWith('pix-')),
    [stations],
  );
  const [onlyFav, setOnlyFav] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visible = onlyFav ? pix.filter((station) => favorites.includes(station.id) || favorites.includes(station.shortName ?? '')) : pix;
  const selected = pix.find((station) => station.id === selectedId) ?? null;
  const photos = stationPhotos(selected);
  const observations = selected?.observations?.length
    ? selected.observations
    : observationsOrLatest([], selected ? {
      timestampUtc: selected.time ?? '',
      windSpeedKts: selected.windMs == null ? null : selected.windMs / 0.514444,
      windGustKts: selected.gustMs == null ? null : selected.gustMs / 0.514444,
      windMinKts: null,
      windDirDeg: selected.dirDeg,
      temperatureC: selected.tempC,
      humidityPct: selected.humidityPct ?? null,
      pressureHpa: selected.pressureHpa ?? null,
      dewpointC: selected.dewpointC ?? null,
    } : null);

  return (
    <div className="modal pix-view-modal" role="presentation" onClick={onClose}>
      <div className="sheet pix-view-sheet" role="dialog" aria-modal="true" aria-labelledby="pix-view-title" onClick={(event) => event.stopPropagation()}>
        <header className="sheet-head">
          <h2 id="pix-view-title">PIXWeather</h2>
          <button type="button" onClick={onClose}>Loka</button>
        </header>
        <div className="pix-view-toolbar">
          <button type="button" className={`pill${onlyFav ? ' on' : ''}`} aria-pressed={onlyFav} onClick={() => setOnlyFav((value) => !value)}>
            ★ Bara uppáhalds
          </button>
          <p className="quiet-inline">{visible.length === 1 ? '1 stöð' : `${visible.length} stöðvar`}</p>
        </div>
        {!selected ? (
          <ul className="pix-station-list">
            {visible.map((station) => {
              const fav = favorites.includes(station.id) || favorites.includes(station.shortName ?? '');
              const thumb = stationPhotos(station)[0]?.thumbnailUrl ?? station.cameras?.[0]?.thumbnailUrl;
              return (
                <li key={station.id}>
                  <button
                    type="button"
                    className="star"
                    aria-pressed={fav}
                    aria-label={fav ? `Taka stjörnu af ${station.name}` : `Stjörnumerkja ${station.name}`}
                    onClick={() => onToggleFavorite(station.id)}
                  >
                    {fav ? '★' : '☆'}
                  </button>
                  <button type="button" className="pix-station-pick" onClick={() => setSelectedId(station.id)}>
                    {thumb ? <img src={thumb} alt="" /> : <span className="pix-thumb-empty">—</span>}
                    <span>
                      <strong>{station.name}</strong>
                      <span className="num">
                        {formatMs(station.windMs)} m/s
                        {station.gustMs != null ? ` · hviða ${formatMs(station.gustMs)}` : ''}
                        {station.tempC != null ? ` · ${formatMs(station.tempC)} °C` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="pix-station-detail">
            <button type="button" className="pill" onClick={() => setSelectedId(null)}>Til baka</button>
            <h3>{selected.name}</h3>
            <p className="num">
              {formatMs(selected.windMs)} m/s
              {selected.dirDeg != null ? ` · ${compassIs(selected.dirDeg)} ${Math.round(selected.dirDeg)}°` : ''}
              {selected.time ? ` · ${formatStationAge(selected.time)}` : ''}
            </p>
            <PhotoCarousel photos={photos} title={selected.name} embedded />
            <h3>Nýlegar mælingar</h3>
            <ReadingsTable rows={observations} />
            <h3>Stöð á korti</h3>
            <PixStationMiniMap lat={selected.lat} lon={selected.lon} dirDeg={selected.dirDeg} windMs={selected.windMs} theme={theme} />
            <p className="popup-attr">
              <a href="https://pixweather.io" target="_blank" rel="noreferrer">Gögn og myndir: PIXWeather</a>
            </p>
          </div>
        )}
        {!pix.length && (
          <p className="quiet">PIXWeather-stöðvar nást ekki í augnablikinu. Reyndu aftur síðar.</p>
        )}
      </div>
    </div>
  );
}
