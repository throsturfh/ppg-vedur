import { formatSpan, placeCount, weekdayShort } from '../lib/format';
import type { DaySummary } from '../lib/windows';

function dayTone(status: DaySummary['status']): string {
  if (status === 'perfect' || status === 'flyable') return 'flyable';
  if (status === 'marginal') return 'marginal';
  return 'nogo';
}

export function DayStrip({
  days,
  favoritesOnly,
  selectedDay,
  onSelect,
}: {
  days: DaySummary[];
  favoritesOnly: boolean;
  selectedDay: string;
  onSelect: (day: DaySummary) => void;
}) {
  return (
    <section className="days" aria-label="Fluggluggar næstu daga">
      <h2>Fluggluggar <span>{favoritesOnly ? 'stjörnur' : 'dagsbirta'}</span></h2>
      <div className="day-row">
        {days.map((day) => {
          const date = Number(day.day.slice(8, 10));
          const hours = day.from != null && day.to != null ? formatSpan(day.from, day.to) : '—';
          return (
            <button
              key={day.day}
              type="button"
              className={`day s-${dayTone(day.status)}`}
              aria-pressed={day.day === selectedDay}
              onClick={() => onSelect(day)}
            >
              <span className="dow">{weekdayShort(day.day)} {date}</span>
              <span className="day-hours num">{hours}</span>
              <span className="top-name">{day.topName ?? '—'}</span>
              <span className="meta">{placeCount(day.workingCount)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
