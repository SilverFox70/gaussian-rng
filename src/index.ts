/** Options for an unbounded normal draw, optionally biased by sign reflection. */
export interface GaussianOptions {
  mean?: number;
  stdDev?: number;
  /** Reflection strength in [-1, 1], not conventional statistical skewness. */
  skew?: number;
}

export interface BoundedGaussianOptions extends GaussianOptions {
  min: number;
  max: number;
  /** Complete candidate budget: integer 1..100000, default 1000. */
  maxAttempts?: number;
}

export interface GenerateGaussianOptions extends GaussianOptions {
  min?: number;
  max?: number;
  maxAttempts?: number;
}

/** All candidates were rejected; no fallback sample was returned. */
export class SamplingExhaustionError extends Error {
  readonly attempts: number;
  constructor(attempts: number) {
    super(`No sample accepted after ${attempts} attempts.`);
    this.name = 'SamplingExhaustionError';
    this.attempts = attempts;
  }
}

function finite(value: number, name: string): void {
  if (typeof value !== 'number') throw new TypeError(`${name} must be a number.`);
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite.`);
}

function validateNormal(mean: number, stdDev: number, skew: number): void {
  finite(mean, 'Mean');
  finite(stdDev, 'Standard deviation');
  finite(skew, 'Skew');
  if (stdDev <= 0) throw new RangeError('Standard deviation must be greater than zero.');
  if (skew < -1 || skew > 1) throw new RangeError('Skew must be between -1 and 1.');
}

function uniform(): number {
  const value = Math.random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError('Math.random() must return a finite number in [0, 1).');
  }
  return value;
}

function sample(mean: number, stdDev: number, skew: number): number {
  const radial = uniform();
  // Exchange the zero endpoint for 1 without retrying or changing nonzero draws.
  const u1 = radial === 0 ? 1 : radial;
  const u2 = uniform();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  let value = z * stdDev + mean;
  finite(value, 'Sample');
  if ((skew > 0 && value < mean) || (skew < 0 && value > mean)) {
    if (uniform() < Math.abs(skew) * 0.25) {
      value = skew > 0 ? mean + (mean - value) : mean - (value - mean);
      finite(value, 'Reflected sample');
    }
  }
  return value;
}

/** One Box–Muller variate. Throws TypeError/RangeError for invalid or unrepresentable values. */
export function gaussianRandom({ mean = 0, stdDev = 1, skew = 0 }: GaussianOptions): number {
  validateNormal(mean, stdDev, skew);
  return sample(mean, stdDev, skew);
}

/** Rejection-sampled normal on inclusive finite bounds. */
export function boundedGaussianRandom({ min, max, mean, stdDev, skew = 0, maxAttempts = 1000 }: BoundedGaussianOptions): number {
  finite(min, 'Minimum bound');
  finite(max, 'Maximum bound');
  if (min >= max) throw new RangeError('Minimum bound must be less than maximum bound.');
  const span = max - min;
  mean = mean !== undefined ? mean : Number.isFinite(span) ? min + span / 2 : min / 2 + max / 2;
  stdDev = stdDev !== undefined ? stdDev : Number.isFinite(span) ? span / 6 : max / 6 - min / 6;
  validateNormal(mean, stdDev, skew);
  finite(maxAttempts, 'maxAttempts');
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100000) {
    throw new RangeError('maxAttempts must be an integer between 1 and 100000.');
  }
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const value = sample(mean, stdDev, skew);
    if (value >= min && value <= max) return value;
  }
  throw new SamplingExhaustionError(maxAttempts);
}

/** Both mean and stdDev select unbounded sampling, even when bounds are supplied. */
export function generateGaussianRandom({ min, max, mean, stdDev, skew = 0, maxAttempts }: GenerateGaussianOptions): number {
  if (mean !== undefined && stdDev !== undefined) return gaussianRandom({ mean, stdDev, skew });
  if (min !== undefined && max !== undefined) return boundedGaussianRandom({ min, max, mean, stdDev, skew, maxAttempts });
  throw new Error('Either min/max or mean/stdDev must be provided');
}

export const gRand = gaussianRandom;
export const bgRand = boundedGaussianRandom;
export const genGRand = generateGaussianRandom;
