import { formatMs } from '../lib/format';
import { knotsToMs } from '../lib/pixweather';
import { availableRangeLabel, inPeriodWindow, type ChartPeriod } from '../lib/chartPeriod';
import type { PixObservation, Sector, StationObservation } from '../types';
import { LineChart, speedTicks } from './LineChart';
import { PeriodSelect } from './PeriodSelect';
import { ToPie } from './ToPie';

function chartTickIndexes(length: number): number[] {
  if (length <= 1) return length === 1 ? [0] : [];
  const step = Math.max(1, Math.round(length / 6));
  const ticks = [];
  for (let index = 0; index < length; index += step) ticks.push(index);
  if (ticks[ticks.length - 1] !== length - 1) ticks.push(length - 1);
  return ticks;
}

export function HolfuyStationRow({
  station,
  sectors = [],
  onPick,
}: {
  station: StationObservation;
  sectors?: Sector[];
  onPick?: () => void;
}) {
  const speed = station.windMs;
  const body = (
    <>
      <span className="holfuy-pie">
        <ToPie sectors={sectors} dir={station.dirDeg} size={56} showSlice={sectors.length > 0} />
      </span>
      <span className="holfuy-main">
        <span className="holfuy-name">
          <strong>{station.name}</strong>
          <span className="quiet-inline num">
            {station.tempC == null ? '—' : `${formatMs(station.tempC)} °C`}
          </span>
        </span>
        <span className="holfuy-wind num">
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

export function PixReadings({
  rows,
  period,
  onPeriod,
}: {
  rows: PixObservation[];
  period: ChartPeriod;
  onPeriod: (period: ChartPeriod) => void;
}) {
  const ordered = rows.slice().sort((a, b) => Date.parse(a.timestampUtc) - Date.parse(b.timestampUtc));
  const filtered = ordered.filter((row) => inPeriodWindow(row.timestampUtc, period));
  const shown = filtered.length ? filtered : ordered;
  if (!rows.length) return <p className="quiet">Engar nýlegar mælingar.</p>;
  const speeds = shown.map((row) => knotsToMs(row.windSpeedKts) ?? 0);
  const gusts = shown.map((row) => knotsToMs(row.windGustKts));
  const range = availableRangeLabel(rows.map((row) => row.timestampUtc));
  return (
    <div className="pix-history">
      <div className="hours-head pix-history-head">
        <PeriodSelect value={period} onChange={onPeriod} />
      </div>
      {range && (shown.length < rows.length || period !== 'today') && <p className="quiet-inline">{range}</p>}
      <LineChart
        height={220}
        xTicks={chartTickIndexes(shown.length).map((index) => ({
          value: index,
          label: shown[index]?.timestampUtc.slice(11, 16) ?? '',
        }))}
        yTicks={speedTicks(Math.max(1, ...speeds, ...gusts.map((value) => value ?? 0)))}
        series={[
          { id: 'wind', color: '#38BDF8', points: shown.map((row, index) => ({ x: index, y: knotsToMs(row.windSpeedKts) })) },
          { id: 'gust', color: '#FBBF24', dashed: true, points: shown.map((row, index) => ({ x: index, y: knotsToMs(row.windGustKts) })) },
        ]}
      />
      <ul className="pix-history-meta">
        {shown.slice(-6).map((row) => (
          <li key={`${row.timestampUtc}-${row.windSpeedKts}`} className="num">
            {row.timestampUtc.slice(11, 16)}
            {' · '}
            {row.temperatureC == null ? '—' : `${formatMs(row.temperatureC)} °C`}
            {row.pressureQnhHpa == null && row.pressureHpa == null ? '' : ` · ${formatMs(row.pressureQnhHpa ?? row.pressureHpa)} hPa`}
          </li>
        ))}
      </ul>
    </div>
  );
}
