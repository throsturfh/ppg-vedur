import { describe, expect, it } from 'vitest';
import { compassNeedlePaths, needleColor, needleTone } from './toPie';

describe('TO-kaka option 2 needle', () => {
  it('uses the approved compass-needle geometry pointing where the wind comes from', () => {
    const east = compassNeedlePaths(100, 100, 90, 90);
    expect(east.shaft).toContain('M 100.00 94.00');
    expect(east.shaft).toContain('164.00 96.80');
    expect(east.head).toContain('M 183.00 100.00');
    expect(east.head).toContain('159.00 88.00');
    const north = compassNeedlePaths(100, 100, 90, 0);
    expect(north.head).toContain('100.00 17.00');
  });

  it('turns green inside the flyable slice and red outside', () => {
    expect(needleTone(270, [{ start: 225, end: 315 }])).toBe('in');
    expect(needleTone(132, [{ start: 225, end: 315 }])).toBe('out');
    expect(needleColor('in')).toBe('#34D17A');
    expect(needleColor('out')).toBe('#F0645F');
  });
});
