import type { Status } from '../types';

export const STATUS_ORDER: Record<Status, number> = {
  perfect: 0,
  flyable: 1,
  marginal: 2,
  nogo: 3,
  unknown: 4,
};

export interface SortableSpotRow {
  spot: { id: string; name: string };
  status: Status;
}

/** Starred takeoffs stay above the rest. Each group keeps flyability, then Icelandic name order. */
export function sortSpotRows<T extends SortableSpotRow>(rows: T[], favorites: readonly string[]): T[] {
  const starred = new Set(favorites);
  return rows.slice().sort((a, b) => {
    const fav = Number(starred.has(b.spot.id)) - Number(starred.has(a.spot.id));
    if (fav) return fav;
    return STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.spot.name.localeCompare(b.spot.name, 'is');
  });
}
