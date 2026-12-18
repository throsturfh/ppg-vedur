import type { VedurObs, VedurReport } from "../../types";
import { boxPolygon, distanceKm } from "../geo";
import { isNum } from "../format";

type Station = {
  station: number;
  name: string | null;
  lat: number | null;
  lon: number | null;
  ele: number | null;
};

export async function fetchVedur(lat: number, lon: number, signal: AbortSignal): Promise<VedurReport> {
  try {
    let stations: Station[] = [];
    for (const km of [30, 70, 140]) {
      stations = await loadStations(lat, lon, km, signal);
      if (stations.length) break;
    }
    const located = stations.filter((station) => isNum(station.lat) && isNum(station.lon));
    if (!located.length) {
      return {
        status: "empty",
        message: "Engin virk sjálfvirk stöð Veðurstofunnar fannst innan 140 km.",
        station: null,
        tenMin: null,
        hour: null,
      };
    }
    const nearest = located
      .map((station) => ({
        station,
        distanceKm: distanceKm(lat, lon, station.lat as number, station.lon as number),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)[0];
    const id = nearest.station.station;
    const [tenMin, hour] = await Promise.all([
      loadObs(`https://api.vedur.is/weather/observations/aws/10min/latest?station_id=${id}&parameters=basic`, signal),
      loadObs(`https://api.vedur.is/weather/observations/aws/hour/latest?station_id=${id}&parameters=basic`, signal),
    ]);
    return {
      status: "ok",
      station: {
        id,
        name: nearest.station.name || `Stöð ${id}`,
        lat: nearest.station.lat as number,
        lon: nearest.station.lon as number,
        elevation: isNum(nearest.station.ele) ? nearest.station.ele : null,
        distanceKm: nearest.distanceKm,
      },
      tenMin,
      hour,
    };
  } catch (error) {
    if (isAbort(error)) throw error;
    return {
      status: "error",
      message: "Ekki tókst að ná í athuganir frá api.vedur.is.",
      station: null,
      tenMin: null,
      hour: null,
    };
  }
}

async function loadStations(lat: number, lon: number, km: number, signal: AbortSignal): Promise<Station[]> {
  const url = new URL("https://api.vedur.is/weather/stations");
  url.searchParams.set("active", "true");
  url.searchParams.set("station_type", "sj");
  url.searchParams.set("polygon", boxPolygon(lat, lon, km));
  const response = await fetch(url, { signal, cache: "no-store", headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = (await response.json()) as unknown;
  return Array.isArray(data) ? (data as Station[]) : [];
}

async function loadObs(url: string, signal: AbortSignal): Promise<VedurObs | null> {
  const response = await fetch(url, { signal, cache: "no-store", headers: { Accept: "application/json" } });
  if (!response.ok) return null;
  const data = (await response.json()) as unknown;
  if (!Array.isArray(data) || !data[0] || typeof data[0] !== "object") return null;
  const row = data[0] as Record<string, unknown>;
  return {
    time: typeof row.time === "string" ? row.time : null,
    f: num(row.f),
    fx: num(row.fx),
    fg: num(row.fg),
    d: num(row.d),
    dTxt: typeof row.d_txt === "string" ? row.d_txt : null,
    t: num(row.t),
    rh: num(row.rh),
    td: num(row.td),
    r: num(row.r),
    p: num(row.p),
  };
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
