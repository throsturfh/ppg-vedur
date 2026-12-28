import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import detail from '../components/Detail.tsx?raw';
import flug from '../components/FluggluggarModal.tsx?raw';
import pixDetail from '../components/PixStationDetail.tsx?raw';
import stationDetail from '../components/StationDetail.tsx?raw';
import timeControls from '../components/TimeControls.tsx?raw';
import timeSlider from '../components/TimeSlider.tsx?raw';
import css from '../styles.css?raw';
import sw from '../../public/sw.js?raw';
import { daylightLabel, solarDay } from './solar';
import { translate } from './i18n';
import { summarizeDays, type HourPoint } from './windows';

describe('v21 Veðurgluggi UX', () => {
  it('bumps the service worker cache and keeps the Nordic paper tokens', () => {
    expect(sw).toContain('vedurgluggi-v28');
    expect(css).toContain('--bg: #F6F5F0');
    expect(css).toContain('--bg: #11161C');
    expect(css).toContain('font-variant-numeric: tabular-nums');
  });

  it('places takeoffs in a desktop sidebar and keeps the list under the map on small screens', () => {
    expect(app).toContain('map-split');
    expect(css).toContain('@media (min-width: 1024px)');
    expect(css).toContain('.map-split');
    expect(css).toContain('.map-split.with-list');
    expect(css).toContain('.time-slider .time-slider-track');
    expect(css).toContain('grid-template-columns: minmax(0, 1fr) minmax(292px, 340px)');
    expect(app).toContain('layoutToken={layoutToken}');
  });

  it('adds observation versus forecast badges, Núna and hour steppers', () => {
    expect(timeSlider).toContain('TimeControls');
    expect(timeControls).toContain('time-mode-badge');
    expect(timeControls).toContain('time-live-dot');
    expect(timeControls).toContain('−1');
    expect(timeControls).toContain('+1');
    expect(timeControls).toContain("t('now')");
    expect(detail).toContain('variant="modal"');
    expect(stationDetail).toContain('TimeControls');
    expect(pixDetail).toContain('TimeControls');
    expect(translate('is', 'observationNow')).toBe('Athugun · Núna');
    expect(translate('en', 'observationNow')).toBe('Observation · Now');
    expect(translate('is', 'liveCam')).toBe('Í beinni');
    expect(translate('en', 'liveCam')).toBe('Live');
  });

  it('puts the TO pie beside the four key metrics and drops twilight from daylight lines', () => {
    expect(detail).toContain('to-hero');
    expect(detail).toContain('to-key-metrics');
    expect(detail).toContain("t('windSpeed')");
    expect(detail).toContain("t('windDir')");
    expect(detail).toContain("t('precip')");
    expect(detail).toContain("t('cloudBase')");
    expect(detail).not.toContain('twilightLabel');
    expect(detail).not.toContain('rökkur');
    expect(flug).not.toContain('twilightLabel');
    expect(flug).not.toContain('rökkur');
    const solar = solarDay('2026-12-19', 64.1466, -21.9426);
    expect(daylightLabel(solar)).toMatch(/^Birta /);
    expect(daylightLabel(solar)).not.toContain('rökkur');
    expect(daylightLabel(solar, 'en')).toMatch(/^Daylight /);
    expect(daylightLabel(solar, 'en')).not.toContain('twilight');
  });

  it('shows wind, max wind and a compact TO pie on Fluggluggar day cards', () => {
    expect(flug).toContain('ToPie');
    expect(flug).toContain('day-pie');
    expect(flug).toContain('maxWindLabel');
    expect(flug).toContain('windDirLabel');
    const points: HourPoint[] = [
      { spotId: 'a', day: '2026-12-18', hour: 12, status: 'flyable', wind: 4.1, gust: 6.3, dir: 108, daylight: true },
    ];
    const [day] = summarizeDays(['2026-12-18'], points, new Map([['a', 'Úlfarsfell']]));
    expect(day.topWind).toBe(4.1);
    expect(day.topGust).toBe(6.3);
    expect(day.topDir).toBe(108);
  });

  it('marks webcams as live while a forecast hour is selected', () => {
    expect(detail).toContain("t('liveCam')");
    expect(detail).toContain('!viewingNow');
    expect(stationDetail).toContain("t('liveCam')");
    expect(pixDetail).toContain("t('liveCam')");
    expect(app).toContain('viewingNow={viewingNow}');
    expect(app).toContain('onSlot={setSlot}');
  });
});
