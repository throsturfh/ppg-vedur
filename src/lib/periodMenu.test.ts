import { describe, expect, it } from 'vitest';
import { periodMenuOpensUp } from './periodMenu';

describe('period menu placement', () => {
  it('opens downward when there is room below the button', () => {
    expect(periodMenuOpensUp({ top: 120, bottom: 152 }, 900)).toBe(false);
  });

  it('opens upward when the button sits near the bottom of the viewport', () => {
    expect(periodMenuOpensUp({ top: 820, bottom: 852 }, 900)).toBe(true);
  });
});
