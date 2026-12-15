# Randomness Lab library handoff

Candidate: **gaussian-rng 1.1.0-rc.0**, prepared locally on `codex/randomness-library` in `/Users/william.brinkert/Desktop/projects/gaussian-rng`. Use `git rev-parse HEAD` for the candidate revision; the final task receipt records the verified commit. The branch is pushed for review in [draft PR #8](https://github.com/SilverFox70/gaussian-rng/pull/8). No npm publication, merge, release or showcase integration was performed. Stable 1.1.0/publication are separate decisions.

The original `/Users/william.brinkert/Desktop/code/gaussian-rng` remains at `bf4578b5f1d00142f4a2b2bddcb32a65a39a6389` with the pre-existing modified tsconfig.json, modified .DS_Store and untracked alt-readme.md untouched. The clean active checkout independently implements the ESM output fix and the remaining repairs. The original local edits were not committed.

## Consumer examples

```ts
import { gaussianRandom, boundedGaussianRandom, SamplingExhaustionError } from 'gaussian-rng';
const value: number = gaussianRandom({ mean: 0, stdDev: 1 });
try {
  const bounded: number = boundedGaussianRandom({ min: 0, max: 1, maxAttempts: 1000 });
} catch (error) {
  if (error instanceof SamplingExhaustionError) console.log(error.attempts);
  else throw error;
}
```

```js
const { gaussianRandom, boundedGaussianRandom } = require('gaussian-rng');
const value = gaussianRandom({ mean: 0, stdDev: 1 });
```

Use the local packed artifact until publication is separately authorized. Do not assume npm install gaussian-rng retrieves this candidate. Its registry version was inspected as 1.0.6 on December 15, 2026.

## Compatibility and contracts

Node 20+ runtime; local verification uses 20.18.2, 22.16.0, 24.22.1 and 26.13.0. CI covers the pinned 20.18.2 plus 22/24/26 lines. Strict TypeScript 5.9.3 consumers cover NodeNext/Node16 for both ESM and CJS and Bundler for ESM. Conditional declarations are `.d.ts` and `.d.cts`; no runtime dependencies. Browser ESM is available through `dist/esm/index.js`; the local example was smoke-tested in the in-app browser. Other browsers, bundlers and operating systems need their own integration checks.

Valid signatures, function aliases and sign reflection semantics remain. Supplying both mean/stdDev selects unbounded sampling even with bounds; partial mean/spread options are used in bounded dispatch. No public seeding API was added.

All consumed numeric options must be finite numbers: wrong types throw TypeError, invalid numeric values/ranges and unrepresentable arithmetic throw RangeError. Positive spread, ordered bounds, skew in [-1,1]. Safe defaults avoid midpoint/span overflow; underflowed default spread fails explicitly. Zero radial RNG maps to 1 without retries; nonzero draws retain their original transform. Nonfinite sample or reflection arithmetic fails immediately.

Bounded rejection sampling returns an inclusive in-range sample or throws SamplingExhaustionError after maxAttempts candidates (default 1000, integer 1..100000). Last-attempt acceptance is permitted. No clamping, widened bounds or substituted distribution. Nonzero skew and truncation change output moments; skew is a reflection control, not conventional skewness. Full details: [sampling contract](sampling-contract.md).

The stricter invalid-input/overflow errors and finite exhaustion are compatibility changes. A future visitor-facing batch needs its own total attempt budget and chunking/worker behavior; the library's per-sample cap does not establish UI responsiveness. Use skew 0 for the initial ordinary-normal comparison.

## Verification evidence

`npm ci --ignore-scripts` followed by `npm run verify` runs the 73 deterministic tests, the seeded 200000-sample sanity check, measured coverage, clean build/pack/install consumers and subprocess watchdog regressions. Library source coverage: 56/56 statements, 47/47 lines, 60/60 branches and 8/8 functions. The example numeric helpers add 14/14 statements, 11/11 lines, 16/16 branches and 6/6 functions; total measured coverage is 70/70 statements, 58/58 lines, 76/76 branches and 14/14 functions. Thresholds enforce those measured categories. Statistical result: mean -0.0008270284, SD 1.0013586914, masses within 1/2/3 SD 0.681105 / 0.954490 / 0.997320. Tolerances were chosen before verification: mean/SD 0.015, mass 0.005. This is sanity evidence, not statistical certification.

Receipts: [Node 20](verification/node20.txt), [Node 22](verification/node22.txt), [Node 24](verification/node24.txt), [Node 26](verification/node26.txt), [historical baseline](verification/baseline.txt), [final audit](verification/audit-final.json). Run `node scripts/reproduce-baseline.mjs` to reproduce the original missing ESM build output, zero/NaN leakage, false three-SD assertion and infinite rejection loop against the validated commit using a temporary snapshot.

The refreshed audit went from 15 affected development packages to zero reported advisories; [dependency review](dependency-review.md) records package versions, sources and dispositions. No runtime dependency was added. Audit findings can change; refresh before publication.

The published **1.0.6 artifact differs from the clean committed build**: its ESM and CJS runtime imports both work, but strict NodeNext ESM/CJS consumers fail TS7016 because declarations exist at dist/types/index.d.ts while metadata points to dist/index.d.ts and lacks conditional declaration entries. Its registry integrity is `sha512-SwHI4IHrxe7COWHRpld7LUlYceHZnc3ROruinpwpzbMLAp+3QDwHWauyR54CZVIQXmxSLaQq4fdY7HLfl+eRpg==`. Earlier clean-build ESM failures must not be attributed to the registry artifact.

The example imports the built library and displays 40 continuous histogram bins and exact counts. Browser smoke verified 1000 accepted samples with rejected candidates counted, remote-tail batch exhaustion at 50000 attempts, and the zero-spread RangeError. The inspected viewport was narrow and controls wrapped into columns with a readable count table. Values are not rounded before binning and no accepted sample is discarded. Review follow-up corrected extreme finite sample-mean overflow/underflow and collapsed bin labels. The example now computes an online mean and counts against the exact displayed floating-point boundaries; it explicitly rejects intervals too narrow for 40 distinct bins. [Review findings and evidence](review-pr8.md) describe the reproductions and compatibility checks.

## Release disposition

[Changelog](../CHANGELOG.md) proposes a minor prerelease for the additive budget/error API plus stricter invalid-input behavior. No automatic stable-version or publication decision is implied. After separate authorization, publish an immutable package, record its version/integrity, recheck installed consumers, then let the separate showcase task adopt that exact artifact. Review is tracked in draft PR #8; publication remains a separate decision.
