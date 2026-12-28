import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import detail from '../components/Detail.tsx?raw';
import periodSelect from '../components/PeriodSelect.tsx?raw';
import css from '../styles.css?raw';
import sw from '../../public/sw.js?raw';
import { periodLabel } from './chartPeriod';
import { forecastActualDelta } from './forecastCompare';
import { translate } from './i18n';

describe('v20 Norrænt kort', () => {
  it('bumps the service worker cache and applies Concept 1 paper and fjord tokens', () => {
    expect(sw).toContain('vedurgluggi-v28');
    expect(css).toContain('--bg: #F6F5F0');
    expect(css).toContain('--card: #FBFAF7');
    expect(css).toContain('--bg: #11161C');
    expect(css).toContain('--card: #161C23');
    expect(css).toContain('font-variant-numeric: tabular-nums');
    expect(css).toContain('--green-dot: #2F6B4F');
    expect(css).toContain('--amber-dot: #B8862F');
    expect(css).toContain('--red-dot: #A24B43');
  });

  it('keeps English labels for the remaining v19 leftovers', () => {
    expect(forecastActualDelta(4, 6.2, 'en')?.label).toBe('Forecast 4,0 m/s · Obs 6,2 m/s (+2,2 m/s)');
    expect(periodLabel('today', 'en')).toBe('Today');
    expect(translate('en', 'hour')).toBe('Hour');
    expect(translate('en', 'takeoffs')).toBe('Takeoffs');
    expect(translate('en', 'about')).toBe('About Veðurgluggi');
    expect(detail).toContain("xLabel={t('hour')}");
    expect(detail).toContain("ariaLabel={t('hours')}");
    expect(periodSelect).toContain('periodLabel(value, lang)');
    expect(app).toContain("{t('takeoffs')}");
    expect(app).toContain("{t('about')}");
  });
});
