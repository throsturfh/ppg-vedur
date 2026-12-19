import { describe, expect, it } from 'vitest';
import { TAKEOFFS } from '../data/catalog';
import {
  attachTakeoff,
  matchFlightToTakeoff,
  kmlToFlight,
  parseFlightCsv,
  parseIgc,
  parseImportedFlights,
  statsForTakeoff,
  type FlightRecord,
} from './flights';

const sampleIgc = `AXLF 1
HFDTE190226
HFPGTSITE:Hafrafell
HFGTYGLIDERTYPE:Ozone
B1200006412345N02139123WA0010000120
B1205006412400N02139200WA0015000180
B1212006413000N02140000WA0020000220
`;

describe('IGC parsing', () => {
  it('reads date, launch, duration, altitude and distance from B records', () => {
    const parsed = parseIgc(sampleIgc);
    expect(parsed.date).toBe('2026-02-19');
    expect(parsed.site).toBe('Hafrafell');
    expect(parsed.glider).toBe('Ozone');
    expect(parsed.points).toBe(3);
    expect(parsed.launchLat).toBeCloseTo(64.20575, 4);
    expect(parsed.launchLon).toBeCloseTo(-21.65205, 4);
    expect(parsed.durationMin).toBe(12);
    expect(parsed.maxAltM).toBe(220);
    expect(parsed.maxDistanceKm).toBeGreaterThan(0.5);
  });

  it('returns empty metrics when B records are missing', () => {
    expect(parseIgc('HFDTE010126\nHFGTYGLIDERTYPE:Test\n').points).toBe(0);
  });
});

describe('flight to TO matching and stats', () => {
  it('matches a launch within 5 km of Hafrafell 1', () => {
    const hafrafell = TAKEOFFS.find((spot) => spot.id === 'hopp-7');
    expect(hafrafell).toBeTruthy();
    const match = matchFlightToTakeoff({
      launchLat: hafrafell!.lat,
      launchLon: hafrafell!.lon,
      toName: null,
    }, TAKEOFFS);
    expect(match?.id === 'hopp-7' || match?.id === 'hopp-6').toBe(true);
  });

  it('matches by TO name when coordinates are missing', () => {
    const match = matchFlightToTakeoff({ launchLat: null, launchLon: null, toName: 'Kambar' }, TAKEOFFS);
    expect(match?.name).toBe('Kambar');
  });

  it('aggregates per-TO stats from matched flights', () => {
    const flights: FlightRecord[] = [
      attachTakeoff({
        id: '1', source: 'manual', flownOn: '2026-12-01', startedAt: null, durationMin: 20, maxAltM: 400,
        maxDistanceKm: 8, launchLat: 64.1369, launchLon: -21.65302, toId: null, toName: 'Hafrafell 1', notes: '',
      }, TAKEOFFS),
      attachTakeoff({
        id: '2', source: 'manual', flownOn: '2026-12-10', startedAt: null, durationMin: 45, maxAltM: 700,
        maxDistanceKm: 18, launchLat: 64.1369, launchLon: -21.65302, toId: null, toName: 'Hafrafell 1', notes: '',
      }, TAKEOFFS),
    ];
    const stats = statsForTakeoff(flights, flights[0].toId ?? 'hopp-7');
    expect(stats.flightCount).toBe(2);
    expect(stats.longestKm).toBe(18);
    expect(stats.longestMin).toBe(45);
    expect(stats.highestM).toBe(700);
    expect(stats.lastFlight).toBe('2026-12-10');
  });

  it('parses a simple CSV flight log', () => {
    const rows = parseFlightCsv('date,site,duration,distance,altitude\n2026-12-02,Kambar,33,12.5,540\n');
    expect(rows).toHaveLength(1);
    expect(rows[0].toName).toBe('Kambar');
    expect(rows[0].durationMin).toBe(33);
    expect(rows[0].maxDistanceKm).toBe(12.5);
    expect(rows[0].visibility).toBe('private');
  });

  it('parses a Flightlog KML tracklog as a private flight', () => {
    const kml = `<?xml version="1.0"?><kml><Document><name>Úlfarsfell</name>
      <Placemark><TimeSpan></TimeSpan>
      <LineString><coordinates>
        -21.70864,64.147,120
        -21.70000,64.150,240
      </coordinates></LineString></Placemark>
      <when>2026-12-18T14:00:00Z</when>
      <when>2026-12-18T14:40:00Z</when>
    </Document></kml>`;
    const flight = kmlToFlight(kml);
    expect(flight?.toName).toBe('Úlfarsfell');
    expect(flight?.durationMin).toBe(40);
    expect(flight?.visibility).toBe('private');
    expect(parseImportedFlights(kml, 'flightlog')).toHaveLength(1);
  });
});
