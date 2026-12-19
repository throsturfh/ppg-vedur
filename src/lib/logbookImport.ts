export const SYRIDE_IMPORT_NOTE = 'Syride býður ekki upp á opinbert API eða CORS-vænan útflutning. Vafrinn getur því ekki sótt flugbókin beint. Sæktu IGC úr Syride Link eða af flugsíðunni á syride.com og hladdu upp hér. Við biðjum aldrei um Syride-lykilorð og geymum það ekki.';

export const FLIGHTLOG_IMPORT_NOTE = 'Flightlog.org hefur ekkert opinbert API. Skráðu þig inn á flightlog.org, sæktu tracklog (KML/IGC) eða afritaðu fluglistann, og hladdu upp eða límdu hér. Við biðjum aldrei um Flightlog-lykilorð og geymum það ekki.';

export function flightlogProfileUrl(userId: string): string {
  return `https://flightlog.org/fl.html?l=1&a=${encodeURIComponent(userId)}`;
}

export function syrideProfileUrl(username: string): string {
  return `https://www.syride.com/en/profil/${encodeURIComponent(username)}`;
}

/**
 * Direct browser fetch is attempted only against the public profile URL.
 * Neither service sends Access-Control-Allow-Origin, and Syride robots.txt
 * disallows generic crawlers, so this returns a clear failure instead of scraping.
 */
export async function tryFetchPublicLogbook(kind: 'syride' | 'flightlog', handle: string): Promise<{ ok: false; reason: string }> {
  const url = kind === 'syride' ? syrideProfileUrl(handle) : flightlogProfileUrl(handle);
  try {
    const response = await fetch(url, { method: 'GET', mode: 'cors' });
    if (!response.ok) {
      return { ok: false, reason: kind === 'syride' ? SYRIDE_IMPORT_NOTE : FLIGHTLOG_IMPORT_NOTE };
    }
    return { ok: false, reason: kind === 'syride' ? SYRIDE_IMPORT_NOTE : FLIGHTLOG_IMPORT_NOTE };
  } catch {
    return { ok: false, reason: kind === 'syride' ? SYRIDE_IMPORT_NOTE : FLIGHTLOG_IMPORT_NOTE };
  }
}
