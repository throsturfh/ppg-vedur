/** vedur.is/kort wind-speed colour stops, m/s → hex. */
export const WIND_COLOR_STOPS: { speed: number; color: string }[] = [
  { speed: 0, color: '#F5F7EC' },
  { speed: 2, color: '#F5F7EC' },
  { speed: 3, color: '#8FD14F' },
  { speed: 5, color: '#8FD14F' },
  { speed: 6, color: '#5EC2B8' },
  { speed: 8, color: '#47B5A5' },
  { speed: 9, color: '#2C8FA3' },
  { speed: 13, color: '#2C8FA3' },
  { speed: 14, color: '#7B6CE0' },
  { speed: 18, color: '#693BB8' },
  { speed: 19, color: '#B52B3B' },
  { speed: 25, color: '#B52B3B' },
  { speed: 26, color: '#D98A1A' },
  { speed: 32, color: '#D98A1A' },
  { speed: 33, color: '#A8249A' },
  { speed: 46, color: '#6B2D3A' },
];

export const WIND_LEGEND_TICKS = [0, 4, 8, 16, 24] as const;

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const part = (value: number) => Math.round(value).toString(16).padStart(2, '0').toUpperCase();
  return `#${part(r)}${part(g)}${part(b)}`;
}

function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

export function windSpeedColor(speed: number): string {
  if (!Number.isFinite(speed) || speed <= WIND_COLOR_STOPS[0].speed) return WIND_COLOR_STOPS[0].color;
  const last = WIND_COLOR_STOPS[WIND_COLOR_STOPS.length - 1];
  if (speed >= last.speed) return last.color;
  for (let i = 1; i < WIND_COLOR_STOPS.length; i += 1) {
    const right = WIND_COLOR_STOPS[i];
    const left = WIND_COLOR_STOPS[i - 1];
    if (speed <= right.speed) {
      const span = right.speed - left.speed;
      const t = span <= 0 ? 0 : (speed - left.speed) / span;
      return mix(left.color, right.color, t);
    }
  }
  return last.color;
}

/** Particle stroke: pale cream stays readable on light topo; night calm wind is crisp white. */
/** Same vedur.is ramp, darkened just enough for small text on a light card. */
export function windSpeedTextColor(speed: number, night = false): string {
  if (night && speed <= 2) return '#F8FAFC';
  if (!night && speed <= 2.5) return '#3F6212';
  if (!night && speed <= 6) return '#3F7A12';
  return windSpeedColor(speed);
}

export function windParticleColor(speed: number, night: boolean): string {
  if (speed <= 2) return night ? '#FFFFFF' : '#F5F7EC';
  return windSpeedColor(speed);
}

export function windParticleOutline(speed: number, night: boolean): string | null {
  if (night) return speed <= 2 ? 'rgba(15,23,42,0.55)' : null;
  if (speed <= 5) return 'rgba(15,23,42,0.38)';
  return null;
}

export function windLegendGradient(): string {
  const stops = [0, 4, 8, 11, 16, 24, 32, 40].map((speed) => {
    const pct = Math.round((Math.min(speed, 40) / 40) * 100);
    return `${windSpeedColor(speed)} ${pct}%`;
  });
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}
