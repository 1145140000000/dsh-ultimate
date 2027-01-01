// Test-only ESM loader that provides a minimal @deepseek-ai/schemastery stub
// for Simulated Host Tests when the host package is not installed locally.
export async function resolve(specifier, context, nextResolve) {
  // Test-only compatibility stub (GPT r14 guard A).
  // Production code must resolve @deepseek-ai/schemastery
  // through the real Harness dependency, never this loader.
  if (specifier === '@deepseek-ai/schemastery') {
    return { shortCircuit: true, url: 'mock-schemastery://index' }
  }
  return nextResolve(specifier, context)
}

export async function load(url, context, nextLoad) {
  if (url === 'mock-schemastery://index') {
    const source = `
      function makeNode(kind, extra = {}) {
        const node = {
          kind,
          ...extra,
          default(v) { return makeNode(kind, { ...this, defaultValue: v }) },
          description(d) { return makeNode(kind, { ...this, desc: d }) },
          volatile() { return makeNode(kind, { ...this, isVolatile: true }) },
        }
        return node
      }
      const Schema = {
        object(dict) { return { kind: 'object', dict, [Symbol.for('schemastery')]: true } },
        boolean() { return makeNode('boolean') },
        number() { return makeNode('number') },
        string() { return makeNode('string') },
      }
      export default Schema
    `
    return { shortCircuit: true, format: 'module', source }
  }
  return nextLoad(url, context)
}
