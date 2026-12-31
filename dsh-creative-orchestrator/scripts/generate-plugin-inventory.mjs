#!/usr/bin/env node
// Release-time: regenerate plugin-integrity-inventory.json over lib/.
// Run after ANY lib/ change; apply() refuses registration when the
// inventory is missing or stale (Round 12, GPT 11.3).
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generatePluginInventory, PLUGIN_INVENTORY_FILE } from '../lib/plugin-integrity.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const gen = generatePluginInventory({ pluginRoot: root, version })
if (!gen.ok) { console.error(gen); process.exit(1) }
writeFileSync(join(root, PLUGIN_INVENTORY_FILE), `${JSON.stringify(gen.inventory, null, 2)}\n`)
console.log(`wrote ${PLUGIN_INVENTORY_FILE}: version=${version} files=${gen.inventory.files.length} digest=${gen.inventory.digest}`)
