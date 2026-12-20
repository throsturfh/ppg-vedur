import { describe, expect, it } from 'vitest';
import { challengeProgress, publicChallengeText, STARTER_CHALLENGES } from './challenges';
import type { FlightRecord } from './flights';

const flights: FlightRecord[] = [
  {
    id: 'a', source: 'igc', flownOn: '2026-12-16', startedAt: null, durationMin: 40, maxAltM: 500,
    maxDistanceKm: 22, launchLat: 64.1369, launchLon: -21.653, toId: 'hopp-7', toName: 'Hafrafell 1', notes: '',
  },
  {
    id: 'b', source: 'igc', flownOn: '2026-12-17', startedAt: null, durationMin: 55, maxAltM: 620,
    maxDistanceKm: 18, launchLat: 64.1399, launchLon: -21.654, toId: 'hopp-6', toName: 'Hafrafell 3', notes: '',
  },
  {
    id: 'c', source: 'manual', flownOn: '2026-11-02', startedAt: null, durationMin: 90, maxAltM: 900,
    maxDistanceKm: 40, launchLat: 64.0, launchLon: -21.2, toId: 'hopp-50', toName: 'Kambar', notes: '',
  },
];

describe('challenge progress', () => {
  it('counts Hafrafell distance on both hopp-7 and hopp-6', () => {
    const challenge = STARTER_CHALLENGES.find((item) => item.slug === 'hafrafell-lengsta-vika');
    expect(challenge?.toIds).toEqual(['hopp-7', 'hopp-6']);
    expect(challengeProgress(challenge!, flights, '2026-12-19')).toBe(22);
  });

  it('counts weekly flights and ignores older months', () => {
    const weekly = STARTER_CHALLENGES.find((item) => item.slug === 'flest-flug-vika');
    expect(challengeProgress(weekly!, flights, '2026-12-19')).toBe(2);
    const monthly = STARTER_CHALLENGES.find((item) => item.slug === 'lengsti-timi-manudur');
    expect(challengeProgress(monthly!, flights, '2026-12-19')).toBe(55);
  });

  it('shows place names instead of hopp ids', () => {
    expect(STARTER_CHALLENGES.every((item) => !item.description.includes('hopp-'))).toBe(true);
    expect(publicChallengeText('Gildir bæði hopp-7 og hopp-6.')).toContain('Hafrafell 1');
  });
});

