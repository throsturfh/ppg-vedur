import { compassNeedlePaths, needleColor, needleTone, wedgePath } from '../lib/toPie';
import type { Sector } from '../types';

export function ToPie({
  sectors,
  dir,
  size = 168,
  night = false,
  showSlice = true,
}: {
  sectors: Sector[];
  dir: number | null;
  size?: number;
  night?: boolean;
  showSlice?: boolean;
}) {
  const compact = size < 90;
  const pad = compact ? 4 : 14;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - (compact ? 6 : 16);
  const hub = compact ? 3.2 : 4.5;
  const tone = needleTone(dir, showSlice ? sectors : []);
  const wedges = showSlice && sectors.length
    ? sectors.map((sector) => wedgePath(cx, cy, radius - 4, sector))
    : [];
  const needle = dir != null ? compassNeedlePaths(cx, cy, radius, dir) : null;
  const fill = needleColor(tone === 'none' ? 'none' : tone);
  return (
    <svg className="to-pie-chart" viewBox={`${-pad} ${-pad} ${size + pad * 2} ${size + pad * 2}`} width={size} height={size} role="img" aria-label="Vindátt á TO-köku">
      <circle cx={cx} cy={cy} r={radius} fill={night ? '#0F172A' : '#0B1220'} stroke={night ? '#334155' : '#1E293B'} strokeWidth="2" />
      {wedges.map((d) => (
        <path key={d} d={d} fill="#16A34A" fillOpacity="0.38" />
      ))}
      {size >= 90 && ['N', 'A', 'S', 'V'].map((label, index) => {
        const bearing = index * 90;
        const rad = (bearing * Math.PI) / 180;
        const x = cx + (radius + 10) * Math.sin(rad);
        const y = cy - (radius + 10) * Math.cos(rad);
        return (
          <text key={label} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill={night ? '#E2E8F0' : '#0F172A'} fontSize="12" fontWeight="700">
            {label}
          </text>
        );
      })}
      {needle && (
        <>
          <path d={needle.shaft} fill={fill} />
          <path d={needle.head} fill={fill} />
        </>
      )}
      <circle cx={cx} cy={cy} r={hub} fill="#F8FAFC" />
    </svg>
  );
}
