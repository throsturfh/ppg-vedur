import { describe, expect, it } from 'vitest';
import { PRODUCTION_SITE_URL, authRedirectUrl, isRecoveryUrl } from './authRedirect';

describe('password recovery redirect', () => {
  it('returns the GitHub Pages site URL in production', () => {
    expect(authRedirectUrl({ origin: 'https://throsturfh.github.io', pathname: '/ppg-vedur/' })).toBe(PRODUCTION_SITE_URL);
  });

  it('keeps local development on the current origin', () => {
    expect(authRedirectUrl({ origin: 'http://127.0.0.1:5173', pathname: '/' })).toBe('http://127.0.0.1:5173/');
  });

  it('returns the happyworld /gluggi mount, including when the slash is missing', () => {
    expect(authRedirectUrl({ origin: 'https://happyworld.is', pathname: '/gluggi' })).toBe('https://happyworld.is/gluggi/');
    expect(authRedirectUrl({ origin: 'https://happyworld.is', pathname: '/gluggi/' })).toBe('https://happyworld.is/gluggi/');
  });

  it('detects a recovery return in the URL', () => {
    expect(isRecoveryUrl('https://throsturfh.github.io/ppg-vedur/#access_token=x&type=recovery')).toBe(true);
    expect(isRecoveryUrl('https://throsturfh.github.io/ppg-vedur/')).toBe(false);
  });
});
