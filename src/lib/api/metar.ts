import type { AirportReport, MetarBundle, MetarParsed } from "../../types";
import { distanceKm } from "../geo";

const AIRPORTS = [
  { icao: "BIRK", name: "Reykjavíkurflugvöllur", lat: 64.13, lon: -21.9406 },
  { icao: "BIKF", name: "Keflavíkurflugvöllur", lat: 63.985, lon: -22.6056 },
  { icao: "BIVM", name: "Vestmannaeyjaflugvöllur", lat: 63.424, lon: -20.279 },
] as const;

const BLOCKED =
  "AviationWeather.gov leyfir ekki CORS í vafra (engin Access-Control-Allow-Origin). METAR og TAF eru því sótt frá api.met.no þegar það svarar, og beinir tenglar eru birtir annaðhvort.";

export async function fetchReports(lat: number, lon: number, signal: AbortSignal): Promise<MetarBundle> {
  const ranked = AIRPORTS.map((airport) => ({
    ...airport,
    distanceKm: distanceKm(lat, lon, airport.lat, airport.lon),
  })).sort((a, b) => a.distanceKm - b.distanceKm);
  const nearest = ranked[0]?.icao;
  const airports = await Promise.all(
    ranked.map(async (airport): Promise<AirportReport> => {
      const isNearest = airport.icao === nearest;
      const [metar, taf] = await Promise.all([
        fetchText(`https://api.met.no/weatherapi/tafmetar/1.0/metar.txt?icao=${airport.icao}`, signal),
        isNearest
          ? fetchText(`https://api.met.no/weatherapi/tafmetar/1.0/taf.txt?icao=${airport.icao}`, signal)
          : Promise.resolve({ status: "skipped" as const, raw: null }),
      ]);
      const rawMetar = metar.status === "ok" ? latestLine(metar.raw, airport.icao) : null;
      const rawTaf = taf.status === "ok" ? latestLine(taf.raw, airport.icao) : null;
      return {
        icao: airport.icao,
        name: airport.name,
        distanceKm: airport.distanceKm,
        nearest: isNearest,
        metar: {
          status: metar.status === "ok" && rawMetar ? "ok" : "error",
          message: metar.status === "ok" ? (rawMetar ? undefined : "Ekkert METAR í svarinu") : metar.message,
          raw: rawMetar,
          parsed: rawMetar ? parseMetar(rawMetar) : null,
        },
        taf:
          taf.status === "skipped"
            ? { status: "skipped", raw: null }
            : {
                status: taf.status === "ok" && rawTaf ? "ok" : "error",
                message: taf.status === "ok" ? (rawTaf ? undefined : "Ekkert TAF í svarinu") : taf.message,
                raw: rawTaf,
              },
      };
    }),
  );
  return { aviationWeather: { status: "blocked", message: BLOCKED }, airports };
}

async function fetchText(
  url: string,
  signal: AbortSignal,
): Promise<{ status: "ok"; raw: string } | { status: "error"; message: string; raw: null }> {
  try {
    const response = await fetch(url, { signal, cache: "no-store", headers: { Accept: "text/plain" } });
    const text = await response.text();
    if (!response.ok || text.trim().startsWith("<")) {
      const hint = response.status === 403 ? "Þjónninn hafnaði beiðninni (HTTP 403)." : `HTTP ${response.status}`;
      return { status: "error", message: hint, raw: null };
    }
    return { status: "ok", raw: text };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return { status: "error", message: "Tenging rofnaði", raw: null };
  }
}

function latestLine(text: string, icao: string): string | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/=$/, ""))
    .filter(Boolean)
    .map((line) => line.replace(/^METAR\s+/i, "").replace(/^TAF\s+/i, "").replace(/^AMD\s+/i, ""));
  const matches = lines.filter((line) => line.startsWith(icao));
  return matches.length ? matches[matches.length - 1] : null;
}

export function parseMetar(raw: string): MetarParsed {
  const icao = raw.slice(0, 4);
  const wind = raw.match(/\b(VRB|\d{3})(\d{2,3})(G(\d{2,3}))?KT\b/);
  const temp = raw.match(/\b(M?\d{2})\/(M?\d{2})\b/);
  const qnh = raw.match(/\bQ(\d{4})\b/);
  const cavok = /\bCAVOK\b/.test(raw);
  const vis = cavok ? "CAVOK" : raw.match(/\s(\d{4})\s/)?.[1] ?? null;
  return {
    icao,
    raw,
    windDir: wind ? (wind[1] === "VRB" ? "VRB" : Number(wind[1])) : null,
    windKt: wind ? Number(wind[2]) : null,
    gustKt: wind?.[4] ? Number(wind[4]) : null,
    visibility: vis,
    tempC: temp ? metarTemp(temp[1]) : null,
    dewC: temp ? metarTemp(temp[2]) : null,
    qnh: qnh ? Number(qnh[1]) : null,
    cavok,
  };
}

function metarTemp(token: string): number {
  const negative = token.startsWith("M");
  const value = Number(token.replace("M", ""));
  return negative ? -value : value;
}
