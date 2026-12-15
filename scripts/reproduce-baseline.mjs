// Historical failing-before proofs. Requires Git history for the validated baseline.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, symlinkSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'gaussian-baseline-'));
const baseline = 'bf4578b5f1d00142f4a2b2bddcb32a65a39a6389';
try {
  execFileSync('tar', ['-x', '-C', temp], { input: execFileSync('git', ['archive', baseline]) });
  symlinkSync(resolve('node_modules'), join(temp, 'node_modules'));
  for (const config of ['tsconfig.json', 'tsconfig.cjs.json']) {
    execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '-p', config], { cwd: temp });
  }
  execFileSync('mv', ['dist/cjs/index.js', 'dist/cjs/index.cjs'], { cwd: temp });
  mkdirSync(join(temp, 'scripts'));
  copyFileSync('scripts/test-package.mjs', join(temp, 'scripts/test-package.mjs'));
  const packaged = spawnSync(process.execPath, ['scripts/test-package.mjs', '--skip-build'], { cwd: temp, encoding: 'utf8' });
  assert.notEqual(packaged.status, 0);
  assert.match(packaged.stderr, /Missing packed file: dist\/esm\/index.js/);
  console.log('Baseline clean package fails the current package-content gate: missing ESM output.');
  writeFileSync(join(temp, 'probes.mjs'), `
    import assert from 'node:assert/strict';
    import {gaussianRandom, boundedGaussianRandom} from './dist/index.js';
    Math.random = () => 0;
    assert.equal(gaussianRandom({}), Infinity);
    assert(Number.isNaN(boundedGaussianRandom({min:NaN,max:1})));
    let i=0; Math.random=()=>[Math.exp(-8),0][i++%2];
    const tail=gaussianRandom({mean:50,stdDev:10});
    assert.equal(tail,90); assert(tail>80);
    console.log('Baseline radial zero leaks Infinity; NaN bounds leak NaN; legitimate four-SD result 90 violates original <=80 assertion.');
  `);
  process.stdout.write(execFileSync(process.execPath, ['probes.mjs'], { cwd: temp, encoding: 'utf8' }));
  const hang = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import {boundedGaussianRandom} from './dist/index.js';
    Math.random=()=>0.5;
    boundedGaussianRandom({min:0,max:1,mean:100,stdDev:1});
  `], { cwd: temp, timeout: 1000 });
  assert.equal(hang.error?.code, 'ETIMEDOUT');
  console.log('Baseline always-rejected bounded stream exceeds subprocess watchdog.');
} finally {
  process.chdir(root);
  rmSync(temp, { recursive: true, force: true });
}
