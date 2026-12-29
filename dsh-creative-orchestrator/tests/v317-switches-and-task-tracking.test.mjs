import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  normalizeCliRunEntry,
  readCliRuns,
  resolveEffectiveSwitchState,
  upsertCliRun,
  upsertCliRunSync,
} from '../lib/cli-run-tracker.js';
import { startCreativeWebUiServer } from '../lib/webui-server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

function makeTmpDir(prefix = 'dsh-v317-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('resolveEffectiveSwitchState reports honest modes and target fallbacks', () => {
  const s1 = resolveEffectiveSwitchState({ rules: { autoArtText: false, colabRemoteDefault: true }, colab: { enabled: false, endpoint: '' } });
  assert.equal(s1.artTextHint.enabled, false);
  assert.equal(s1.artTextHint.mode, 'prompt-soft-hint');
  assert.equal(s1.colabRenderHint.enabled, true);
  assert.equal(s1.colabRenderHint.colabConfigured, false);
  assert.equal(s1.renderTarget, 'local');

  const s2 = resolveEffectiveSwitchState({
    rules: { autoArtText: true, colabRemoteDefault: true },
    colab: { enabled: true, endpoint: 'https://colab.example.invalid/render' },
  });
  assert.equal(s2.artTextHint.enabled, true);
  assert.equal(s2.colabRenderHint.colabConfigured, true);
  assert.equal(s2.colabRenderHint.mode, 'prompt-route-hint');
  assert.equal(s2.renderTarget, 'colab');

  const s3 = resolveEffectiveSwitchState({
    rules: { autoArtText: true, colabRemoteDefault: false },
    colab: { enabled: true, endpoint: 'https://colab.example.invalid/render' },
  });
  assert.equal(s3.renderTarget, 'local');
});

