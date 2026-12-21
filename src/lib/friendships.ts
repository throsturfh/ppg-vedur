export interface FriendshipLike {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'declined';
}

export function friendshipPairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function friendshipsBetween(rows: FriendshipLike[], userA: string, userB: string): FriendshipLike[] {
  return rows.filter((row) => (
    (row.requester_id === userA && row.addressee_id === userB)
    || (row.requester_id === userB && row.addressee_id === userA)
  ));
}

export type FriendRequestAction =
  | { kind: 'already'; row: FriendshipLike }
  | { kind: 'accept'; row: FriendshipLike }
  | { kind: 'insert' };

/** Decide whether to insert, accept a reverse pending request, or keep the existing pair. */
export function resolveFriendRequest(rows: FriendshipLike[], fromId: string, toId: string): FriendRequestAction {
  const pair = friendshipsBetween(rows, fromId, toId);
  const accepted = pair.find((row) => row.status === 'accepted');
  if (accepted) return { kind: 'already', row: accepted };
  const reversePending = pair.find((row) => row.status === 'pending' && row.requester_id === toId && row.addressee_id === fromId);
  if (reversePending) return { kind: 'accept', row: reversePending };
  const samePending = pair.find((row) => row.status === 'pending' && row.requester_id === fromId && row.addressee_id === toId);
  if (samePending) return { kind: 'already', row: samePending };
  return { kind: 'insert' };
}

/** Keep one row per undirected pair. Prefer accepted, then the oldest pending. */
export function dedupeFriendships<T extends FriendshipLike & { created_at?: string }>(rows: T[]): T[] {
  const best = new Map<string, T>();
  const rank = (row: T) => (row.status === 'accepted' ? 0 : row.status === 'pending' ? 1 : 2);
  for (const row of rows) {
    const key = friendshipPairKey(row.requester_id, row.addressee_id);
    const current = best.get(key);
    if (!current) {
      best.set(key, row);
      continue;
    }
    const better = rank(row) < rank(current)
      || (rank(row) === rank(current) && String(row.created_at ?? '') < String(current.created_at ?? ''));
    if (better) best.set(key, row);
  }
  return [...best.values()];
}
