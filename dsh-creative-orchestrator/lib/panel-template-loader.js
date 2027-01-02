
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'

function decodeTemplate(panelId, encoded, dictMap) {
  if (!encoded) return ''

  const base = panelId.endsWith('Panel')
    ? panelId.slice(0, -5)
    : panelId

  const expanded = encoded.replace(
    /~(~|P|[0-9A-Za-z])/g,
    (full, ch) => {
      if (ch === '~' || ch === 'P') return full

      return dictMap &&
        Object.prototype.hasOwnProperty.call(dictMap, ch)
        ? dictMap[ch]
        : full
    },
  )

  return expanded.replace(
    /~(~|P)/g,
    (_full, ch) => ch === '~' ? '~' : base,
  )
}

export async function collectPanelShards(uiDir) {
  assert.ok(uiDir, 'uiDir is required')

  const files = (await readdir(uiDir))
    .filter(name => /^dsh-panel-shard-\d+\.js$/.test(name))
    .sort((a, b) => {
      const ai = Number(a.match(/\d+/)[0])
      const bi = Number(b.match(/\d+/)[0])
      return ai - bi
    })

  assert.ok(files.length > 0, `No panel shards found in ${uiDir}`)

  const shards = []

  for (const file of files) {
    const registrations = []
    const sandbox = {
      window: {
        __dshRegisterPanelShard(index, dictMap, payloadMap) {
          registrations.push({ index, dictMap, payloadMap })
        },
      },
    }

    const source = await readFile(path.join(uiDir, file), 'utf8')

    vm.runInNewContext(source, sandbox, {
      filename: file,
      timeout: 1000,
    })

    assert.equal(
      registrations.length,
      1,
      `${file}: expected exactly one panel shard registration`,
    )

    const shard = registrations[0]
    const expectedIndex = Number(file.match(/dsh-panel-shard-(\d+)\.js$/)[1])

    assert.equal(
      shard.index,
      expectedIndex,
      `${file}: registration index does not match filename`,
    )

    assert.ok(
      shard.dictMap && typeof shard.dictMap === 'object',
      `${file}: missing dictionary map`,
    )

    assert.ok(
      shard.payloadMap && typeof shard.payloadMap === 'object',
      `${file}: missing panel payload map`,
    )

    shards.push({
      ...shard,
      sourceFile: file,
    })
  }

  return shards
}

export async function loadPanelTemplate(panelId, { uiDir } = {}) {
  assert.equal(typeof panelId, 'string')
  assert.ok(panelId.length > 0, 'panelId must not be empty')
  assert.ok(uiDir, 'uiDir is required')

  const shards = await collectPanelShards(uiDir)
  const matches = shards.filter(shard =>
    Object.prototype.hasOwnProperty.call(shard.payloadMap, panelId),
  )

  assert.equal(
    matches.length,
    1,
    `${panelId}: expected exactly one registered template; found ${matches.length}`,
  )

  const shard = matches[0]
  const template = decodeTemplate(
    panelId,
    shard.payloadMap[panelId],
    shard.dictMap,
  )

  // Muse adaptation: __N sub-template fragments have no own DOM id.
  if (!/__\d+$/.test(panelId)) {
    assert.ok(
      template.includes(`id="${panelId}"`),
      `${panelId}: decoded template does not contain its expected DOM id`,
    )
  }

  return template
}

/**
 * Complete template inventory, including sub-template fragments.
 *
 * sourceFile is the actual shard filename that contained the payload key.
 * The existing loadAllPanelTemplates() Map API remains unchanged.
 */
export async function loadAllPanelTemplateInventory({ uiDir } = {}) {
  assert.ok(uiDir, 'uiDir is required')

  const shards = await collectPanelShards(uiDir)
  const templates = new Map()
  const fragments = new Map()

  for (const shard of shards) {
    for (const [panelId, encoded] of Object.entries(shard.payloadMap)) {
      const record = {
        panelId,
        sourceFile: shard.sourceFile,
        template: decodeTemplate(panelId, encoded, shard.dictMap),
      }

      if (/__\d+$/.test(panelId)) {
        assert.ok(
          !fragments.has(panelId),
          `Duplicate panel fragment registration: ${panelId}`,
        )
        fragments.set(panelId, record)
        continue
      }

      assert.match(
        panelId,
        /^[A-Za-z0-9]+Panel$/,
        `Shard ${shard.index}: invalid panel template key ${panelId}`,
      )

      assert.ok(
        !templates.has(panelId),
        `Duplicate panel template registration: ${panelId}`,
      )

      assert.ok(
        record.template.includes(`id="${panelId}"`),
        `${panelId}: decoded template does not contain its expected DOM id`,
      )

      templates.set(panelId, record)
    }
  }

  assert.ok(templates.size > 0, 'No decoded panel templates were registered')

  return { templates, fragments }
}

/**
 * Enumerate the actual registered panel templates, not dashboard remnants
 * or raw dictionary keys. The returned Map is the catalog's inventory.
 */
export async function loadAllPanelTemplates({ uiDir } = {}) {
  const inventory = await loadAllPanelTemplateInventory({ uiDir })
  return new Map(
    [...inventory.templates].map(([panelId, record]) => [
      panelId,
      record.template,
    ]),
  )
}
