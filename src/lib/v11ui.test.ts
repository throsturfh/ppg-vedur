import { describe, expect, it } from 'vitest';
import userModal from '../components/UserModal.tsx?raw';
import passwordField from '../components/PasswordField.tsx?raw';
import app from '../App.tsx?raw';
import pixView from '../components/PixWeatherView.tsx?raw';
import detail from '../components/Detail.tsx?raw';
import sw from '../../public/sw.js?raw';

describe('v11 UI strings and wiring', () => {
  it('shows the signed-in username in the header', () => {
    expect(app).toContain('headerAccountLabel');
    expect(app).toContain('profile.username');
  });

  it('adds an accessible password eye on login and signup', () => {
    expect(passwordField).toContain('Sýna lykilorð');
    expect(passwordField).toContain('Fela lykilorð');
    expect(userModal).toContain('PasswordField');
    expect(userModal).toContain("t('forgotPassword')");
  });

  it('closes the account dialog after login and restores PIXWeather on takeoffs', () => {
    expect(app).toContain('onSignedIn={() => { setUserOpen(false); }}');
    expect(detail).toContain('pix-header-btn');
    expect(pixView).toContain('PixStationDetail');
    expect(pixView).toContain('HolfuyStationRow');
  });

  it('bumps the service worker cache name', () => {
    expect(sw).toContain("vedurgluggi-v26");
  });
});
