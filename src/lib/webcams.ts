/** Verified Vegagerðin JPEG webcams mapped to live api.vedur.is stations. Checked 2026-12-19 with curl -I (HTTP 200 image/jpeg). */
export interface WebcamSite {
  stationId: number;
  stationName: string;
  camera: string;
  url: string;
}

export const WEBCAM_SITES: WebcamSite[] = [
  {
    stationId: 1685,
    stationName: "Þyrill",
    camera: "Þyrill",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/thyrill_1.jpg",
  },
  {
    stationId: 2646,
    stationName: "Súðavík",
    camera: "Súðavíkurhlíð",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/sudavikurhlid_1.jpg",
  },
  {
    stationId: 2738,
    stationName: "Bolungarvík",
    camera: "Bolungarvíkurgöng við Bolungarvík",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/bolungarvikurgong_3.jpg",
  },
  {
    stationId: 3433,
    stationName: "Sauðárkrókur flugvöllur",
    camera: "Sauðárkrókur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/saudarkrokur_1.jpg",
  },
  {
    stationId: 6049,
    stationName: "Vík í Mýrdal",
    camera: "Reynisfjall",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/reynisfjall_1.jpg",
  },
  {
    stationId: 6315,
    stationName: "Hella",
    camera: "Landvegamót",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/landvegamot_1.jpg",
  },
  {
    stationId: 31122,
    stationName: "Miklidalur",
    camera: "Miklidalur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/miklidalur_1.jpg",
  },
  {
    stationId: 31361,
    stationName: "Gíghæð",
    camera: "Gíghæð",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/gighaed_1.jpg",
  },
  {
    stationId: 31365,
    stationName: "Festarfjall",
    camera: "Festarfjall",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/festarfjall_1.jpg",
  },
  {
    stationId: 31372,
    stationName: "Kleifarvatn",
    camera: "Kleifarvatn",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/kleifarvatn_1.jpg",
  },
  {
    stationId: 31374,
    stationName: "Sveifluháls",
    camera: "Sveifluháls, Vatnsskarð",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/sveifluhals_1.jpg",
  },
  {
    stationId: 31380,
    stationName: "Selvogur",
    camera: "Selvogur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/selvogur_1.jpg",
  },
  {
    stationId: 31387,
    stationName: "Þrengsli",
    camera: "Þrengsli",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/threngsli_1.jpg",
  },
  {
    stationId: 31392,
    stationName: "Hellisheiði",
    camera: "Hellisheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/hellisheidi_1.jpg",
  },
  {
    stationId: 31399,
    stationName: "Ingólfsfjall",
    camera: "Hellisbrú",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/hellisbru_1.jpg",
  },
  {
    stationId: 31475,
    stationName: "Garðabær - Kauptún",
    camera: "Kauptún",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/kauptun_1.jpg",
  },
  {
    stationId: 31488,
    stationName: "Sandskeið",
    camera: "Sandskeið",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/sandskeid_1.jpg",
  },
  {
    stationId: 31577,
    stationName: "Blikdalsá",
    camera: "Blikdalsá",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/blikdalsa_1.jpg",
  },
  {
    stationId: 31579,
    stationName: "Kjalarnes",
    camera: "Leirvogstungumelar",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/leirvogstungumelar_1.jpg",
  },
  {
    stationId: 31591,
    stationName: "Mosfellsheiði",
    camera: "Mosfellsheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/mosfellsheidi_1.jpg",
  },
  {
    stationId: 31599,
    stationName: "Gjábakki",
    camera: "Gjábakki",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/gjabakki_1.jpg",
  },
  {
    stationId: 31640,
    stationName: "Reykjanesviti",
    camera: "Reykjanesviti",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/reykjanesviti_1.jpg",
  },
  {
    stationId: 31674,
    stationName: "Hafnarfjall",
    camera: "Hafnarfjall",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/hafnarfjall_1.jpg",
  },
  {
    stationId: 31882,
    stationName: "Kolás",
    camera: "Kolás",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/kolas_1.jpg",
  },
  {
    stationId: 31931,
    stationName: "Fróðárheiði",
    camera: "Fróðárheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/frodarheidi_1.jpg",
  },
  {
    stationId: 31932,
    stationName: "Búlandshöfði",
    camera: "Búlandshöfði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/bulandshofdi_1.jpg",
  },
  {
    stationId: 31948,
    stationName: "Vatnaleið",
    camera: "Vatnaleið",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/vatnaleid_1.jpg",
  },
  {
    stationId: 31985,
    stationName: "Brattabrekka",
    camera: "Brattabrekka",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/brattabrekka_1.jpg",
  },
  {
    stationId: 32097,
    stationName: "Holtavörðuheiði",
    camera: "Holtavörðuheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/holtavorduheidi_1.jpg",
  },
  {
    stationId: 32179,
    stationName: "Svínadalur í Dölum",
    camera: "Svínadalur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/svinadalur_1.jpg",
  },
  {
    stationId: 32190,
    stationName: "Laxárdalsheiði",
    camera: "Laxárdalsheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/laxardalsheidi_1.jpg",
  },
  {
    stationId: 32224,
    stationName: "Kleifaheiði",
    camera: "Kleifaheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/kleifaheidi_1.jpg",
  },
  {
    stationId: 32322,
    stationName: "Hálfdán",
    camera: "Hálfdán",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/halfdan_1.jpg",
  },
  {
    stationId: 32336,
    stationName: "Hrafnanes",
    camera: "Hrafnanes",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/hrafnanes_1.jpg",
  },
  {
    stationId: 32355,
    stationName: "Klettsháls",
    camera: "Klettsháls",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/klettshals_1.jpg",
  },
  {
    stationId: 32363,
    stationName: "Hallsteinsnes",
    camera: "Hallsteinsnes",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/hallsteinsnes_1.jpg",
  },
  {
    stationId: 32377,
    stationName: "Þröskuldar",
    camera: "Þröskuldar",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/throskuldar_1.jpg",
  },
  {
    stationId: 32390,
    stationName: "Ennisháls",
    camera: "Ennisháls",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/ennishals_1.jpg",
  },
  {
    stationId: 32437,
    stationName: "Dýrafjarðargöng Suður",
    camera: "Dýrafjarðargöng suður",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/dyrafjardargong_1.jpg",
  },
  {
    stationId: 32474,
    stationName: "Steingrímsfjarðarheiði",
    camera: "Steingrímsfjarðarheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/steingrimsfjheidi_1.jpg",
  },
  {
    stationId: 32533,
    stationName: "Gemlufallsheiði",
    camera: "Gemlufallsheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/gemlufallsheidi_1.jpg",
  },
  {
    stationId: 32538,
    stationName: "Dýrafjarðargöng Norður",
    camera: "Dýrafjarðargöng norður",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/dyrafjardargong_3.jpg",
  },
  {
    stationId: 33204,
    stationName: "Gauksmýri",
    camera: "Gauksmýri",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/gauksmyri_1.jpg",
  },
  {
    stationId: 33394,
    stationName: "Mývatnsheiði",
    camera: "Mývatnsheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/myvatnsheidi_1.jpg",
  },
  {
    stationId: 33419,
    stationName: "Blönduós Vegagerðarstöð",
    camera: "Blönduós",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/blonduos_1.jpg",
  },
  {
    stationId: 33420,
    stationName: "Refasveit",
    camera: "Refasveit",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/refasveit_1.jpg",
  },
  {
    stationId: 33424,
    stationName: "Þverárfjall",
    camera: "Þverárfjall",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/thverarfjall_1.jpg",
  },
  {
    stationId: 33431,
    stationName: "Vatnsskarð",
    camera: "Vatnsskarð",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/vatnsskard_1.jpg",
  },
  {
    stationId: 33480,
    stationName: "Kaldakinn",
    camera: "Kaldakinn",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/kaldakinn_1.jpg",
  },
  {
    stationId: 33487,
    stationName: "Fljótsheiði",
    camera: "Fljótsheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/fljotsheidi_1.jpg",
  },
  {
    stationId: 33563,
    stationName: "Hámundarstaðaháls",
    camera: "Hámundarstaðaháls",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/hamundarstadahals_1.jpg",
  },
  {
    stationId: 33576,
    stationName: "Víkurskarð",
    camera: "Víkurskarð",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/vikurskard_1.jpg",
  },
  {
    stationId: 33643,
    stationName: "Stafá",
    camera: "Stafá",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/stafa_1.jpg",
  },
  {
    stationId: 33661,
    stationName: "Ólafsfjarðarvegur við Sauðanes",
    camera: "Ólafsfjarðarvegur við Sauðanes",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/olafsfjardarvegur_1.jpg",
  },
  {
    stationId: 33751,
    stationName: "Siglufjarðarvegur Herkonugil",
    camera: "Siglufjarðarvegur við Herkonugil",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/siglufjardarvegur_1.jpg",
  },
  {
    stationId: 34073,
    stationName: "Fagridalur",
    camera: "Fagridalur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/fagridalur_1.jpg",
  },
  {
    stationId: 34081,
    stationName: "Græfur í Fagradal",
    camera: "Græfur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/graefur_1.jpg",
  },
  {
    stationId: 34148,
    stationName: "Jökuldalur",
    camera: "Jökuldalur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/jokuldalur_1.jpg",
  },
  {
    stationId: 34175,
    stationName: "Fjarðarheiði",
    camera: "Fjarðarheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/fjardarheidi_1.jpg",
  },
  {
    stationId: 34238,
    stationName: "Möðrudalsöræfi II",
    camera: "Möðrudalsöræfi",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/modrudalsoraefi_1.jpg",
  },
  {
    stationId: 34326,
    stationName: "Biskupsháls",
    camera: "Biskupsháls",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/biskupshals_1.jpg",
  },
  {
    stationId: 34348,
    stationName: "Vopnafjarðarheiði",
    camera: "Vopnafjarðarheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/vopnafjardarheidi_1.jpg",
  },
  {
    stationId: 34382,
    stationName: "Vatnsskarð eystra",
    camera: "Vatnsskarð eystra",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/vatnsskard_eystra_1.jpg",
  },
  {
    stationId: 34413,
    stationName: "Mývatnsöræfi",
    camera: "Mývatnsöræfi",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/myvatnsoraefi_1.jpg",
  },
  {
    stationId: 34415,
    stationName: "Dettifoss",
    camera: "Dettifoss",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/dettifoss_1.jpg",
  },
  {
    stationId: 34559,
    stationName: "Sandvíkurheiði",
    camera: "Sandvíkurheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/sandvikurheidi_1.jpg",
  },
  {
    stationId: 34700,
    stationName: "Tjörnes - Gerðibrekka",
    camera: "Tjörnes",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/tjornes_1.jpg",
  },
  {
    stationId: 35107,
    stationName: "Hvaldalsá",
    camera: "Hvaldalsá",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/hvaldalsa_1.jpg",
  },
  {
    stationId: 35143,
    stationName: "Mjósund",
    camera: "Mjósund",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/mjosund_1.jpg",
  },
  {
    stationId: 35315,
    stationName: "Kvísker Vegagerðarstöð",
    camera: "Kvísker",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/kvisker_1.jpg",
  },
  {
    stationId: 35545,
    stationName: "Skógey",
    camera: "Skógey",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/skogey_1.jpg",
  },
  {
    stationId: 35884,
    stationName: "Kambaskriður",
    camera: "Kambaskriður",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/kambaskridur_1.jpg",
  },
  {
    stationId: 35965,
    stationName: "Breiðdalsheiði",
    camera: "Breiðdalsheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/breiddalsheidi_1.jpg",
  },
  {
    stationId: 35985,
    stationName: "Víkurgerði",
    camera: "Víkurgerði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/vikurgerdi_1.jpg",
  },
  {
    stationId: 36049,
    stationName: "Reynisfjall",
    camera: "Reynisfjall",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/reynisfjall_1.jpg",
  },
  {
    stationId: 36122,
    stationName: "Markarfljót",
    camera: "Markarfljót (Bakkafjöruvegamót)",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/markarfljot_1.jpg",
  },
  {
    stationId: 36132,
    stationName: "Steinar",
    camera: "Steinar",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/steinar_1.jpg",
  },
  {
    stationId: 36270,
    stationName: "Eldhraun",
    camera: "Eldhraun",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/eldhraun_1.jpg",
  },
  {
    stationId: 36386,
    stationName: "Lómagnúpur",
    camera: "Lómagnúpur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/lomagnupur_1.jpg",
  },
  {
    stationId: 36391,
    stationName: "Gígjukvísl",
    camera: "Gígjukvísl",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/gigjukvisl_1.jpg",
  },
  {
    stationId: 36415,
    stationName: "Bræðratunguvegur",
    camera: "Bræðratunguvegur",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/braedratunguvegur_1.jpg",
  },
  {
    stationId: 36504,
    stationName: "Lyngdalsheiði",
    camera: "Lyngdalsheiði",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/lyngdalsheidi_1.jpg",
  },
  {
    stationId: 36519,
    stationName: "Gullfoss",
    camera: "Gullfoss",
    url: "https://www.vegagerdin.is/vgdata/vefmyndavelar/gullfoss_1.jpg",
  },
];

const BY_STATION = new Map(WEBCAM_SITES.map((site) => [site.stationId, site]));

export function webcamForStation(stationId: string): WebcamSite | null {
  const match = /^vedur-(\d+)$/.exec(stationId);
  if (!match) return null;
  return BY_STATION.get(Number(match[1])) ?? null;
}

export function webcamImageUrl(url: string, now = Date.now()): string {
  const join = url.includes('?') ? '&' : '?';
  return `${url}${join}t=${now}`;
}
