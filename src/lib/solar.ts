/** Sunrise, sunset and civil twilight for Iceland. Atlantic/Reykjavik is UTC all year. */

export interface SolarDay {
  sunriseMin: number | null;
  sunsetMin: number | null;
  civilDawnMin: number | null;
  civilDuskMin: number | null;
  polar: 'day' | 'night' | null;
}

const RAD = Math.PI / 180;

function julianDay(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  const utc = Date.UTC(year, month - 1, date, 12, 0, 0);
  return utc / 86_400_000 + 2440587.5;
}

function wrap360(value: number): number {
  return ((value % 360) + 360) % 360;
}

function sunEventMinutes(day: string, lat: number, lon: number, zenith: number, rising: boolean): number | null {
  const jd = julianDay(day);
  const n = jd - 2451545.0 + 0.0008;
  const jStar = n - lon / 360;
  const M = wrap360(357.5291 + 0.98560028 * jStar);
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const lambda = wrap360(M + C + 180 + 102.9372);
  const jTransit = 2451545.0 + jStar + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lambda * RAD);
  const sinDec = Math.sin(lambda * RAD) * Math.sin(23.44 * RAD);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosOmega = (Math.cos(zenith * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec);
  if (cosOmega > 1) return rising ? null : null;
  if (cosOmega < -1) return rising ? 0 : 24 * 60;
  const omega = Math.acos(cosOmega) / RAD;
  const jEvent = rising ? jTransit - omega / 360 : jTransit + omega / 360;
  const minutes = (jEvent - Math.floor(jEvent - 0.5) - 0.5) * 1440;
  return ((minutes % 1440) + 1440) % 1440;
}

function polarState(day: string, lat: number, lon: number): 'day' | 'night' | null {
  const jd = julianDay(day);
  const n = jd - 2451545.0 + 0.0008;
  const jStar = n - lon / 360;
  const M = wrap360(357.5291 + 0.98560028 * jStar);
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const lambda = wrap360(M + C + 180 + 102.9372);
  const sinDec = Math.sin(lambda * RAD) * Math.sin(23.44 * RAD);
  const noonElev = Math.asin(Math.sin(lat * RAD) * sinDec + Math.cos(lat * RAD) * Math.cos(Math.asin(sinDec))) / RAD;
  if (noonElev < -0.833) return 'night';
  const midnightElev = Math.asin(Math.sin(lat * RAD) * sinDec - Math.cos(lat * RAD) * Math.cos(Math.asin(sinDec))) / RAD;
  if (midnightElev > -0.833) return 'day';
  return null;
}

export function solarDay(day: string, lat: number, lon: number): SolarDay {
  const polar = polarState(day, lat, lon);
  if (polar === 'night') {
    return { sunriseMin: null, sunsetMin: null, civilDawnMin: null, civilDuskMin: null, polar };
  }
  if (polar === 'day') {
    return { sunriseMin: 0, sunsetMin: 24 * 60, civilDawnMin: 0, civilDuskMin: 24 * 60, polar };
  }
  return {
    sunriseMin: sunEventMinutes(day, lat, lon, 90.833, true),
    sunsetMin: sunEventMinutes(day, lat, lon, 90.833, false),
    civilDawnMin: sunEventMinutes(day, lat, lon, 96, true),
    civilDuskMin: sunEventMinutes(day, lat, lon, 96, false),
    polar: null,
  };
}

export function formatClock(minutes: number | null): string {
  if (minutes == null || !Number.isFinite(minutes)) return '—';
  const wrapped = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour = Math.floor(wrapped / 60);
  const minute = wrapped % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function daylightLabel(solar: SolarDay, lang: 'is' | 'en' = 'is'): string {
  if (lang === 'en') {
    if (solar.polar === 'night') return 'Daylight —';
    if (solar.polar === 'day') return 'Daylight all day';
    return `Daylight ${formatClock(solar.sunriseMin)}–${formatClock(solar.sunsetMin)}`;
  }
  if (solar.polar === 'night') return 'Birta —';
  if (solar.polar === 'day') return 'Birta allan sólarhringinn';
  return `Birta ${formatClock(solar.sunriseMin)}–${formatClock(solar.sunsetMin)}`;
}

export function twilightLabel(solar: SolarDay, lang: 'is' | 'en' = 'is'): string | null {
  if (solar.polar != null || solar.civilDawnMin == null || solar.civilDuskMin == null) return null;
  if (lang === 'en') return `twilight ${formatClock(solar.civilDawnMin)}–${formatClock(solar.civilDuskMin)}`;
  return `rökkur ${formatClock(solar.civilDawnMin)}–${formatClock(solar.civilDuskMin)}`;
}

function hourOverlaps(hour: number, fromMin: number, toMin: number): boolean {
  const start = hour * 60;
  const end = start + 60;
  if (toMin >= fromMin) return start < toMin && end > fromMin;
  return start < toMin || end > fromMin;
}

export function hourSolarMarker(hour: number, solar: SolarDay): 'sunrise' | 'sunset' | null {
  if (solar.polar != null) return null;
  const start = hour * 60;
  const end = start + 60;
  if (solar.sunriseMin != null && solar.sunriseMin >= start && solar.sunriseMin < end) return 'sunrise';
  if (solar.sunsetMin != null && solar.sunsetMin >= start && solar.sunsetMin < end) return 'sunset';
  return null;
}

/** Hour H covers [H:00, H+1:00). It counts as daylight when that span overlaps sunrise–sunset. */
export function hourIsDaylight(hour: number, solar: SolarDay): boolean {
  if (solar.polar === 'night') return false;
  if (solar.polar === 'day') return true;
  if (solar.sunriseMin == null || solar.sunsetMin == null) return false;
  return hourOverlaps(hour, solar.sunriseMin, solar.sunsetMin);
}

export function hourIsCivil(hour: number, solar: SolarDay): boolean {
  if (solar.polar === 'day') return true;
  if (solar.civilDawnMin == null || solar.civilDuskMin == null) return hourIsDaylight(hour, solar);
  return hourOverlaps(hour, solar.civilDawnMin, solar.civilDuskMin);
}
