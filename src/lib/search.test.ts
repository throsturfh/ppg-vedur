import { describe, expect, it } from 'vitest';
import { matchesQuery, searchPlaces } from './search';

const takeoffs = [
  { id: 'hopp-21', name: 'Kambar', lat: 64.0046, lon: -21.24189 },
  { id: 'hopp-107', name: 'Herdísarvík - Einarsreitur', lat: 63.8795, lon: -21.72469 },
  { id: 'listed-hella', name: 'Hella', lat: 63.835, lon: -20.4 },
];

const stations = [
  { id: 'pix-HDV', name: 'Herdísarvík', shortName: 'HDV', lat: 63.87682, lon: -21.74476, kind: 'pixweather', source: 'PIXWeather' },
  { id: 'vedur-6315', name: 'Hella', lat: 63.83, lon: -20.39, kind: 'vedur', source: 'Veðurstofa Íslands' },
  { id: 'pix-BIHL', name: 'Helluflugvöllur', shortName: 'BIHL', lat: 63.836559, lon: -20.372315, kind: 'pixweather', source: 'PIXWeather' },
];

describe('accent-insensitive search', () => {
  it('matches Icelandic names without accents', () => {
    expect(matchesQuery('Herdísarvík', 'herdisarvik')).toBe(true);
    expect(matchesQuery('Kambar', 'kambar')).toBe(true);
    expect(matchesQuery('Hella', 'hella')).toBe(true);
  });

  it('searches takeoffs, Veðurstofan stations and PIXWeather stations', () => {
    const herdis = searchPlaces('herdisarvik', takeoffs, stations);
    expect(herdis.map((hit) => hit.id)).toEqual(expect.arrayContaining(['hopp-107', 'pix-HDV']));
    const hella = searchPlaces('hella', takeoffs, stations);
    expect(hella.map((hit) => hit.id)).toEqual(expect.arrayContaining(['listed-hella', 'vedur-6315', 'pix-BIHL']));
    expect(searchPlaces('kambar', takeoffs, stations)[0]?.id).toBe('hopp-21');
    expect(searchPlaces('kambar', takeoffs, stations, 12, 'en')[0]?.detail).toBe('Takeoff');
    expect(searchPlaces('hella', takeoffs, stations, 12, 'en').find((hit) => hit.id === 'vedur-6315')?.detail).toBe('Weather station');
  });
});
