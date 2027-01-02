/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const AAC_BITRATE_DEFAULTS = Object.freeze({
  version: '3.0.420',
  advisoryOnly: true,
  hardBlock: false,
  sourceTier: 'prior',
})

import { isFiniteNumber, sanitizePlainText as sanitizeText } from './core/spec-engine.js'
import { createFieldTable } from './core/field-table.js'

export function computeAacBitrateValue(a, b) {
  if (![a, b].every(isFiniteNumber)) return null
  return a/b
}
export function computeAacBitrateFinite(a, b) {
  const v = computeAacBitrateValue(a, b)
  return v === null ? null : Number.isFinite(v)
}


const FIELD_TABLE = createFieldTable({
  version: 1,
  unknownKeys: 'strip',
  fields: [
    { name: 'bitrateKbps', type: 'number', min: 16, max: 1024, coerce: false, label: '码率', unit: ' kbps', warnMin: 96, warnMax: 320 },
    { name: 'channels', type: 'number', min: 1, max: 8, coerce: false, label: '声道数', unit: '', warnMin: 2, warnMax: 6 },
    { name: 'perChannelKbps', type: 'number', min: 8, max: 256, coerce: false, label: '每声道码率', unit: ' kbps', warnMin: 48, warnMax: 128 },
    { name: 'sbrEnabled', type: 'number', min: 0, max: 1, coerce: false, label: 'SBR 启用', unit: '', warnMin: 0, warnMax: 1 },
    { name: 'artifactScore', type: 'number', min: 0, max: 1, coerce: false, label: '伪影评分', unit: '', warnMin: 0, warnMax: 0.1 },
    {
      name: 'declaredIntent',
      type: 'string',
      maxLength: 120,
      trim: false,
      allowEmpty: false,
      transform: value => sanitizeText(value),
    },
  ],
})

// Kept as an internal compatibility projection for warning/card metadata.
// Field names and numeric bounds are declared only in FIELD_TABLE.
const FIELD_BANDS = FIELD_TABLE.fields.filter(field => field.type === 'number')

export function sanitizeAacBitrateParam(input = {}) {
  return FIELD_TABLE.sanitize(input).value
}

export function validateAacBitrate(input = {}) {
  const params = sanitizeAacBitrateParam(input)
  const warnings = []
  const exemptions = []
  const present = FIELD_BANDS.filter(field => isFiniteNumber(params[field.name]))
  if (present.length === 0) {
    return { status: 'not_evaluated', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
  }
  for (const field of FIELD_BANDS) {
    const { name, warnMin, warnMax, label } = field
    if (!isFiniteNumber(params[name])) continue
    if (params[name] < warnMin || params[name] > warnMax) {
      warnings.push({ code: 'OUT_OF_BAND', field: name, message: label + ' out of advisory band [' + warnMin + ', ' + warnMax + ']: ' + params[name] })
    }
  }
  if (warnings.length && params.declaredIntent) {
    exemptions.push({ code: 'DECLARED_INTENT', message: params.declaredIntent })
    return { status: 'pass', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
  }
  return { status: warnings.length ? 'warn' : 'pass', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
}

export function buildAacBitrateSnapshot(input = {}) {
  const v = validateAacBitrate(input)
  const cards = FIELD_BANDS.slice(0, 3).map(field => ({
    label: field.label,
    value: isFiniteNumber(v.params[field.name]) ? String(v.params[field.name]) + field.unit : 'not_evaluated',
  }))
  const snap = FIELD_TABLE.snapshot(v.params)
  return { ...v, schemaVersion: snap.value.schemaVersion, cards }
}
