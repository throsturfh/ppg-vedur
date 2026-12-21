import type { Status } from '../types';

export const STATUS_ORDER: Record<Status, number> = {
  perfect: 0,
  flyable: 1,
  marginal: 2,
  nogo: 3,
  unknown: 4,
};

export type SpotSortMode = 'favorites' | 'status';

export interface SortableSpotRow {
  spot: { id: string; name: string };
  status: Status;
}

export function normalizeSpotSortMode(value: unknown): SpotSortMode {
  return value === 'status' ? 'status' : 'favorites';
}

function byStatusThenName<T extends SortableSpotRow>(a: T, b: T): number {
  return STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.spot.name.localeCompare(b.spot.name, 'is');
}

/** Starred takeoffs stay above the rest unless the user asks for status order only. */
export function sortSpotRows<T extends SortableSpotRow>(
  rows: T[],
  favorites: readonly string[],
  mode: SpotSortMode = 'favorites',
): T[] {
  if (mode === 'status') return rows.slice().sort(byStatusThenName);
  const starred = new Set(favorites);
  return rows.slice().sort((a, b) => {
    const fav = Number(starred.has(b.spot.id)) - Number(starred.has(a.spot.id));
    if (fav) return fav;
    return byStatusThenName(a, b);
  });
}
