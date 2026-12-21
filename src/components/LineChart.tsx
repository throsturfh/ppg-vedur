import { formatMs } from '../lib/format';

export interface LinePoint {
  x: number;
  y: number | null;
  label?: string;
}

function pathFor(points: Array<{ x: number; y: number }>): string {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
}

export function LineChart({
  series,
  xTicks,
  yTicks,
  xLabel,
  yLabel,
  invertY = false,
  height = 220,
}: {
  series: Array<{ id: string; color: string; dashed?: boolean; points: LinePoint[] }>;
  xTicks: Array<{ value: number; label: string }>;
  yTicks: Array<{ value: number; label: string }>;
  xLabel?: string;
  yLabel?: string;
  invertY?: boolean;
  height?: number;
}) {
  const width = 640;
  const longestY = Math.max(0, ...yTicks.map((tick) => tick.label.length));
  const pad = { l: Math.max(72, longestY * 10 + 18), r: 40, t: 32, b: 56 };
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const xs = series.flatMap((item) => item.points.map((point) => point.x));
  const ys = series.flatMap((item) => item.points.map((point) => point.y).filter((value): value is number => value != null));
  const minX = Math.min(...(xs.length ? xs : [0]), ...xTicks.map((tick) => tick.value));
  const maxX = Math.max(...(xs.length ? xs : [1]), ...xTicks.map((tick) => tick.value), minX + 1);
  const minY = Math.min(0, ...yTicks.map((tick) => tick.value), ...(ys.length ? ys : [0]));
  const maxY = Math.max(...yTicks.map((tick) => tick.value), ...(ys.length ? ys : [1]), minY + 1);
  const xOf = (value: number) => pad.l + ((value - minX) / (maxX - minX)) * innerW;
  const yOf = (value: number) => {
    const t = (value - minY) / (maxY - minY);
    return invertY ? pad.t + t * innerH : pad.t + (1 - t) * innerH;
  };

  return (
    <svg className="line-chart" viewBox={`0 0 ${width} ${height}`} role="img">
      {yTicks.map((tick) => (
        <g key={`y-${tick.value}`}>
          <line x1={pad.l} x2={width - pad.r} y1={yOf(tick.value)} y2={yOf(tick.value)} stroke="currentColor" strokeOpacity="0.12" />
          <text x={pad.l - 8} y={yOf(tick.value)} textAnchor="end" dominantBaseline="middle" className="line-chart-tick">{tick.label}</text>
        </g>
      ))}
      {xTicks.map((tick) => (
        <text key={`x-${tick.value}`} x={xOf(tick.value)} y={height - 18} textAnchor="middle" className="line-chart-tick">{tick.label}</text>
      ))}
      {series.map((item) => {
        const drawn = item.points
          .filter((point) => point.y != null)
          .map((point) => ({ x: xOf(point.x), y: yOf(point.y as number) }));
        return (
          <g key={item.id}>
            {drawn.length > 1 && (
              <path d={pathFor(drawn)} fill="none" stroke={item.color} strokeWidth="2.4" strokeDasharray={item.dashed ? '6 5' : undefined} />
            )}
            {drawn.map((point, index) => (
              <circle key={`${item.id}-${index}`} cx={point.x} cy={point.y} r="3.4" fill={item.color} />
            ))}
          </g>
        );
      })}
      {xLabel && <text x={width / 2} y={height - 4} textAnchor="middle" className="line-chart-axis">{xLabel}</text>}
      {yLabel && <text x={pad.l} y={12} textAnchor="start" className="line-chart-axis">{yLabel}</text>}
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
