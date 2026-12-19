import { describe, expect, it } from 'vitest';
import { headerAccountLabel } from './accountLabel';

describe('header account label', () => {
  it('says Innskráning when signed out', () => {
    expect(headerAccountLabel({ signedIn: false, username: 'throstur' })).toBe('Innskráning');
  });

  it('prefers username when signed in', () => {
    expect(headerAccountLabel({
      signedIn: true,
      username: 'throsturfh',
      displayName: 'Þröstur Freyr',
    })).toBe('throsturfh');
  });

  it('falls back to display name when username is missing', () => {
    expect(headerAccountLabel({
      signedIn: true,
      username: '  ',
      displayName: 'Þröstur Freyr',
    })).toBe('Þröstur Freyr');
  });
});
