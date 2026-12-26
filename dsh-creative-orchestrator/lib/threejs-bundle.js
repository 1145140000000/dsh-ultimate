/**
 * Bundled Three.js (r147 UMD) asset loader for DSH Creative Orchestrator.
 *
 * Expects official `three@0.147.0` (`build/three.min.js`) placed at:
 *   dsh-creative-orchestrator/assets/libs/three-0.147.0.min.js
 * with MIT LICENSE alongside it. Caller-supplied `project.threeBundle` always
 * takes precedence and is never overwritten.
 */

import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export const BUNDLED_THREE_REVISION = '147'
export const BUNDLED_THREE_ASSET_PATH = join(__dirname, '..', 'assets', 'libs', 'three-0.147.0.min.js')

const bundleCache = new Map()

export function hasBundledThreeBundle(assetPath = BUNDLED_THREE_ASSET_PATH) {
  return existsSync(assetPath)
}

export async function loadBundledThreeBundle(assetPath = BUNDLED_THREE_ASSET_PATH) {
  if (bundleCache.has(assetPath)) return bundleCache.get(assetPath)
  if (!existsSync(assetPath)) {
    throw new Error(
      `Bundled Three.js r${BUNDLED_THREE_REVISION} asset not found at ${assetPath}. ` +
      `Run scripts/bootstrap-motion-libs.mjs or pass project.threeBundle.`
    )
  }
  const text = await readFile(assetPath, 'utf8')
  bundleCache.set(assetPath, text)
  return text
}

export function loadBundledThreeBundleSync(assetPath = BUNDLED_THREE_ASSET_PATH) {
  if (bundleCache.has(assetPath)) return bundleCache.get(assetPath)
  if (!existsSync(assetPath)) {
    throw new Error(
      `Bundled Three.js r${BUNDLED_THREE_REVISION} asset not found at ${assetPath}.`
    )
  }
  const text = readFileSync(assetPath, 'utf8')
  bundleCache.set(assetPath, text)
  return text
}

export function withBundledThree(project = {}, assetPath = BUNDLED_THREE_ASSET_PATH) {
  if (!project || typeof project !== 'object') return project
  if (typeof project.threeBundle === 'string' && project.threeBundle.trim()) {
    return project
  }
  const bundle = loadBundledThreeBundleSync(assetPath)
  return {
    ...project,
    threeBundle: bundle,
    threeRevision: project.threeRevision ?? BUNDLED_THREE_REVISION,
  }
}
