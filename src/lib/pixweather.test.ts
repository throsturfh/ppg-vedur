import { describe, expect, it } from 'vitest';
import { knotsToMs, lclCloudBaseM, mapPixWeatherFeed, parsePixWeatherFeed } from './pixweather';

const sample = {
  fetchedAt: '2026-12-19T14:59:38Z',
  source: 'PIXWeather',
  sourceUrl: 'https://pixweather.io',
  stations: [
    {
      name: 'Hafrafell',
      shortName: 'Hafrafell',
      description: 'Fisfélag Reykjavíkur',
      lat: 64.13689,
      lon: -21.65369,
      altitudeM: 230,
      numCameras: 2,
      reading: {
        timestampUtc: '2026-12-19T14:57:41Z',
        windSpeedKts: 3.6,
        windGustKts: 4.3,
        windMinKts: 2.4,
        windDirDeg: 67,
        temperatureC: -4.3,
        humidityPct: 100,
        pressureHpa: 973.6,
        dewpointC: -4.3,
      },
      cameras: [
        {
          id: 1,
          photoUrl: 'https://photos.pixweather.io/a_1.jpg',
          thumbnailUrl: 'https://photos.pixweather.io/t_a_1.jpg',
          timestampUtc: '2026-12-19T14:24:00Z',
        },
      ],
    },
    {
      name: 'Tóm',
      shortName: 'EMPTY',
      description: '',
      lat: 64.1,
      lon: -21.7,
      altitudeM: 10,
      numCameras: 1,
      reading: null,
      cameras: [],
    },
    {
      name: 'Erlendis',
      shortName: 'EFKH',
      description: '',
      lat: 62.0,
      lon: 21.0,
      altitudeM: 10,
      numCameras: 1,
      reading: null,
      cameras: [],
    },
  ],
};

describe('PIXWeather parsing', () => {
  it('converts knots to m/s and keeps null readings', () => {
    expect(knotsToMs(10)).toBeCloseTo(5.14444, 5);
    expect(knotsToMs(null)).toBeNull();
    const stations = mapPixWeatherFeed(sample);
    expect(stations).toHaveLength(2);
    expect(stations[0]).toMatchObject({
      id: 'pix-Hafrafell',
      windMs: 3.6 * 0.514444,
      gustMs: 4.3 * 0.514444,
      lullMs: 2.4 * 0.514444,
      dirDeg: 67,
      source: 'PIXWeather',
    });
    expect(stations[1].windMs).toBeNull();
    expect(stations[1].id).toBe('pix-EMPTY');
  });

  it('estimates LCL as 125 × (T − Td) when T ≥ Td', () => {
    expect(lclCloudBaseM(10, 6)).toBe(500);
    expect(lclCloudBaseM(-4.3, -4.3)).toBe(0);
    expect(lclCloudBaseM(-4.3, -3.0)).toBeNull();
    expect(lclCloudBaseM(null, -4)).toBeNull();
  });

  it('drops stations outside Iceland and ignores a broken payload', () => {
    expect(parsePixWeatherFeed(null)).toBeNull();
    expect(mapPixWeatherFeed({ stations: 'nope' })).toEqual([]);
    expect(mapPixWeatherFeed(sample).some((station) => station.name === 'Erlendis')).toBe(false);
  });
});
