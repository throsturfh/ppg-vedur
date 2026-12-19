import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadTheme, normalizeTheme, readThemeFromStore, themeLabel, toggleTheme } from './theme';

describe('theme', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to Dagur and only treats a saved Nótt value as dark', () => {
    expect(normalizeTheme(undefined)).toBe('dagur');
    expect(normalizeTheme('dagur')).toBe('dagur');
    expect(normalizeTheme('light')).toBe('dagur');
    expect(normalizeTheme('nott')).toBe('nott');
    expect(themeLabel('dagur')).toBe('Dagur');
    expect(themeLabel('nott')).toBe('Nótt');
  });

  it('toggles cleanly between Dagur and Nótt', () => {
    expect(toggleTheme('dagur')).toBe('nott');
    expect(toggleTheme('nott')).toBe('dagur');
  });

  it('reads the saved theme from localStorage and falls back to Dagur', () => {
    expect(readThemeFromStore(null)).toBe('dagur');
    expect(readThemeFromStore('{')).toBe('dagur');
    expect(readThemeFromStore(JSON.stringify({ theme: 'nott' }))).toBe('nott');
    expect(readThemeFromStore(JSON.stringify({ theme: 'dagur' }))).toBe('dagur');

    const memory = new Map<string, string>([['ppg-vedur-v3', JSON.stringify({ theme: 'nott' })]]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
    });
    expect(loadTheme()).toBe('nott');
  });
});
