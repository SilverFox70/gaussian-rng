# Gaussian Random Number Generator

![Tests](https://github.com/SilverFox70/gaussian-rng/actions/workflows/test.yml/badge.svg)

Zero-runtime-dependency JavaScript/TypeScript normal sampling using one Box–Muller variate per call. Uses `Math.random`; not for cryptography. No public seed API.

```sh
npm install gaussian-rng
```

The changes in this checkout are a release candidate; see [release notes](CHANGELOG.md) and the [verification handoff](docs/release-handoff.md) for publication status.

```ts
import { gaussianRandom, boundedGaussianRandom, generateGaussianRandom } from 'gaussian-rng';

const normal = gaussianRandom({ mean: 0, stdDev: 1 });
const defaults = gaussianRandom({});
const truncated = boundedGaussianRandom({ min: 3, max: 18, maxAttempts: 1000 });
// Compatibility: both mean and stdDev select UNBOUNDED sampling, ignoring bounds.
const unbounded = generateGaussianRandom({ mean: 50, stdDev: 10, min: 0, max: 1 });
```

```js
const { gaussianRandom, boundedGaussianRandom } = require('gaussian-rng');
const sample = gaussianRandom({ mean: 0, stdDev: 1 });
```

Aliases `gRand`, `bgRand`, `genGRand` are the same function objects as the three long names. Pass an options object; `gaussianRandom({})` uses defaults. The dispatcher needs either both mean/stdDev or both min/max. If only bounds form a complete pair, a supplied mean or stdDev overrides that bounded default.

## Sampling and errors

All consumed numeric options must be finite numbers. Wrong runtime types throw `TypeError`. Nonfinite numbers, invalid ranges, underflowed default spread and unrepresentable sample arithmetic throw `RangeError`. Spread must be positive; bounds must satisfy `min < max`. Errors never return NaN/Infinity or fallback samples.

Unbounded sampling has genuine tails: a sample can exceed three standard deviations. A zero radial RNG draw is mapped to 1 before the logarithm, without retrying; nonzero draws retain their transform. This yields a finite zero-radius draw. The implementation computes one variate per call and does not cache the second Box–Muller variate.

Bounded sampling uses rejection sampling in the inclusive interval. The default center is the midpoint and default spread is span/6, computed with overflow-safe arithmetic. If a tiny interval makes the default spread round to zero, specify a representable positive spread or handle `RangeError`. Floating-point rounding limits resolution, especially for subnormal spans. Truncation changes the resulting mean and spread; bounded continuous output is not equivalent to summing dice.

`maxAttempts` is a positive integer from 1 to 100000, default 1000. Each complete candidate, including reflection if applicable, counts once. The last allowed candidate can succeed. Exhaustion throws `SamplingExhaustionError`, with `.name === 'SamplingExhaustionError'` and `.attempts` equal to the budget. Numeric/RNG errors throw immediately. Samples are never clamped, bounds never widened and another distribution is never substituted.

```ts
import { boundedGaussianRandom, SamplingExhaustionError } from 'gaussian-rng';
try {
  const value = boundedGaussianRandom({ min: 0, max: 1, mean: 100, stdDev: 1, maxAttempts: 100 });
} catch (error) {
  if (error instanceof SamplingExhaustionError) console.log(error.attempts);
  else throw error;
}
```

For batch/UI use, impose a separate overall work budget and yield between chunks or use a worker. Per-sample limits do not guarantee responsive batches.

## Reflection skew

`skew` is in `[-1,1]`, default 0. Positive values reflect below-center samples above the configured center with probability `abs(skew)/4`; negative values reflect above-center samples below it with that probability. This preserves the historical sign-reflection behavior. It is not a conventional skewness parameter or a skew-normal distribution. Nonzero skew changes output mean and spread; configured parameters describe the original normal transform. Use zero for ordinary normal output.

## Environments and packaging

Node 20+ runtime; CI covers 20.18.2, 22, 24 and 26. ESM and CommonJS have conditional exports and separate `.d.ts`/`.d.cts` declarations. Strict TypeScript NodeNext, Node16 and Bundler resolution are exercised with installed-tarball consumers. Development is pinned in `.nvmrc`; run `npm ci --ignore-scripts` followed by `npm run verify`. Browser ESM uses `dist/esm/index.js`; the example is smoke-tested in the available browser. Other browsers/bundlers require application-level verification.

## Development and example

```sh
npm ci --ignore-scripts
npm run verify
# Optional interactive test mode:
npm run test:watch
# Serve the repository after building:
python3 -m http.server 8000
```

Visit `http://localhost:8000/html/gaussian-vis.html`. The example imports the built library, uses 40 continuous bins without rounding samples, requests at most 10000 accepted samples, and caps the batch at 50000 candidates with a yield every 100 attempts. It reports rejected candidates and explicit errors. Its online sample mean avoids overflow for finite extreme samples; bin labels show the exact floating-point boundaries used for counting. The example rejects intervals that cannot represent 40 distinct bins. No CDN/chart dependencies are required.

Coverage is measured by `npm run test:coverage`; CI enforces source coverage thresholds and uploads the report. The deterministic 200000-sample sanity check uses test-only RNG mocking with mean/SD tolerance 0.015 and central-mass tolerance 0.005. This is regression evidence, not statistical certification. See [the numeric/error contract](docs/sampling-contract.md) and [handoff](docs/release-handoff.md).

MIT licensed.
