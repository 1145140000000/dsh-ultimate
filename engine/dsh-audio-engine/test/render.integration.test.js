'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const {
  AudioEditor,
  createProject,
  createTrack,
  addTrack,
  appendSequence
} = require('../src');

function hasBinary(name) {
  return spawnSync(name, ['-version'], { stdio: 'ignore' }).status === 0;
}

const canRunFfmpeg = hasBinary('ffmpeg') && hasBinary('ffprobe');

test('renders a real trimmed, crossfaded stereo WAV with FFmpeg', { skip: !canRunFfmpeg }, async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-audio-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const a = path.join(dir, 'a.wav');
  const b = path.join(dir, 'b.wav');
  const out = path.join(dir, 'mix.wav');

  for (const [file, frequency, sampleRate, channels] of [[a, 440, 48000, 2], [b, 880, 44100, 1]]) {
    const result = spawnSync('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'lavfi', '-i', `sine=frequency=${frequency}:duration=1.2`,
      '-ar', String(sampleRate), '-ac', String(channels), file
    ], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  }

  const editor = new AudioEditor();
  const info = await editor.probe(a);
  assert.ok(info.duration >= 1.19 && info.duration <= 1.21);

  let project = createProject({ name: 'integration', sampleRate: 48000 });
  project = addTrack(project, createTrack({ id: 'main', name: 'Main' }));
  project = appendSequence(project, 'main', [
    { id: 'first', source: a, sourceIn: 0.1, sourceOut: 1.1 },
    { id: 'second', source: b, sourceIn: 0.1, sourceOut: 1.1 }
  ], { crossfade: 0.2 });

  const rendered = await editor.render(project, out);
  assert.equal(rendered.codec, 'pcm_s24le');
  assert.ok(rendered.sizeBytes > 1000);
  const outputInfo = await editor.probe(out);
  assert.equal(outputInfo.channels, 2);
  assert.ok(Math.abs(outputInfo.duration - 1.8) < 0.03);

  const projectFile = path.join(dir, 'edit.dsh-audio.json');
  const stemFile = path.join(dir, 'voice-stem.wav');
  await editor.saveProject(project, projectFile);
  const restored = await editor.loadProject(projectFile);
  assert.equal(restored.tracks[0].clips.length, 2);
  const stem = await editor.renderTrack(restored, 'main', stemFile);
  assert.ok(Math.abs(stem.duration - rendered.duration) < 1e-9);
  assert.ok((await editor.probe(stemFile)).duration > 1.75);
  await assert.rejects(editor.render(project, out, { overwrite: false }), /Output already exists/);
  const callbackResult = await editor.render(project, path.join(dir, 'callback.wav'), {
    onComplete: async () => { throw new Error('callback test'); }
  });
  assert.match(callbackResult.callbackWarning, /callback test/);

  const autoClip = await editor.makeClip(a, { sourceIn: 0.2, fadeIn: 0.1 });
  assert.ok(Math.abs(autoClip.sourceOut - info.duration) < 1e-6);
});
