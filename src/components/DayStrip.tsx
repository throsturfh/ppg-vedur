import { flyableCount, formatDayDate, formatWindow } from '../lib/format';
import { daylightLabel, solarDay, twilightLabel } from '../lib/solar';
import type { DaySummary } from '../lib/windows';
import type { ReactNode } from 'react';

function dayTone(status: DaySummary['status']): string {
  if (status === 'perfect' || status === 'flyable') return 'flyable';
  if (status === 'marginal') return 'marginal';
  return 'nogo';
}

export function DayStrip({
  days,
  favoritesOnly,
  selectedDay,
  lat,
  lon,
  areaControl,
  onSelect,
}: {
  days: DaySummary[];
  favoritesOnly: boolean;
  selectedDay: string;
  lat: number;
  lon: number;
  areaControl: ReactNode;
  onSelect: (day: DaySummary) => void;
}) {
  return (
    <section className="days" aria-label="Fluggluggar næstu daga">
      <div className="days-head">
        <h2>Fluggluggar <span>{favoritesOnly ? 'stjörnur' : 'dagsbirta'}</span></h2>
        {areaControl}
      </div>
      <div className="day-row">
        {days.map((day) => {
          const hours = day.from != null && day.to != null ? formatWindow(day.from, day.to) : '—';
          const solar = solarDay(day.day, lat, lon);
          const twilight = twilightLabel(solar);
          return (
            <button
              key={day.day}
              type="button"
              className={`day s-${dayTone(day.status)}`}
              aria-pressed={day.day === selectedDay}
              onClick={() => onSelect(day)}
            >
              <span className="dow">{formatDayDate(day.day)}</span>
              <span className="day-hours num">{hours}</span>
              <span className="top-name">{day.topName ? `Best: ${day.topName}` : 'Enginn gluggi'}</span>
              <span className="meta">{flyableCount(day.workingCount)}</span>
              <span className="daylight num">{daylightLabel(solar)}</span>
              {twilight && <span className="daylight num">{twilight}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
