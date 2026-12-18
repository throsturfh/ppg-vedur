import type { Unit } from "../types";

export function isNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Icelandic decimal comma, dot as thousands separator. */
export function fmt(value: number | null | undefined, digits = 0): string {
  if (!isNum(value)) return "—";
  const sign = value < 0 ? "−" : "";
  const abs = Math.abs(value);
  const fixed = abs.toFixed(digits);
  const [whole, frac] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return frac != null && digits > 0 ? `${sign}${grouped},${frac}` : `${sign}${grouped}`;
}

const KT_PER_MS = 1.943844;

export function toDisplaySpeed(ms: number, unit: Unit): number {
  return unit === "kt" ? ms * KT_PER_MS : ms;
}

export function ktToMs(kt: number): number {
  return kt / KT_PER_MS;
}

export function unitLabel(unit: Unit): string {
  return unit === "kt" ? "kt" : "m/s";
}

export function fmtSpeed(ms: number | null | undefined, unit: Unit, digits = 1): string {
  if (!isNum(ms)) return "—";
  return fmt(toDisplaySpeed(ms, unit), digits);
}

export function fmtMeters(meters: number | null | undefined): string {
  if (!isNum(meters)) return "—";
  const feet = meters * 3.2808399;
  return `${fmt(meters, 0)} m (${fmt(feet, 0)} ft)`;
}

export function pad(value: number): string {
  return String(value).padStart(2, "0");
}
