import { useMemo, useState } from 'react';
import type { Theme } from '../lib/theme';
import { useOverlayDismiss, useOverlayHistory } from '../lib/useOverlay';
import { haversineKm } from '../lib/regions';
import type { Sector, StationObservation, Takeoff } from '../types';
import { DialogBar } from './DialogBar';
import { HolfuyStationRow } from './PixReadings';
import { PixStationDetail } from './PixStationDetail';

export function PixWeatherView({
  stations,
  favorites,
  theme,
  takeoffs = [],
  initialStationId = null,
  onToggleFavorite,
  onClose,
}: {
  stations: StationObservation[];
  favorites: string[];
  theme: Theme;
  takeoffs?: Takeoff[];
  initialStationId?: string | null;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}) {
  const pix = useMemo(
    () => stations.filter((station) => station.kind === 'pixweather' || station.id.startsWith('pix-')),
    [stations],
  );
  const [onlyFav, setOnlyFav] = useState(favorites.length > 0);
  const [selectedId, setSelectedId] = useState<string | null>(initialStationId);
  const visible = onlyFav ? pix.filter((station) => favorites.includes(station.id) || favorites.includes(station.shortName ?? '')) : pix;
  const selected = pix.find((station) => station.id === selectedId) ?? null;
  useOverlayDismiss(true, () => {
    if (selectedId) {
      setSelectedId(null);
      return;
    }
    onClose();
  }, 'pixweather');
  useOverlayHistory(Boolean(selectedId), () => setSelectedId(null), 'pixweather-station');

  return (
    <div className="modal pix-view-modal" role="presentation" onClick={onClose}>
      <div className="sheet pix-view-sheet" role="dialog" aria-modal="true" aria-labelledby="pix-view-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar
          title={selected ? selected.name : 'PIXWeather'}
          titleId="pix-view-title"
          onClose={onClose}
          onBack={selected ? () => setSelectedId(null) : undefined}
        />
        {!selected && (
        <div className="pix-view-toolbar">
          <button type="button" className={`pill${onlyFav ? ' on' : ''}`} aria-pressed={onlyFav} onClick={() => setOnlyFav(true)}>
            ★ Bara uppáhalds
          </button>
          <button type="button" className={`pill${!onlyFav ? ' on' : ''}`} aria-pressed={!onlyFav} onClick={() => setOnlyFav(false)}>
            Sjá allar
          </button>
          <p className="quiet-inline">{visible.length === 1 ? '1 stöð' : `${visible.length} stöðvar`}</p>
        </div>
        )}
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
                  <HolfuyStationRow station={station} sectors={nearestTakeoffSectors(station, takeoffs)} onPick={() => setSelectedId(station.id)} />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="pix-station-detail">
            <PixStationDetail station={selected} theme={theme} sectors={nearestTakeoffSectors(selected, takeoffs)} />
          </div>
        )}
        {!pix.length && (
          <p className="quiet">PIXWeather-stöðvar nást ekki í augnablikinu. Reyndu aftur síðar.</p>
        )}
      </div>
    </div>
  );
}

function nearestTakeoffSectors(station: StationObservation, takeoffs: Takeoff[]): Sector[] {
  let best: { km: number; sectors: Sector[] } | null = null;
  for (const takeoff of takeoffs) {
    if (!takeoff.sectors.length) continue;
    const km = haversineKm(station.lat, station.lon, takeoff.lat, takeoff.lon);
    if (km > 25) continue;
    if (!best || km < best.km) best = { km, sectors: takeoff.sectors };
  }
  return best?.sectors ?? [];
}
