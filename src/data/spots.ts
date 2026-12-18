import type { Sector, Spot } from "../types";

export const SPOTS: Spot[] = [
  {
    id: "ulfarsfell",
    name: "Úlfarsfell",
    region: "Reykjavík og nágrenni",
    lat: 64.146,
    lon: -21.74,
    terrain: "hill",
    sector: { kind: "sector", from: 170, to: 250 },
    note: "Lítill hóll norðaustan Reykjavíkur. Tillaga að kjörátt er suður til vestsuðvesturs.",
  },
  {
    id: "esja",
    name: "Esjurætur / Esja",
    region: "Reykjavík og nágrenni",
    lat: 64.228,
    lon: -21.662,
    terrain: "hill",
    sector: { kind: "sector", from: 150, to: 230 },
    note: "Suðurhlíðar Esju. Tillaga að kjörátt er suðaustur til suðvesturs.",
  },
  {
    id: "sandskeid",
    name: "Sandskeið",
    region: "Reykjavík og nágrenni",
    lat: 64.058,
    lon: -21.564,
    terrain: "flat",
    sector: { kind: "any" },
    note: "Opinn flugvöllur. Allar áttir.",
  },
  {
    id: "kambar",
    name: "Kambar / Hveragerði",
    region: "Reykjavík og nágrenni",
    lat: 64.006,
    lon: -21.224,
    terrain: "hill",
    sector: { kind: "sector", from: 200, to: 280 },
    note: "Hryggur við Hveragerði. Tillaga að kjörátt er suðsuðvestur til vesturs — breyttu henni ef þú þekkir brautina betur.",
  },
  {
    id: "helgafell",
    name: "Helgafell / Hafnarfjörður",
    region: "Reykjavík og nágrenni",
    lat: 64.036,
    lon: -21.869,
    terrain: "hill",
    sector: { kind: "sector", from: 160, to: 280 },
    note: "Keila. Hægt er að velja hlið, en tillagan er breiður suður- til vesturgeiri.",
  },
  {
    id: "hafnarfjall",
    name: "Hafnarfjall",
    region: "Reykjavík og nágrenni",
    lat: 64.488,
    lon: -21.958,
    terrain: "hill",
    sector: { kind: "sector", from: 140, to: 230 },
    note: "Stór suðurhlíð við Borgarfjörð. Tillaga að kjörátt er suðaustur til suðvesturs.",
  },
  {
    id: "thorlakshofn",
    name: "Þorlákshöfn",
    region: "Reykjavík og nágrenni",
    lat: 63.856,
    lon: -21.383,
    terrain: "coast",
    sector: { kind: "any" },
    note: "Opinn strandstaður fyrir paramotor. Allar áttir.",
  },
  {
    id: "hella",
    name: "Hella",
    region: "Hella – Vík í Mýrdal",
    lat: 63.835,
    lon: -20.4,
    terrain: "flat",
    sector: { kind: "any" },
    note: "Opinn flugvöllur og algengur kennslustaður. Allar áttir.",
  },
  {
    id: "seljalandsfoss",
    name: "Seljalandsfoss / Eyjafjöll",
    region: "Hella – Vík í Mýrdal",
    lat: 63.616,
    lon: -19.989,
    terrain: "hill",
    sector: { kind: "sector", from: 150, to: 210 },
    note: "Suðurbrún Eyjafjalla. Tillaga að kjörátt er suðaustur til suðsuðvesturs.",
  },
  {
    id: "skogar",
    name: "Skógar",
    region: "Hella – Vík í Mýrdal",
    lat: 63.532,
    lon: -19.511,
    terrain: "hill",
    sector: { kind: "sector", from: 150, to: 210 },
    note: "Suðurhlíð Eyjafjalla. Sama tillaga og við Seljalandsfoss.",
  },
  {
    id: "dyrholaey",
    name: "Dyrhólaey",
    region: "Hella – Vík í Mýrdal",
    lat: 63.404,
    lon: -19.126,
    terrain: "coast",
    sector: { kind: "sector", from: 160, to: 290 },
    note: "Tangi og klettar. Breið tillaga, suður til vestnorðvesturs. Vindur getur verið ókyrr.",
  },
  {
    id: "reynisfjall",
    name: "Reynisfjall / Vík í Mýrdal",
    region: "Hella – Vík í Mýrdal",
    lat: 63.418,
    lon: -19.006,
    terrain: "hill",
    sector: { kind: "sector", from: 220, to: 310 },
    note: "Vesturhlíð yfir Reynisfjöru. Tillaga að kjörátt er suðvestur til norðvesturs.",
  },
];

export function terrainLabel(terrain: Spot["terrain"]): string {
  if (terrain === "hill") return "Hæð";
  if (terrain === "coast") return "Strönd";
  return "Slétta";
}

export function applySector(spot: Spot, overrides: Record<string, Sector>): Spot {
  const sector = overrides[spot.id];
  return sector ? { ...spot, sector } : spot;
}
