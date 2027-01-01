export {
  collectPanelShards,
  loadPanelTemplate,
  loadAllPanelTemplates,
} from '../../lib/panel-template-loader.js'

import { loadPanelTemplate } from '../../lib/panel-template-loader.js'
import assert from 'node:assert/strict'

export async function assertPanelTemplate(panelId, options = {}) {
  const template = await loadPanelTemplate(panelId, options)
  assert.ok(
    template.includes(`id="${panelId}"`),
    `${panelId}: decoded template does not contain its expected DOM id`,
  )
  return template
}
