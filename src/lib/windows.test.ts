import { describe, expect, it } from 'vitest';
import { summarizeDays, type HourPoint } from './windows';

function point(
  spotId: string,
  hour: number,
  status: HourPoint['status'],
  wind: number | null = 4,
  daylight = true,
): HourPoint {
  return { spotId, day: '2026-12-18', hour, status, wind, daylight };
}

describe('summarizeDays', () => {
  it('prefers a flyable block over a longer marginal day and counts both sites', () => {
    const points = [
      point('a', 11, 'flyable', 4),
      point('a', 12, 'flyable', 3),
      point('a', 13, 'nogo', 9),
      point('a', 14, 'flyable', 4),
      ...[8, 9, 10, 11, 12, 13, 14, 15].map((hour) => point('b', hour, 'marginal', 6)),
    ];
    const [day] = summarizeDays(['2026-12-18'], points, new Map([['a', 'Esja'], ['b', 'Vík']]));
    expect(day.status).toBe('flyable');
    expect(day.topId).toBe('a');
    expect(day.from).toBe(11);
    expect(day.to).toBe(12);
    expect(day.bestHour).toBe(12);
    expect(day.workingCount).toBe(2);
    expect(day.topWind).toBe(3);
  });

  it('reports a marginal day when nothing is flyable', () => {
    const [day] = summarizeDays(
      ['2026-12-18'],
      [point('a', 10, 'marginal'), point('a', 11, 'marginal')],
      new Map([['a', 'Esja']]),
    );
    expect(day.status).toBe('marginal');
    expect(day.from).toBe(10);
    expect(day.to).toBe(11);
  });

  it('ignores dark hours outside daylight', () => {
    const [day] = summarizeDays(
      ['2026-12-18'],
      [point('a', 2, 'flyable', 4, false), point('a', 3, 'flyable', 4, false)],
      new Map([['a', 'Esja']]),
    );
    expect(day.status).toBe('unknown');
    expect(day.workingCount).toBe(0);
    expect(day.topId).toBeNull();
  });

  it('can count night hours and ignore windows shorter than the chosen length', () => {
    const night = summarizeDays(
      ['2026-12-18'],
      [point('a', 2, 'flyable', 4, false), point('a', 3, 'flyable', 4, false)],
      new Map([['a', 'Esja']]),
      { allowNight: true, minHours: 2 },
    );
    expect(night[0].from).toBe(2);
    expect(night[0].to).toBe(3);
    const short = summarizeDays(
      ['2026-12-18'],
      [point('a', 11, 'flyable'), point('a', 12, 'flyable')],
      new Map([['a', 'Esja']]),
      { minHours: 3 },
    );
    expect(short[0].from).toBeNull();
  });
});
