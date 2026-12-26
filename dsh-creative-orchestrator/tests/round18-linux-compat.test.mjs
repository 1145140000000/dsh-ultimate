import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { resolveChromiumExecutable } from '../lib/chromium-discovery.js';
import { probeLinuxEnhanceTools } from '../lib/linux-enhance-bridge.js';
import { runStudioDoctor } from '../lib/studio-doctor.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

function walkFiles(dir, skipDirs = new Set(['.git', 'node_modules', '__pycache__'])) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, skipDirs));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

test('R18-1: resolveChromiumExecutable supports CHROMIUM_PATH/CHROME_BIN/CHROME_PATH and Playwright chrome-linux64/chrome', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r18-chrome-'));
  const saved = {
    DSH_CHROMIUM_PATH: process.env.DSH_CHROMIUM_PATH,
    CHROMIUM_PATH: process.env.CHROMIUM_PATH,
    CHROME_BIN: process.env.CHROME_BIN,
    CHROME_PATH: process.env.CHROME_PATH,
    CHROME: process.env.CHROME,
    PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH,
  };
  try {
    delete process.env.DSH_CHROMIUM_PATH;
    delete process.env.CHROMIUM_PATH;
    delete process.env.CHROME_BIN;
    delete process.env.CHROME_PATH;
    delete process.env.CHROME;
    delete process.env.PLAYWRIGHT_BROWSERS_PATH;

    const fakeBin = path.join(tmp, 'my-chrome');
    fs.writeFileSync(fakeBin, '#!/bin/sh\nexit 0\n', { mode: 0o755 });

    for (const envName of ['CHROMIUM_PATH', 'CHROME_BIN', 'CHROME_PATH']) {
      process.env[envName] = fakeBin;
      assert.equal(resolveChromiumExecutable(), fakeBin, `failed to resolve via ${envName}`);
      delete process.env[envName];
    }

    const pwDir = path.join(tmp, 'pw', 'chromium-99999', 'chrome-linux64');
    fs.mkdirSync(pwDir, { recursive: true });
    const pwChrome = path.join(pwDir, 'chrome');
    fs.writeFileSync(pwChrome, '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(tmp, 'pw');
    const resolvedExplicit = resolveChromiumExecutable(pwChrome);
    assert.equal(resolvedExplicit, pwChrome);
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('R18-2: all .sh scripts use LF line endings and pass bash -n', () => {
  const shFiles = walkFiles(repoRoot).filter((f) => f.endsWith('.sh'));
  assert.ok(shFiles.length >= 1, 'expected at least one .sh script');
  for (const f of shFiles) {
    const buf = fs.readFileSync(f);
    assert.equal(buf.includes(Buffer.from('\r\n')), false, `CRLF detected in ${f}`);
    execFileSync('bash', ['-n', f], { stdio: 'pipe' });
  }
});

test('R18-3: no case-mismatched relative imports or hardcoded Windows paths in runtime code', () => {
  const jsFiles = walkFiles(repoRoot).filter((f) => f.endsWith('.js') || f.endsWith('.mjs'));
  const importRe = /(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g;
  const caseIssues = [];
  const winHits = [];

  for (const f of jsFiles) {
    const txt = fs.readFileSync(f, 'utf8');
    let m;
    while ((m = importRe.exec(txt)) !== null) {
      const spec = m[1] || m[2];
      const target = path.resolve(path.dirname(f), spec);
      if (!fs.existsSync(target) && fs.existsSync(path.dirname(target))) {
        const lower = path.basename(target).toLowerCase();
        const found = fs.readdirSync(path.dirname(target)).filter((x) => x.toLowerCase() === lower);
        if (found.length) caseIssues.push(`${f}: ${spec} -> ${found.join(',')}`);
      }
    }
    if (!f.includes(`${path.sep}tests${path.sep}`) && path.basename(f) !== 'ae-worker-server.mjs') {
      if (txt.includes('C:\\\\') || txt.includes('AppData') || txt.includes('path.win32')) {
        winHits.push(f);
      }
    }
  }
  assert.deepEqual(caseIssues, [], `case-mismatched imports: ${caseIssues.join('; ')}`);
  assert.deepEqual(winHits, [], `hardcoded Windows paths in runtime code: ${winHits.join('; ')}`);
});

test('R18-4: linux-enhance-bridge probeLinuxEnhanceTools cleanly reports available vs missing optional tools', () => {
  const probe = probeLinuxEnhanceTools({
    overrides: {
      natron: '/definitely/nonexistent/NatronRenderer',
      'rife-ncnn-vulkan': '/definitely/nonexistent/rife-ncnn-vulkan',
    },
  });
  assert.equal(probe.platform, process.platform);
  assert.ok(probe.totalCount >= 8);
  assert.equal(probe.tools.natron.available, false);
  assert.equal(probe.tools.natron.status, 'optional-missing');
  assert.equal(probe.tools['rife-ncnn-vulkan'].available, false);
  assert.equal(typeof probe.tools.ffmpeg.available, 'boolean');
  assert.equal(typeof probe.tools.python3.available, 'boolean');
});

test('R18-5: studio-doctor exposes linuxCompat diagnostics and UI files include Linux CJK fallbacks', async () => {
  const doc = await runStudioDoctor({ pipelineMode: 'guided' });
  assert.ok(doc.linuxCompat && typeof doc.linuxCompat === 'object');
  assert.equal(doc.linuxCompat.platform, process.platform);
  assert.equal(typeof doc.linuxCompat.cjkFontsDetected, 'boolean');
  assert.ok(doc.linuxCompat.optionalLinuxTools && typeof doc.linuxCompat.optionalLinuxTools === 'object');

  for (const rel of ['ui/production-dashboard.html', 'ui/preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    const b = fs.readFileSync(path.join(repoRoot, 'dsh-creative-orchestrator', rel), 'utf8');
    assert.equal(a, b, `mirror mismatch for ${rel}`);
    for (const font of ['Noto Sans CJK SC', 'Source Han Sans SC', 'WenQuanYi Zen Hei', 'Droid Sans Fallback']) {
      assert.ok(a.includes(font), `${rel} missing Linux CJK fallback: ${font}`);
    }
  }
});

import {
  compileAeFxToFfmpegFilters,
  evaluateAeExpression,
  buildLinuxAeEquivalentPipeline,
} from '../lib/linux-enhance-bridge.js';
import { auditPngBuffer } from '../lib/frame-pixel-audit.js';

test('R18-6: compileAeFxToFfmpegFilters executes real FFmpeg AE-style stack (glow+rgbashift+grain+vignette+tmix)', (t) => {
  let hasFfmpeg = false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 3000 });
    hasFfmpeg = true;
  } catch {}
  if (!hasFfmpeg) {
    t.skip('ffmpeg not available in environment');
    return;
  }

  const compiled = compileAeFxToFfmpegFilters({
    motionBlur: { shutterAngle: 180, frames: 3 },
    glow: { sigma: 8, strength: 0.32 },
    chromaticAberration: { rh: 3, bh: -3 },
    filmGrain: { strength: 5 },
    vignette: { angle: 0.42 },
  });
  assert.equal(compiled.ok, true);
  assert.equal(compiled.count, 5);
  assert.match(compiled.filterString, /tmix=frames=3/);
  assert.match(compiled.filterString, /gblur=sigma=8/);
  assert.match(compiled.filterString, /rgbashift=rh=3:bh=-3/);
  assert.match(compiled.filterString, /noise=alls=5/);
  assert.match(compiled.filterString, /vignette=angle=0\.42/);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r18-aefx-'));
  try {
    const outPng = path.join(tmpDir, 'ae_fx_frame.png');
    execFileSync('ffmpeg', [
      '-v', 'error',
      '-f', 'lavfi', '-i', 'testsrc=duration=1:size=160x90:rate=10',
      '-vf', compiled.filterString,
      '-frames:v', '1',
      '-y', outPng,
    ], { timeout: 20_000 });
    const buf = fs.readFileSync(outPng);
    assert.ok(buf.length > 500, 'expected non-empty rendered PNG');
    const pixel = auditPngBuffer(buf);
    assert.ok(pixel.metrics.meanLuminance > 15, `expected non-black frame, got luma=${pixel.metrics.meanLuminance}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R18-7: evaluateAeExpression is deterministic for wiggle, overshoot, spring, loopOut, ease', () => {
  const w1 = evaluateAeExpression('wiggle', { t: 1.25, seed: 77, freq: 3, amp: 12 });
  const w2 = evaluateAeExpression('wiggle', { t: 1.25, seed: 77, freq: 3, amp: 12 });
  assert.equal(w1.ok, true);
  assert.equal(w1.value, w2.value);

  const ov = evaluateAeExpression('overshoot', { t: 0.12, baseValue: 0, targetValue: 100, freq: 3, decay: 4 });
  assert.equal(ov.ok, true);
  assert.ok(Number.isFinite(ov.value));

  const sp = evaluateAeExpression('spring', { t: 0.5, baseValue: 0, targetValue: 100, freq: 3, decay: 2 });
  assert.equal(sp.ok, true);
  assert.ok(sp.value > 50 && sp.value < 150, `unexpected spring value: ${sp.value}`);

  const lp = evaluateAeExpression('loopOut', { t: 5, duration: 4, baseValue: 0, targetValue: 100, loopType: 'cycle' });
  assert.equal(lp.ok, true);
  assert.equal(lp.value, 25);

  const ez = evaluateAeExpression('ease', { t: 2, duration: 4, baseValue: 0, targetValue: 100 });
  assert.equal(ez.ok, true);
  assert.ok(ez.value > 0 && ez.value < 100);

  assert.equal(evaluateAeExpression('unknownExpr').ok, false);
});

test('R18-8: buildLinuxAeEquivalentPipeline reports honest availableNow matching live binary probe', () => {
  const fakeProbe = {
    platform: 'linux',
    tools: {
      ffmpeg: { available: true },
      blender: { available: false },
      'rife-ncnn-vulkan': { available: false },
      'realesrgan-ncnn-vulkan': { available: false },
      natron: { available: false },
      otio: { available: false },
    },
  };
  const pipe = buildLinuxAeEquivalentPipeline({ fx: { glow: { sigma: 10 } } }, fakeProbe);
  assert.equal(pipe.ok, true);
  assert.equal(pipe.capabilities.length, 8);
  assert.equal(pipe.compiledFx.ok, true);
  const byId = Object.fromEntries(pipe.capabilities.map((c) => [c.id, c]));
  assert.equal(byId['time-remap-optical-flow'].primaryAvailable, false);
  assert.equal(byId['time-remap-optical-flow'].availableNow, true);
  assert.equal(byId['time-remap-optical-flow'].fallbackEngine, 'ffmpeg:minterpolate');
  assert.equal(byId['nle-interchange'].status, 'optional-binary-missing');
  assert.equal(byId['glow-halation-ca-grain'].status, 'native-runnable-now');
});
