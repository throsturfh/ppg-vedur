import { DEFAULT_THRESHOLDS, THRESHOLD_GROUPS, cloneThresholds } from "../data/presets";
import { SPOTS } from "../data/spots";
import type { AloftId, ModelId, PresetId, Sector, Settings, Spot, Thresholds, Unit } from "../types";
import { isNum } from "./format";
import { normDeg } from "./wind";

const KEY = "ppg-vedur-settings-v1";

export function defaultSettings(): Settings {
  return {
    version: 1,
    spotId: SPOTS[0]?.id ?? "ulfarsfell",
    unit: "ms",
    presetId: "kennsla",
    thresholds: cloneThresholds(DEFAULT_THRESHOLDS),
    favorites: [],
    customSpots: [],
    sectorOverrides: {},
    primaryModel: "ecmwf",
    aloftModel: "ecmwf025",
  };
}

export function loadSettings(): Settings {
  const base = defaultSettings();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      ...base,
      spotId: typeof parsed.spotId === "string" ? parsed.spotId : base.spotId,
      unit: parsed.unit === "kt" ? "kt" : "ms",
      presetId: isPreset(parsed.presetId) ? parsed.presetId : base.presetId,
      thresholds: mergeAll(parsed.thresholds),
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((id) => typeof id === "string") : [],
      customSpots: Array.isArray(parsed.customSpots) ? parsed.customSpots.map(sanitizeSpot).filter((spot): spot is Spot => spot != null) : [],
      sectorOverrides: sanitizeOverrides(parsed.sectorOverrides),
      primaryModel: isModel(parsed.primaryModel) ? parsed.primaryModel : base.primaryModel,
      aloftModel: isAloft(parsed.aloftModel) ? parsed.aloftModel : base.aloftModel,
    };
  } catch {
    return base;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private mode or a full disk should not break the forecast view.
  }
}

function isPreset(value: unknown): value is PresetId {
  return value === "kennsla" || value === "midlungs" || value === "reyndur";
}

function isModel(value: unknown): value is ModelId {
  return value === "ecmwf" || value === "gfs" || value === "icon" || value === "metno";
}

function isAloft(value: unknown): value is AloftId {
  return value === "ecmwf025" || value === "gfs" || value === "icon";
}

function mergeAll(value: unknown): Record<PresetId, Thresholds> {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    kennsla: mergeOne(DEFAULT_THRESHOLDS.kennsla, source.kennsla),
    midlungs: mergeOne(DEFAULT_THRESHOLDS.midlungs, source.midlungs),
    reyndur: mergeOne(DEFAULT_THRESHOLDS.reyndur, source.reyndur),
  };
}

function mergeOne(base: Thresholds, value: unknown): Thresholds {
  const next = { ...base };
  if (!value || typeof value !== "object") return next;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(base) as (keyof Thresholds)[]) {
    const item = record[key];
    if (typeof item === "number" && Number.isFinite(item)) next[key] = item;
  }
  return next;
}

function sanitizeSpot(value: unknown): Spot | null {
  if (!value || typeof value !== "object") return null;
  const spot = value as Partial<Spot>;
  if (typeof spot.id !== "string" || typeof spot.name !== "string") return null;
  if (!isNum(spot.lat) || !isNum(spot.lon)) return null;
  if (spot.lat < -90 || spot.lat > 90 || spot.lon < -180 || spot.lon > 180) return null;
  const sector = sanitizeSector(spot.sector);
  if (!sector) return null;
  const terrain = spot.terrain === "hill" || spot.terrain === "coast" || spot.terrain === "flat" ? spot.terrain : "flat";
  return {
    id: spot.id,
    name: spot.name.slice(0, 80),
    region: typeof spot.region === "string" && spot.region.trim() ? spot.region.slice(0, 80) : "Eigin staðir",
    lat: spot.lat,
    lon: spot.lon,
    terrain,
    sector,
    note: typeof spot.note === "string" ? spot.note.slice(0, 240) : undefined,
    custom: true,
  };
}

function sanitizeOverrides(value: unknown): Record<string, Sector> {
  if (!value || typeof value !== "object") return {};
  const next: Record<string, Sector> = {};
  for (const [id, sector] of Object.entries(value as Record<string, unknown>)) {
    const clean = sanitizeSector(sector);
    if (clean) next[id] = clean;
  }
  return next;
}

export function sanitizeSector(value: unknown): Sector | null {
  if (!value || typeof value !== "object") return null;
  const sector = value as Sector;
  if (sector.kind === "any") return { kind: "any" };
  if (sector.kind === "sector" && isNum(sector.from) && isNum(sector.to)) {
    return { kind: "sector", from: normDeg(sector.from), to: normDeg(sector.to) };
  }
  return null;
}

export function thresholdOrderOk(thresholds: Thresholds): string[] {
  const problems: string[] = [];
  for (const group of THRESHOLD_GROUPS) {
    const perfect = thresholds[group.perfect];
    const good = thresholds[group.good];
    const marginal = thresholds[group.marginal];
    const ok = group.sense === "max" ? perfect <= good && good <= marginal : perfect >= good && good >= marginal;
    if (!ok) problems.push(group.title);
  }
  return problems;
}

export function isUnit(value: string): value is Unit {
  return value === "ms" || value === "kt";
}
