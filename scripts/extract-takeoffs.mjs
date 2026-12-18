import { readFileSync, writeFileSync } from 'node:fs';

const sourcePath = process.argv[2];
if (!sourcePath) {
  console.error('usage: node scripts/extract-takeoffs.mjs takeoffs2.js');
  process.exit(1);
}

const source = readFileSync(sourcePath, 'utf8');
const tos = new Function(`${source}\nreturn tos;`)();

const NAMES = {
  Undirhlisar: 'Undirhlíðar',
  Blafjoll: 'Bláfjöll',
  'Helgafell, Mosfellsdalinn': 'Helgafell, Mosfellsdalur',
  Skalafell: 'Skálafell',
  Ulfarsfell: 'Úlfarsfell',
  Vifilsfell: 'Vífilsfell',
  Burfell: 'Búrfell',
  'Burfell, Grimsnes': 'Búrfell, Grímsnes',
  'Ingolfsfjall 1': 'Ingólfsfjall 1',
  'Ingolfsfjall 2': 'Ingólfsfjall 2',
  Ingolfsfjall: 'Ingólfsfjall',
  Armannsfell: 'Ármannsfell',
  'Petursey a Solheimasandi': 'Pétursey á Sólheimasandi',
  'Esjan 1': 'Esja 1',
  'Esjan 3': 'Esja 3',
  'Esjan Kjos': 'Esja, Kjós',
  'Midfell vid Thingvallavatn': 'Miðfell við Þingvallavatn',
  Husavikurfjall: 'Húsavíkurfjall',
  Fnjoskardalur: 'Fnjóskadalur',
  Falkafell: 'Fálkafell',
  'Asklif near Egilsstaðir': 'Ásklif við Egilsstaði',
  Oddskard: 'Oddsskarð',
  Lokufjall: 'Lókufjall',
  'Njardvik / Borgarfirði Eystri': 'Njarðvík, Borgarfjörður eystri',
  'Husavik, View point': 'Húsavík, útsýni',
  'Asfjall (Hafnarfjörður)': 'Ásfjall, Hafnarfjörður',
  'Mattahorn by Vifilfell': 'Mattahorn við Vífilsfell',
  'Esja - Þverfell': 'Esja, Þverfell',
  'Þorbjörn - Grindavik': 'Þorbjörn, Grindavík',
  'Eyjafell - Kjos': 'Eyjafell, Kjós',
  'Eilífsdalur Kjós': 'Eilífsdalur, Kjós',
  'Reynisfjall West': 'Reynisfjall vestur',
  'Reynisfjall East': 'Reynisfjall austur',
  Skeljavik: 'Skeljavík',
  'Djupvegur - Hnifsdal': 'Djúpvegur, Hnífsdalur',
  Bolungavik: 'Bolungarvík',
  Sudureyri: 'Suðureyri',
  Onundarfjordur: 'Önundarfjörður',
  'Onundarfjordur 2': 'Önundarfjörður 2',
  Thingeyri: 'Þingeyri',
  Skutulsfjordur: 'Skutulsfjörður',
  'Djupvegur 2': 'Djúpvegur 2',
  'Hvalfell Botnsdal Hvalfirði': 'Hvalfell, Botnsdalur',
  'Grimarsfell - Flatafell': 'Grímarsfell, Flatafell',
  Dimmikrokur: 'Dimmikrókur',
  'Mosfell - Grimsnes': 'Mosfell, Grímsnes',
  'Hafnarfjall by Siglufjörður': 'Hafnarfjall við Siglufjörð',
};

const rows = [];
for (const [key, site] of Object.entries(tos)) {
  if (!site || site.type !== 'TO') continue;
  const lat = Number.parseFloat(String(site.lat));
  const lon = Number.parseFloat(String(site.lon));
  const name = String(site.name ?? '').trim();
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
  if (lat < 63 || lat > 67.6 || lon < -25.5 || lon > -12) continue;
  rows.push({
    id: `hopp-${site.key ?? key}`,
    name: NAMES[name] ?? name,
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
    dir: String(site.dir ?? '').trim(),
    note: String(site.text ?? '').replace(/\s+/g, ' ').trim(),
  });
}

rows.sort((a, b) => a.name.localeCompare(b.name, 'is') || a.id.localeCompare(b.id));

const file = `/* Generated from hopp.la/ice/takeoffs2.js — coordinates, flyable sectors and site notes. */
export interface RawTakeoff {
  id: string;
  name: string;
  lat: number;
  lon: number;
  dir: string;
  note: string;
}

export const RAW_TAKEOFFS: RawTakeoff[] = ${JSON.stringify(rows, null, 2)};
`;

writeFileSync(new URL('../src/data/takeoffs.ts', import.meta.url), file);
console.log(`wrote ${rows.length} takeoffs`);
