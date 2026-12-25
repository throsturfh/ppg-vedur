/** App mounts that are served without a trailing slash, e.g. https://happyworld.is/gluggi. */
const KNOWN_MOUNTS = ['/gluggi', '/ppg-vedur', '/pg'];

function looksLikeFile(segment: string): boolean {
  return /\.[a-z0-9]+$/i.test(segment);
}

/**
 * Directory URL of the running app, always with a trailing slash.
 * Needed because `/gluggi` (no slash) would otherwise resolve `./sw.js` to `/sw.js`.
 */
export function appBasePath(pathname = typeof location === 'undefined' ? '/' : location.pathname): string {
  const clean = pathname.split('?')[0]?.split('#')[0] || '/';
  for (const mount of KNOWN_MOUNTS) {
    if (clean === mount || clean.startsWith(`${mount}/`)) return `${mount}/`;
  }
  if (clean.endsWith('/')) return clean;
  const last = clean.split('/').pop() ?? '';
  if (looksLikeFile(last)) return clean.replace(/\/[^/]*$/, '/') || '/';
  return `${clean}/`;
}

export function appBaseUrl(
  loc: Pick<Location, 'origin' | 'pathname'> | null = typeof window === 'undefined' ? null : window.location,
): string {
  if (!loc) return '/';
  return `${loc.origin}${appBasePath(loc.pathname)}`;
}

export function appAssetUrl(path: string, loc: Pick<Location, 'origin' | 'pathname'> | null = typeof window === 'undefined' ? null : window.location): string {
  const trimmed = path.replace(/^\.\//, '').replace(/^\//, '');
  return `${appBaseUrl(loc)}${trimmed}`;
}

/** Ensure relative URLs resolve under the app mount even when the proxy omitted `<base>`. */
export function ensureAppBaseTag(doc: Document = document): string {
  const href = appBasePath(doc.defaultView?.location.pathname ?? '/');
  const existing = doc.querySelector('base');
  if (existing) {
    if (!existing.getAttribute('href')) existing.setAttribute('href', href);
    return existing.href;
  }
  const base = doc.createElement('base');
  base.setAttribute('href', href);
  doc.head.insertBefore(base, doc.head.firstChild);
  return base.href;
}
