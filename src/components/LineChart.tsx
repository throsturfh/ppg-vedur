import { formatMs } from '../lib/format';

export interface LinePoint {
  x: number;
  y: number | null;
  label?: string;
  color?: string;
}

export interface ChartSelect {
  seriesId: string;
  index: number;
  x: number;
}

function pathFor(points: Array<{ x: number; y: number }>): string {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
}

function axisRange(
  ticks: Array<{ value: number }>,
  values: number[],
  includeZero: boolean,
): { min: number; max: number } {
  const min = includeZero
    ? Math.min(0, ...ticks.map((tick) => tick.value), ...(values.length ? values : [0]))
    : Math.min(...ticks.map((tick) => tick.value), ...(values.length ? values : [0]));
  const max = Math.max(...ticks.map((tick) => tick.value), ...(values.length ? values : [min + 1]), min + 1);
  return { min, max: max === min ? min + 1 : max };
}

export function LineChart({
  series,
  xTicks,
  yTicks,
  yTicksRight,
  xLabel,
  yLabel,
  yLabelRight,
  invertY = false,
  height = 220,
  includeZero = true,
  selectedX = null,
  selectedIndex = null,
  onPointClick,
  xStrip,
  markers,
  ariaLabel,
}: {
  series: Array<{ id: string; color: string; dashed?: boolean; axis?: 'left' | 'right'; points: LinePoint[] }>;
  xTicks: Array<{ value: number; label: string }>;
  yTicks: Array<{ value: number; label: string }>;
  yTicksRight?: Array<{ value: number; label: string }>;
  xLabel?: string;
  yLabel?: string;
  yLabelRight?: string;
  invertY?: boolean;
  height?: number;
  includeZero?: boolean;
  selectedX?: number | null;
  selectedIndex?: number | null;
  onPointClick?: (hit: ChartSelect) => void;
  xStrip?: Array<{ x: number; color: string }>;
  markers?: Array<{ x: number; label: string }>;
  ariaLabel?: string;
}) {
  const width = 640;
  const longestY = Math.max(0, ...yTicks.map((tick) => tick.label.length));
  const longestRight = Math.max(0, ...(yTicksRight ?? []).map((tick) => tick.label.length));
  const pad = {
    l: Math.max(72, longestY * 10 + 18),
    r: yTicksRight?.length ? Math.max(78, longestRight * 12 + 28) : 40,
    t: markers?.length ? 40 : 32,
    b: xStrip?.length ? 64 : 56,
  };
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const xs = series.flatMap((item) => item.points.map((point) => point.x));
  const leftYs = series.filter((item) => item.axis !== 'right').flatMap((item) => item.points.map((point) => point.y).filter((value): value is number => value != null));
  const rightYs = series.filter((item) => item.axis === 'right').flatMap((item) => item.points.map((point) => point.y).filter((value): value is number => value != null));
  const minX = Math.min(...(xs.length ? xs : [0]), ...xTicks.map((tick) => tick.value));
  const maxX = Math.max(...(xs.length ? xs : [1]), ...xTicks.map((tick) => tick.value), minX + 1);
  const left = axisRange(yTicks, leftYs, includeZero);
  const right = axisRange(yTicksRight ?? [], rightYs, false);
  const xOf = (value: number) => pad.l + ((value - minX) / (maxX - minX)) * innerW;
  const yOfAxis = (value: number, min: number, max: number) => {
    const t = (value - min) / (max - min);
    return invertY ? pad.t + t * innerH : pad.t + (1 - t) * innerH;
  };
  const yOf = (value: number, axis: 'left' | 'right' = 'left') => (
    axis === 'right' ? yOfAxis(value, right.min, right.max) : yOfAxis(value, left.min, left.max)
  );
  const interactive = Boolean(onPointClick);

  return (
    <svg className={`line-chart${interactive ? ' is-interactive' : ''}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
      {yTicks.map((tick) => (
        <g key={`y-${tick.value}`}>
          <line x1={pad.l} x2={width - pad.r} y1={yOf(tick.value)} y2={yOf(tick.value)} stroke="currentColor" strokeOpacity="0.12" />
          <text x={pad.l - 8} y={yOf(tick.value)} textAnchor="end" dominantBaseline="middle" className="line-chart-tick">{tick.label}</text>
        </g>
      ))}
      {yTicksRight?.map((tick) => (
        <text key={`yr-${tick.value}`} x={width - pad.r + 8} y={yOf(tick.value, 'right')} textAnchor="start" dominantBaseline="middle" className="line-chart-tick">{tick.label}</text>
      ))}
      {xStrip?.map((slot, index) => {
        const x = xOf(slot.x);
        const next = xStrip[index + 1] ? xOf(xStrip[index + 1]!.x) : x + Math.max(8, innerW / Math.max(1, xStrip.length));
        const prev = xStrip[index - 1] ? xOf(xStrip[index - 1]!.x) : x - Math.max(8, innerW / Math.max(1, xStrip.length));
        const leftEdge = (prev + x) / 2;
        const rightEdge = (x + next) / 2;
        return (
          <rect
            key={`strip-${slot.x}-${index}`}
            x={leftEdge}
            y={height - pad.b + 6}
            width={Math.max(2, rightEdge - leftEdge)}
            height={5}
            rx={1.5}
            fill={slot.color}
            opacity={selectedX === slot.x ? 1 : 0.72}
          />
        );
      })}
      {markers?.map((marker) => (
        <g key={`mark-${marker.x}-${marker.label}`}>
          <line
            x1={xOf(marker.x)}
            x2={xOf(marker.x)}
            y1={pad.t}
            y2={height - pad.b}
            stroke="#FBBF24"
            strokeOpacity="0.55"
            strokeDasharray="3 4"
          />
          <text x={xOf(marker.x)} y={16} textAnchor="middle" className="line-chart-marker">{marker.label}</text>
        </g>
      ))}
      {xTicks.map((tick) => (
        <text key={`x-${tick.value}`} x={xOf(tick.value)} y={height - 18} textAnchor="middle" className="line-chart-tick">{tick.label}</text>
      ))}
      {series.map((item) => {
        const drawn = item.points
          .map((point, index) => ({ point, index }))
          .filter((entry) => entry.point.y != null)
          .map((entry) => ({
            index: entry.index,
            x: xOf(entry.point.x),
            y: yOf(entry.point.y as number, item.axis === 'right' ? 'right' : 'left'),
            color: entry.point.color ?? item.color,
            dataX: entry.point.x,
          }));
        return (
          <g key={item.id}>
            {drawn.length > 1 && (
              <path d={pathFor(drawn)} fill="none" stroke={item.color} strokeWidth="2.4" strokeDasharray={item.dashed ? '6 5' : undefined} />
            )}
            {drawn.map((point) => {
              const selected = (selectedIndex != null && point.index === selectedIndex)
                || (selectedIndex == null && selectedX != null && point.dataX === selectedX);
              return (
                <g key={`${item.id}-${point.index}`}>
                  <circle cx={point.x} cy={point.y} r={selected ? 5.2 : 3.4} fill={point.color} stroke={selected ? '#F8FAFC' : 'none'} strokeWidth={selected ? 1.6 : 0} />
                  {interactive && (
                    <circle
                      className="line-chart-hit"
                      cx={point.x}
                      cy={point.y}
                      r="14"
                      fill="transparent"
                      onClick={(event) => {
                        event.stopPropagation();
                        onPointClick?.({ seriesId: item.id, index: point.index, x: point.dataX });
                      }}
                    />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
      {xLabel && <text x={width / 2} y={height - 4} textAnchor="middle" className="line-chart-axis">{xLabel}</text>}
      {yLabel && <text x={pad.l} y={12} textAnchor="start" className="line-chart-axis">{yLabel}</text>}
      {yLabelRight && <text x={width - pad.r} y={12} textAnchor="end" className="line-chart-axis">{yLabelRight}</text>}
    </svg>
  );
}

export function speedTicks(maxSpeed: number): Array<{ value: number; label: string }> {
  const top = Math.max(2, Math.ceil(maxSpeed / 2) * 2);
  const step = top > 12 ? 4 : 2;
  const ticks = [];
  for (let value = 0; value <= top; value += step) ticks.push({ value, label: formatMs(value, 0) });
  return ticks;
}

export function valueTicks(minValue: number, maxValue: number, digits = 0): Array<{ value: number; label: string }> {
  const span = Math.max(1, maxValue - minValue);
  const step = span > 20 ? 5 : span > 8 ? 2 : 1;
  const start = Math.floor(minValue / step) * step;
  const end = Math.ceil(maxValue / step) * step;
  const ticks = [];
  for (let value = start; value <= end + 1e-6; value += step) {
    ticks.push({ value, label: formatMs(value, digits) });
  }
  return ticks.length ? ticks : [{ value: minValue, label: formatMs(minValue, digits) }];
}
