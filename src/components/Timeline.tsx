import { fmt, fmtSpeed, unitLabel } from "../lib/format";
import type { HourPoint, RatingResult, Unit } from "../types";
import { WindArrow } from "./WindArrow";

export function Timeline({
  items,
  selected,
  unit,
  windows,
  onSelect,
}: {
  items: Array<{ hour: number; past: boolean; level: RatingResult["level"]; point: HourPoint | null }>;
  selected: number;
  unit: Unit;
  windows: { good: string; marginal: string };
  onSelect: (hour: number) => void;
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Tímalína</h2>
        <div className="hour-step">
          <button type="button" className="btn ghost small" onClick={() => onSelect(Math.max(0, selected - 1))} disabled={selected === 0}>
            Fyrri
          </button>
          <button type="button" className="btn ghost small" onClick={() => onSelect(Math.min(23, selected + 1))} disabled={selected === 23}>
            Næsta
          </button>
        </div>
      </div>
      <p className="windows">
        {windows.good}
        <span>{windows.marginal}</span>
      </p>
      <div className="legend" aria-hidden="true">
        <span data-level="PERFECT">PERFECT</span>
        <span data-level="GOOD">GOOD</span>
        <span data-level="MARGINAL">MARGINAL</span>
        <span data-level="NO-GO">NO-GO</span>
      </div>
      <div className="timeline" role="list">
        {items.map((item) => {
          const speed = item.point?.wind_speed_10m;
          const gust = item.point?.wind_gusts_10m;
          const rain = item.point?.precipitation ?? item.point?.rain;
          const humidity = item.point?.relative_humidity_2m;
          return (
            <button
              key={item.hour}
              type="button"
              role="listitem"
              className={item.past ? "hour is-past" : "hour"}
              data-level={item.level}
              aria-pressed={item.hour === selected}
              onClick={() => onSelect(item.hour)}
            >
              <span className="hour-label">{String(item.hour).padStart(2, "0")}</span>
              <WindArrow direction={item.point?.wind_direction_10m ?? null} />
              <strong>
                {fmtSpeed(speed, unit)}
                <small> {unitLabel(unit)}</small>
              </strong>
              <span>h {fmtSpeed(gust, unit)}</span>
              <span>{fmt(rain, 1)} mm</span>
              <span>{fmt(humidity, 0)}%</span>
            </button>
          );
        })}
      </div>
      <p className="muted">Hver reitur sýnir vind, hviðu, úrkomu síðustu klukkustundar og rakastig. Liturinn er einkunn aðallíkansins.</p>
    </section>
  );
}
