import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

for (const mocked of [false, true]) {
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { boundedGaussianRandom, SamplingExhaustionError } from './dist/esm/index.js';
    ${mocked ? 'Math.random = () => 0;' : ''}
    try {
      boundedGaussianRandom({min:0,max:1,mean:100,stdDev:1});
      process.exit(2);
    } catch (error) {
      if (!(error instanceof SamplingExhaustionError) || error.attempts !== 1000) throw error;
    }
  `], { timeout: 3000, encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
}
console.log('Remote-tail and repeated-zero subprocesses terminate with exhaustion.');
