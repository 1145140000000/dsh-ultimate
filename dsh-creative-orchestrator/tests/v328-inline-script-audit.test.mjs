import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

function validateInlineScripts(label, html) {
  assert.equal(typeof html, 'string', `${label} must produce an HTML string`);
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  let count = 0;
  for (const m of html.matchAll(re)) {
    const attrs = m[1] || '';
    const code = m[2] || '';
    if (!code.trim() || /\bsrc=/.test(attrs)) continue;
    count++;
    const isMod = /type\s*=\s*["']module["']/i.test(attrs);
    if (isMod) {
      execFileSync(process.execPath, ['--input-type=module', '--check'], { input: code, stdio: 'pipe' });
    } else {
      new vm.Script(code, { filename: `${label}#script${count}` });
    }
  }
  return count;
}

test('v3.0.28 static HTML pages have 100% valid inline scripts and byte-identical dual mirrors', () => {
  let total = 0;
  for (const rel of ['dsh-creative-orchestrator/modules/atomstudy/webui/index.html', 'ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const html = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    const n = validateInlineScripts(rel, html);
    assert.ok(n > 0, `${rel} expected at least 1 inline script`);
    total += n;
  }
  assert.ok(total >= 3);

  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }
});

test('v3.0.28 all core HTML generators emit syntactically valid inline <script> blocks (incl. </script> injection payloads)', async () => {
  const evilTitle = "Test\\n');alert(1);//</script>";
  const generators = [
    ['effects-showcase', async () => (await import('../lib/effects-showcase.js')).buildEffectsShowcaseHtml()],
    ['tools-panel', async () => (await import('../lib/tools-panel.js')).buildToolsPanelHtml()],
    ['frame-review-annotator', async () => (await import('../lib/frame-review-annotator.js')).renderFrameReviewPageHtml({ videoUrl: 'https://example.com/v.mp4', videoLabel: evilTitle })],
    ['hybrid-3d-compositor', async () => (await import('../lib/hybrid-3d-compositor.js')).composeHybrid3dPopoutHtml({})],
    ['kinetic-primitives:glsl', async () => (await import('../lib/kinetic-primitives.js')).buildGlslShaderHtml({})],
    ['kinetic-primitives:os-tunnel', async () => (await import('../lib/kinetic-primitives.js')).buildOsWindowTunnelHtml({})],
    ['kinetic-primitives:split-grid', async () => (await import('../lib/kinetic-primitives.js')).buildSplitGridHtml({})],
    ['sequence-composer', async () => (await import('../lib/sequence-composer.js')).buildSequenceTimelineHtml({ scenes: [{ id: 's1', durationSec: 2, html: '<div>ok</div>' }] })],
    ['design-engineer', async () => (await import('../lib/design-engineer.js')).composeAppleMotionHtml({})],
    ['stage-scaffold', async () => {
      const m = await import('../lib/stage-scaffold.js');
      return m.buildScaffoldStageHtml(m.listShowcaseRecipes()[0], { title: evilTitle });
    }],
    ['see-through-bridge', async () => (await import('../lib/see-through-bridge.js')).buildParallaxStageHtml([{ src: 'https://example.com/a.png', depth: 0.2 }])],
    ['style-showcase-composer', async () => {
      const m = await import('../lib/style-showcase-composer.js');
      const fn = Object.values(m).find(x => typeof x === 'function' && /html/i.test(x.name));
      return fn({});
    }],
    ['image-code-reconstructor', async () => {
      const m = await import('../lib/image-code-reconstructor.js');
      const fn = Object.values(m).find(x => typeof x === 'function' && /html/i.test(x.name));
      return fn({});
    }],
    ['visual-narrative-composer', async () => (await import('../lib/visual-narrative-composer.js')).composeVisualNarrativeHtml({ shots: [{ id: 's1', durationSec: 2, visualMode: 'headline', title: 'Test' }] })],
  ];

  let totalScripts = 0;
  for (const [label, fn] of generators) {
    const res = await fn();
    const html = typeof res === 'string' ? res : res?.html;
    totalScripts += validateInlineScripts(label, html);
  }
  assert.ok(totalScripts >= 14, `Expected >= 14 verified inline scripts, got ${totalScripts}`);
});
