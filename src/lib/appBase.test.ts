import { describe, expect, it } from 'vitest';
import { appAssetUrl, appBasePath, appBaseUrl } from './appBase';

describe('app base path', () => {
  it('keeps GitHub Pages under /ppg-vedur/', () => {
    expect(appBasePath('/ppg-vedur/')).toBe('/ppg-vedur/');
    expect(appBasePath('/ppg-vedur')).toBe('/ppg-vedur/');
  });

  it('treats /gluggi without a trailing slash as the happyworld mount', () => {
    expect(appBasePath('/gluggi')).toBe('/gluggi/');
    expect(appBasePath('/gluggi/')).toBe('/gluggi/');
    expect(appBaseUrl({ origin: 'https://happyworld.is', pathname: '/gluggi' })).toBe('https://happyworld.is/gluggi/');
    expect(appAssetUrl('./sw.js', { origin: 'https://happyworld.is', pathname: '/gluggi' })).toBe('https://happyworld.is/gluggi/sw.js');
  });

  it('keeps local root at /', () => {
    expect(appBasePath('/')).toBe('/');
  });
});
