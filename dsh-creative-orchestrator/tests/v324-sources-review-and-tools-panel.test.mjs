import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildToolsPanelHtml } from '../lib/tools-panel.js';
import { startCreativeWebUiServer } from '../lib/webui-server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

test('v3.0.24 POST /api/studio/sources supports JSON body, legacy query compat, CSRF, 400 and 413 guards', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v324-src-'));
  const srv = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: dir,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
    }),
  });
  const baseUrl = srv.url.replace(/\/+$/, '');
  try {
    const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text();
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/);
    assert.ok(csrfMatch);
    const csrfHeaders = { 'content-type': 'application/json', 'x-dsh-csrf-token': csrfMatch[1] };

    // GET mutation -> 405
    assert.equal((await fetch(`${baseUrl}/api/studio/sources?action=addAudio&name=x`)).status, 405);
    // POST without CSRF -> 403
    assert.equal((await fetch(`${baseUrl}/api/studio/sources`, { method: 'POST', body: JSON.stringify({ action: 'addAudio', name: 'x' }) })).status, 403);

    // Malformed / null / array / primitive JSON -> 400
    for (const badBody of ['{broken', 'null', '[]', '"str"', '123']) {
      const r = await fetch(`${baseUrl}/api/studio/sources`, { method: 'POST', headers: csrfHeaders, body: badBody });
      assert.equal(r.status, 400, `sources must reject ${badBody} with 400`);
    }

    // Oversized -> 413
    const huge = await fetch(`${baseUrl}/api/studio/sources`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ action: 'addAudio', name: 'x'.repeat(70000) }),
    });
    assert.equal(huge.status, 413);

    // JSON body addAudio + removeAudio
    const addRes = await fetch(`${baseUrl}/api/studio/sources`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ action: 'addAudio', name: 'JSON源', format: 'musicfree', sourceUrl: 'https://example.com/feed.js' }),
    });
    assert.equal(addRes.status, 200);
    const addJson = await addRes.json();
    assert.equal(addJson.actionResult.ok, true);
    const addedId = addJson.actionResult.source?.id || addJson.audioSources.find(x => x.name === 'JSON源')?.id;
    assert.ok(addedId);

    const remRes = await fetch(`${baseUrl}/api/studio/sources`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ action: 'removeAudio', id: addedId }),
    });
    assert.equal(remRes.status, 200);
    assert.ok(!(await remRes.json()).audioSources.some(x => x.id === addedId));

    // Legacy query compat (empty body)
    const legRes = await fetch(`${baseUrl}/api/studio/sources?action=addAudio&name=Legacy源&format=musicfree`, {
      method: 'POST',
      headers: { 'x-dsh-csrf-token': csrfMatch[1] },
    });
    assert.equal(legRes.status, 200);
    assert.ok((await legRes.json()).audioSources.some(x => x.name === 'Legacy源'));
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('v3.0.24 POST /api/studio/review-notes supports JSON body, legacy query compat, CSRF, 400 and 413 guards', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v324-rn-'));
  const srv = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: dir,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
    }),
  });
  const baseUrl = srv.url.replace(/\/+$/, '');
  try {
    const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text();
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/);
    assert.ok(csrfMatch);
    const csrfHeaders = { 'content-type': 'application/json', 'x-dsh-csrf-token': csrfMatch[1] };

    assert.equal((await fetch(`${baseUrl}/api/studio/review-notes?action=clear`)).status, 405);
    assert.equal((await fetch(`${baseUrl}/api/studio/review-notes`, { method: 'POST', body: JSON.stringify({ action: 'clear' }) })).status, 403);

    for (const badBody of ['{broken', 'null', '[]', '"str"', '99']) {
      const r = await fetch(`${baseUrl}/api/studio/review-notes`, { method: 'POST', headers: csrfHeaders, body: badBody });
      assert.equal(r.status, 400, `review-notes must reject ${badBody} with 400`);
    }

    const huge = await fetch(`${baseUrl}/api/studio/review-notes`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ action: 'add', comment: 'x'.repeat(70000) }),
    });
    assert.equal(huge.status, 413);

    // JSON body add -> resolve -> clear
    const addRes = await fetch(`${baseUrl}/api/studio/review-notes`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ action: 'add', frame: 24, fps: 30, severity: 'high', comment: '字幕压到主体' }),
    });
    assert.equal(addRes.status, 200);
    const addJson = await addRes.json();
    assert.equal(addJson.notes.length, 1);
    const noteId = addJson.notes[0].id;

    const resRes = await fetch(`${baseUrl}/api/studio/review-notes`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ action: 'resolve', id: noteId }),
    });
    assert.equal(resRes.status, 200);
    assert.equal((await resRes.json()).notes[0].status, 'resolved');

    const clrRes = await fetch(`${baseUrl}/api/studio/review-notes`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ action: 'clear' }),
    });
    assert.equal(clrRes.status, 200);
    assert.equal((await clrRes.json()).notes.length, 0);

    // Legacy query compat
    const legRes = await fetch(`${baseUrl}/api/studio/review-notes?action=add&frame=5&comment=old`, {
      method: 'POST',
      headers: { 'x-dsh-csrf-token': csrfMatch[1] },
    });
    assert.equal(legRes.status, 200);
    assert.equal((await legRes.json()).notes.length, 1);
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('v3.0.24 tools-panel sends POST + CSRF + JSON body for all source/review mutations and mirrors stay synced', () => {
  const html = buildToolsPanelHtml();
  assert.doesNotMatch(html, /fetch\('\/api\/studio\/sources\?action=/);
  assert.doesNotMatch(html, /loadReviewNotes\('\?action=/);
  assert.match(html, /\{\s*action:\s*'removeKazumi'/);
  assert.match(html, /\{\s*action:\s*'addAudio'/);
  assert.match(html, /\{\s*action:\s*'addKazumi'/);
  assert.match(html, /loadReviewNotes\(\{\s*action:\s*'clear'\s*\}\)/);

  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }
});
