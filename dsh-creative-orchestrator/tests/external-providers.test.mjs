import test from 'node:test'
import assert from 'node:assert/strict'
import { createExternalProviderClient } from '../lib/external-providers.js'

function fakeFetch(routes, seen = []) {
  return async (url, init = {}) => {
    seen.push({ url: String(url), init })
    const route = routes[String(url)]
    if (!route) throw new Error('unexpected URL')
    return { ok: (route.status || 200) >= 200 && (route.status || 200) < 300, status: route.status || 200, headers: { get: () => String(JSON.stringify(route.body).length) }, text: async () => JSON.stringify(route.body) }
  }
}

test('Ollama model discovery and non-streaming chat call local API', async () => {
  const seen = []
  const client = createExternalProviderClient({ fetchImpl: fakeFetch({
    'http://127.0.0.1:11434/api/tags': { body: { models: [{ name: 'qwen3:8b', size: 123 }] } },
    'http://127.0.0.1:11434/api/chat': { body: { model: 'qwen3:8b', message: { role: 'assistant', content: 'hello' }, done: true, eval_count: 3 } },
  }, seen) })
  assert.equal((await client.ollamaModels({ endpoint: 'http://127.0.0.1:11434' })).models[0].name, 'qwen3:8b')
  const result = await client.ollamaChat({ endpoint: 'http://127.0.0.1:11434', model: 'qwen3:8b', messages: [{ role: 'user', content: 'hi' }] })
  assert.equal(result.message.content, 'hello')
  assert.equal(seen[1].init.method, 'POST')
  assert.equal(JSON.parse(seen[1].init.body).stream, false)
})

test('ComfyUI submits workflow and reads history by prompt id', async () => {
  const client = createExternalProviderClient({ fetchImpl: fakeFetch({
    'http://localhost:8188/prompt': { body: { prompt_id: 'abc-123', number: 4 } },
    'http://localhost:8188/history/abc-123': { body: { 'abc-123': { status: { status_str: 'success' }, outputs: { '9': { images: [{ filename: 'out.png' }] } } } } },
  }) })
  const submitted = await client.comfySubmit({ endpoint: 'http://localhost:8188', workflow: { '1': { class_type: 'CheckpointLoaderSimple', inputs: {} } } })
  assert.equal(submitted.promptId, 'abc-123')
  const history = await client.comfyHistory({ endpoint: 'http://localhost:8188', promptId: 'abc-123' })
  assert.equal(history.found, true)
  assert.equal(history.status.status_str, 'success')
})

test('remote access is opt-in and redirect behavior is not delegated', async () => {
  const client = createExternalProviderClient({ fetchImpl: async () => { throw new Error('should not fetch') } })
  await assert.rejects(client.ollamaModels({ endpoint: 'https://example.com' }), /allowRemote=true/)
  await assert.rejects(client.ollamaModels({ endpoint: 'http://user:pass@127.0.0.1:11434' }), /credentials/)
})

test('OpenAI-compatible credentials come only from host secret provider', async () => {
  let auth = ''
  const client = createExternalProviderClient({
    secretProvider: async ref => ref === 'secret://llm' ? 'test-secret' : null,
    fetchImpl: async (_url, init) => { auth = init.headers.authorization; return { ok: true, status: 200, headers: { get: () => '2' }, text: async () => '{"choices":[]}' } },
  })
  await assert.rejects(client.openAiCompatibleChat({ endpoint: 'https://api.example.com/v1', model: 'x', messages: [{ role: 'user', content: 'hi' }], secretRef: 'secret://llm' }), /allowRemote=true/)
  const result = await client.openAiCompatibleChat({ endpoint: 'https://api.example.com/v1', model: 'x', messages: [{ role: 'user', content: 'hi' }], secretRef: 'secret://llm', allowRemote: true })
  assert.equal(auth, 'Bearer test-secret')
  assert.deepEqual(result.choices, [])
})


test('ComfyUI queue, installed node catalog and interrupt are explicit provider operations', async () => {
  const seen=[]
  const client=createExternalProviderClient({fetchImpl:fakeFetch({
    'http://localhost:8188/queue':{body:{queue_running:[[1,'run-1',{},{}]],queue_pending:[[2,'wait-1',{},{}],[3,'wait-2',{},{}]]}},
    'http://localhost:8188/object_info':{body:{KSampler:{display_name:'KSampler',category:'sampling'},CheckpointLoaderSimple:{display_name:'Checkpoint Loader',category:'loaders'}}},
    'http://localhost:8188/interrupt':{body:{ok:true}},
  },seen)})
  const queue=await client.comfyQueue({endpoint:'http://localhost:8188'})
  assert.equal(queue.runningCount,1); assert.equal(queue.pendingCount,2)
  const nodes=await client.comfyNodeCatalog({endpoint:'http://localhost:8188'})
  assert.equal(nodes.count,2); assert.equal(nodes.nodes[0].id,'KSampler')
  const stopped=await client.comfyInterrupt({endpoint:'http://localhost:8188'})
  assert.equal(stopped.requested,true)
  assert.equal(seen[2].init.method,'POST')
})
