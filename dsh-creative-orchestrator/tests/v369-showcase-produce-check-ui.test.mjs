import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../..')

test('v3.0.69 preset-showcase.html adds 门禁体检 button, #produceCheckPanel, and calls /api/studio/produce-reel safely', () => {
  const a = readFileSync(join(ROOT, 'dsh-creative-orchestrator/ui/preset-showcase.html'), 'utf8')
  const b = readFileSync(join(ROOT, 'ui/preset-showcase.html'), 'utf8')

  assert.equal(
    createHash('sha256').update(a).digest('hex'),
    createHash('sha256').update(b).digest('hex'),
    'preset-showcase.html mirrors must be byte-identical'
  )

  // Both legacy export button and new check button present
  assert.match(a, /data-v304-export="\$\{r\.id\}">导出舞台 HTML<\/button>/)
  assert.match(a, /data-v369-check="\$\{r\.id\}">门禁体检<\/button>/)
  assert.match(a, /id="produceCheckPanel"/)
  assert.match(a, /fetch\('\/api\/studio\/produce-reel'/)
  assert.match(a, /x-dsh-csrf-token/)
  assert.match(a, /复制抓帧命令/)
  assert.match(a, /replaceChildren\(\)/)
  assert.match(a, /textContent/)

  // Zero external CDN
  assert.doesNotMatch(a, /https?:\/\/(?:cdn\.|unpkg\.com|jsdelivr\.net|cdnjs\.)/i)
})

test('v3.0.69 audit-innerhtml confirms zero new needs-review findings in preset-showcase.html (<= 5)', () => {
  const out = execFileSync('node', [join(ROOT, 'scripts/audit-innerhtml.mjs'), '--json'], {
    encoding: 'utf8',
    timeout: 15000,
  })
  const parsed = JSON.parse(out)
  const showcaseStats = parsed?.summary?.byFile?.['dsh-creative-orchestrator/ui/preset-showcase.html']
  assert.ok(showcaseStats, 'expected preset-showcase.html entry in audit-innerhtml summary')
  assert.ok(
    showcaseStats.needsReview <= 5,
    `expected needsReview <= 5 in preset-showcase.html, got ${showcaseStats.needsReview}`
  )
})
