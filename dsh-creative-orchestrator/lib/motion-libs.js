/**
 * Multi-Library Motion Asset Registry & Bootstrapper.
 * Supports pinned browser UMD bundles for Three.js r147 (core + postprocessing),
 * Anime.js, Lottie-web, Matter.js, Rough.js, and GSAP in `assets/libs/`.
 * Works offline once populated, and includes `bootstrapMotionLibraries()` for
 * normal-internet hosts to fetch, record SHA-256 into manifest.json, and verify
 * against `expectedSha256` when pinned on a catalog entry.
 */
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { guardedFetchAdapter } from './egress-guard.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const MOTION_LIBS_DIR = join(__dirname, '..', 'assets', 'libs')
const requireFromPkg = createRequire(import.meta.url)

const NPM_ENTRY_MAP = {
  three: 'three/build/three.module.js',
  animejs: 'animejs/lib/anime.min.js',
  'lottie-web': 'lottie-web/build/player/lottie.min.js',
  'matter-js': 'matter-js/build/matter.min.js',
  roughjs: 'roughjs/bundled/rough.js',
  gsap: 'gsap/dist/gsap.min.js',
}

export function resolveNodeModulesPath(id) {
  const target = (typeof id === 'string' && Object.prototype.hasOwnProperty.call(NPM_ENTRY_MAP, id)) ? NPM_ENTRY_MAP[id] : null
  if (!target) return null
  try {
    return requireFromPkg.resolve(target)
  } catch {
    return null
  }
}

export const MOTION_LIBRARY_CATALOG = Object.freeze({
  three: {
    id: 'three',
    name: 'Three.js (UMD r147)',
    version: '0.147.0',
    revision: '147',
    license: 'MIT',
    globalName: 'THREE',
    filename: 'three-0.147.0.min.js',
    url: 'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js',
    licenseUrl: 'https://cdn.jsdelivr.net/npm/three@0.147.0/LICENSE',
    role: '3D WebGL scene, PBR materials, lights, fog, and GPU particles',
  },
  'three-postprocessing': {
    id: 'three-postprocessing',
    name: 'Three.js r147 Post-Processing Chain',
    version: '0.147.0',
    revision: '147',
    license: 'MIT',
    globalName: 'THREE.EffectComposer',
    filename: 'three-0.147.0-postprocessing.min.js',
    parts: [
      'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/shaders/CopyShader.js',
      'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/shaders/LuminosityHighPassShader.js',
      'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/postprocessing/EffectComposer.js',
      'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/postprocessing/RenderPass.js',
      'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/postprocessing/ShaderPass.js',
      'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/postprocessing/UnrealBloomPass.js',
    ],
    role: 'EffectComposer, RenderPass, ShaderPass, and UnrealBloomPass glow chain',
  },
  animejs: {
    id: 'animejs',
    name: 'Anime.js',
    version: '3.2.2',
    license: 'MIT',
    globalName: 'anime',
    filename: 'anime-3.2.2.min.js',
    url: 'https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.min.js',
    role: 'Precision SVG morphing, line drawing, and staggered timeline choreography',
  },
  'lottie-web': {
    id: 'lottie-web',
    name: 'Lottie-Web',
    version: '5.12.2',
    license: 'MIT',
    globalName: 'lottie',
    filename: 'lottie-5.12.2.min.js',
    url: 'https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie.min.js',
    role: 'Deterministic frame-by-frame playback of After Effects Bodymovin JSON animations',
  },
  'matter-js': {
    id: 'matter-js',
    name: 'Matter.js',
    version: '0.20.0',
    license: 'MIT',
    globalName: 'Matter',
    filename: 'matter-0.20.0.min.js',
    url: 'https://cdn.jsdelivr.net/npm/matter-js@0.20.0/build/matter.min.js',
    role: '2D rigid-body physics, collisions, springs, and gravity kinetic typography',
  },
  roughjs: {
    id: 'roughjs',
    name: 'Rough.js',
    version: '4.6.6',
    license: 'MIT',
    globalName: 'rough',
    filename: 'rough-4.6.6.js',
    url: 'https://cdn.jsdelivr.net/npm/roughjs@4.6.6/bundled/rough.js',
    role: 'Hand-drawn / architectural sketch vector graphics on Canvas and SVG',
  },
  gsap: {
    id: 'gsap',
    name: 'GSAP Core',
    version: '3.12.5',
    license: 'Standard GSAP No-Charge License',
    globalName: 'gsap',
    filename: 'gsap-3.12.5.min.js',
    url: 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js',
    role: 'Timeline sequencing and ultra-smooth easing curves',
  },
})

export function sha256Hex(content) {
  return createHash('sha256').update(content).digest('hex')
}

