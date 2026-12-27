export function formatMs(value: number | null, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return value.toFixed(digits).replace('.', ',');
}

export function formatM(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '−' : '';
  const body = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return sign + body;
}

export function formatHour(hour: number): string {
  return String(hour).padStart(2, '0');
}

/** Hour labels on Klukkustundir cards, e.g. 11:00. */
export function formatHourClock(hour: number): string {
  return `${formatHour(hour)}:00`;
}

export function formatSpan(from: number, to: number): string {
  return from === to ? String(from) : `${from}–${to}`;
}

/** Hour H covers [H:00, H+1:00). Always show a range with the kl. prefix. */
export function formatWindow(from: number, to: number): string {
  return `kl. ${from}–${to + 1}`;
}

function clockOrHour(minutes: number): string {
  const wrapped = ((Math.round(minutes) % 1440) + 1440) % 1440;
  if (wrapped % 60 === 0) return String(wrapped / 60);
  const hour = Math.floor(wrapped / 60);
  const minute = wrapped % 60;
  return `${hour}:${String(minute).padStart(2, '0')}`;
}

/** Clip a daylight flight window so the printed range never runs past sunrise or sunset. */
export function formatDaylightWindow(
  from: number,
  to: number,
  sunriseMin: number | null,
  sunsetMin: number | null,
  allowNight = false,
): string {
  if (allowNight || sunriseMin == null || sunsetMin == null) return formatWindow(from, to);
  const start = Math.max(from * 60, sunriseMin);
  const end = Math.min((to + 1) * 60, sunsetMin);
  if (!(end > start)) return formatWindow(from, to);
  return `kl. ${clockOrHour(start)}–${clockOrHour(end)}`;
}

export function reykjavikNow(date = new Date()): { day: string; hour: number } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Atlantic/Reykjavik',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export function upcomingDays(count = 7, today = reykjavikNow().day): string[] {
  const start = new Date(`${today}T12:00:00Z`);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start.getTime() + index * 86_400_000);
    return date.toISOString().slice(0, 10);
  });
}

const WEEKDAY_SHORT = ['sun', 'mán', 'þri', 'mið', 'fim', 'fös', 'lau'];
const WEEKDAY_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_LONG = ['sunnudagur', 'mánudagur', 'þriðjudagur', 'miðvikudagur', 'fimmtudagur', 'föstudagur', 'laugardagur'];
const MONTHS = ['janúar', 'febrúar', 'mars', 'apríl', 'maí', 'júní', 'júlí', 'ágúst', 'september', 'október', 'nóvember', 'desember'];
const MONTHS_SHORT = ['jan', 'feb', 'mar', 'apr', 'maí', 'jún', 'júl', 'ágú', 'sep', 'okt', 'nóv', 'des'];

function utcNoon(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

export function weekdayShort(day: string, lang: 'is' | 'en' = 'is'): string {
  const index = utcNoon(day).getUTCDay();
  return (lang === 'en' ? WEEKDAY_SHORT_EN : WEEKDAY_SHORT)[index] ?? '';
}

export function formatDayDate(day: string): string {
  const date = utcNoon(day);
  const weekday = weekdayShort(day);
  const titled = weekday ? weekday.charAt(0).toUpperCase() + weekday.slice(1) : '';
  const month = MONTHS_SHORT[date.getUTCMonth()] ?? '';
  return `${titled} ${date.getUTCDate()}. ${month}`;
}

export function formatWhen(day: string, hour: number): string {
  const date = utcNoon(day);
  const weekday = WEEKDAY_LONG[date.getUTCDay()] ?? '';
  const month = MONTHS[date.getUTCMonth()] ?? '';
  return `${weekday} ${date.getUTCDate()}. ${month} · kl. ${formatHour(hour)}`;
}

export function fold(value: string): string {
  return value
    .toLocaleLowerCase('is')
    .replace(/á/g, 'a')
    .replace(/é/g, 'e')
    .replace(/í/g, 'i')
    .replace(/ó/g, 'o')
    .replace(/ú/g, 'u')
    .replace(/ý/g, 'y')
    .replace(/æ/g, 'ae')
    .replace(/ö/g, 'o')
    .replace(/ð/g, 'd')
    .replace(/þ/g, 'th');
}

export function placeCount(count: number): string {
  if (count === 0) return 'enginn';
  if (count === 1) return '1 staður';
  return `${count} staðir`;
}

export function flyableCount(count: number): string {
  if (count === 1) return '1 fljúganlegur';
  return `${count} fljúganlegir`;
}

export function hourKey(day: string, hour: number): string {
  return `${day}T${formatHour(hour)}:00`;
}
