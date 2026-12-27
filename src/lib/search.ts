import { fold } from './format';

export interface SearchHit {
  id: string;
  name: string;
  kind: 'to' | 'vedur' | 'pixweather';
  lat: number;
  lon: number;
  detail: string;
}

function haystackMatch(hay: string, needle: string): boolean {
  const folded = fold(hay);
  if (folded.includes(needle)) return true;
  if (needle.length < 4) return false;
  const stem = needle.slice(0, 4);
  return folded.split(/[^a-z0-9]+/).some((word) => word.startsWith(stem));
}

export function matchesQuery(name: string, query: string): boolean {
  const needle = fold(query.trim());
  if (!needle) return false;
  return haystackMatch(name, needle);
}

export function searchPlaces(
  query: string,
  takeoffs: Array<{ id: string; name: string; lat: number; lon: number }>,
  stations: Array<{ id: string; name: string; lat: number; lon: number; kind?: string; source?: string; shortName?: string }>,
  limit = 12,
  lang: 'is' | 'en' = 'is',
): SearchHit[] {
  const needle = fold(query.trim());
  if (!needle) return [];
  const hits: SearchHit[] = [];
  for (const spot of takeoffs) {
    if (!haystackMatch(spot.name, needle)) continue;
    hits.push({ id: spot.id, name: spot.name, kind: 'to', lat: spot.lat, lon: spot.lon, detail: lang === 'en' ? 'Takeoff' : 'Tökustaður' });
  }
  for (const station of stations) {
    const hay = `${station.name} ${station.shortName ?? ''}`;
    if (!haystackMatch(hay, needle)) continue;
    const pix = station.kind === 'pixweather' || station.id.startsWith('pix-') || station.source === 'PIXWeather';
    hits.push({
      id: station.id,
      name: station.name,
      kind: pix ? 'pixweather' : 'vedur',
      lat: station.lat,
      lon: station.lon,
      detail: pix ? 'PIXWeather' : (lang === 'en' ? 'Weather station' : 'Veðurstöð'),
    });
  }
  hits.sort((a, b) => {
    const aStarts = fold(a.name).startsWith(needle) ? 0 : 1;
    const bStarts = fold(b.name).startsWith(needle) ? 0 : 1;
    if (aStarts !== bStarts) return aStarts - bStarts;
    return a.name.localeCompare(b.name, 'is');
  });
  return hits.slice(0, limit);
}