test('cli-run-tracker validates inputs and atomically persists receipt fields', async () => {
  const dir = makeTmpDir();
  try {
    assert.throws(() => normalizeCliRunEntry({}), /invalid or missing cli run id/);
    assert.throws(() => normalizeCliRunEntry({ id: '../escape' }), /invalid or missing cli run id/);
    assert.throws(() => normalizeCliRunEntry({ id: 'ok-1', status: 'bogus' }), /invalid status/);
    assert.throws(() => normalizeCliRunEntry({ id: 'ok-1', renderTarget: 'mars' }), /invalid renderTarget/);
    assert.throws(() => normalizeCliRunEntry({ id: 'ok-1', usedPresets: 'not-array' }), /must be an array/);
    assert.throws(() => normalizeCliRunEntry({ id: 'ok-1', pid: -5 }), /positive integer/);

    const created = await upsertCliRun(dir, {
      id: 'ext-script-1',
      command: 'external-render',
      stage: '[1/2 start]',
      status: 'running',
      percent: 25,
      topic: 'demo',
    }, {
      defaults: { artTextHint: true, colabRenderHint: true, renderTarget: 'local', pid: process.pid },
    });

    assert.equal(created.renderTarget, 'local');
    assert.equal(created.artTextHint, true);
    assert.equal(created.colabRenderHint, true);
    assert.deepEqual(created.usedPresets, []);
    assert.deepEqual(created.usedTransitions, []);

    const finished = upsertCliRunSync(dir, {
      id: 'ext-script-1',
      status: 'completed',
      percent: 100,
      renderTarget: 'colab',
      usedPresets: ['ref-exam-umbrella-decay', 'ref-exam-umbrella-decay', 'ref-summer-blueprint-pv'],
      usedTransitions: ['aePagePeelReveal'],
    });

    assert.equal(finished.startedAt, created.startedAt);
    assert.equal(finished.renderTarget, 'colab');
    assert.deepEqual(finished.usedPresets, ['ref-exam-umbrella-decay', 'ref-summer-blueprint-pv']);
    assert.deepEqual(finished.usedTransitions, ['aePagePeelReveal']);

    const runs = await readCliRuns(dir);
    assert.equal(runs.length, 1);
    assert.equal(runs[0].status, 'completed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('webui-server exposes CSRF-protected POST/GET /api/studio/cli-runs and effectiveSwitches on /api/studio/config', async () => {
  const dir = makeTmpDir();
  const srv = await startCreativeWebUiServer({
    host: '127.0.0.1',
    dataRoot: dir,
    port: 0,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
    }),
  });
  const baseUrl = srv.url.replace(/\/+$/, '');
  try {
    const htmlRes = await fetch(`${baseUrl}/tools`);
    const htmlText = await htmlRes.text();
    const csrfMatch = htmlText.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/);
    assert.ok(csrfMatch, 'tools HTML must inject window.__DSH_CSRF_TOKEN__');
    const csrf = csrfMatch[1];
    // 403 without CSRF
    const noCsrf = await fetch(`${baseUrl}/api/studio/cli-runs`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'no-csrf-1', status: 'running' }),
    });
    assert.equal(noCsrf.status, 403);

    // 400 on bad status
    const badStatus = await fetch(`${baseUrl}/api/studio/cli-runs`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ id: 'bad-1', status: 'magic' }),
    });
    assert.equal(badStatus.status, 400);

    // Toggle autoArtText ON via /api/studio/rules
    const ruleRes = await fetch(`${baseUrl}/api/studio/rules?id=autoArtText&enabled=true`, {
      method: 'POST',
      headers: { 'x-dsh-csrf-token': csrf },
    });
    assert.equal(ruleRes.status, 200);
    const ruleJson = await ruleRes.json();
    assert.equal(ruleJson.effectiveSwitches.artTextHint.enabled, true);

    // Verify GET /api/studio/config reflects persisted effectiveSwitches
    const cfgRes = await fetch(`${baseUrl}/api/studio/config`);
    assert.equal(cfgRes.status, 200);
    const cfgJson = await cfgRes.json();
    assert.equal(cfgJson.effectiveSwitches.artTextHint.enabled, true);
    assert.equal(cfgJson.effectiveSwitches.artTextHint.mode, 'prompt-soft-hint');

    // Register external run and verify it appears in both /api/studio/cli-runs and /api/studio/projects-overview
    const postRun = await fetch(`${baseUrl}/api/studio/cli-runs`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({
        id: 'agent-run-42',
        command: 'external-render',
        topic: 'blueprint-mv',
        status: 'completed',
        percent: 100,
        renderTarget: 'local',
        usedPresets: ['ref-summer-blueprint-pv'],
        usedTransitions: ['aeContourLineToMask'],
      }),
    });
    assert.equal(postRun.status, 200);
    const postJson = await postRun.json();
    assert.equal(postJson.run.artTextHint, true);
    assert.deepEqual(postJson.run.usedPresets, ['ref-summer-blueprint-pv']);

    const listRes = await fetch(`${baseUrl}/api/studio/cli-runs`);
    const listJson = await listRes.json();
    assert.equal(listJson.ok, true);
    assert.ok(listJson.runs.some((r) => r.id === 'agent-run-42'));

    const ovRes = await fetch(`${baseUrl}/api/studio/projects-overview`);
    const ovJson = await ovRes.json();
    assert.equal(ovJson.ok, true);
    assert.ok(ovJson.historyCli.some((r) => r.id === 'agent-run-42' && r.renderTarget === 'local'));
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('v3.0.17 dual HTML mirrors remain byte-identical, zero external CDN, with honest switch UI', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }
  const sc = fs.readFileSync(path.join(repoRoot, 'ui/preset-showcase.html'), 'utf8');
  assert.match(sc, /仅写入 Prompt 软提示/);

  const db = fs.readFileSync(path.join(repoRoot, 'ui/production-dashboard.html'), 'utf8');
  assert.match(db, /effectiveSwitchStatus/);
  assert.match(db, /id="updatePanel"/);
  assert.match(db, /\bloadUpdate\s*\(/);
});
