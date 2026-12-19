import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import manifest from '../../public/manifest.webmanifest?raw';
import install from '../components/InstallButton.tsx?raw';
import share from './share.ts?raw';
import { APP_NAME } from './app';

describe('Veðurgluggi naming', () => {
  it('uses Veðurgluggi as the user-visible app name', () => {
    expect(APP_NAME).toBe('Veðurgluggi');
    expect(html).toContain('<title>Veðurgluggi</title>');
    expect(html).not.toContain('PPG Veður');
    expect(manifest).toContain('"name": "Veðurgluggi"');
    expect(manifest).toContain('"short_name": "Veðurgluggi"');
    expect(install).toContain('Veðurgluggi');
    expect(install).not.toContain('PPG Veður');
    expect(share).toContain('Veðurgluggi');
  });
});
