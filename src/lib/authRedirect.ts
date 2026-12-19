export const PRODUCTION_SITE_URL = 'https://throsturfh.github.io/ppg-vedur/';

/** Password-reset emails must return to the GitHub Pages app, or the current origin in local dev. */
export function authRedirectUrl(location: Pick<Location, 'origin' | 'pathname'> | null = typeof window === 'undefined' ? null : window.location): string {
  if (!location) return PRODUCTION_SITE_URL;
  if (location.origin.includes('throsturfh.github.io')) return PRODUCTION_SITE_URL;
  const path = location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`;
  return `${location.origin}${path === '//' ? '/' : path}`;
}

export function isRecoveryUrl(href: string): boolean {
  const lower = href.toLowerCase();
  return lower.includes('type=recovery') || lower.includes('type%3drecovery');
}
