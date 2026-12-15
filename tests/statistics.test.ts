import { afterEach, expect, test, vi } from 'vitest';
import { gaussianRandom } from '../src/index.js';

afterEach(() => vi.restoreAllMocks());

test('deterministic 200000-sample normal sanity check', () => {
  let state = 123456789;
  // Test-only LCG, not a public seed API or RNG quality certification.
  vi.spyOn(Math, 'random').mockImplementation(() => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  });
  const n = 200000;
  let sum = 0, squares = 0;
  const mass = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const x = gaussianRandom({});
    sum += x;
    squares += x * x;
    for (let j = 0; j < 3; j++) if (Math.abs(x) <= j + 1) mass[j]++;
  }
  const mean = sum / n;
  const sd = Math.sqrt(squares / n - mean * mean);
  // Mean SE ~0.00224 and SD SE ~0.00158; tolerances exceed six SE.
  // Mass tolerance 0.005 exceeds four SE for the largest binomial variance.
  expect(Math.abs(mean)).toBeLessThan(0.015);
  expect(Math.abs(sd - 1)).toBeLessThan(0.015);
  for (const [i, expected] of [0.682689, 0.954500, 0.997300].entries()) {
    expect(Math.abs(mass[i] / n - expected)).toBeLessThan(0.005);
  }
  console.log({ n, mean, sd, mass: mass.map(count => count / n) });
});
