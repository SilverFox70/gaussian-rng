import { rmSync, renameSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

rmSync(new URL('../dist/', import.meta.url), { recursive: true, force: true });
for (const config of ['tsconfig.json', 'tsconfig.cjs.json']) {
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '--project', config], { stdio: 'inherit' });
}
renameSync('dist/cjs/index.js', 'dist/cjs/index.cjs');
copyFileSync('dist/types-cjs/index.d.ts', 'dist/types/index.d.cts');
rmSync('dist/types-cjs', { recursive: true });
