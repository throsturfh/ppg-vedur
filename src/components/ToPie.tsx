import { useId } from 'react';
import { compassNeedlePaths, needleTone, wedgePath } from '../lib/toPie';
import { useI18n } from '../lib/i18n';
import type { Sector } from '../types';

function ticks(cx: number, cy: number, radius: number): Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> {
  const out = [];
  for (let deg = 0; deg < 360; deg += 45) {
    const major = deg % 90 === 0;
    const inner = radius - (major ? 7 : 4.5);
    const rad = (deg * Math.PI) / 180;
    out.push({
      x1: cx + inner * Math.sin(rad),
      y1: cy - inner * Math.cos(rad),
      x2: cx + (radius - 1.2) * Math.sin(rad),
      y2: cy - (radius - 1.2) * Math.cos(rad),
      major,
    });
  }
  return out;
}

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
  const { t } = useI18n();
  const uid = useId().replace(/:/g, '');
  const compact = size < 90;
  const pad = compact ? 3 : 14;
  const cx = size / 2;
  const cy = size / 2;
  const bezel = size / 2 - (compact ? 2 : 8);
  const radius = bezel - (compact ? 3.2 : 6.4);
  const hub = compact ? 3.4 : 6.2;
  const tone = needleTone(dir, showSlice ? sectors : []);
  const wedges = showSlice && sectors.length
    ? sectors.map((sector) => wedgePath(cx, cy, radius - 1.2, sector))
    : [];
  const needle = dir != null ? compassNeedlePaths(cx, cy, radius, dir) : null;
  const inSector = tone === 'in';
  const outSector = tone === 'out';
  const fillLight = inSector ? '#DCFCE7' : outSector ? '#FECDD3' : '#E2E8F0';
  const fillDark = inSector ? '#14532D' : outSector ? '#9F1239' : '#334155';
  const outline = night ? '#F8FAFC' : '#022C22';
  const labels = [t('northShort'), t('eastShort'), t('southShort'), t('westShort')];

  return (
    <svg
      className={`to-pie-chart to-pie-tactile${night ? ' night' : ''}`}
      viewBox={`${-pad} ${-pad} ${size + pad * 2} ${size + pad * 2}`}
      width={size}
      height={size}
      role="img"
      aria-label={t('windDirOnPie')}
    >
      <defs>
        <linearGradient id={`bez-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor={night ? '#334155' : '#f1f5f9'} />
          <stop offset="100%" stopColor={night ? '#0f172a' : '#cbd5e1'} />
        </linearGradient>
        <radialGradient id={`dial-${uid}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={night ? '#1e293b' : '#e8eef5'} />
          <stop offset="100%" stopColor={night ? '#0b1220' : '#f8fafc'} />
        </radialGradient>
        <radialGradient id={`slice-${uid}`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor={night ? '#15803d' : '#16a34a'} />
          <stop offset="100%" stopColor={night ? '#14532d' : '#166534'} />
        </radialGradient>
        <radialGradient id={`hub-${uid}`} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
        <filter id={`shadow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy={compact ? 1 : 2.4} stdDeviation={compact ? 1.1 : 2.2} floodColor={night ? '#000000' : '#0f172a'} floodOpacity={night ? 0.55 : 0.2} />
        </filter>
        <clipPath id={`clip-${uid}`}>
          <circle cx={cx} cy={cy} r={radius} />
        </clipPath>
      </defs>
      <circle cx={cx} cy={cy} r={bezel} fill={`url(#bez-${uid})`} filter={`url(#shadow-${uid})`} />
      <circle cx={cx} cy={cy} r={radius} fill={`url(#dial-${uid})`} stroke={night ? '#334155' : '#cbd5e1'} strokeWidth={compact ? 0.8 : 1.35} />
      <circle cx={cx} cy={cy} r={radius - 0.8} fill="none" stroke="#000000" strokeOpacity={night ? 0.35 : 0.1} strokeWidth={compact ? 1.4 : 2.7} clipPath={`url(#clip-${uid})`} />
      {wedges.map((d) => (
        <g key={d} clipPath={`url(#clip-${uid})`}>
          <path d={d} fill={`url(#slice-${uid})`} fillOpacity={night ? 0.78 : 0.86} />
          <path d={d} fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth={compact ? 0.6 : 1.08} />
        </g>
      ))}
      {!compact && ticks(cx, cy, radius).map((tick, index) => (
        <line
          key={index}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          stroke={night ? '#94a3b8' : '#64748b'}
          strokeOpacity="0.7"
          strokeWidth={tick.major ? 1.2 : 0.8}
        />
      ))}
      {needle && (
        <g className="to-pie-needle">
          <path d={needle.shaft} fill="#000000" fillOpacity="0.28" transform={`translate(${compact ? 0.7 : 1.4} ${compact ? 1 : 1.8})`} />
          <path d={needle.head} fill="#000000" fillOpacity="0.28" transform={`translate(${compact ? 0.7 : 1.4} ${compact ? 1 : 1.8})`} />
          <path d={needle.shaft} fill="none" stroke={night ? '#020617' : '#ffffff'} strokeWidth={compact ? 3.2 : 5.2} strokeLinejoin="round" />
          <path d={needle.head} fill="none" stroke={night ? '#020617' : '#ffffff'} strokeWidth={compact ? 3.2 : 5.2} strokeLinejoin="round" />
          <path d={needle.shaft} fill={fillDark} stroke={outline} strokeWidth={compact ? 1.1 : 1.7} strokeLinejoin="round" />
          <path d={needle.head} fill={fillLight} stroke={outline} strokeWidth={compact ? 1.1 : 1.7} strokeLinejoin="round" />
        </g>
      )}
      <circle cx={cx + 0.6} cy={cy + 0.8} r={hub} fill="#000000" fillOpacity="0.28" />
      <circle cx={cx} cy={cy} r={hub} fill={`url(#hub-${uid})`} stroke="#64748b" strokeWidth="0.6" />
      {size >= 90 && labels.map((label, index) => {
        const bearing = index * 90;
        const rad = (bearing * Math.PI) / 180;
        const x = cx + (bezel + 9) * Math.sin(rad);
        const y = cy - (bezel + 9) * Math.cos(rad);
        return (
          <text key={label} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill={night ? '#E2E8F0' : '#1e293b'} fontSize="12" fontWeight="700">
            {label}
          </text>
        );
      })}
    </svg>
  );
}
