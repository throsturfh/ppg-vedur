import { formatMs } from '../lib/format';
import { knotsToMs } from '../lib/pixweather';
import { windSpeedColor } from '../lib/windColor';
import type { PixObservation, StationObservation } from '../types';
import { WindArrow } from './icons';

function clockLabel(value: string): string {
  if (!value) return '—';
  const parsed = Date.parse(value.endsWith('Z') || value.includes('+') ? value : `${value}Z`);
  if (!Number.isFinite(parsed)) return value;
  const date = new Date(parsed);
  return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
}

function barWidth(speedMs: number | null): string {
  if (speedMs == null || !Number.isFinite(speedMs)) return '14%';
  return `${Math.max(14, Math.min(100, (speedMs / 16) * 100))}%`;
}

function barColor(speedMs: number | null): string {
  if (speedMs == null || !Number.isFinite(speedMs) || speedMs < 2) return '#94A3B8';
  return windSpeedColor(speedMs);
}

export function HolfuyStationRow({
  station,
  onPick,
}: {
  station: StationObservation;
  onPick?: () => void;
}) {
  const speed = station.windMs;
  const body = (
    <>
      <span className="holfuy-bar" style={{ width: barWidth(speed), background: barColor(speed) }} />
      <span className="holfuy-main">
        <span className="holfuy-icon" aria-hidden="true">◉</span>
        <span className="holfuy-name">
          <strong>{station.name}</strong>
          <span className="quiet-inline num">
            {station.tempC == null ? '—' : `${formatMs(station.tempC)} °C`}
          </span>
        </span>
        <span className="holfuy-wind num">
          {station.dirDeg == null ? '—' : <WindArrow deg={station.dirDeg} size={16} />}
          <strong>{formatMs(speed)}</strong>
          <span>m/s</span>
        </span>
      </span>
    </>
  );
  if (!onPick) return <div className="holfuy-row">{body}</div>;
  return (
    <button type="button" className="holfuy-row" onClick={onPick}>
      {body}
    </button>
  );
}

export function PixReadings({ rows }: { rows: PixObservation[] }) {
  const shown = rows.slice(0, 10);
  if (!shown.length) return <p className="quiet">Engar nýlegar mælingar.</p>;
  return (
    <ul className="holfuy-list pix-readings-holfuy">
      {shown.map((row) => {
        const speed = knotsToMs(row.windSpeedKts);
        return (
          <li key={`${row.timestampUtc}-${row.windSpeedKts}`}>
            <span className="holfuy-bar" style={{ width: barWidth(speed), background: barColor(speed) }} />
            <span className="holfuy-main">
              <span className="holfuy-icon" aria-hidden="true">
                {row.windDirDeg == null ? '·' : <WindArrow deg={row.windDirDeg} size={18} />}
              </span>
              <span className="holfuy-name">
                <strong className="num">{clockLabel(row.timestampUtc)}</strong>
                <span className="quiet-inline num">
                  {row.temperatureC == null ? '—' : `${formatMs(row.temperatureC)} °C`}
                  {row.pressureQnhHpa == null && row.pressureHpa == null
                    ? ''
                    : ` · ${formatMs(row.pressureQnhHpa ?? row.pressureHpa)} hPa`}
                </span>
              </span>
              <span className="holfuy-wind num">
                {row.windDirDeg == null ? '—' : <WindArrow deg={row.windDirDeg} size={16} />}
                <strong>{formatMs(speed)}</strong>
                <span>m/s</span>
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
