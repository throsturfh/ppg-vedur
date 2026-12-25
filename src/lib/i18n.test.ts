import { describe, expect, it } from 'vitest';
import { LANG_KEY, loadLang, saveLang, statusLabel, translate } from './i18n';

describe('language', () => {
  it('defaults to Icelandic and persists English', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); },
    };
    expect(loadLang(storage)).toBe('is');
    saveLang('en', storage);
    expect(store.get(LANG_KEY)).toBe('en');
    expect(loadLang(storage)).toBe('en');
    expect(translate('en', 'close')).toBe('Close');
    expect(translate('is', 'close')).toBe('Loka');
    expect(statusLabel('nogo', 'en')).toBe('Not flyable');
  });
});
