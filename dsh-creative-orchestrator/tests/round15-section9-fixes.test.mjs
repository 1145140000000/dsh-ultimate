import test from 'node:test';
import assert from 'node:assert/strict';

import { buildBlenderPythonScript } from '../lib/blender-renderer.js';
import {
  OFFICIAL_AUDIO_SOURCES,
  OFFICIAL_KAZUMI_RULES_REPO,
  validateAudioSourcePlugin,
  normalizeMusicFreePluginsManifest,
  validateKazumiRule,
  createMediaSourceRegistry,
  runSafeVideoMetadataProbe,
} from '../lib/media-sources.js';

test('R15-1: Blender script generator guards scene.node_tree for Blender 5.x compositor', () => {
  for (const preset of ['prism-refraction-hero', 'chrome-orb-studio']) {
    const out = buildBlenderPythonScript({
      preset,
      engine: 'BLENDER_EEVEE',
      enableCompositor: true,
      width: 640,
      height: 360,
      fps: 24,
      durationSec: 1,
    });
    const script = out.pythonScript || out.script || '';
    assert.ok(script.length > 0, `expected generated python script for ${preset}`);
    assert.match(script, /bpy\.app\.version\s*<\s*\(5,\s*0,\s*0\)/, 'must branch on Blender version');
    assert.match(script, /compositing_node_group/, 'must check Blender 5.x compositing_node_group');
    assert.match(script, /\[DSH_COMPOSITOR_SKIPPED\]/, 'must warn cleanly when compositor API unavailable');
    assert.doesNotMatch(script, /tree\s*=\s*scene\.node_tree\b/, 'must not emit unguarded tree = scene.node_tree');
  }
});

test('R15-2: MusicFree official plugins.json format is accepted and malformed entries fail', () => {
  const manifest = {
    desc: 'Official MusicFree plugins',
    plugins: [
      { name: 'TestSource', url: 'https://example.com/musicfree/plugin.js', version: '0.2.1' },
    ],
  };
  const norm = normalizeMusicFreePluginsManifest(manifest);
  assert.equal(norm.ok, true);
  assert.equal(norm.executionScope, 'registry-only');
  assert.equal(norm.plugins.length, 1);
  assert.equal(norm.plugins[0].format, 'musicfree');
  assert.equal(norm.plugins[0].sourceUrl, 'https://example.com/musicfree/plugin.js');
  assert.equal(norm.plugins[0].executionScope, 'registry-only');

  const badHttp = validateAudioSourcePlugin({ name: 'Bad', url: 'http://insecure.example/p.js', version: '1.0.0' });
  assert.equal(badHttp.ok, false);
  const badEmpty = validateAudioSourcePlugin({ name: 'NoUrl', url: '' });
  assert.equal(badEmpty.ok, false);
  const badManifest = normalizeMusicFreePluginsManifest({ desc: 'broken' });
  assert.equal(badManifest.ok, false);
});

test('R15-3: MusicFree/LX and Kazumi registries expose honest executionScope labels', () => {
  for (const s of OFFICIAL_AUDIO_SOURCES) {
    assert.equal(s.executionScope, 'registry-only');
    assert.ok(s.capabilitiesNote);
  }
  assert.equal(OFFICIAL_KAZUMI_RULES_REPO.executionScope, 'rule-validation-and-registry-only');
  assert.ok(OFFICIAL_KAZUMI_RULES_REPO.capabilitiesNote);

  const reg = createMediaSourceRegistry().snapshot();
  assert.equal(reg.audioExecutionScope, 'registry-only');
  assert.equal(reg.kazumiExecutionScope, 'rule-validation-and-registry-only');

  const kaz = validateKazumiRule({
    name: 'AGE',
    version: '1.6',
    api: 5,
    baseURL: 'https://www.agedm.io/',
    searchURL: 'https://www.agedm.io/search?query=@keyword',
    searchList: '//div',
    searchName: './/a',
    searchResult: './/a/@href',
  });
  assert.equal(kaz.ok, true);
  assert.equal(kaz.executionScope, 'rule-validation-and-registry-only');
});

test('R15-4: runSafeVideoMetadataProbe returns sanitized stderrTail on failure', async () => {
  const fakeRunner = (_bin, _args, _opts, cb) => {
    const err = new Error('Command failed');
    err.code = 1;
    cb(
      err,
      '',
      'line1\nWARNING: https://user:secret@example.com/x\nERROR: [youtube] abc: This video is unavailable\n',
    );
  };
  const res = await runSafeVideoMetadataProbe({
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    runner: fakeRunner,
  });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'probe-failed');
  assert.ok(res.stderrTail, 'expected stderrTail on probe-failed');
  assert.match(res.stderrTail, /This video is unavailable/);
  assert.doesNotMatch(res.stderrTail, /user:secret/, 'must redact embedded credentials');
});
