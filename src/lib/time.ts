import { pad } from "./format";

const WEEKDAYS = ["sunnudagur", "mánudagur", "þriðjudagur", "miðvikudagur", "fimmtudagur", "föstudagur", "laugardagur"];
const WEEKDAYS_SHORT = ["sun", "mán", "þri", "mið", "fim", "fös", "lau"];
const MONTHS = ["jan", "feb", "mar", "apr", "maí", "jún", "júl", "ágú", "sep", "okt", "nóv", "des"];

export type IcelandClock = {
  iso: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function parts(now: Date): IcelandClock {
  const list = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Atlantic/Reykjavik",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => Number(list.find((part) => part.type === type)?.value);
  let hour = get("hour");
  if (hour === 24) hour = 0;
  const year = get("year");
  const month = get("month");
  const day = get("day");
  return {
    iso: `${year}-${pad(month)}-${pad(day)}`,
    year,
    month,
    day,
    hour,
    minute: get("minute"),
  };
}

export function icelandNow(now = new Date()): IcelandClock {
  return parts(now);
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function utcDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function weekdayShort(iso: string): string {
  return WEEKDAYS_SHORT[utcDate(iso).getUTCDay()] ?? "";
}

export function weekdayLong(iso: string): string {
  return WEEKDAYS[utcDate(iso).getUTCDay()] ?? "";
}

export function monthShortFromIso(iso: string): string {
  const month = Number(iso.slice(5, 7));
  return MONTHS[month - 1] ?? "";
}

export function dayChip(iso: string, today: string): { kicker: string; date: string } {
  const tomorrow = addDays(today, 1);
  const kicker = iso === today ? "Í dag" : iso === tomorrow ? "Á morgun" : weekdayShort(iso);
  const date = `${Number(iso.slice(8, 10))}. ${monthShortFromIso(iso)}`;
  return { kicker, date };
}

export function hourKey(iso: string, hour: number): string {
  return `${iso}T${pad(hour)}:00`;
}

export function isPastHour(iso: string, hour: number, now = icelandNow()): boolean {
  if (iso < now.iso) return true;
  if (iso > now.iso) return false;
  return hour < now.hour;
}

export function formatFetched(date: Date): string {
  const clock = parts(date);
  return `${clock.day}. ${MONTHS[clock.month - 1]} ${pad(clock.hour)}:${pad(clock.minute)} GMT`;
}

/** Shift an Open-Meteo local timestamp (YYYY-MM-DDTHH:MM) by minutes. */
export function shiftClock(isoLocal: string | null, minutes: number): string | null {
  if (!isoLocal) return null;
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  const total = Number(match[1]) * 60 + Number(match[2]) + minutes;
  const wrapped = ((total % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  const day = total < 0 ? " (daginn áður)" : total >= 1440 ? " (næsta dag)" : "";
  return `${pad(hh)}:${pad(mm)}${day}`;
}

export function clockOnly(isoLocal: string | null): string | null {
  if (!isoLocal) return null;
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : null;
}

export function dayLength(sunrise: string | null, sunset: string | null): string | null {
  const a = clockOnly(sunrise);
  const b = clockOnly(sunset);
  if (!a || !b) return null;
  const [ah, am] = a.split(":").map(Number);
  const [bh, bm] = b.split(":").map(Number);
  let mins = bh * 60 + bm - (ah * 60 + am);
  if (mins < 0) mins += 1440;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} klst` : `${h} klst ${m} mín`;
}
