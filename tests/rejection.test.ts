import { afterEach, expect, test, vi } from 'vitest';
import { bgRand, genGRand, SamplingExhaustionError } from '../src/index.js';

afterEach(() => vi.restoreAllMocks());

test.each([0, 0.5])('accepts an exact inclusive endpoint at angle %s', angle => {
  const rng = vi.spyOn(Math, 'random').mockReturnValueOnce(Math.exp(-0.5)).mockReturnValueOnce(angle);
  expect(bgRand({ min: -1, max: 1, stdDev: 1, maxAttempts: 1 })).toBe(angle === 0 ? 1 : -1);
  expect(rng).toHaveBeenCalledTimes(2);
});

test('rejects both tails without clamping before accepting the next candidate', () => {
  const rng = vi.spyOn(Math, 'random')
    .mockReturnValueOnce(Math.exp(-8)).mockReturnValueOnce(0.5)
    .mockReturnValueOnce(Math.exp(-8)).mockReturnValueOnce(0)
    .mockReturnValueOnce(0).mockReturnValueOnce(0);
  expect(bgRand({ min: -1, max: 1, stdDev: 1, maxAttempts: 3 })).toBe(0);
  expect(rng).toHaveBeenCalledTimes(6);
});

test.each([1, 3])('accepts on attempt %s including the final candidate', attempts => {
  const rng = vi.spyOn(Math, 'random');
  for (let i = 1; i < attempts; i++) rng.mockReturnValueOnce(Math.exp(-8)).mockReturnValueOnce(0);
  rng.mockReturnValueOnce(0).mockReturnValueOnce(0);
  expect(bgRand({ min: -1, max: 1, stdDev: 1, maxAttempts: attempts })).toBe(0);
  expect(rng).toHaveBeenCalledTimes(2 * attempts);
});

test.each([bgRand, genGRand])('bounded aliases/dispatch exhaust exactly the specified budget', generate => {
  const rng = vi.spyOn(Math, 'random').mockReturnValue(0.5);
  try {
    generate({ min: 0, max: 1, mean: 100, maxAttempts: 3 });
    throw new Error('Expected exhaustion');
  } catch (error) {
    expect(error).toBeInstanceOf(SamplingExhaustionError);
    expect(error).toMatchObject({ name: 'SamplingExhaustionError', attempts: 3 });
  }
  expect(rng).toHaveBeenCalledTimes(6);
});

test('default budget is 1000 with repeated endpoint draws', () => {
  const rng = vi.spyOn(Math, 'random').mockReturnValue(0);
  expect(() => bgRand({ min: 0, max: 1, mean: 100, stdDev: 1 })).toThrow(SamplingExhaustionError);
  expect(rng).toHaveBeenCalledTimes(2000);
});

test('maximum budget is accepted', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
  expect(bgRand({ min: 0, max: 1, maxAttempts: 100000 })).toBe(0.5);
});

test.each([0, -1, 1.5, 100001, NaN, Infinity])('invalid attempt budget %s fails before drawing', maxAttempts => {
  const rng = vi.spyOn(Math, 'random');
  expect(() => bgRand({ min: 0, max: 1, maxAttempts })).toThrow(RangeError);
  expect(rng).not.toHaveBeenCalled();
});

test('wrong attempt type fails; unbounded dispatch ignores attempt options', () => {
  expect(() => bgRand({ min: 0, max: 1, maxAttempts: '2' } as never)).toThrow(TypeError);
  vi.spyOn(Math, 'random').mockReturnValue(0);
  expect(genGRand({ mean: 100, stdDev: 1, min: 0, max: 1, maxAttempts: NaN })).toBe(100);
});

test('reflection draws count within the same candidate attempt', () => {
  const rng = vi.spyOn(Math, 'random').mockReturnValueOnce(Math.exp(-0.5)).mockReturnValueOnce(0.5).mockReturnValueOnce(0);
  expect(bgRand({ min: -2, max: 2, stdDev: 1, skew: 1, maxAttempts: 1 })).toBeCloseTo(1, 14);
  expect(rng).toHaveBeenCalledTimes(3);
});
