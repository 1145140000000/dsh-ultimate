// phase48: runtime outputSchema validation (dsh-tools subset has no outputSchema enforcement)
export function validateOutputAgainstSchema(schema, value, path = '$') {
  const errors = []
  if (!schema || typeof schema !== 'object') return { ok: true, errors }
  if (schema.const !== undefined && value !== schema.const) errors.push(`${path}: expected const ${JSON.stringify(schema.const)}`)
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) errors.push(`${path}: not in enum`)
  const t = schema.type
  if (t === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) errors.push(`${path}: expected object`)
    else {
      for (const k of schema.required || []) if (!(k in value)) errors.push(`${path}.${k}: required`)
      for (const [k, child] of Object.entries(schema.properties || {})) if (k in value) errors.push(...validateOutputAgainstSchema(child, value[k], `${path}.${k}`).errors)
      if (schema.additionalProperties === false) for (const k of Object.keys(value)) if (!(k in (schema.properties || {}))) errors.push(`${path}.${k}: additional property`)
    }
  } else if (t === 'array') {
    if (!Array.isArray(value)) errors.push(`${path}: expected array`)
    else if (schema.items) value.forEach((v, i) => errors.push(...validateOutputAgainstSchema(schema.items, v, `${path}[${i}]`).errors))
  } else if (t === 'string' && typeof value !== 'string') errors.push(`${path}: expected string`)
  else if (t === 'boolean' && typeof value !== 'boolean') errors.push(`${path}: expected boolean`)
  else if (t === 'integer' && !Number.isInteger(value)) errors.push(`${path}: expected integer`)
  else if (t === 'number' && !(typeof value === 'number' && Number.isFinite(value))) errors.push(`${path}: expected number`)
  return { ok: errors.length === 0, errors }
}
export const AUDIT_OUTPUT_SCHEMA = Object.freeze({
  type: 'object', required: ['schemaVersion'],
  properties: {
    schemaVersion: { type: 'integer', const: 2 },
    ok: { type: 'boolean' }, verified: { type: 'boolean' },
    degradationLedger: { type: 'object' }, contactSheetRequirement: { type: 'object' },
    aestheticGuardrail: { type: 'object' }, softMotionDiagnostics: { type: 'object' },
  },
  additionalProperties: true,
})
