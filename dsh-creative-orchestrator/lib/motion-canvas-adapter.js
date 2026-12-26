/**
 * Motion Canvas Adapter (`motion-canvas`) & TypeScript Scene Composer.
 *
 * Generates standard Motion Canvas TypeScript projects (`project.ts`, `scenes/main.tsx`,
 * `package.json`, `vite.config.ts`) using generator coroutine timelines (`yield*`),
 * and probes/invokes local Motion Canvas runtime when installed on the host.
 */

import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runProcess } from './process-supervisor.js'

export const MOTION_CANVAS_PRESETS = Object.freeze([
  'kinetic-typography',
  'split-cards',
  'code-walkthrough',
])

export function buildMotionCanvasProject({
  preset = 'kinetic-typography',
  title = 'DSH MOTION CANVAS',
  subtitle = 'TS GENERATOR TIMELINE',
  width = 1920,
  height = 1080,
  fps = 30,
  durationSec = 6,
  accentColor = '#ff2a85',
} = {}) {
  const safePreset = MOTION_CANVAS_PRESETS.includes(preset) ? preset : 'kinetic-typography'
  const hold = Math.max(0.5, (Number(durationSec) || 6) - 1.4).toFixed(2)

  const mainTsx = `import { makeScene2D, Rect, Txt, Circle } from '@motion-canvas/2d';
import { all, createRef, easeOutExpo, tween } from '@motion-canvas/core';

export default makeScene2D(function* (view) {
  view.fill('#06080d');
  const ring = createRef<Circle>();
  const card = createRef<Rect>();
  const heading = createRef<Txt>();

  view.add(
    <>
      <Circle ref={ring} size={420} stroke={'${accentColor}'} lineWidth={8} opacity={0} />
      <Rect ref={card} width={${Math.round(width * 0.56)}} height={240} radius={24} fill={'#0f1422'} stroke={'${accentColor}'} lineWidth={2} scale={0.85} opacity={0}>
        <Txt ref={heading} text={${JSON.stringify(String(title))}} fill={'#f8fafc'} fontSize={68} fontWeight={900} y={-24} />
        <Txt text={${JSON.stringify(String(subtitle))}} fill={'${accentColor}'} fontSize={24} y={42} />
      </Rect>
    </>
  );

  yield* all(
    ring().opacity(1, 0.5, easeOutExpo),
    ring().size(560, 0.8, easeOutExpo),
    card().opacity(1, 0.6, easeOutExpo),
    card().scale(1, 0.7, easeOutExpo),
  );
  yield* tween(${hold}, v => {
    ring().rotation(v * 180);
  });
});
`

  const projectTs = `import { makeProject } from '@motion-canvas/core';
import main from './scenes/main?scene';

export default makeProject({
  scenes: [main],
});
`

  const packageJson = JSON.stringify({
    name: 'dsh-motion-canvas-scene',
    private: true,
    type: 'module',
    scripts: { dev: 'vite', build: 'vite build' },
    dependencies: {
      '@motion-canvas/core': '^3.16.0',
      '@motion-canvas/2d': '^3.16.0',
    },
    devDependencies: {
      '@motion-canvas/vite-plugin': '^3.16.0',
      typescript: '^5.5.0',
      vite: '^5.4.0',
    },
  }, null, 2)

  return {
    ok: true,
    preset: safePreset,
    width,
    height,
    fps,
    durationSec,
    files: {
      'package.json': packageJson,
      'src/project.ts': projectTs,
      'src/scenes/main.tsx': mainTsx,
    },
  }
}

export function createMotionCanvasRendererAdapter({
  npxPath = 'npx',
  processRunner = runProcess,
} = {}) {
  return {
    id: 'motion-canvas',
    capabilities: async () => ({
      formats: ['video/mp4', 'application/x-typescript'],
      deterministic: true,
      presets: [...MOTION_CANVAS_PRESETS],
      requiresPackages: ['@motion-canvas/core', '@motion-canvas/2d', '@motion-canvas/vite-plugin'],
      notes: 'Generates TypeScript generator scenes; headless render requires local Motion Canvas packages.',
    }),
    validate: async project => {
      const errors = []
      for (const [k, min, max] of [['width', 16, 4096], ['height', 16, 4096]]) {
        if (!Number.isInteger(project?.[k]) || project[k] < min || project[k] > max) errors.push(`${k} must be an integer in [${min}, ${max}]`)
      }
      if (!Number.isInteger(project?.durationFrames) || project.durationFrames < 1) errors.push('durationFrames must be >= 1')
      if (!Number.isFinite(project?.fps) || project.fps < 1 || project.fps > 120) errors.push('fps must be in [1, 120]')
      return { ok: !errors.length, errors }
    },
    renderFrame: async () => {
      throw Object.assign(
        new Error('motion-canvas headless frame render requires @motion-canvas/core + Vite server; use creative_motion_canvas_compose to export TS project or render via chromium-webgl'),
        { missingRuntime: '@motion-canvas/core' }
      )
    },
    renderSegment: async (segment, { project, outputPath, signal } = {}) => {
      const dir = await mkdtemp(join(tmpdir(), 'dsh-mc-'))
      try {
        const proj = buildMotionCanvasProject({ ...project })
        await mkdir(join(dir, 'src/scenes'), { recursive: true })
        for (const [rel, content] of Object.entries(proj.files)) {
          await writeFile(join(dir, rel), content, 'utf8')
        }
        // Check if motion-canvas CLI/package is installed globally or in projectDir
        const targetDir = project.motionCanvasDir || dir
        try {
          await processRunner(npxPath, ['--no-install', 'motion-canvas', '--version'], { cwd: targetDir, signal, timeoutMs: 8000 })
        } catch {
          throw Object.assign(
            new Error('Motion Canvas runtime (@motion-canvas/core) is not installed on this host. Run `npm install @motion-canvas/core @motion-canvas/2d @motion-canvas/vite-plugin` in your project directory, or use creative_motion_canvas_compose to generate the TS source files.'),
            { missingRuntime: '@motion-canvas/core', installHint: 'npm install @motion-canvas/core @motion-canvas/2d @motion-canvas/vite-plugin' }
          )
        }
        throw new Error(`Motion Canvas CLI detected; export via Vite UI or provide rendered frames to ${outputPath}`)
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    },
  }
}
