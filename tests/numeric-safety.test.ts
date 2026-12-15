import { afterEach, expect, test, vi } from 'vitest';
import { gaussianRandom, boundedGaussianRandom, generateGaussianRandom, gRand, bgRand, genGRand } from '../src/index.js';

afterEach(() => vi.restoreAllMocks());
const draw = (...values: number[]) => {
  const mock = vi.spyOn(Math, 'random');
  for (const value of values) mock.mockReturnValueOnce(value);
  return mock;
};

test('aliases preserve identity and defaults use a known transform', () => {
  expect(gRand).toBe(gaussianRandom);
  expect(bgRand).toBe(boundedGaussianRandom);
  expect(genGRand).toBe(generateGaussianRandom);
  draw(Math.exp(-0.5), 0);
  expect(gRand({})).toBeCloseTo(1, 14);
});

test.each([0, 1 - Number.EPSILON / 2, Number.MIN_VALUE])('radial endpoint %s is finite with exactly two draws', radial => {
  const rng = draw(radial, 0);
  expect(Number.isFinite(gaussianRandom({}))).toBe(true);
  expect(rng).toHaveBeenCalledTimes(2);
});

test.each([NaN, Infinity, -Infinity])('rejects nonfinite consumed parameters %s before drawing', value => {
  const rng = vi.spyOn(Math, 'random');
  for (const key of ['mean', 'stdDev', 'skew']) expect(() => gRand({ [key]: value })).toThrow(RangeError);
  for (const key of ['min', 'max', 'mean', 'stdDev', 'skew']) {
    expect(() => bgRand({ min: 0, max: 1, [key]: value })).toThrow(RangeError);
  }
  expect(() => genGRand({ mean: value, stdDev: 1 })).toThrow(RangeError);
  expect(() => genGRand({ min: 0, max: 1, stdDev: value })).toThrow(RangeError);
  expect(rng).not.toHaveBeenCalled();
});

test.each([null, '1', {}, true])('rejects runtime type %s', value => {
  for (const key of ['mean', 'stdDev', 'skew']) expect(() => gRand({ [key]: value } as never)).toThrow(TypeError);
  for (const key of ['min', 'max', 'mean', 'stdDev', 'skew']) expect(() => bgRand({ min: 0, max: 1, [key]: value } as never)).toThrow(TypeError);
});

test.each([0, -1])('spread must be positive: %s', stdDev => {
  expect(() => gRand({ stdDev })).toThrow(RangeError);
  expect(() => bgRand({ min: 0, max: 1, stdDev })).toThrow(RangeError);
});

test.each([-1.01, 1.01])('enforces skew range %s', skew => {
  expect(() => gRand({ skew })).toThrow(RangeError);
  expect(() => bgRand({ min: 0, max: 1, skew })).toThrow(RangeError);
});

test('equal bounds are rejected and missing options retain errors', () => {
  expect(() => bgRand({ min: 1, max: 1 })).toThrow(RangeError);
  expect(() => gRand(undefined as never)).toThrow(TypeError);
  expect(() => genGRand({ min: 1 })).toThrow('Either min/max or mean/stdDev');
  expect(() => genGRand({ mean: 1 })).toThrow('Either min/max or mean/stdDev');
});

test('stable defaults cover same-sign and opposite-sign extreme bounds', () => {
  draw(0, 0, 0, 0);
  expect(bgRand({ min: 1e308, max: 1.6e308 })).toBe(1.3e308);
  expect(bgRand({ min: -Number.MAX_VALUE, max: Number.MAX_VALUE })).toBe(0);
});

test('underflowed default spread fails; explicit representable spread works', () => {
  expect(() => bgRand({ min: 0, max: Number.MIN_VALUE })).toThrow(RangeError);
  draw(0, 0);
  expect(bgRand({ min: 0, max: Number.MIN_VALUE, stdDev: Number.MIN_VALUE })).toBe(0);
});

test('sample overflow throws immediately for direct and bounded routes', () => {
  draw(Math.exp(-8), 0, Math.exp(-8), 0);
  expect(() => gRand({ stdDev: Number.MAX_VALUE })).toThrow(RangeError);
  expect(() => bgRand({ min: 0, max: 1, stdDev: Number.MAX_VALUE })).toThrow(RangeError);
});

test('reflected overflow throws instead of escaping infinity', () => {
  draw(Math.exp(-0.5), 0.5, 0);
  expect(() => gRand({ mean: 1e308, stdDev: 1e308, skew: 1 })).toThrow(RangeError);
});

test.each([1, -1])('reflection preserves probability and sign for skew %s', skew => {
  draw(Math.exp(-0.5), skew > 0 ? 0.5 : 0, 0.249);
  expect(gRand({ skew })).toBeCloseTo(skew, 14);
  draw(Math.exp(-0.5), skew > 0 ? 0.5 : 0, 0.25);
  expect(gRand({ skew })).toBeCloseTo(-skew, 14);
});

test.each([1, -1])('nonselected side is unchanged with skew %s', skew => {
  const rng = draw(Math.exp(-0.5), skew > 0 ? 0 : 0.5);
  expect(gRand({ skew })).toBeCloseTo(skew, 14);
  expect(rng).toHaveBeenCalledTimes(2);
});

test('dispatch precedence ignores bounds when both normal parameters are supplied', () => {
  draw(Math.exp(-8), 0);
  expect(genGRand({ mean: 50, stdDev: 10, min: NaN, max: -Infinity })).toBeCloseTo(90, 12);
});

test('bounded dispatcher passes partial mean or spread', () => {
  draw(0, 0, Math.exp(-0.5), 0);
  expect(genGRand({ min: 0, max: 10, mean: 3 })).toBe(3);
  expect(genGRand({ min: 0, max: 10, stdDev: 2 })).toBeCloseTo(7, 14);
});

test.each([-1, 1, NaN, Infinity])('invalid replacement RNG output %s is rejected', value => {
  draw(value);
  expect(() => gRand({})).toThrow(RangeError);
});
