# PR #8 correctness and compatibility review

Scope: numeric edge cases, termination, public API/aliases/dispatch, conditional exports/declarations, build/installed consumers, and example accuracy. Initial reviewed head: `061ed4ef835a8919615a551617507deed3c312fc`; follow-up changes stay on `codex/randomness-library`. No library API or sampling-math change was needed. The PR remains draft, with no merge or npm publication.

## Findings fixed

1. **Example sample mean can become Infinity for valid finite output (medium).** With min `1.7e308`, max/center `Number.MAX_VALUE`, spread 1 and count 3, all three library samples equal Number.MAX_VALUE, yet summing each sample divided by the requested count rounds the displayed mean to Infinity. Dividing subnormal samples by the requested count also prematurely rounds to zero. The example now updates its mean using the accepted count, uses a weighted update if subtracting opposite extremes overflows, and removes the partial-batch rescaling. Ordinary floating-point rounding still applies; this is an approximate sample summary, not an exact arithmetic guarantee.
2. **Histogram labels can describe empty/incorrect intervals (medium).** For min 1 and max 1.0000001, five-significant-digit formatting displayed repeated `[1.0000, 1.0000)` intervals. The calculation used a separate ratio for membership, so rounding could also disagree with displayed edges. The example now creates one shared edge array, prints each number's round-trip string and assigns samples using those same boundaries. The final edge equals the configured maximum. If 40 distinct boundaries cannot be represented, the example rejects the interval before sampling; the library remains usable directly with its existing numeric contract. No sample is clamped or bounds widened.
3. **Release handoff still claimed the branch had not been pushed (low).** Updated the handoff to link the draft PR, retaining the explicit no-merge/no-publication status and refreshing verification scope/counts.

Browser failing-before evidence: the first fixture displayed `Sample mean: Infinity`; the narrow-range fixture displayed repeated `[1.0000, 1.0000)` rows. Browser passing-after evidence: the same extreme fixture displays `Sample mean: 1.79769e+308`; narrow-range rows begin `[1, 1.0000000025)` and `[1.0000000025, 1.000000005)`. Adjacent-double bounds 1 and 1.0000000000000002 display an explicit precision RangeError with zero candidate calls. Ordinary 1000-sample generation still completes and counts all accepted samples. The initial browser reload retained the old module; passing checks used a fresh local origin serving the corrected files. Browser error/warning logs were empty during these checks.

## Core review result

No further blocking sampler or API correctness issue was identified within the documented contract. Tests cover finite/type/range validation, positive spread, skew boundaries, radial zero and upper endpoint, safe extreme defaults, explicit underflow/overflow errors, inclusive bounded endpoints, exact first/last attempt behavior, exhaustion, aliases and partial/complete dispatcher routes. Arithmetic representability errors remain immediate RangeErrors, even if exact arithmetic could cancel an overflowing intermediate. This is deliberate and documented rather than silently retried.

An independent deterministic probe compared **9000 valid calls** with the validated main source: exact return values and RNG draw counts matched for direct calls, aliases, both reflection directions, bounded defaults/custom parameters, partial bounded dispatch and documented unbounded precedence. The probe used moderate representable parameters and a test-only RNG stream; it does not promise bit-identical default arithmetic at every floating-point extreme or introduce public seeding. Library source, exports and signatures are unchanged by this follow-up.

The prior 200000-sample unskewed sanity result remains applicable because sampler source is unchanged. Nonzero skew/truncation alter moments as documented. No distribution substitution, clamp, widened interval or fallback sample is introduced.

## Verification

- 73 tests: the prior 55 library tests plus 18 focused example-math regressions. New assertions cover positive/negative maximum and minimum finite constants, opposite extreme means, accepted-only partial means, distinct/ordered edges at ordinary/narrow/extreme ranges, boundary membership and explicit precision/range errors.
- Measured library coverage remains 56/56 statements, 47/47 lines, 60/60 branches and 8/8 functions. The extracted example helpers measure 14/14 statements, 11/11 lines, 16/16 branches and 6/6 functions. Coverage includes both scopes and retains 100% thresholds. Browser event/rendering code is manually smoke-tested, not included in that automated coverage claim.
- `npm run verify` covers coverage/tests, clean build, packed-file inspection, isolated installed ESM/CommonJS consumers, strict TypeScript NodeNext/Node16/Bundler resolution, and subprocess liveness. Node receipts are in `docs/verification/node20.txt`, `node22.txt`, `node24.txt` and `node26.txt`.
- `tsc --noEmit -p tsconfig.json` passes. No lint or Storybook command exists in this repository; these are inapplicable, not fictional passing gates. No formal self-approval or ready-for-review transition is made.
- The existing zero-advisory audit is unchanged by this fix: no dependencies changed. Refresh again before npm publication.

The original Desktop/code checkout and its three pre-existing local changes remain untouched. The changes in this review are limited to example arithmetic, its regression tests/coverage and documentation/evidence.
