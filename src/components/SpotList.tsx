import { compassIs } from '../lib/direction';
import { formatMs } from '../lib/format';
import type { SpotSortMode } from '../lib/spotSort';
import type { Status, Takeoff } from '../types';
import { Star } from './icons';

export interface ListRow {
  spot: Takeoff;
  status: Status;
  wind: number | null;
  dir: number | null;
}

export function SpotList({
  rows,
  selectedId,
  favorites,
  flownIds,
  flownCount,
  totalCount,
  query,
  onQuery,
  onSelect,
  onToggleFavorite,
  onToggleFlown,
  onShowAll,
  sortMode,
  onSortMode,
}: {
  rows: ListRow[];
  selectedId: string | null;
  favorites: string[];
  flownIds: string[];
  flownCount: number;
  totalCount: number;
  query: string;
  onQuery: (value: string) => void;
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleFlown: (id: string) => void;
  onShowAll: () => void;
  sortMode: SpotSortMode;
  onSortMode: (mode: SpotSortMode) => void;
}) {
  return (
    <div className="spot-block">
      <div className="spot-head">
        <h3>Tökustaðir á kortasvæði ({rows.length})</h3>
        <p className="flown-progress num">{flownCount} / {totalCount} flugstaðir flognir</p>
        <div className="seg" role="group" aria-label="Röðun tökustaða">
          <button type="button" aria-pressed={sortMode === 'favorites'} onClick={() => onSortMode('favorites')}>Uppáhalds efst</button>
          <button type="button" aria-pressed={sortMode === 'status'} onClick={() => onSortMode('status')}>Grænt, gult, rautt</button>
        </div>
        <input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Leita" aria-label="Leita að stað" type="search" />
      </div>
      {!rows.length ? (
        <div className="list-empty-state">
          <p className="quiet list-empty">Engir tökustaðir á þessu kortasvæði.</p>
          <button type="button" className="pill" onClick={onShowAll}>Sýna allt landið</button>
        </div>
      ) : (
        <ul className="spot-list">
          {rows.map((row) => {
            const on = favorites.includes(row.spot.id);
            const flown = flownIds.includes(row.spot.id);
            return (
              <li key={row.spot.id} className={row.spot.id === selectedId ? 'on' : undefined}>
                <button
                  type="button"
                  className="star"
                  aria-pressed={on}
                  aria-label={on ? `Taka stjörnu af ${row.spot.name}` : `Stjörnumerkja ${row.spot.name}`}
                  onClick={() => onToggleFavorite(row.spot.id)}
                >
                  <Star on={on} />
                </button>
                <button type="button" className="pick" onClick={() => onSelect(row.spot.id)}>
                  <i className={`dot ${row.status}`} />
                  <span className="name">
                    {row.spot.name}
                    {flown && <span className="flown-badge" title="Flogið hér">✓</span>}
                  </span>
                  <span className="num">{formatMs(row.wind)}</span>
                  <span className="dir num">{row.dir == null ? row.spot.dirLabel : compassIs(row.dir)}</span>
                </button>
                <button
                  type="button"
                  className={`flown-mark${flown ? ' on' : ''}`}
                  aria-pressed={flown}
                  aria-label={flown ? `Afmerkja ${row.spot.name} sem flogið` : `Merkja ${row.spot.name} sem flogið hér`}
                  onClick={() => onToggleFlown(row.spot.id)}
                >
                  ✓
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
