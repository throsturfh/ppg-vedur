export type Theme = 'dagur' | 'nott';

export const THEME_KEY = 'ppg-vedur-v3';

export function normalizeTheme(value: unknown): Theme {
  return value === 'nott' ? 'nott' : 'dagur';
}

export function toggleTheme(theme: Theme): Theme {
  return theme === 'nott' ? 'dagur' : 'nott';
}

export function themeLabel(theme: Theme): string {
  return theme === 'nott' ? 'Nótt' : 'Dagur';
}

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme === 'nott' ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'nott' ? '#0B1220' : '#F1F5F9');
}

export function readThemeFromStore(raw: string | null): Theme {
  if (!raw) return 'dagur';
  try {
    const parsed = JSON.parse(raw) as { theme?: unknown };
    return normalizeTheme(parsed.theme);
  } catch {
    return 'dagur';
  }
}

export function loadTheme(): Theme {
  if (typeof localStorage === 'undefined') return 'dagur';
  try {
    return readThemeFromStore(localStorage.getItem(THEME_KEY));
  } catch {
    return 'dagur';
  }
}
