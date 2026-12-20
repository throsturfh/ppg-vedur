import type { FlightRecord } from './flights';

export type ChallengePeriod = 'weekly' | 'monthly';
export type ChallengeMetric = 'distance_km' | 'duration_min' | 'flights_count' | 'max_alt_m' | 'to_count';

export interface ChallengeDef {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  period: ChallengePeriod;
  metric: ChallengeMetric;
  toId: string | null;
  toIds: string[];
  startsAt: string | null;
  endsAt: string | null;
  createdBy: string | null;
  isStarter: boolean;
}

export const STARTER_CHALLENGES: ChallengeDef[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    slug: 'hafrafell-lengsta-vika',
    title: 'Hafrafell: lengsta flug vikunnar',
    description: 'Lengsta flug í km frá Hafrafelli. Gildir bæði Hafrafell 1 og Hafrafell 3.',
    period: 'weekly',
    metric: 'distance_km',
    toId: 'hopp-7',
    toIds: ['hopp-7', 'hopp-6'],
    startsAt: null,
    endsAt: null,
    createdBy: null,
    isStarter: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    slug: 'flest-flug-vika',
    title: 'Flest flug vikunnar',
    description: 'Skráðu sem flest flug á þessari viku.',
    period: 'weekly',
    metric: 'flights_count',
    toId: null,
    toIds: [],
    startsAt: null,
    endsAt: null,
    createdBy: null,
    isStarter: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    slug: 'hafrafell-timi-vika',
    title: 'Hafrafell: lengsti flugtími vikunnar',
    description: 'Lengsti flugtími í mínútum frá Hafrafelli. Gildir bæði Hafrafell 1 og Hafrafell 3.',
    period: 'weekly',
    metric: 'duration_min',
    toId: 'hopp-7',
    toIds: ['hopp-7', 'hopp-6'],
    startsAt: null,
    endsAt: null,
    createdBy: null,
    isStarter: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    slug: 'lengsti-timi-manudur',
    title: 'Lengsti flugtími mánaðarins',
    description: 'Lengsta flug mánaðarins, mælt í mínútum.',
    period: 'monthly',
    metric: 'duration_min',
    toId: null,
    toIds: [],
    startsAt: null,
    endsAt: null,
    createdBy: null,
    isStarter: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    slug: 'flestir-stadir-manudur',
    title: 'Flestir tökustaðir mánaðarins',
    description: 'Fljúgðu á sem flesta ólíka tökustaði í þessum mánuði.',
    period: 'monthly',
    metric: 'to_count',
    toId: null,
    toIds: [],
    startsAt: null,
    endsAt: null,
    createdBy: null,
    isStarter: true,
  },
];

function startOfWeekUtc(day: string): string {
  const date = new Date(`${day}T12:00:00Z`);
  const weekday = date.getUTCDay();
  const mondayOffset = weekday === 0 ? 6 : weekday - 1;
  date.setUTCDate(date.getUTCDate() - mondayOffset);
  return date.toISOString().slice(0, 10);
}

function startOfMonth(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

export function challengeWindow(challenge: ChallengeDef, today: string): { from: string; to: string } {
  if (challenge.startsAt && challenge.endsAt) {
    return { from: challenge.startsAt.slice(0, 10), to: challenge.endsAt.slice(0, 10) };
  }
  if (challenge.period === 'monthly') {
    const from = startOfMonth(today);
    const next = new Date(`${from}T12:00:00Z`);
    next.setUTCMonth(next.getUTCMonth() + 1);
    next.setUTCDate(0);
    return { from, to: next.toISOString().slice(0, 10) };
  }
  const from = startOfWeekUtc(today);
  const end = new Date(`${from}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  return { from, to: end.toISOString().slice(0, 10) };
}

function inWindow(flight: FlightRecord, from: string, to: string): boolean {
  const day = flight.flownOn ?? flight.startedAt?.slice(0, 10) ?? null;
  if (!day) return false;
  return day >= from && day <= to;
}

function matchesTakeoff(flight: FlightRecord, challenge: ChallengeDef): boolean {
  const ids = challenge.toIds.length ? challenge.toIds : (challenge.toId ? [challenge.toId] : []);
  if (!ids.length) return true;
  return flight.toId != null && ids.includes(flight.toId);
}

/** Best challenge value from the pilot's flights in the current period. */
export function challengeProgress(challenge: ChallengeDef, flights: FlightRecord[], today: string): number {
  const window = challengeWindow(challenge, today);
  const rows = flights.filter((flight) => inWindow(flight, window.from, window.to) && matchesTakeoff(flight, challenge));
  if (challenge.metric === 'flights_count') return rows.length;
  if (challenge.metric === 'to_count') {
    return new Set(rows.map((flight) => flight.toId).filter((id): id is string => Boolean(id))).size;
  }
  let best = 0;
  for (const flight of rows) {
    const value = challenge.metric === 'distance_km'
      ? flight.maxDistanceKm
      : challenge.metric === 'duration_min'
        ? flight.durationMin
        : flight.maxAltM;
    if (value != null && value > best) best = value;
  }
  return best;
}

const TAKEOFF_NAMES: Record<string, string> = {
  'hopp-7': 'Hafrafell 1',
  'hopp-6': 'Hafrafell 3',
};

/** Replace internal takeoff ids such as hopp-7 with the names pilots see on the map. */
export function publicChallengeText(text: string, names: Record<string, string> = TAKEOFF_NAMES): string {
  return text
    .replace(/\s*\((hopp-\d+)\)/gi, '')
    .replace(/\bhopp-\d+\b/gi, (id) => names[id.toLowerCase()] ?? names[id] ?? 'tökustaður')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function metricLabel(metric: ChallengeMetric, value: number): string {
  if (metric === 'distance_km') return `${value.toFixed(1).replace('.', ',')} km`;
  if (metric === 'duration_min') return `${Math.round(value)} mín`;
  if (metric === 'max_alt_m') return `${Math.round(value)} m`;
  if (metric === 'to_count') return `${Math.round(value)} staðir`;
  return `${Math.round(value)} flug`;
}

export function parseChallengeRow(value: unknown): ChallengeDef | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || typeof row.title !== 'string') return null;
  const period = row.period === 'monthly' ? 'monthly' : 'weekly';
  const metric = row.metric === 'duration_min' || row.metric === 'flights_count' || row.metric === 'max_alt_m' || row.metric === 'to_count'
    ? row.metric
    : 'distance_km';
  const toIds = Array.isArray(row.to_ids) ? row.to_ids.filter((id): id is string => typeof id === 'string') : [];
  return {
    id: row.id,
    slug: typeof row.slug === 'string' ? row.slug : null,
    title: row.title,
    description: publicChallengeText(typeof row.description === 'string' ? row.description : ''),
    period,
    metric,
    toId: typeof row.to_id === 'string' ? row.to_id : null,
    toIds,
    startsAt: typeof row.starts_at === 'string' ? row.starts_at : null,
    endsAt: typeof row.ends_at === 'string' ? row.ends_at : null,
    createdBy: typeof row.created_by === 'string' ? row.created_by : null,
    isStarter: row.is_starter === true,
  };
}
