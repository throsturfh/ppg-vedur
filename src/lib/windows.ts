import type { Status } from '../types';

export interface HourPoint {
  spotId: string;
  day: string;
  hour: number;
  status: Status;
  wind: number | null;
  gust?: number | null;
  dir?: number | null;
  daylight: boolean;
}

export interface DaySummary {
  day: string;
  status: Status;
  from: number | null;
  to: number | null;
  bestHour: number | null;
  topId: string | null;
  topName: string | null;
  workingCount: number;
  topWind: number | null;
  topGust: number | null;
  topDir: number | null;
}

const RANK: Record<Status, number> = {
  perfect: 3,
  flyable: 2,
  marginal: 1,
  nogo: 0,
  unknown: -1,
};

interface Block {
  from: number;
  to: number;
  hours: number[];
}

function longest(hours: { hour: number; status: Status }[], minRank: number, minHours = 1): Block | null {
  let best: Block | null = null;
  let run: number[] = [];
  let prev = -100;
  const close = () => {
    if (run.length < minHours) return;
    if (!best || run.length > best.hours.length) {
      best = { from: run[0], to: run[run.length - 1], hours: run.slice() };
    }
  };
  for (const item of hours) {
    if (RANK[item.status] >= minRank) {
      if (item.hour !== prev + 1) {
        close();
        run = [item.hour];
      } else run.push(item.hour);
      prev = item.hour;
    }
  }
  close();
  return best;
}

function dayStatus(points: HourPoint[]): Status {
  let best: Status = 'unknown';
  for (const point of points) {
    if (RANK[point.status] > RANK[best]) best = point.status;
  }
  if (best === 'perfect' || best === 'flyable' || best === 'marginal') return best;
  if (points.some((point) => point.status === 'nogo')) return 'nogo';
  return 'unknown';
}

export function summarizeDays(
  days: string[],
  points: HourPoint[],
  names: Map<string, string>,
  opts: { minHours?: number; allowNight?: boolean } = {},
): DaySummary[] {
  const minHours = opts.minHours ?? 1;
  const allowNight = opts.allowNight === true;
  return days.map((day) => {
    const dayPoints = points.filter((point) => point.day === day && (allowNight || point.daylight));
    const bySpot = new Map<string, HourPoint[]>();
    for (const point of dayPoints) {
      const list = bySpot.get(point.spotId);
      if (list) list.push(point);
      else bySpot.set(point.spotId, [point]);
    }

    let topId: string | null = null;
    let topScore = -1;
    let workingCount = 0;

    const nameOf = (id: string) => names.get(id) ?? id;
    for (const [spotId, spotPoints] of bySpot) {
      spotPoints.sort((a, b) => a.hour - b.hour);
      const spotStatus = dayStatus(spotPoints);
      if (spotStatus === 'perfect' || spotStatus === 'flyable' || spotStatus === 'marginal') workingCount += 1;
      const flyable = spotPoints.some((point) => point.status === 'perfect' || point.status === 'flyable');
      const marginal = spotPoints.some((point) => point.status === 'marginal');
      const hoursScore = spotPoints.reduce((sum, point) => {
        if (point.status === 'perfect') return sum + 4;
        if (point.status === 'flyable') return sum + 3;
        if (point.status === 'marginal') return sum + 1;
        return sum;
      }, 0);
      const score = (flyable ? 1000 : marginal ? 0 : -1) + hoursScore;
      const betterName = topId != null && nameOf(spotId).localeCompare(nameOf(topId), 'is') < 0;
      if (score > 0 && (score > topScore || (score === topScore && betterName))) {
        topScore = score;
        topId = spotId;
      }
    }

    const status = dayStatus(dayPoints);
    const topPoints = topId ? (bySpot.get(topId) ?? []) : [];
    const ordered = topPoints.slice().sort((a, b) => a.hour - b.hour);
    const flyBlock = longest(ordered, 2, minHours);
    const block = flyBlock ?? longest(ordered, 1, minHours);
    let bestHour: number | null = block ? block.from : null;
    if (block) {
      const inside = ordered.filter((point) => point.hour >= block.from && point.hour <= block.to);
      inside.sort((a, b) => {
        const rank = RANK[b.status] - RANK[a.status];
        if (rank !== 0) return rank;
        const aw = a.wind ?? 99;
        const bw = b.wind ?? 99;
        if (aw !== bw) return aw - bw;
        return a.hour - b.hour;
      });
      bestHour = inside[0]?.hour ?? block.from;
    }

    const bestPoint = bestHour != null
      ? ordered.find((point) => point.hour === bestHour) ?? ordered[0] ?? null
      : ordered[0] ?? null;

    return {
      day,
      status: status === 'perfect' || status === 'flyable' || status === 'marginal' ? status : dayPoints.some((point) => point.status === 'nogo') ? 'nogo' : 'unknown',
      from: block?.from ?? null,
      to: block?.to ?? null,
      bestHour,
      topId,
      topName: topId ? names.get(topId) ?? null : null,
      workingCount,
      topWind: bestPoint?.wind ?? null,
      topGust: bestPoint?.gust ?? null,
      topDir: bestPoint?.dir ?? null,
    };
  });
}
