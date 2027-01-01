import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { listMotionLibraries } from '../lib/motion-libs.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

test('R24-1: README.md and docs/QUICKSTART.md are complete and accurate', async () => {
  const readme = await fs.readFile(path.join(repoRoot, 'README.md'), 'utf8');
  const quickstart = await fs.readFile(path.join(repoRoot, 'docs', 'QUICKSTART.md'), 'utf8');
  assert.ok(readme.split('\n').length >= 60, 'README.md should be concise yet comprehensive');
  assert.match(readme, /303/);
  assert.match(readme, /26 个场景模板/);
  assert.match(readme, /threeBundled=false/);
  assert.match(readme, /installed-package/);
  assert.match(quickstart, /guided/);
  assert.match(quickstart, /studio/);
  assert.match(quickstart, /auditCutoutPngAlpha/);
});

test('R24-2: listMotionLibraries exposes honest offline readiness metadata', () => {
  const res = listMotionLibraries();
  assert.equal(res.ok, true);
  assert.equal(typeof res.offlineReadyCount, 'number');
  assert.equal(typeof res.threeOfflineReady, 'boolean');
  assert.equal(typeof res.allOfflineReady, 'boolean');
  assert.equal(typeof res.offlineHint, 'string');
  assert.ok(res.offlineHint.length > 10);
  for (const lib of res.libraries) {
    assert.equal(typeof lib.offlineReady, 'boolean');
  }
});

test('R24-3: examples/quickstart-check.mjs runs cleanly end-to-end and outputs valid JSON', () => {
  const out = execFileSync(process.execPath, [path.join(repoRoot, 'examples', 'quickstart-check.mjs')], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15000,
  });
  const parsed = JSON.parse(out);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.preflightOk, true);
  assert.equal(parsed.beatSnap.beatSource, 'beatTimesSec');
  assert.equal(parsed.beatSnap.snappedCount, 2);
});
