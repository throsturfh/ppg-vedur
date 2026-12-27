export type ChartPeriod = 'today' | '3d' | 'week' | 'month';

export const CHART_PERIODS: Array<{ id: ChartPeriod; label: string; hint: string }> = [
  { id: 'today', label: 'Í dag', hint: 'Mælingar frá miðnætti' },
  { id: '3d', label: 'Síðustu 3 dagar', hint: 'Síðustu 72 klukkustundir' },
  { id: 'week', label: 'Síðasta vika', hint: 'Síðustu 7 dagar' },
  { id: 'month', label: 'Síðasti mánuður', hint: 'Síðustu 30 dagar' },
];

export function periodHours(period: ChartPeriod): number {
  if (period === 'today') return 24;
  if (period === '3d') return 72;
  if (period === 'week') return 24 * 7;
  return 24 * 30;
}

export function periodPastDays(period: ChartPeriod): number {
  if (period === 'today') return 1;
  if (period === '3d') return 3;
  if (period === 'week') return 7;
  return 30;
}

export function parseChartPeriod(value: unknown): ChartPeriod {
  return value === '3d' || value === 'week' || value === 'month' ? value : 'today';
}

const EN_PERIODS: Record<ChartPeriod, string> = {
  today: 'Today',
  '3d': 'Last 3 days',
  week: 'Last week',
  month: 'Last month',
};

export function periodLabel(period: ChartPeriod, lang: 'is' | 'en' = 'is'): string {
  if (lang === 'en') return EN_PERIODS[period];
  return CHART_PERIODS.find((item) => item.id === period)?.label ?? 'Í dag';
}

/** Keep samples inside the selected window. Times are ISO-like strings. */
export function inPeriodWindow(time: string, period: ChartPeriod, now = Date.now()): boolean {
  const parsed = Date.parse(time.endsWith('Z') || time.includes('+') ? time : `${time}Z`);
  if (!Number.isFinite(parsed)) return period === 'today';
  if (period === 'today') {
    const stamp = new Date(now);
    const start = Date.UTC(stamp.getUTCFullYear(), stamp.getUTCMonth(), stamp.getUTCDate());
    return parsed >= start && parsed <= now + 60 * 60 * 1000;
  }
  return parsed >= now - periodHours(period) * 60 * 60 * 1000 && parsed <= now + 60 * 60 * 1000;
}

export function filterPeriodTimes<T extends { time?: string }>(rows: T[], period: ChartPeriod, now = Date.now()): T[] {
  return rows.filter((row) => row.time && inPeriodWindow(row.time, period, now));
}

export function availableRangeLabel(times: string[], lang: 'is' | 'en' = 'is'): string | null {
  const stamps = times.map((time) => Date.parse(time.endsWith('Z') || time.includes('+') ? time : `${time}Z`)).filter(Number.isFinite);
  if (stamps.length < 2) return stamps.length === 1 ? (lang === 'en' ? 'Only one reading is available.' : 'Aðeins ein mæling er tiltæk.') : null;
  const min = new Date(Math.min(...stamps));
  const max = new Date(Math.max(...stamps));
  const fmt = (date: Date) => `${String(date.getUTCDate()).padStart(2, '0')}.${String(date.getUTCMonth() + 1).padStart(2, '0')} ${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
  return lang === 'en' ? `Available data: ${fmt(min)}–${fmt(max)}` : `Tiltæk gögn: ${fmt(min)}–${fmt(max)}`;
}
