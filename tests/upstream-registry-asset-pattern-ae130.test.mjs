import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
test('delegates to dsh-creative-orchestrator/tests/upstream-registry-asset-pattern-ae130.test.mjs', () => {
  const res = spawnSync(process.execPath, ['--test', join(root, 'dsh-creative-orchestrator/tests/upstream-registry-asset-pattern-ae130.test.mjs')], { encoding: 'utf8', timeout: 120000 });
  if (res.status !== 0) { throw new Error('orchestrator upstream-registry-asset-pattern suite failed:\n' + (res.stdout||'') + (res.stderr||'')); }
});
