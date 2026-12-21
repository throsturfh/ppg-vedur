/** Verified public non-Vegagerðin Icelandic webcams. Checked 2026-12-21 with curl. Original sources only. */

export type PublicWebcamKind = 'jpeg' | 'stream';

export interface PublicWebcam {
  id: string;
  name: string;
  lat: number;
  lon: number;
  source: string;
  pageUrl: string;
  kind: PublicWebcamKind;
  imageUrl?: string;
  streamUrl?: string;
}

export const PUBLIC_WEBCAMS: PublicWebcam[] = [
  {
    id: 'ski-blafjoll',
    name: 'Bláfjöll',
    lat: 63.9806,
    lon: -21.6547,
    source: 'Skíðasvæðin',
    pageUrl: 'https://skidasvaedi.is/webcam/',
    kind: 'jpeg',
    imageUrl: 'https://g0.ipcamlive.com/player/snapshot.php?alias=5c66972f0ece4',
  },
  {
    id: 'ski-skalafell',
    name: 'Skálafell',
    lat: 64.2369,
    lon: -21.4653,
    source: 'Skíðasvæðin',
    pageUrl: 'https://skidasvaedi.is/skalafell-vefmyndavel/',
    kind: 'jpeg',
    imageUrl: 'https://g0.ipcamlive.com/player/snapshot.php?alias=6995ca8e3de75',
  },
  {
    id: 'ski-tindastoll',
    name: 'Tindastóll',
    lat: 65.7483,
    lon: -19.6397,
    source: 'Skíðasvæði Tindastóls',
    pageUrl: 'https://skitindastoll.is/vefmyndavel/',
    kind: 'jpeg',
    imageUrl: 'https://skidi.gunnartr.net/skitindastoll.jpg',
  },
  {
    id: 'ski-dalvik-brekkusel-vestur',
    name: 'Dalvík · Brekkusel vestur',
    lat: 65.9581,
    lon: -18.5286,
    source: 'Skíðafélag Dalvíkur',
    pageUrl: 'https://www.skidalvik.is/is/skidasvaedi/vefmyndavelar',
    kind: 'jpeg',
    imageUrl: 'https://vefmyndavel.skidalvik.is/brekkusel-vestur.jpeg',
  },
  {
    id: 'ski-dalvik-brekkusel-nv',
    name: 'Dalvík · Brekkusel norðvestur',
    lat: 65.9584,
    lon: -18.5294,
    source: 'Skíðafélag Dalvíkur',
    pageUrl: 'https://www.skidalvik.is/is/skidasvaedi/vefmyndavelar',
    kind: 'jpeg',
    imageUrl: 'https://vefmyndavel.skidalvik.is/brekkusel-nv.jpeg',
  },
  {
    id: 'ski-dalvik-nedri',
    name: 'Dalvík · Neðri brekka',
    lat: 65.9574,
    lon: -18.5272,
    source: 'Skíðafélag Dalvíkur',
    pageUrl: 'https://www.skidalvik.is/is/skidasvaedi/vefmyndavelar',
    kind: 'jpeg',
    imageUrl: 'https://vefmyndavel.skidalvik.is/nedri-brekka.jpeg',
  },
  {
    id: 'ski-hlidarfjall',
    name: 'Hlíðarfjall · Strýtuskáli',
    lat: 65.6414,
    lon: -18.3719,
    source: 'Hlíðarfjall',
    pageUrl: 'https://www.hlidarfjall.is/is/vefmyndavelar',
    kind: 'jpeg',
    imageUrl: 'https://www.hlidarfjall.is/cdn/hlidarfjall/current.jpg',
  },
  {
    id: 'ski-hlidarfjall-fjarki',
    name: 'Hlíðarfjall · Fjarki',
    lat: 65.6388,
    lon: -18.3681,
    source: 'Hlíðarfjall',
    pageUrl: 'https://www.hlidarfjall.is/is/vefmyndavelar',
    kind: 'jpeg',
    imageUrl: 'https://www.hlidarfjall.is/cdn/fjarki.jpg',
  },
  {
    id: 'ski-seljalandsdalur',
    name: 'Seljalandsdalur',
    lat: 66.0708,
    lon: -23.2014,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Seljalandsdalur/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/seljalandsdalur_mark.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-dynjandi',
    name: 'Dynjandi',
    lat: 65.7322,
    lon: -23.2011,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Dynjandi/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/Dynjandi.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-alvidra-sudur',
    name: 'Dýrafjörður · Alviðra suður',
    lat: 65.8725,
    lon: -23.4186,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Dyrafjordur_-_Alvidra_Sudur/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/alvidra2.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-alvidra-vestur',
    name: 'Dýrafjörður · Alviðra vestur',
    lat: 65.8731,
    lon: -23.4211,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Dyrafjordur_-_Alvidra_Vestur/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/alvidra1.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-hofdi',
    name: 'Dýrafjörður · Höfði',
    lat: 65.8886,
    lon: -23.5014,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Dyrafjordur_-_Hofdi/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/hofdi.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-varmidalur',
    name: 'Önundarfjörður · Varmidalur',
    lat: 66.0417,
    lon: -23.5125,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Onundarfjordur_-_Varmidalur/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/Varmidalur.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-osholaviti',
    name: 'Óshólaviti',
    lat: 66.1514,
    lon: -23.2247,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Osholaviti/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/osholaviti.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-sudavik',
    name: 'Súðavík',
    lat: 66.0411,
    lon: -22.9875,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Sudavik/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/sudavik1.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-klofningur-1',
    name: 'Suðureyri · Klofningur 1',
    lat: 66.1286,
    lon: -23.5281,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Sudureyri_-_Klofningur_1/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/klofningur1.stream/playlist.m3u8',
  },
  {
    id: 'snerpa-mjolka',
    name: 'Mjólkárvirkjun',
    lat: 65.7736,
    lon: -23.3381,
    source: 'Snerpa',
    pageUrl: 'https://snerpa.is/allt_hitt/vefmyndavelar/Mjolkarvirkjun/',
    kind: 'stream',
    streamUrl: 'https://bang.snerpa.is/live/live/mjolka.stream/playlist.m3u8',
  },
];

