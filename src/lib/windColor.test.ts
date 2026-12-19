import { describe, expect, it } from 'vitest';
import { windLegendGradient, windParticleColor, windSpeedColor } from './windColor';

describe('vedur.is wind colour ramp', () => {
  it('maps the requested speed bands to the vedur.is palette', () => {
    expect(windSpeedColor(0)).toBe('#F5F7EC');
    expect(windSpeedColor(2)).toBe('#F5F7EC');
    expect(windSpeedColor(4)).toBe('#8FD14F');
    expect(windSpeedColor(7)).toBe('#53BCAF');
    expect(windSpeedColor(11)).toBe('#2C8FA3');
    expect(windSpeedColor(16)).toBe('#7254CC');
    expect(windSpeedColor(22)).toBe('#B52B3B');
    expect(windSpeedColor(29)).toBe('#D98A1A');
    expect(windSpeedColor(33)).toBe('#A8249A');
    expect(windSpeedColor(46)).toBe('#6B2D3A');
  });

  it('keeps calm particles readable in Dagur and crisp white in Nótt', () => {
    expect(windParticleColor(1, false)).toBe('#F5F7EC');
    expect(windParticleColor(1, true)).toBe('#FFFFFF');
    expect(windParticleColor(12, false)).toBe(windSpeedColor(12));
  });

  it('builds a compact legend gradient from the same ramp', () => {
    const gradient = windLegendGradient();
    expect(gradient).toContain('#F5F7EC');
    expect(gradient).toContain('#2C8FA3');
    expect(gradient).toContain('#D98A1A');
  });
});
