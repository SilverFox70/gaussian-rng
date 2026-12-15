# Changelog

## 1.1.0-rc.0 — unpublished candidate

- Repair ESM output and conditional ESM/CommonJS TypeScript declarations; add clean-build installed-tarball checks.
- Validate consumed finite numeric inputs, positive spread, bounds and skew range. Handle radial RNG zero without retrying; reject arithmetic overflow and underflowed default spread explicitly.
- Add bounded `maxAttempts` (default 1000, maximum 100000) and exported `SamplingExhaustionError` with attempt count.
- Preserve aliases, unbounded tails, valid reflection semantics and dispatcher priority when both mean/stdDev are supplied.
- Replace flaky single-draw tests, add deterministic numeric/termination/statistical regressions and CI coverage/package gates.
- Refresh development dependencies, remove unused ts-node and correct documentation/example behavior.
- Correct the example’s finite-sample mean overflow/underflow and ambiguous histogram labels; use the displayed boundaries for membership and reject unrepresentable 40-bin intervals explicitly.

Compatibility: invalid numeric/runtime values now throw TypeError/RangeError; out-of-range skew is rejected. Difficult bounded requests now exhaust instead of looping indefinitely. Unrepresentable sample arithmetic fails immediately. Existing valid API signatures remain; no public seed API is added.

Candidate version uses a minor prerelease for the additive option/error export plus stricter validation of previously invalid inputs. Stable 1.1.0 and npm publication remain separate decisions. No publication has been performed.
