import type { Factor, FactorStatus, HourPoint, Level, RatingResult, Sector, Thresholds, Unit } from "../types";
import { fmt, fmtSpeed, isNum, unitLabel } from "./format";
import type { ShearReport } from "./shear";
import { compass, degreesOutside, edgeClearance, inSector, sectorLabel } from "./wind";

const RANK: Record<FactorStatus, number> = {
  MISSING: -1,
  PERFECT: 0,
  GOOD: 1,
  MARGINAL: 2,
  "NO-GO": 3,
};

export function rateAtMost(value: number, perfect: number, good: number, marginal: number): Level {
  if (value <= perfect) return "PERFECT";
  if (value <= good) return "GOOD";
  if (value <= marginal) return "MARGINAL";
  return "NO-GO";
}

export function rateAtLeast(value: number, perfect: number, good: number, marginal: number): Level {
  if (value >= perfect) return "PERFECT";
  if (value >= good) return "GOOD";
  if (value >= marginal) return "MARGINAL";
  return "NO-GO";
}

function ruleMax(perfect: number, good: number, marginal: number, unit: string, digits = 1): string {
  return `Fullkomið ≤ ${fmt(perfect, digits)} ${unit} · gott ≤ ${fmt(good, digits)} · á mörkum ≤ ${fmt(marginal, digits)}`;
}

function ruleMin(perfect: number, good: number, marginal: number, unit: string, digits = 1): string {
  return `Fullkomið ≥ ${fmt(perfect, digits)} ${unit} · gott ≥ ${fmt(good, digits)} · á mörkum ≥ ${fmt(marginal, digits)}`;
}

function factor(
  id: string,
  title: string,
  level: FactorStatus,
  valueText: string,
  ruleText: string,
  note?: string,
): Factor {
  return { id, title, level, valueText, ruleText, note };
}

export type PeerWind = { label: string; speed: number | null; direction: number | null };

