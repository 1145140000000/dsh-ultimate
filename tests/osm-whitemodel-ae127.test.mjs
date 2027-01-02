import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Root-level entry: delegates to the canonical orchestrator test so both suites run it.
test('delegates to dsh-creative-orchestrator/tests/osm-whitemodel-ae127.test.mjs', () => {
  const res = spawnSync(process.execPath, ['--test', join(root, 'dsh-creative-orchestrator/tests/osm-whitemodel-ae127.test.mjs')], { encoding: 'utf8', timeout: 120000 });
  if (res.status !== 0) { throw new Error('orchestrator osm-whitemodel suite failed:\n' + (res.stdout||'') + (res.stderr||'')); }
});
