import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = join(__dirname, '..', '..')

test('phase19 CI workflow enforces concurrency, required packages, and bpy py_compile', () => {
  const ciPath = join(rootDir, '.github', 'workflows', 'ci.yml')
  const ci = readFileSync(ciPath, 'utf8')
  assert.ok(ci.includes('concurrency:'))
  assert.ok(ci.includes('dsh-creative-orchestrator/package.json'))
  assert.ok(ci.includes('python3 -m py_compile'))
  assert.ok(ci.includes('verify-release.mjs --check-only'))
})

test('phase19 DECISIONS-AND-NON-GOALS.md exists and documents accepted & non-goals sections', () => {
  const docPath = join(rootDir, 'docs', 'DECISIONS-AND-NON-GOALS.md')
  assert.equal(existsSync(docPath), true)
  const text = readFileSync(docPath, 'utf8')
  assert.ok(text.includes('## 已决策（Accepted）'))
  assert.ok(text.includes('## 决定不做（Non-Goals / Rejected）'))
})