export function rateHour(input: {
  hour: HourPoint | null;
  sector: Sector;
  thresholds: Thresholds;
  presetLabel: string;
  unit: Unit;
  peers: PeerWind[];
  shear: ShearReport | null;
}): RatingResult {
  const { hour, sector, thresholds: t, presetLabel, unit } = input;
  const speedUnit = unitLabel(unit);
  const factors: Factor[] = [];

  if (!hour || !isNum(hour.wind_speed_10m)) {
    return {
      level: "ENGIN GÖGN",
      factors: [],
      summary: `Vindhraði vantar í svari aðallíkansins fyrir þessa klukkustund, svo engin einkunn er reiknuð fyrir ${presetLabel}.`,
      missing: ["Vindhraði"],
    };
  }

  const windLevel = rateAtMost(hour.wind_speed_10m, t.windPerfect, t.windGood, t.windMarginal);
  factors.push(
    factor(
      "wind",
      "Vindhraði við jörð",
      windLevel,
      `${fmtSpeed(hour.wind_speed_10m, unit)} ${speedUnit}`,
      ruleMax(toLimit(t.windPerfect, unit), toLimit(t.windGood, unit), toLimit(t.windMarginal, unit), speedUnit),
      "10 m vindur úr aðallíkaninu.",
    ),
  );

  if (isNum(hour.wind_gusts_10m)) {
    const gustLevel = rateAtMost(hour.wind_gusts_10m, t.gustPerfect, t.gustGood, t.gustMarginal);
    const spread = Math.max(0, hour.wind_gusts_10m - hour.wind_speed_10m);
    const spreadLevel = rateAtMost(spread, t.gustSpreadPerfect, t.gustSpreadGood, t.gustSpreadMarginal);
    const gustNote =
      hour.wind_gusts_10m < hour.wind_speed_10m
        ? "Hviða í svarinu er lægri en meðalvindur. Bilið er því reiknað sem 0."
        : "Hviðubil er hviða mínus meðalvindur.";
    factors.push(
      factor(
        "gust",
        "Vindhviður",
        gustLevel,
        `${fmtSpeed(hour.wind_gusts_10m, unit)} ${speedUnit}`,
        ruleMax(toLimit(t.gustPerfect, unit), toLimit(t.gustGood, unit), toLimit(t.gustMarginal, unit), speedUnit),
      ),
    );
    factors.push(
      factor(
        "gustSpread",
        "Hviðubil",
        spreadLevel,
        `${fmtSpeed(spread, unit)} ${speedUnit}`,
        ruleMax(
          toLimit(t.gustSpreadPerfect, unit),
          toLimit(t.gustSpreadGood, unit),
          toLimit(t.gustSpreadMarginal, unit),
          speedUnit,
        ),
        gustNote,
      ),
    );
  } else {
    factors.push(missing("gust", "Vindhviður", "Hviða er ekki í svari þessa líkans."));
    factors.push(missing("gustSpread", "Hviðubil", "Ekki reiknað án hviðu."));
  }

  factors.push(directionFactor(hour.wind_direction_10m, sector, t));

  const precip = isNum(hour.precipitation) ? hour.precipitation : hour.rain;
  if (isNum(precip)) {
    const rainNote = isNum(hour.rain) && isNum(hour.precipitation) && hour.rain !== hour.precipitation
      ? `Þar af er rigning ${fmt(hour.rain, 1)} mm. Heildarúrkoma er notuð í einkunn.`
      : "Millimetrar síðustu klukkustundar úr líkaninu.";
    factors.push(
      factor(
        "rain",
        "Úrkoma",
        rateAtMost(precip, t.rainPerfect, t.rainGood, t.rainMarginal),
        `${fmt(precip, 1)} mm`,
        ruleMax(t.rainPerfect, t.rainGood, t.rainMarginal, "mm"),
        rainNote,
      ),
    );
  } else {
    factors.push(missing("rain", "Úrkoma", "Úrkoma er ekki í svarinu."));
  }

  if (isNum(hour.precipitation_probability)) {
    factors.push(
      factor(
        "pop",
        "Líkur á úrkomu",
        rateAtMost(hour.precipitation_probability, t.popPerfect, t.popGood, t.popMarginal),
        `${fmt(hour.precipitation_probability, 0)}%`,
        ruleMax(t.popPerfect, t.popGood, t.popMarginal, "%", 0),
      ),
    );
  } else {
    factors.push(missing("pop", "Líkur á úrkomu", "Líkanið skilar ekki úrkomulíkum."));
  }

  if (isNum(hour.visibility)) {
    const km = hour.visibility / 1000;
    factors.push(
      factor(
        "vis",
        "Skyggni",
        rateAtLeast(km, t.visPerfect, t.visGood, t.visMarginal),
        `${fmt(km, 1)} km`,
        ruleMin(t.visPerfect, t.visGood, t.visMarginal, "km"),
        `Líkanið skilar ${fmt(hour.visibility, 0)} m.`,
      ),
    );
  } else {
    factors.push(missing("vis", "Skyggni", "Skyggni er ekki í svari þessa líkans."));
  }

  if (isNum(hour.cloud_cover_low)) {
    factors.push(
      factor(
        "lowCloud",
        "Lágský",
        rateAtMost(hour.cloud_cover_low, t.lowCloudPerfect, t.lowCloudGood, t.lowCloudMarginal),
        `${fmt(hour.cloud_cover_low, 0)}%`,
        ruleMax(t.lowCloudPerfect, t.lowCloudGood, t.lowCloudMarginal, "%", 0),
      ),
    );
  } else {
    factors.push(missing("lowCloud", "Lágský", "Lágský eru ekki í svarinu."));
  }

  const dewSpread =
    isNum(hour.temperature_2m) && isNum(hour.dew_point_2m) ? hour.temperature_2m - hour.dew_point_2m : null;
  if (isNum(dewSpread)) {
    const base = Math.max(0, dewSpread * 125);
    factors.push(
      factor(
        "base",
        "Áætluð skýjabotn",
        rateAtLeast(base, t.basePerfect, t.baseGood, t.baseMarginal),
        `${fmt(base, 0)} m`,
        ruleMin(t.basePerfect, t.baseGood, t.baseMarginal, "m", 0),
        `Þumalputtaregla (hiti − daggarmark) × 125. Ekki bein mæling. Bil ${fmt(dewSpread, 1)} °C.` +
          (isNum(hour.boundary_layer_height)
            ? ` Jaðarlagshæð í svarinu er ${fmt(hour.boundary_layer_height, 0)} m og er ekki notuð sem skýjabotn.`
            : ""),
      ),
    );
    factors.push(
      factor(
        "dew",
        "Daggarmarksbil",
        rateAtLeast(dewSpread, t.dewPerfect, t.dewGood, t.dewMarginal),
        `${fmt(dewSpread, 1)} °C`,
        ruleMin(t.dewPerfect, t.dewGood, t.dewMarginal, "°C"),
        `Hiti ${fmt(hour.temperature_2m, 1)} °C, daggarmark ${fmt(hour.dew_point_2m, 1)} °C.`,
      ),
    );
  } else {
    factors.push(missing("base", "Áætluð skýjabotn", "Vantar hita eða daggarmark."));
    factors.push(missing("dew", "Daggarmarksbil", "Vantar hita eða daggarmark."));
  }

  if (isNum(hour.relative_humidity_2m)) {
    factors.push(
      factor(
        "rh",
        "Rakastig",
        rateAtMost(hour.relative_humidity_2m, t.rhPerfect, t.rhGood, t.rhMarginal),
        `${fmt(hour.relative_humidity_2m, 0)}%`,
        ruleMax(t.rhPerfect, t.rhGood, t.rhMarginal, "%", 0),
      ),
    );
  } else {
    factors.push(missing("rh", "Rakastig", "Raki er ekki í svarinu."));
  }

  if (isNum(hour.cloud_cover)) {
    const layers = [
      isNum(hour.cloud_cover_low) ? `lág ${fmt(hour.cloud_cover_low, 0)}%` : null,
      isNum(hour.cloud_cover_mid) ? `mið ${fmt(hour.cloud_cover_mid, 0)}%` : null,
      isNum(hour.cloud_cover_high) ? `há ${fmt(hour.cloud_cover_high, 0)}%` : null,
    ].filter(Boolean);
    factors.push(
      factor(
        "cloud",
        "Heildarskýjafar",
        rateAtMost(hour.cloud_cover, t.cloudPerfect, t.cloudGood, t.cloudMarginal),
        `${fmt(hour.cloud_cover, 0)}%`,
        ruleMax(t.cloudPerfect, t.cloudGood, t.cloudMarginal, "%", 0),
        layers.length ? layers.join(" · ") : undefined,
      ),
    );
  } else {
    factors.push(missing("cloud", "Heildarskýjafar", "Skýjafar er ekki í svarinu."));
  }

  const shear = input.shear;
  if (shear && isNum(shear.maxSpeed)) {
    const rough = shear.firstRough;
    const worstText = shear.worst
      ? `Mesti munur er ${fmt(shear.worst.speed, 1)} m/s og ${fmt(shear.worst.dir, 0)}° milli ${shear.worst.lower} og ${shear.worst.upper}.`
      : "";
    const roughText = rough
      ? ` Fyrsta lag yfir NO-GO mörkum: ${fmt(rough.speed, 1)} m/s og ${fmt(rough.dir, 0)}° milli ${rough.lower} og ${rough.upper}` +
        (isNum(rough.lowerAgl) && isNum(rough.upperAgl)
          ? `. Hámarksörugg hæð undir því er ${fmt(rough.lowerAgl, 0)} m yfir jörð og skurðurinn versnar við ${fmt(rough.upperAgl, 0)} m.`
          : ". Hæð lagsins vantar svo metrar eru ekki reiknaðir.")
      : isNum(shear.topAgl)
        ? ` Ekkert lag fer yfir NO-GO mörk upp í ${fmt(shear.topAgl, 0)} m yfir jörð.`
        : " Ekkert lag fer yfir NO-GO mörk.";
    const roughNote = `${worstText}${roughText}`;
    factors.push(
      factor(
        "shearSpeed",
        "Vindskurður, hraði",
        rateAtMost(shear.maxSpeed, t.shearSpeedPerfect, t.shearSpeedGood, t.shearSpeedMarginal),
        `${fmtSpeed(shear.maxSpeed, unit)} ${speedUnit}`,
        ruleMax(
          toLimit(t.shearSpeedPerfect, unit),
          toLimit(t.shearSpeedGood, unit),
          toLimit(t.shearSpeedMarginal, unit),
          speedUnit,
        ),
        roughNote,
      ),
    );
  } else {
    factors.push(missing("shearSpeed", "Vindskurður, hraði", "Of fá lög með vind og hæð til að meta skurð."));
  }

  if (shear && isNum(shear.maxDir)) {
    factors.push(
      factor(
        "shearDir",
        "Vindskurður, átt",
        rateAtMost(shear.maxDir, t.shearDirPerfect, t.shearDirGood, t.shearDirMarginal),
        `${fmt(shear.maxDir, 0)}°`,
        ruleMax(t.shearDirPerfect, t.shearDirGood, t.shearDirMarginal, "°", 0),
        shear.worst ? `Mesti munur er milli ${shear.worst.lower} og ${shear.worst.upper}.` : undefined,
      ),
    );
  } else {
    factors.push(missing("shearDir", "Vindskurður, átt", "Of fá lög til að meta stefnubreytingu."));
  }

  if (isNum(hour.cape)) {
    factors.push(
      factor(
        "cape",
        "CAPE / hitauppstreymi",
        rateAtMost(hour.cape, t.capePerfect, t.capeGood, t.capeMarginal),
        `${fmt(hour.cape, 0)} J/kg`,
        ruleMax(t.capePerfect, t.capeGood, t.capeMarginal, "J/kg", 0),
        "Hátt CAPE þýðir meiri orku í hitauppstreymi og meiri ókyrrð.",
      ),
    );
  } else {
    factors.push(missing("cape", "CAPE / hitauppstreymi", "CAPE er ekki í svari þessa líkans."));
  }

  if (shear?.lapse) {
    factors.push(
      factor(
        "lapse",
        "Hitafall með hæð",
        rateAtMost(shear.lapse.value, t.lapsePerfect, t.lapseGood, t.lapseMarginal),
        `${fmt(shear.lapse.value, 1)} °C/km`,
        ruleMax(t.lapsePerfect, t.lapseGood, t.lapseMarginal, "°C/km"),
        `Reiknað úr hita hæðarlíkansins við jörð og í ${shear.lapse.level} (${fmt(shear.lapse.agl, 0)} m yfir jörð). Þurradíabatíska fallið er um 9,8 °C/km.`,
      ),
    );
  } else {
    factors.push(missing("lapse", "Hitafall með hæð", "Vantar hita og hæð í sama hæðarlíkani."));
  }

  const speeds = input.peers.map((peer) => peer.speed).filter(isNum);
  const dirs = input.peers.filter((peer) => isNum(peer.speed) && isNum(peer.direction));
  if (speeds.length >= 2) {
    const spread = Math.max(...speeds) - Math.min(...speeds);
    const names = input.peers
      .filter((peer) => isNum(peer.speed))
      .map((peer) => `${peer.label} ${fmtSpeed(peer.speed, unit)}`)
      .join(" · ");
    factors.push(
      factor(
        "modelSpread",
        "Samræmi líkana, hraði",
        rateAtMost(spread, t.modelSpreadPerfect, t.modelSpreadGood, t.modelSpreadMarginal),
        `${fmtSpeed(spread, unit)} ${speedUnit}`,
        ruleMax(
          toLimit(t.modelSpreadPerfect, unit),
          toLimit(t.modelSpreadGood, unit),
          toLimit(t.modelSpreadMarginal, unit),
          speedUnit,
        ),
        names,
      ),
    );
  } else {
    factors.push(missing("modelSpread", "Samræmi líkana, hraði", "Færri en tvö líkön skila vindi fyrir þessa klukkustund."));
  }

  if (dirs.length >= 2) {
    let maxDir = 0;
    for (let i = 0; i < dirs.length; i += 1) {
      for (let j = i + 1; j < dirs.length; j += 1) {
        const a = dirs[i].direction;
        const b = dirs[j].direction;
        if (isNum(a) && isNum(b)) maxDir = Math.max(maxDir, angular(a, b));
      }
    }
    factors.push(
      factor(
        "modelDir",
        "Samræmi líkana, átt",
        rateAtMost(maxDir, t.modelDirPerfect, t.modelDirGood, t.modelDirMarginal),
        `${fmt(maxDir, 0)}°`,
        ruleMax(t.modelDirPerfect, t.modelDirGood, t.modelDirMarginal, "°", 0),
      ),
    );
  } else {
    factors.push(missing("modelDir", "Samræmi líkana, átt", "Færri en tvö líkön skila vindátt."));
  }

  const scored = factors.filter((item) => item.level !== "MISSING");
  const worstRank = scored.reduce((rank, item) => Math.max(rank, RANK[item.level]), 0);
  const level = (Object.keys(RANK) as FactorStatus[]).find((key) => RANK[key] === worstRank && key !== "MISSING") as Level;
  const limiting = scored.filter((item) => RANK[item.level] === worstRank);
  const missingNames = factors.filter((item) => item.level === "MISSING").map((item) => item.title);

  let summary: string;
  if (level === "PERFECT") {
    summary = `Allir metnir þættir eru vel innan marka fyrir ${presetLabel}.`;
  } else if (level === "GOOD") {
    summary = `Innan marka fyrir ${presetLabel}. Þetta heldur einkunninni í GOOD: ${limiting.map(short).join(", ")}.`;
  } else if (level === "MARGINAL") {
    summary = `Á mörkum fyrir ${presetLabel} vegna: ${limiting.map(short).join(", ")}.`;
  } else {
    summary = `Ekki flugfært fyrir ${presetLabel} vegna: ${limiting.map(short).join(", ")}.`;
  }
  if (missingNames.length) {
    summary += ` Ekki tekið með, gögn vantar: ${missingNames.join(", ")}.`;
  }

  const ordered = [...factors].sort((a, b) => RANK[b.level] - RANK[a.level]);
  const direction = factors.find((item) => item.id === "direction");
  if (sector.kind === "sector" && direction?.level === "MISSING") {
    return {
      level: "ENGIN GÖGN",
      factors: ordered,
      summary: `Vindátt vantar, svo ekki er hægt að bera saman við kjörátt ${sectorLabel(sector)} fyrir ${presetLabel}. Aðrir þættir eru samt sýndir.`,
      missing: missingNames,
    };
  }
  return { level, factors: ordered, summary, missing: missingNames };
}

