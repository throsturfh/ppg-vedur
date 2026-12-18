import type { Sector } from "../types";

const COMPASS_16 = ["N", "NNA", "NA", "ANA", "A", "ASA", "SA", "SSA", "S", "SSV", "SV", "VSV", "V", "VNV", "NV", "NNV"];

export function normDeg(value: number): number {
  return ((value % 360) + 360) % 360;
}

export function compass(deg: number): string {
  const index = Math.round(normDeg(deg) / 22.5) % 16;
  return COMPASS_16[index] ?? "—";
}

export function angularDiff(a: number, b: number): number {
  const d = Math.abs(normDeg(a) - normDeg(b));
  return d > 180 ? 360 - d : d;
}

export function inSector(dir: number, from: number, to: number): boolean {
  const d = normDeg(dir);
  const a = normDeg(from);
  const b = normDeg(to);
  if (a === b) return Math.abs(d - a) < 0.5 || Math.abs(d - a) > 359.5;
  if (a < b) return d >= a && d <= b;
  return d >= a || d <= b;
}

export function edgeClearance(dir: number, from: number, to: number): number {
  const d = normDeg(dir);
  const a = normDeg(from);
  const b = normDeg(to);
  const fromStart = (d - a + 360) % 360;
  const toEnd = (b - d + 360) % 360;
  return Math.min(fromStart, toEnd);
}

export function degreesOutside(dir: number, from: number, to: number): number {
  if (inSector(dir, from, to)) return 0;
  const d = normDeg(dir);
  const a = normDeg(from);
  const b = normDeg(to);
  const da = Math.min((d - a + 360) % 360, (a - d + 360) % 360);
  const db = Math.min((d - b + 360) % 360, (b - d + 360) % 360);
  return Math.min(da, db);
}

export function sectorLabel(sector: Sector): string {
  if (sector.kind === "any") return "Allar áttir";
  const from = Math.round(normDeg(sector.from));
  const to = Math.round(normDeg(sector.to));
  return `${compass(from)}–${compass(to)} (${from}–${to}°)`;
}

export function sameSector(a: Sector, b: Sector): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "any" || b.kind === "any") return true;
  return normDeg(a.from) === normDeg(b.from) && normDeg(a.to) === normDeg(b.to);
}
