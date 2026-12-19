import { compassIs } from './direction';
import { formatMs, formatWhen } from './format';
import { STATUS_LABEL } from './rating';
import type { HourSample, Status, Takeoff } from '../types';

export function parseDeepLink(search: string): { spot: string | null; day: string | null; hour: number | null } {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const spot = params.get('spot');
  const hourRaw = params.get('hour');
  if (!hourRaw) return { spot, day: null, hour: null };
  const iso = hourRaw.match(/^(\d{4}-\d{2}-\d{2})T(\d{2})/);
  if (iso) return { spot, day: iso[1], hour: Number(iso[2]) };
  const hour = Number(hourRaw);
  if (Number.isInteger(hour) && hour >= 0 && hour <= 23) return { spot, day: null, hour };
  return { spot, day: null, hour: null };
}

export function deepLinkUrl(spotId: string, day: string, hour: number, href = window.location.href): string {
  const url = new URL(href);
  url.searchParams.set('spot', spotId);
  url.searchParams.set('hour', `${day}T${String(hour).padStart(2, '0')}`);
  return url.toString();
}

export function shareSummary(opts: {
  spot: Takeoff;
  day: string;
  hour: number;
  status: Status;
  sample: HourSample | null;
  url: string;
}): string {
  const wind = opts.sample?.wind == null ? '—' : `${formatMs(opts.sample.wind)} m/s`;
  const gust = opts.sample?.gust == null ? '—' : `${formatMs(opts.sample.gust)} m/s`;
  const dir = opts.sample?.dir == null ? 'átt óþekkt' : `${compassIs(opts.sample.dir)} ${Math.round(opts.sample.dir)}°`;
  const rain = opts.sample?.precip == null ? '—' : `${formatMs(opts.sample.precip)} mm`;
  return [
    `Veðurgluggi · ${opts.spot.name} · ${STATUS_LABEL[opts.status]}`,
    formatWhen(opts.day, opts.hour),
    `Vindur ${wind} · hviða ${gust} · ${dir}`,
    `Úrkoma ${rain}`,
    opts.url,
  ].join('\n');
}
