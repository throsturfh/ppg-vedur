import { useState } from 'react';
import { formatMs } from '../lib/format';
import { knotsToMs } from '../lib/pixweather';
import { availableRangeLabel, inPeriodWindow, type ChartPeriod } from '../lib/chartPeriod';
import { stationPhotos } from '../lib/pixPhotos';
import { windSpeedTextColor } from '../lib/windColor';
import type { PixObservation, Sector, StationObservation } from '../types';
import { useI18n } from '../lib/i18n';
import { LineChart, speedTicks, valueTicks } from './LineChart';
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

function trendMark(current: number | null, previous: number | null): string {
  if (current == null || previous == null) return '';
  if (current > previous + 0.05) return ' ↑';
  if (current < previous - 0.05) return ' ↓';
  return ' →';
}

function pressureOf(row: PixObservation): number | null {
  return row.pressureQnhHpa ?? row.pressureHpa;
}

export function HolfuyStationRow({
  station,
  sectors = [],
  night = false,
  onPick,
}: {
  station: StationObservation;
  sectors?: Sector[];
  night?: boolean;
  onPick?: () => void;
}) {
  const speed = station.windMs;
  const photo = stationPhotos(station)[0];
  const thumb = photo?.thumbnailUrl || photo?.photoUrl || '';
  const [broken, setBroken] = useState(false);
  const body = (
    <>
      <span className="holfuy-thumb" aria-hidden={!thumb || broken}>
        {thumb && !broken ? (
          <img src={thumb} alt="" onError={() => setBroken(true)} />
        ) : (
          <span className="holfuy-thumb-placeholder" />
        )}
      </span>
      <span className="holfuy-name">
        <strong>{station.name}</strong>
        <span className="quiet-inline num">
          {station.tempC == null ? '—' : `${formatMs(station.tempC)} °C`}
        </span>
      </span>
      <span className="holfuy-pie">
        <ToPie sectors={sectors} dir={station.dirDeg} size={72} night={night} showSlice={sectors.length > 0} />
      </span>
      <span className="holfuy-wind num" style={speed == null ? undefined : { color: windSpeedTextColor(speed) }}>
        <strong>{formatMs(speed)}</strong>
        <span>m/s</span>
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
  const { t, lang } = useI18n();
  const ordered = rows.slice().sort((a, b) => Date.parse(a.timestampUtc) - Date.parse(b.timestampUtc));
  const filtered = ordered.filter((row) => inPeriodWindow(row.timestampUtc, period));
  const shown = filtered.length ? filtered : ordered;
  const [windPick, setWindPick] = useState<number | null>(null);
  const [wxPick, setWxPick] = useState<number | null>(null);
  if (!rows.length) return <p className="quiet">{t('noRecentReadings')}</p>;
  const speeds = shown.map((row) => knotsToMs(row.windSpeedKts) ?? 0);
  const gusts = shown.map((row) => knotsToMs(row.windGustKts));
  const temps = shown.map((row) => row.temperatureC).filter((value): value is number => value != null);
  const pressures = shown.map(pressureOf).filter((value): value is number => value != null);
  const range = availableRangeLabel(rows.map((row) => row.timestampUtc), lang);
  const latest = shown[shown.length - 1];
  const previous = shown[shown.length - 2];
  const windRow = windPick != null ? shown[windPick] : null;
  const wxRow = wxPick != null ? shown[wxPick] : null;
  const tempMin = temps.length ? Math.min(...temps) : 0;
  const tempMax = temps.length ? Math.max(...temps) : 1;
  const pressureMin = pressures.length ? Math.min(...pressures) : 980;
  const pressureMax = pressures.length ? Math.max(...pressures) : 1030;
  return (
    <div className="pix-history">
      <div className="hours-head pix-history-head">
        <div className="chart-heading">
          <h3>{t('windAndGust')}</h3>
          <p className="chart-legend">
            <span><i className="legend-wind" /> {t('wind')}</span>
            <span><i className="legend-gust legend-gust-dash" /> {t('gust')}</span>
          </p>
        </div>
        <PeriodSelect value={period} onChange={onPeriod} />
      </div>
      {range && (shown.length < rows.length || period !== 'today') && <p className="quiet-inline">{range}</p>}
      <LineChart
        height={220}
        ariaLabel={t('windAndGust')}
        selectedX={windPick}
        onPointClick={(hit) => setWindPick(hit.index)}
        xTicks={chartTickIndexes(shown.length).map((index) => ({
          value: index,
          label: shown[index]?.timestampUtc.slice(11, 16) ?? '',
        }))}
        yTicks={speedTicks(Math.max(1, ...speeds, ...gusts.map((value) => value ?? 0)))}
        series={[
          { id: 'wind', color: '#2F6B4F', points: shown.map((row, index) => ({ x: index, y: knotsToMs(row.windSpeedKts) })) },
          { id: 'gust', color: '#B8862F', dashed: true, points: shown.map((row, index) => ({ x: index, y: knotsToMs(row.windGustKts) })) },
        ]}
      />
      {windRow && (
        <p className="chart-readout num" role="status">
          {windRow.timestampUtc.slice(11, 16)}
          {' · '}
          {formatMs(knotsToMs(windRow.windSpeedKts))} m/s
          {` · ${t('gust')} `}
          {formatMs(knotsToMs(windRow.windGustKts))} m/s
        </p>
      )}
      <div className="hours-head pix-history-head pix-wx-head">
        <div className="chart-heading">
          <h3>{t('tempAndPressure')}</h3>
          <p className="chart-legend">
            <span><i className="legend-temp" /> {t('temperature')}</span>
            <span><i className="legend-pressure" /> {t('pressure')}</span>
          </p>
        </div>
        {latest && (
          <p className="chart-latest num">
            {latest.temperatureC == null ? '—' : `${formatMs(latest.temperatureC)} °C${trendMark(latest.temperatureC, previous?.temperatureC ?? null)}`}
            {' · '}
            {pressureOf(latest) == null ? '—' : `${formatMs(pressureOf(latest))} hPa${trendMark(pressureOf(latest), previous ? pressureOf(previous) : null)}`}
          </p>
        )}
      </div>
      <LineChart
        height={200}
        includeZero={false}
        ariaLabel={t('tempAndPressure')}
        selectedX={wxPick}
        onPointClick={(hit) => setWxPick(hit.index)}
        xTicks={chartTickIndexes(shown.length).map((index) => ({
          value: index,
          label: shown[index]?.timestampUtc.slice(11, 16) ?? '',
        }))}
        yTicks={valueTicks(tempMin - 0.4, tempMax + 0.4, 1)}
        yTicksRight={valueTicks(pressureMin - 0.4, pressureMax + 0.4, 0)}
        yLabel="°C"
        yLabelRight="hPa"
        series={[
          { id: 'temp', color: '#A24B43', points: shown.map((row, index) => ({ x: index, y: row.temperatureC })) },
          { id: 'pressure', color: '#6E756F', axis: 'right', points: shown.map((row, index) => ({ x: index, y: pressureOf(row) })) },
        ]}
      />
      {wxRow && (
        <p className="chart-readout num" role="status">
          {wxRow.timestampUtc.slice(11, 16)}
          {' · '}
          {wxRow.temperatureC == null ? '—' : `${formatMs(wxRow.temperatureC)} °C`}
          {' · '}
          {pressureOf(wxRow) == null ? '—' : `${formatMs(pressureOf(wxRow))} hPa`}
        </p>
      )}
    </div>
  );
}
