import { describe, expect, it } from 'vitest';
import { FLIGHTLOG_IMPORT_NOTE, SYRIDE_IMPORT_NOTE, flightlogProfileUrl, syrideProfileUrl, tryFetchPublicLogbook } from './logbookImport';

describe('Syride and Flightlog import paths', () => {
  it('builds public profile links without asking for a password', () => {
    expect(flightlogProfileUrl('1234')).toBe('https://flightlog.org/fl.html?l=1&a=1234');
    expect(syrideProfileUrl('pilot name')).toContain('syride.com');
    expect(SYRIDE_IMPORT_NOTE).toContain('lykilorð');
    expect(FLIGHTLOG_IMPORT_NOTE).toContain('lykilorð');
  });

  it('does not pretend a direct fetch succeeded', async () => {
    const result = await tryFetchPublicLogbook('syride', 'demo');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe(SYRIDE_IMPORT_NOTE);
  });
});