const HARBOR = /höfn|hofn|harbor|port\.is|sundahöfn|smábát|arnarlax|fishing|marine/i;

export function isHarborOrMarineWebcam(name: string, url = ''): boolean {
  return HARBOR.test(`${name} ${url}`);
}

export function isVegagerdinWebcam(url: string): boolean {
  return /vegagerdin\.is|gagnaveita\.vegagerdin/i.test(url);
}

export function isIceWebcamsUrl(url: string): boolean {
  return /icewebcams\.com/i.test(url);
}

export function usablePublicWebcams(rows: PublicWebcam[] = PUBLIC_WEBCAMS): PublicWebcam[] {
  return rows.filter((row) => {
    const urls = [row.imageUrl, row.streamUrl, row.pageUrl].filter(Boolean).join(' ');
    if (isHarborOrMarineWebcam(row.name, urls)) return false;
    if (isVegagerdinWebcam(urls) || isIceWebcamsUrl(urls)) return false;
    return Boolean(row.imageUrl || row.streamUrl);
  });
}

export function webcamMarkerHtml(name: string): string {
  return `<span class="public-webcam-marker" title="${name.replace(/"/g, '')}">▣</span>`;
}

export function webcamClusterKey(row: Pick<PublicWebcam, 'lat' | 'lon'>): string {
  return `${row.lat.toFixed(2)}:${row.lon.toFixed(2)}`;
}

/** Group items whose screen points sit closer than `minPx`. */
export function clusterByScreenDistance<T extends { id: string; x: number; y: number }>(items: T[], minPx = 36): T[][] {
  const unused = new Set(items.map((item) => item.id));
  const groups: T[][] = [];
  for (const start of items) {
    if (!unused.has(start.id)) continue;
    const group = [start];
    unused.delete(start.id);
    let grew = true;
    while (grew) {
      grew = false;
      for (const item of items) {
        if (!unused.has(item.id)) continue;
        if (group.some((member) => Math.hypot(member.x - item.x, member.y - item.y) < minPx)) {
          group.push(item);
          unused.delete(item.id);
          grew = true;
        }
      }
    }
    groups.push(group);
  }
  return groups;
}

/** Pixel offset so clustered cameras stay separately clickable at the current zoom. */
export function webcamClusterOffset(index: number, count: number, radiusPx = 34): { dx: number; dy: number } {
  if (count <= 1) return { dx: 0, dy: 0 };
  const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
  return { dx: Math.cos(angle) * radiusPx, dy: Math.sin(angle) * radiusPx };
}

/** Spread cameras that share almost the same coordinates so each marker stays clickable. */
export function spreadPublicWebcams(rows: PublicWebcam[]): Array<PublicWebcam & { plotLat: number; plotLon: number }> {
  const groups = new Map<string, PublicWebcam[]>();
  for (const row of rows) {
    const key = webcamClusterKey(row);
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }
  const spread: Array<PublicWebcam & { plotLat: number; plotLon: number }> = [];
  for (const list of groups.values()) {
    list.forEach((row, index) => {
      if (list.length === 1) {
        spread.push({ ...row, plotLat: row.lat, plotLon: row.lon });
        return;
      }
      const angle = (index / list.length) * Math.PI * 2 - Math.PI / 2;
      const radius = 0.18;
      spread.push({
        ...row,
        plotLat: row.lat + Math.cos(angle) * radius,
        plotLon: row.lon + Math.sin(angle) * radius * 1.6,
      });
    });
  }
  return spread;
}
