import { compassIs } from '../lib/direction';
import { formatMs } from '../lib/format';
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
  onSelect,
  onToggleFavorite,
}: {
  rows: ListRow[];
  selectedId: string | null;
  favorites: string[];
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  if (!rows.length) return <p className="quiet list-empty">Ekkert finnst.</p>;
  return (
    <ul className="spot-list">
      {rows.map((row) => {
        const on = favorites.includes(row.spot.id);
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
              <span className="name">{row.spot.name}</span>
              <span className="num">{formatMs(row.wind)}</span>
              <span className="dir num">{row.dir == null ? row.spot.dirLabel : compassIs(row.dir)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