function toLimit(ms: number, unit: Unit): number {
  return unit === "kt" ? ms * 1.943844 : ms;
}

function angular(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

function short(item: Factor): string {
  return `${item.title.toLowerCase()} (${item.valueText})`;
}

function missing(id: string, title: string, note: string): Factor {
  return factor(id, title, "MISSING", "—", "Engin tala í svarinu", note);
}

function directionFactor(dir: number | null, sector: Sector, t: Thresholds): Factor {
  if (sector.kind === "any") {
    return factor(
      "direction",
      "Vindátt",
      "PERFECT",
      isNum(dir) ? `${fmt(dir, 0)}° ${compass(dir)}` : "—",
      "Opinn staður — engin kjörátt",
      "Vindáttin takmarkar ekki einkunnina á opnum stað.",
    );
  }
  if (!isNum(dir)) {
    return missing("direction", "Vindátt", "Vindátt vantar svo ekki er hægt að bera saman við kjörátt.");
  }
  const outside = degreesOutside(dir, sector.from, sector.to);
  let level: Level;
  if (outside === 0) {
    level = edgeClearance(dir, sector.from, sector.to) >= t.dirInsidePerfect ? "PERFECT" : "GOOD";
  } else if (outside <= t.dirOutsideMarginal) {
    level = "MARGINAL";
  } else {
    level = "NO-GO";
  }
  const inside = inSector(dir, sector.from, sector.to);
  return factor(
    "direction",
    "Vindátt",
    level,
    `${fmt(dir, 0)}° ${compass(dir)}`,
    `Kjörátt ${sectorLabel(sector)}. Inni í geira og a.m.k. ${fmt(t.dirInsidePerfect, 0)}° frá brún er fullkomið. Allt að ${fmt(t.dirOutsideMarginal, 0)}° utan geira er á mörkum.`,
    inside
      ? `${fmt(edgeClearance(dir, sector.from, sector.to), 0)}° frá næstu brún geirans.`
      : `${fmt(outside, 0)}° utan kjöráttar. Vindurinn kemur úr þessari átt.`,
  );
}

export function summarizeWindows(levels: Array<Level | "ENGIN GÖGN">): { good: string; marginal: string } {
  const goodHours: number[] = [];
  const marginalHours: number[] = [];
  levels.forEach((level, hour) => {
    if (level === "PERFECT" || level === "GOOD") goodHours.push(hour);
    else if (level === "MARGINAL") marginalHours.push(hour);
  });
  return {
    good: goodHours.length ? `Góðir tímar (PERFECT/GOOD): ${ranges(goodHours)}` : "Enginn tími með PERFECT eða GOOD",
    marginal: marginalHours.length ? `Á mörkum: ${ranges(marginalHours)}` : "Enginn tími á mörkum",
  };
}

function ranges(hours: number[]): string {
  const parts: string[] = [];
  let start = hours[0];
  let prev = hours[0];
  for (let i = 1; i <= hours.length; i += 1) {
    const hour = hours[i];
    if (hour === prev + 1) {
      prev = hour;
      continue;
    }
    parts.push(start === prev ? `${start}` : `${start}–${prev}`);
    start = hour;
    prev = hour;
  }
  return parts.join(", ");
}

export function levelLabel(level: Level | "ENGIN GÖGN"): string {
  if (level === "PERFECT") return "Fullkomin skilyrði";
  if (level === "GOOD") return "Góð skilyrði";
  if (level === "MARGINAL") return "Á mörkunum";
  if (level === "NO-GO") return "Ekki flugfært";
  return "Vantar lykiltölur";
}
