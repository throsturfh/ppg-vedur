import { appBasePath } from './appBase';

export const PRODUCTION_SITE_URL = 'https://throsturfh.github.io/ppg-vedur/';
export const HAPPYWORLD_SITE_URL = 'https://happyworld.is/gluggi/';

/** Password-reset emails must return to the same mounted app the user is on. */
export function authRedirectUrl(location: Pick<Location, 'origin' | 'pathname'> | null = typeof window === 'undefined' ? null : window.location): string {
  if (!location) return PRODUCTION_SITE_URL;
  if (location.origin.includes('throsturfh.github.io')) return PRODUCTION_SITE_URL;
  if (location.origin.includes('happyworld.is')) return HAPPYWORLD_SITE_URL;
  const path = appBasePath(location.pathname);
  return `${location.origin}${path === '//' ? '/' : path}`;
}

export function isRecoveryUrl(href: string): boolean {
  const lower = href.toLowerCase();
  return lower.includes('type=recovery') || lower.includes('type%3drecovery');
}
