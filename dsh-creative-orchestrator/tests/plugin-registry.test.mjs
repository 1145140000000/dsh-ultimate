import test from 'node:test'
import assert from 'node:assert/strict'
import { listRegisteredPlugins, checkPluginCapability, ECOSYSTEM_COMPATIBILITY_VERSION } from '../lib/plugin-registry.js'

test('plugin registry lists all 5 ecosystem entries with schemas, permissions and compatibility', () => {
  const registry = listRegisteredPlugins()
  assert.equal(registry.compatibilityVersion, ECOSYSTEM_COMPATIBILITY_VERSION)
  assert.equal(registry.pluginCount, 5)
  for (const plugin of registry.plugins) {
    assert.ok(plugin.pluginId && plugin.version && plugin.role)
    assert.ok(Array.isArray(plugin.capabilities) && plugin.capabilities.length > 0)
    assert.ok(Array.isArray(plugin.toolIds) && plugin.toolIds.length > 0)
    assert.ok(plugin.inputSchema && plugin.outputSchema && plugin.errorFormat)
  }
})

test('plugin capability check resolves valid tools and rejects unknown plugins', () => {
  const ok = checkPluginCapability({ pluginId: 'dsh-creative-orchestrator', toolId: 'creative_visual_narrative_compose' })
  assert.equal(ok.ok, true)
  const missing = checkPluginCapability({ pluginId: 'unknown-plugin' })
  assert.equal(missing.ok, false)
})

test('svg-motion / atomstudy are builtin modules of creative-orchestrator, not standalone plugins', () => {
  const { plugins } = listRegisteredPlugins()
  for (const [pluginId, modulePath] of [['dsh-svg-motion', 'modules/svg-motion'], ['dsh-atomstudy', 'modules/atomstudy']]) {
    const entry = plugins.find(p => p.pluginId === pluginId)
    assert.ok(entry, `${pluginId} entry must exist as module identifier`)
    assert.equal(entry.kind, 'builtin-module')
    assert.equal(entry.package, 'dsh-ultimate-creative-orchestrator')
    assert.equal(entry.modulePath, modulePath)
    assert.match(entry.role, /^builtin-module:/)
    assert.match(entry.description, /not a standalone plugin/)
  }
})
