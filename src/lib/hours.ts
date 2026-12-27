import { formatHour, reykjavikNow, upcomingDays, weekdayShort } from './format';

export interface HourSlot {
  day: string;
  hour: number;
  key: string;
}

export function hourSlotKey(day: string, hour: number): string {
  return `${day}T${formatHour(hour)}`;
}

/** Next `count` hours starting at the current Reykjavík hour. */
export function upcomingHours(count = 72, now = reykjavikNow()): HourSlot[] {
  const days = upcomingDays(Math.ceil(count / 24) + 1, now.day);
  const slots: HourSlot[] = [];
  let dayIndex = 0;
  let hour = now.hour;
  while (slots.length < count && dayIndex < days.length) {
    const day = days[dayIndex];
    slots.push({ day, hour, key: hourSlotKey(day, hour) });
    hour += 1;
    if (hour > 23) {
      hour = 0;
      dayIndex += 1;
    }
  }
  return slots;
}

export function sliderLabel(slot: HourSlot, now = reykjavikNow(), lang: 'is' | 'en' = 'is'): string {
  if (slot.day === now.day && slot.hour === now.hour) return lang === 'en' ? 'Now' : 'Núna';
  const stamp = `${weekdayShort(slot.day, lang)} ${formatHour(slot.hour)}:00`;
  return stamp.charAt(0).toUpperCase() + stamp.slice(1);
}

export function slotIndex(slots: HourSlot[], day: string, hour: number): number {
  return slots.findIndex((slot) => slot.day === day && slot.hour === hour);
}
