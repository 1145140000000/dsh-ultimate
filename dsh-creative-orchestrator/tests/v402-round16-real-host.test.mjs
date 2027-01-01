// Round 16 real-Harness REG verification regression guards.
// Real-host evidence (DeepSeek Harness headless, 2026-12-30) is recorded
// in SECURITY-BOUNDARY-CLOSURE.md. The first real-host run exposed a
// reproducible defect class: orchestrator imports named exports from
// what were then sibling packages (svg-motion / atomstudy); version drift
// made activation fail before any registration. Those are now builtin
// modules (modules/{svg-motion,atomstudy}) in the single package; this
// test pins the builtin-module named-import surface so drift fails in
// CI, not on host, and asserts no import points at the deleted
// standalone package directories.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pkgRoot = join(here, '..')
const repoRoot = join(pkgRoot, '..')

function siblingImports() {
  const found = []
  const files = [join(pkgRoot, 'index.js')]
  for (const name of readdirSync(join(pkgRoot, 'lib'))) {
    if (name.endsWith('.js')) files.push(join(pkgRoot, 'lib', name))
  }
  const re = /import\s*\{([^}]+)\}\s*from\s*'((?:\.\/|\.\.\/)modules\/[^']+)'/gs
  const deletedRe = /(?:\.\.\/)+(?:dsh-svg-motion|dsh-atomstudy)\//g
  for (const file of files) {
    const src = readFileSync(file, 'utf8')
    assert.equal(deletedRe.test(src), false,
      `${file} must not import from deleted standalone package dirs`)
    for (const m of src.matchAll(re)) {
      const names = m[1].split(',').map(s => s.trim()).filter(Boolean)
        .map(s => s.split(/\s+as\s+/)[0].trim())
      found.push({ file, spec: m[2], names })
    }
  }
  return found
}

test('R16 builtin-module named imports resolve against modules/', async () => {
  const imports = siblingImports()
  assert.ok(imports.length >= 3, `expected builtin-module imports, got ${imports.length}`)
  for (const { file, spec, names } of imports) {
    const target = join(dirname(file), spec)
    const mod = await import(pathToFileURL(target).href)
    for (const name of names) {
      assert.ok(name in mod, `${spec} does not export ${name}`)
    }
  }
})

test('R16 closure doc records real-host REG evidence and residuals', () => {
  const doc = readFileSync(join(repoRoot, 'SECURITY-BOUNDARY-CLOSURE.md'), 'utf8')
  for (const id of ['REG-01', 'REG-03', 'REG-05']) {
    assert.ok(doc.includes(id), `closure doc missing ${id}`)
  }
  assert.ok(doc.includes('child-process/browser network'),
    'residual must stay explicitly named')
  assert.ok(doc.includes('local_inventory_only'),
    'inventory trust level must stay explicitly named')
})
