import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'gaussian-consumer-'));
const run = (command, args, cwd = temp) => execFileSync(command, args, { cwd, stdio: 'pipe', encoding: 'utf8', env: { ...process.env, npm_config_cache: join(temp, 'npm-cache') } });
try {
  if (!process.argv.includes('--skip-build')) run(process.execPath, ['scripts/build.mjs'], root);
  const packed = JSON.parse(run('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', temp], root))[0];
  for (const file of ['dist/esm/index.js', 'dist/cjs/index.cjs', 'dist/types/index.d.ts', 'dist/types/index.d.cts']) {
    assert(packed.files.some(entry => entry.path === file), `Missing packed file: ${file}`);
  }
  assert(packed.files.every(entry => /^(dist\/|package.json$|README.md$|LICENSE$)/.test(entry.path)));
  writeFileSync(join(temp, 'package.json'), JSON.stringify({ private: true, type: 'module' }));
  run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--package-lock=false', join(temp, packed.filename)]);
  const checks = `
    assert.equal(gRand, gaussianRandom);
    assert.equal(bgRand, boundedGaussianRandom);
    assert.equal(genGRand, generateGaussianRandom);
    Math.random = () => 0.5;
    assert(Number.isFinite(gaussianRandom({})));
    const bounded = boundedGaussianRandom({min: 0, max: 1});
    assert(bounded >= 0 && bounded <= 1);
    assert.throws(() => boundedGaussianRandom({min:0,max:1,mean:100,stdDev:1,maxAttempts:2}),
      error => error instanceof SamplingExhaustionError && error.attempts === 2);
    assert(generateGaussianRandom({mean: 100, stdDev: 1, min: 0, max: 1}) > 1);
  `;
  const names = '{ gaussianRandom, boundedGaussianRandom, generateGaussianRandom, gRand, bgRand, genGRand, SamplingExhaustionError }';
  writeFileSync(join(temp, 'consumer.mjs'), `import assert from 'node:assert/strict'; import ${names} from 'gaussian-rng'; ${checks}`);
  writeFileSync(join(temp, 'consumer.cjs'), `const assert = require('node:assert/strict'); const ${names} = require('gaussian-rng'); ${checks}`);
  run(process.execPath, ['consumer.mjs']);
  run(process.execPath, ['consumer.cjs']);
  const typed = `import ${names} from 'gaussian-rng';
    const samples: number[] = [gaussianRandom({}), boundedGaussianRandom({min:0,max:1}),
      generateGaussianRandom({mean:0,stdDev:1}), gRand({}), bgRand({min:0,max:1}), genGRand({min:0,max:1})];
    const candidate: number = boundedGaussianRandom({min:0,max:1,maxAttempts:2});
    const error: Error = new SamplingExhaustionError(2);
    // @ts-expect-error invalid option must remain a type error
    gaussianRandom({stdDev:'one'});
  `;
  for (const ext of ['mts', 'cts']) writeFileSync(join(temp, `consumer.${ext}`), typed);
  for (const mode of ['NodeNext', 'Node16']) {
    run(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--module', mode, '--moduleResolution', mode, 'consumer.mts', 'consumer.cts']);
  }
  run(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--module', 'ESNext', '--moduleResolution', 'Bundler', 'consumer.mts']);
  const metadata = JSON.parse(readFileSync(join(temp, 'node_modules/gaussian-rng/package.json')));
  assert.equal(metadata.dependencies, undefined);
  console.log(`Installed tarball consumers pass on ${process.version}: ESM, CJS, strict NodeNext/Node16/Bundler; ${packed.integrity}`);
} catch (error) {
  if (error.stdout) process.stderr.write(error.stdout);
  if (error.stderr) process.stderr.write(error.stderr);
  throw error;
} finally {
  rmSync(temp, { recursive: true, force: true });
}
