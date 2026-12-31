import test from 'node:test'
import assert from 'node:assert/strict'
import { handleMcpRequest, handleMcpRequestAsync } from '../bin/dsh-mcp-server.mjs'

test('MCP sync tools/call success explicitly returns boolean isError: false', () => {
  const res = handleMcpRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: 'ae_apply_post_pipeline', arguments: { preset: 'halation' } },
  })
  assert.equal(res.jsonrpc, '2.0')
  assert.equal(res.id, 1)
  assert.equal(Object.prototype.hasOwnProperty.call(res.result, 'isError'), true)
  assert.equal(typeof res.result.isError, 'boolean')
  assert.equal(res.result.isError, false)
  assert.ok(Array.isArray(res.result.content) && res.result.content.length > 0)
})

test('MCP async tools/call success and failure explicitly return boolean isError', async () => {
  const okRes = await handleMcpRequestAsync({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: { name: 'blender_vdb_volume_snippet', arguments: { vdbPath: '/tmp/smoke.vdb' } },
  })
  assert.equal(Object.prototype.hasOwnProperty.call(okRes.result, 'isError'), true)
  assert.equal(typeof okRes.result.isError, 'boolean')
  assert.equal(okRes.result.isError, false)

  const errRes = await handleMcpRequestAsync({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'asset_token_verify', arguments: { token: 'invalid-token-for-shape-check' } },
  })
  assert.equal(Object.prototype.hasOwnProperty.call(errRes.result, 'isError'), true)
  assert.equal(typeof errRes.result.isError, 'boolean')
  assert.equal(errRes.result.isError, true)
})
