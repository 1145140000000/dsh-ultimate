/**
 * Sculta Pure-Rust B-Rep 3D Modeling Bridge (`sculta-bridge.js`).
 *
 * Connects `wrong-nebula/sculta` (1.7MB Rust / 0.8MB WASM headless CAD/B-rep
 * engine) with DSH's Blender PBR + HDRI renderer:
 *   1. AI writes compact declarative `sculta-Pipe` (e.g. `box | bevel | cut`)
 *   2. Sculta builds a watertight manifold `.glb` in ~15ms (zero GPU needed)
 *   3. Blender imports the `.glb` via `importGlbPaths` and applies real PBR
 *      image textures, Box-projected UVs, HDRI lighting, and Cycles raytracing.
 */

export function buildScultaMcpServerConfig() {
  return {
    sculta: {
      command: 'npx',
      args: ['-y', '-p', 'sculta-3d', 'sculta-mcp'],
      tools: ['eval', 'inspect', 'tx', 'export'],
    },
  }
}

export function buildScultaPipeScript({
  name = 'dsh_hero_mesh',
  operations = [
    'box(2.2, 1.4, 0.35)',
    'bevel(edges="all", radius=0.06)',
  ],
  exportFormat = 'glb',
  outputPath = 'dsh_hero_mesh.glb',
} = {}) {
  const steps = Array.isArray(operations) && operations.length
    ? operations.map(s => String(s).trim()).filter(Boolean)
    : ['box(1.0, 1.0, 1.0)']
  const pipeExpr = steps.join(' | ')
  return {
    ok: true,
    name,
    pipeExpr,
    exportFormat,
    outputPath,
    cliCommand: `npx -y sculta-3d eval ${JSON.stringify(pipeExpr)} --export ${JSON.stringify(outputPath)}`,
  }
}

import { runProcess } from './process-supervisor.js'

export async function runScultaPipe({
  name = 'dsh_hero_mesh',
  operations = [],
  exportFormat = 'glb',
  outputPath = 'dsh_hero_mesh.glb',
  npxPath = 'npx',
  timeoutMs = 120000,
  processRunner = runProcess,
} = {}) {
  const built = buildScultaPipeScript({ name, operations, exportFormat, outputPath })
  try {
    const res = await processRunner(
      npxPath,
      ['-y', 'sculta-3d', 'eval', built.pipeExpr, '--export', String(outputPath)],
      { timeoutMs },
    )
    return { ...built, executed: true, stdout: res?.stdout || '', stderr: res?.stderr || '' }
  } catch (err) {
    if (err?.code === 'ENOENT' || /ENOENT|not found/i.test(String(err?.message || ''))) {
      return {
        ...built,
        ok: false,
        executed: false,
        status: 'skipped-missing-runtime',
        missingRuntime: 'sculta-3d',
        error: `sculta-3d / npx not found (${npxPath}); install Node.js/npx or run cliCommand manually`,
      }
    }
    throw err
  }
}
