import { describe, test, expect, vi, afterEach } from "vitest";
import {
  gaussianRandom,
  boundedGaussianRandom,
  generateGaussianRandom,
} from "../src/index.js";

afterEach(() => vi.restoreAllMocks());

describe("Gaussian Random Number Generator", () => {
  test("gaussianRandom permits a deterministic four-SD tail", () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(Math.exp(-8)).mockReturnValueOnce(0);
    expect(gaussianRandom({ mean: 50, stdDev: 10 })).toBeCloseTo(90, 12);
  });

  test("gaussianRandom throws an error for non-positive stdDev", () => {
    expect(() => gaussianRandom({ mean: 0, stdDev: 0 })).toThrow(
      "Standard deviation must be greater than zero."
    );
  });

  test("boundedGaussianRandom generates values within bounds", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const result = boundedGaussianRandom({ min: 10, max: 20 });
    expect(result).toBeGreaterThanOrEqual(10);
    expect(result).toBeLessThanOrEqual(20);
  });

  test("boundedGaussianRandom throws an error when min is greater than or equal to max", () => {
    expect(() => boundedGaussianRandom({ min: 20, max: 10 })).toThrow(
      "Minimum bound must be less than maximum bound."
    );
  });

  test("generateGaussianRandom preserves a deterministic four-SD tail", () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(Math.exp(-8)).mockReturnValueOnce(0);
    expect(generateGaussianRandom({ mean: 50, stdDev: 10 })).toBeCloseTo(90, 12);
  });

  test("generateGaussianRandom generates values within bounds when min/max provided", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const result = generateGaussianRandom({ min: 5, max: 15 });
    expect(result).toBeGreaterThanOrEqual(5);
    expect(result).toBeLessThanOrEqual(15);
  });

  test("generateGaussianRandom throws error if neither min/max nor mean/stdDev provided", () => {
    expect(() => generateGaussianRandom({})).toThrow(
      "Either min/max or mean/stdDev must be provided"
    );
  });
});
