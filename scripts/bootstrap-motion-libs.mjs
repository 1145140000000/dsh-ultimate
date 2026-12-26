#!/usr/bin/env node
import { bootstrapMotionLibraries, listMotionLibraries, MOTION_LIBRARY_CATALOG } from '../dsh-creative-orchestrator/lib/motion-libs.js'

const args = process.argv.slice(2)
const wantStatus = args.includes('--status')
const libsArg = args.find(a => a.startsWith('--libs='))
const ids = libsArg
  ? libsArg.slice('--libs='.length).split(',').map(s => s.trim()).filter(Boolean)
  : Object.keys(MOTION_LIBRARY_CATALOG)

if (wantStatus) {
  console.log(JSON.stringify(listMotionLibraries(), null, 2))
  process.exit(0)
}

console.log(`Bootstrapping pinned motion libraries: ${ids.join(', ')}`)
const out = await bootstrapMotionLibraries({ ids })
console.log(JSON.stringify(out, null, 2))
if (!out.ok) {
  console.error('Some libraries failed to download. Check network access or CDN availability.')
  process.exit(1)
}
