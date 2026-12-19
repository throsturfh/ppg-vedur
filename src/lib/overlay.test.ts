import { describe, expect, it } from 'vitest';
import { precipColor } from './overlay';

describe('precipColor', () => {
  it('stays transparent below 0.1 mm and tints only falling rain', () => {
    expect(precipColor(0)).toEqual([0, 0, 0, 0]);
    expect(precipColor(0.09)).toEqual([0, 0, 0, 0]);
    const light = precipColor(0.1);
    expect(light[3]).toBeGreaterThan(0);
    expect(light[2]).toBeGreaterThan(light[0]);
    expect(precipColor(3)[3]).toBeGreaterThan(light[3]);
  });
});
