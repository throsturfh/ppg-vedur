import { useMemo, useState } from 'react';
import type { Theme } from '../lib/theme';
import type { StationObservation } from '../types';
import { HolfuyStationRow } from './PixReadings';
import { PixStationDetail } from './PixStationDetail';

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
  const [onlyFav, setOnlyFav] = useState(favorites.length > 0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visible = onlyFav ? pix.filter((station) => favorites.includes(station.id) || favorites.includes(station.shortName ?? '')) : pix;
  const selected = pix.find((station) => station.id === selectedId) ?? null;

  return (
    <div className="modal pix-view-modal" role="presentation" onClick={onClose}>
      <div className="sheet pix-view-sheet" role="dialog" aria-modal="true" aria-labelledby="pix-view-title" onClick={(event) => event.stopPropagation()}>
        <header className="sheet-head">
          <h2 id="pix-view-title">PIXWeather</h2>
          <button type="button" onClick={onClose}>Loka</button>
        </header>
        <div className="pix-view-toolbar">
          <button type="button" className={`pill${onlyFav ? ' on' : ''}`} aria-pressed={onlyFav} onClick={() => setOnlyFav(true)}>
            ★ Bara uppáhalds
          </button>
          <button type="button" className={`pill${!onlyFav ? ' on' : ''}`} aria-pressed={!onlyFav} onClick={() => setOnlyFav(false)}>
            Sjá allar
          </button>
          <p className="quiet-inline">{visible.length === 1 ? '1 stöð' : `${visible.length} stöðvar`}</p>
        </div>
        {!selected ? (
          <ul className="holfuy-list pix-station-list">
            {visible.map((station) => {
              const fav = favorites.includes(station.id) || favorites.includes(station.shortName ?? '');
              return (
                <li key={station.id} className="holfuy-station">
                  <button
                    type="button"
                    className="star"
                    aria-pressed={fav}
                    aria-label={fav ? `Taka stjörnu af ${station.name}` : `Stjörnumerkja ${station.name}`}
                    onClick={() => onToggleFavorite(station.id)}
                  >
                    {fav ? '★' : '☆'}
                  </button>
                  <HolfuyStationRow station={station} onPick={() => setSelectedId(station.id)} />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="pix-station-detail">
            <button type="button" className="pill" onClick={() => setSelectedId(null)}>Til baka</button>
            <PixStationDetail station={selected} theme={theme} />
          </div>
        )}
        {!pix.length && (
          <p className="quiet">PIXWeather-stöðvar nást ekki í augnablikinu. Reyndu aftur síðar.</p>
        )}
      </div>
    </div>
  );
}
