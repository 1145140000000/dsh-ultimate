/**
 * DSH Host LLM Stream Injection Contract (phase39, ROADMAP P0).
 *
 * Defines the minimal interface a DSH host must inject on `ctx.llm` so
 * AI-assisted planning tools run in live LLM mode instead of degrading
 * to deterministic heuristics.
 *
 * Expected host usage:
 *   const ctx = {
 *     llm: {
 *       async *stream({ messages, model, provider, signal }) {
 *         yield { type: 'text-delta', text: '...' }
 *       },
 *     },
 *   }
 */
export const HOST_LLM_CONTRACT = Object.freeze({
  interface: 'ctx.llm.stream(options)',
  required: Object.freeze(['stream (async generator or function returning AsyncIterable)']),
  chunkFormat: "string | { type: 'text-delta' | 'text', text: string }",
  degradedMode: 'degraded-deterministic',
  liveMode: 'host-llm-stream',
  credentialOwnership: 'host-owned (plugin never reads or exports API keys)',
})

export function inspectHostLlm(ctx = {}) {
  try {
    const hostLlm = ctx?.llm
    if (hostLlm && typeof hostLlm.stream === 'function') {
      const isAsyncGenerator = hostLlm.stream.constructor?.name === 'AsyncGeneratorFunction'
      if (isAsyncGenerator) {
        return {
          available: true,
          status: 'async-generator-present',
          verificationLevel: 'async-generator-shape',
          mode: HOST_LLM_CONTRACT.liveMode,
          degradedReason: null,
          contract: HOST_LLM_CONTRACT,
        }
      }
      return {
        available: false,
        status: 'stream-present-unverified',
        verificationLevel: 'presence-only',
        mode: HOST_LLM_CONTRACT.degradedMode,
        degradedReason: 'ctx.llm.stream-shape-unverified',
        contract: HOST_LLM_CONTRACT,
      }
    }
    return {
      available: false,
      status: 'unavailable',
      verificationLevel: 'unverified',
      mode: HOST_LLM_CONTRACT.degradedMode,
      degradedReason: 'ctx.llm.stream-not-provided',
      contract: HOST_LLM_CONTRACT,
    }
  } catch {
    return {
      available: false,
      status: 'not-injected',
      verificationLevel: 'unverified',
      mode: HOST_LLM_CONTRACT.degradedMode,
      degradedReason: 'ctx.llm-getter-threw',
      contract: HOST_LLM_CONTRACT,
    }
  }
}

export function createMockHostLlm(responder = () => '{"ok":true}') {
  return {
    async *stream(input = {}) {
      const text = String(await responder(input))
      yield { type: 'text-delta', text }
    },
  }
}
