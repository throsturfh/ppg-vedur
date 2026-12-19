export function toggleFavoriteId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

export function isFavoriteId(ids: string[], id: string): boolean {
  return ids.includes(id);
}
