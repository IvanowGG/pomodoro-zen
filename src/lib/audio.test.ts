import { describe, expect, it } from 'vitest';
import { brownNoise, pinkNoise } from './audio';

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const rms = (a: Float32Array) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);

describe('noise generators', () => {
  it('produce bounded, non-silent signals', () => {
    for (const gen of [brownNoise, pinkNoise]) {
      const a = gen(new Float32Array(48_000), seeded(42));
      expect(rms(a)).toBeGreaterThan(0.01);
      expect(Math.max(...a.map(Math.abs))).toBeLessThan(1);
    }
  });

  it('brown noise is smoother (lower sample-to-sample change) than pink noise', () => {
    const diff = (a: Float32Array) => {
      let d = 0;
      for (let i = 1; i < a.length; i++) d += Math.abs(a[i] - a[i - 1]);
      return d / a.length / rms(a);
    };
    const b = brownNoise(new Float32Array(48_000), seeded(1));
    const p = pinkNoise(new Float32Array(48_000), seeded(1));
    expect(diff(b)).toBeLessThan(diff(p));
  });

  it('is deterministic for a given random source', () => {
    const a = pinkNoise(new Float32Array(100), seeded(7));
    const b = pinkNoise(new Float32Array(100), seeded(7));
    expect(Array.from(a)).toEqual(Array.from(b));
  });
});