export function listMotionLibraries(libsDir = MOTION_LIBS_DIR) {
  const items = Object.values(MOTION_LIBRARY_CATALOG).map(entry => {
    const assetFile = join(libsDir, entry.filename)
    const npmFile = resolveNodeModulesPath(entry.id)
    const nodeModulesPath = npmFile && existsSync(npmFile) ? npmFile : null
    let installed = false
    let bytes = null
    let sha256 = null
    if (existsSync(assetFile)) {
      try {
        if (statSync(assetFile).isFile()) {
          const buf = readFileSync(assetFile)
          installed = true
          bytes = buf.byteLength
          sha256 = sha256Hex(buf)
        }
      } catch {
        installed = false
      }
    }
    const offlineReady = Boolean(installed || nodeModulesPath)
    return {
      ...entry,
      installed,
      offlineReady,
      filePath: assetFile,
      bytes,
      sha256,
      nodeModulesPath,
      fallbackAvailable: Boolean(nodeModulesPath),
    }
  })
  const threeEntry = items.find(i => i.id === 'three')
  const offlineReadyCount = items.filter(i => i.offlineReady).length
  return {
    ok: true,
    libsDir,
    installedCount: items.filter(i => i.installed).length,
    offlineReadyCount,
    totalCount: items.length,
    threeOfflineReady: Boolean(threeEntry?.offlineReady),
    allOfflineReady: offlineReadyCount === items.length,
    offlineHint: threeEntry?.offlineReady
      ? 'Three.js is available offline via local assets/libs or node_modules.'
      : 'Three.js is not bundled offline (threeBundled=false). Populate assets/libs via bootstrapMotionLibraries() or install npm package "three".',
    libraries: items,
  }
}

export async function loadMotionLibraryBundle(id, libsDir = MOTION_LIBS_DIR) {
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(MOTION_LIBRARY_CATALOG, id)) {
    throw new Error(`Unknown motion library: ${id}`)
  }
  const spec = MOTION_LIBRARY_CATALOG[id]
  const assetFile = join(libsDir, spec.filename)
  const npmFile = resolveNodeModulesPath(id)
  const filePath = existsSync(assetFile) ? assetFile : (npmFile || assetFile)
  if (!existsSync(filePath)) {
    throw new Error(`Motion library '${id}' is not installed at ${filePath}. Run scripts/bootstrap-motion-libs.mjs first.`)
  }
  return readFile(filePath, 'utf8')
}

export async function bootstrapMotionLibraries({
  ids = Object.keys(MOTION_LIBRARY_CATALOG),
  libsDir = MOTION_LIBS_DIR,
  fetchFn = null,
} = {}) {
  if (!fetchFn) fetchFn = guardedFetchAdapter({ purpose: 'motion-libs', timeoutMs: 60000, maxBodyBytes: 32 * 1024 * 1024 })
  await mkdir(libsDir, { recursive: true })
  const results = []
  for (const id of ids) {
    const spec = (typeof id === 'string' && Object.prototype.hasOwnProperty.call(MOTION_LIBRARY_CATALOG, id)) ? MOTION_LIBRARY_CATALOG[id] : null
    if (!spec) {
      results.push({ id, ok: false, error: `unknown library id: ${id}` })
      continue
    }
    try {
      let body = ''
      if (Array.isArray(spec.parts) && spec.parts.length) {
        const chunks = []
        for (const partUrl of spec.parts) {
          const res = await fetchFn(partUrl)
          if (!res?.ok) throw new Error(`HTTP ${res?.status || 'ERR'} fetching ${partUrl}`)
          chunks.push(`/* ${partUrl} */\n` + (await res.text()))
        }
        body = chunks.join('\n;\n')
      } else {
        const res = await fetchFn(spec.url)
        if (!res?.ok) throw new Error(`HTTP ${res?.status || 'ERR'} fetching ${spec.url}`)
        body = await res.text()
      }
      if (!body || body.length < 64) {
        throw new Error(`downloaded bundle for ${id} is unexpectedly small (${body?.length || 0} bytes)`)
      }
      const sha256 = sha256Hex(body)
      if (spec.expectedSha256 && sha256 !== spec.expectedSha256) {
        throw new Error(`SHA-256 mismatch for ${id}: expected ${spec.expectedSha256}, got ${sha256}`)
      }
      const targetPath = join(libsDir, spec.filename)
      await writeFile(targetPath, body, 'utf8')
      const st = await stat(targetPath)
      if (spec.licenseUrl) {
        try {
          const licRes = await fetchFn(spec.licenseUrl)
          if (licRes?.ok) {
            await writeFile(join(libsDir, `${id}-LICENSE.txt`), await licRes.text(), 'utf8')
          }
        } catch {
          // Optional license fetch failure should not block verified bundle write
        }
      }
      results.push({
        id,
        ok: true,
        version: spec.version,
        filename: spec.filename,
        bytes: st.size,
        sha256,
        sourceUrl: spec.url || spec.parts[0],
      })
    } catch (error) {
      results.push({ id, ok: false, error: error?.message || String(error) })
    }
  }
  const manifest = {
    updatedAt: new Date().toISOString(),
    libraries: results.filter(r => r.ok),
  }
  await writeFile(join(libsDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8')
  return {
    ok: results.every(r => r.ok),
    libsDir,
    results,
  }
}

export async function composeLibrarySceneHtml({
  libs = ['animejs'],
  width = 1280,
  height = 720,
  background = '#06080D',
  sceneScript = '',
  libsDir = MOTION_LIBS_DIR,
} = {}) {
  const scripts = []
  for (const id of libs) {
    const code = await loadMotionLibraryBundle(id, libsDir)
    scripts.push(`<script>${code.replace(/<\/script/gi, '<\\/script')}</script>`)
  }
  const safeScene = String(sceneScript || '').replace(/<\/script/gi, '<\\/script')
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:${background};}</style></head><body><canvas id="stage" width="${width}" height="${height}"></canvas>${scripts.join('\n')}<script>${safeScene}</script></body></html>`
}
