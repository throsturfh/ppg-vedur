import { formatMs } from '../lib/format';
import { useOverlayDismiss } from '../lib/useOverlay';
import type { StationObservation, Takeoff } from '../types';
import { DialogBar } from './DialogBar';

export function FavoritesPanel({
  takeoffs,
  stations,
  favoriteTakeoffs,
  favoriteStations,
  liveWind,
  onJumpTakeoff,
  onJumpStation,
  onRemoveTakeoff,
  onRemoveStation,
  onClose,
}: {
  takeoffs: Takeoff[];
  stations: StationObservation[];
  favoriteTakeoffs: string[];
  favoriteStations: string[];
  liveWind: (spot: Takeoff) => number | null;
  onJumpTakeoff: (id: string) => void;
  onJumpStation: (id: string) => void;
  onRemoveTakeoff: (id: string) => void;
  onRemoveStation: (id: string) => void;
  onClose: () => void;
}) {
  const starredTakeoffs = takeoffs.filter((spot) => favoriteTakeoffs.includes(spot.id));
  const starredStations = stations.filter((station) => favoriteStations.includes(station.id));
  const empty = !starredTakeoffs.length && !starredStations.length;
  useOverlayDismiss(true, onClose, 'favorites');

  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <div className="sheet fav-sheet" role="dialog" aria-modal="true" aria-labelledby="fav-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar title="★ Uppáhalds" titleId="fav-title" onClose={onClose} />
        {empty && <p className="quiet">Engin uppáhalds enn. Stjörnumerktu tökustað eða veðurstöð.</p>}
        {starredTakeoffs.length > 0 && (
          <>
            <h3>Tökustaðir</h3>
            <ul className="fav-list">
              {starredTakeoffs.map((spot) => (
                <li key={spot.id}>
                  <button type="button" className="fav-jump" onClick={() => onJumpTakeoff(spot.id)}>
                    <span>{spot.name}</span>
                    <span className="num">{formatMs(liveWind(spot))} m/s</span>
                  </button>
                  <button type="button" className="fav-remove" onClick={() => onRemoveTakeoff(spot.id)} aria-label={`Fjarlægja ${spot.name}`}>✕</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {starredStations.length > 0 && (
          <>
            <h3>Veðurstöðvar</h3>
            <ul className="fav-list">
              {starredStations.map((station) => (
                <li key={station.id}>
                  <button type="button" className="fav-jump" onClick={() => onJumpStation(station.id)}>
                    <span>{station.name}</span>
                    <span className="num">{formatMs(station.windMs)} m/s</span>
                  </button>
                  <button type="button" className="fav-remove" onClick={() => onRemoveStation(station.id)} aria-label={`Fjarlægja ${station.name}`}>✕</button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
