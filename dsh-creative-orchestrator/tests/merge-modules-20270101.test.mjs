import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildComponentSceneHtml } from '../lib/remotion-style-components.js'
import { createModuleConfigStore } from '../lib/module-config-store.js'

const root = new URL('../../', import.meta.url).pathname

test('atomstudy/svg-motion are builtin modules, not standalone packages', () => {
  assert.equal(existsSync(join(root, 'dsh-atomstudy')), false)
  assert.equal(existsSync(join(root, 'dsh-svg-motion')), false)
  assert.equal(existsSync(join(root, 'dsh-creative-orchestrator/modules/atomstudy/index.js')), true)
  assert.equal(existsSync(join(root, 'dsh-creative-orchestrator/modules/svg-motion/index.js')), true)
  assert.equal(existsSync(join(root, 'dsh-creative-orchestrator/modules/atomstudy/package.json')), false)
  assert.equal(existsSync(join(root, 'dsh-creative-orchestrator/modules/svg-motion/cordis.patch.yml')), false)
  const client = readFileSync(join(root, 'dsh-creative-orchestrator/client.js'), 'utf8')
  assert.equal((client.match(/settings\.section/g) || []).length >= 1, true)
  assert.equal(client.includes('label: "atomstudy"'), false)
  assert.equal(client.includes('label: "SVG 动效工坊"'), false)
  assert.equal(client.includes('AtomstudySection'), true)
  assert.equal(client.includes('SvgMotionSection'), true)
})

test('module config stores are independent and persist', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-modcfg-'))
  const a = createModuleConfigStore('atomstudy', { masterEnabled: true, reviewThreshold: 80 }, dir)
  const b = createModuleConfigStore('svg-motion', { masterEnabled: true, aestheticThreshold: 80 }, dir)
  a.mutate({ reviewThreshold: 66 })
  assert.equal(createModuleConfigStore('atomstudy', { reviewThreshold: 80 }, dir).describe().value.reviewThreshold, 66)
  assert.equal(b.describe().value.aestheticThreshold, 80)
  assert.equal('reviewThreshold' in b.describe().value, false)
})

test('wechat/qq variants render social chat, not AI assistant', () => {
  const html = v => {
    const r = buildComponentSceneHtml({ templateId: 'ChatDramaStage', variant: v, props: { title: 'T', subtitle: 'S' } })
    return typeof r === 'string' ? r : (r.html || r.htmlPreview || '')
  }
  const wechat = html('wechat'), qq = html('qq'), gemini = html('gemini')
  assert.equal(wechat.includes('#95EC69'), true) // 微信绿气泡
  assert.equal(qq.includes('LV42'), true) // QQ 等级徽标
  assert.equal(qq.includes('#0099FF'), true) // QQ 蓝气泡
  assert.equal(wechat.includes('微信 AI'), false)
  assert.equal(qq.includes('QQ 智能体'), false)
  assert.notEqual(wechat, qq)
  assert.equal(gemini.includes('Gemini'), true)
})
