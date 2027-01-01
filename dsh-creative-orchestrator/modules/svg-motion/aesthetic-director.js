/**
 * dsh-svg-motion/aesthetic-director.js
 *
 * Aesthetic Motion Director core engine:
 * - Strict evidence taxonomy (`measured | observed | inferred | suggestion | unknown`)
 * - 13-video measured/observed reference catalog (never turns rough_periodicity_candidates_bpm into verified_bpm,
 *   never turns algorithmic change candidates into verified cut counts)
 * - 8 aesthetic presets with 8D emotion vectors (design controls, not measured truth)
 * - Heuristic preset evaluation with explicit rejection reasons (`avoid_when`), tradeoffs, and clarity-first guards
 * - Audio & motion safety contracts (`flash_policy`, `reduced_motion_available`, `characterRigStatus`)
 */

import { readFileSync } from 'node:fs'
import {
  AE_WORKFLOW_CATEGORIES,
  AE_WORKFLOW_CATALOG,
  listAeWorkflowCategories,
  listAeWorkflows,
  getAeWorkflow,
} from './ae-workflow-catalog.js'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const CATALOG_PATH = join(HERE, 'presets', 'reference-catalog-13.json')
const CATALOG_DOC = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'))

export const EVIDENCE_TYPES = Object.freeze(['measured', 'observed', 'inferred', 'suggestion', 'unknown'])
export const CONFIDENCE_LEVELS = Object.freeze(['high', 'medium', 'low', 'not_applicable'])
export const EMOTION_DIMENSIONS = Object.freeze([
  'energy',
  'tension',
  'playfulness',
  'warmth',
  'refinement',
  'density',
  'clarity',
  'wonder',
])

export const GLOBAL_AUDIT_13 = Object.freeze(CATALOG_DOC.globalAudit)
export const REFERENCE_CATALOG_13 = Object.freeze(CATALOG_DOC.references)
export const AESTHETIC_PRESETS_8 = Object.freeze(CATALOG_DOC.aestheticPresets)

const REF_BY_ID = new Map(
  REFERENCE_CATALOG_13.flatMap((r) => [
    [r.id, r],
    [r.filename, r],
  ]),
)
const PRESET_BY_ID = new Map(AESTHETIC_PRESETS_8.map((p) => [p.id, p]))

export function makeEvidence({
  claim,
  evidence_type = 'unknown',
  source = 'unspecified',
  method = 'unspecified',
  confidence = 'not_applicable',
  verified = false,
  notes = '',
} = {}) {
  const safeType = EVIDENCE_TYPES.includes(evidence_type) ? evidence_type : 'unknown'
  const safeConf = CONFIDENCE_LEVELS.includes(confidence) ? confidence : 'not_applicable'
  return {
    claim: String(claim || ''),
    evidence_type: safeType,
    source: String(source || 'unspecified'),
    method: String(method || 'unspecified'),
    confidence: safeConf,
    verified: Boolean(verified),
    notes: String(notes || ''),
  }
}


const AE_SHEETS_PATH = join(HERE, 'knowledge', 'ae-rebuild-execution-sheets-13.md')
let AE_SHEETS_TEXT = null
function loadAeSheetsText() {
  if (AE_SHEETS_TEXT !== null) return AE_SHEETS_TEXT
  try {
    AE_SHEETS_TEXT = readFileSync(AE_SHEETS_PATH, 'utf8')
  } catch {
    AE_SHEETS_TEXT = ''
  }
  return AE_SHEETS_TEXT
}

export function getAeExecutionSheet(id) {
  if (typeof id !== 'string' || !id.trim()) return undefined
  const cleanId = id.trim().replace(/\.mp4$/i, '')
  const text = loadAeSheetsText()
  if (!text) return undefined
  const marker = `## \`${cleanId}.mp4\``
  const start = text.indexOf(marker)
  if (start === -1) return undefined
  const next = text.indexOf('\n## \`', start + marker.length)
  const section = (next === -1 ? text.slice(start) : text.slice(start, next)).trim()
  return {
    id: cleanId,
    filename: `${cleanId}.mp4`,
    source: 'knowledge/ae-rebuild-execution-sheets-13.md',
    note: '含实测规格、观察线索、建议起始关键帧/合成结构与未知边界；非确认剪点或已验证 BPM。',
    markdown: section,
  }
}

export function getReferenceVideo(id) {
  if (typeof id !== 'string' || !id.trim()) return undefined
  const key = id.trim().replace(/\.mp4$/i, '')
  return REF_BY_ID.get(id.trim()) || REF_BY_ID.get(key)
}

export function listReferenceVideos() {
  return REFERENCE_CATALOG_13.map((r) => ({
    id: r.id,
    filename: r.filename,
    presetId: r.presetId,
    measured: {
      durationSec: r.measured.durationSec,
      resolution: `${r.measured.width}x${r.measured.height}`,
      fps: r.measured.fps,
      frames: r.measured.frames,
      codec: r.measured.codec,
      denseSamples: r.measured.denseSamples,
      changeCandidates: r.measured.changeCandidates,
      lufs: r.measured.lufs,
      lra: r.measured.lra,
      rough_periodicity_candidates_bpm: r.measured.rough_periodicity_candidates_bpm,
      verified_bpm: null,
    },
    observed: r.observed,
    inferred: r.inferred,
    unknowns: r.unknowns,
  }))
}

export function getAestheticPreset(id) {
  if (typeof id !== 'string' || !id.trim()) return undefined
  const preset = PRESET_BY_ID.get(id.trim())
  if (!preset) return undefined
  if (preset.id === 'kinetic_lyric_type') {
    return { ...preset, techniques: KINETIC_LYRIC_TECHNIQUES }
  }
  return preset
}

export function listAestheticPresets() {
  return AESTHETIC_PRESETS_8.map((p) => ({
    id: p.id,
    display_name: p.display_name,
    reference_ids: [...p.reference_ids],
    mapped_style_id: p.mapped_style_id,
    expression: p.expression,
    starting_emotion_vector: { ...p.starting_emotion_vector },
    when_to_use: [...p.when_to_use],
    avoid_when: [...p.avoid_when],
  }))
}

export function validateEmotionVector(vec) {
  const errors = []
  if (!vec || typeof vec !== 'object') {
    return { valid: false, errors: ['emotion_vector must be an object'] }
  }
  for (const dim of EMOTION_DIMENSIONS) {
    const val = vec[dim]
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0 || val > 1) {
      errors.push(`${dim} must be a finite number in [0, 1]`)
    }
  }
  return { valid: errors.length === 0, errors }
}

const norm = (v) => String(v ?? '').toLowerCase()

function detectTaskFlags(input = {}) {
  const combined = norm([
    input.task,
    input.topic,
    input.assetDescription,
    input.audience,
    input.platform,
    input.styleHint,
    Array.isArray(input.mood) ? input.mood.join(' ') : '',
    input.contentFamily,
    input.mediaType,
  ].join(' '))

  const isInstructionalOrData = /(教学|科普|教程|讲解|数据|图表|公式|多语言|双语|文档|说明书|课程|instructional|tutorial|explainer|data|multilingual|bilingual|chart|formula)/i.test(combined)
  const isCharacter = /(角色|人物|立绘|二次元|动漫|萌|插画|肖像|character|anime|manga|portrait|scrapbook)/i.test(combined)
  const isLyricOrType = /(歌词|字幕|动字|动态文字|宣言|短句|文字为主|lyric|typography|kinetic|caption|quote)/i.test(combined)
  const isProductOrArch = /(产品|建筑|硬件|结构|系统|流程|工业|演示|发布会|product|architecture|blueprint|system|hardware)/i.test(combined)
  const isFutureTech = /(未来|信号|终端|雷达|仪表|数字叙事|太空|sci-fi|signal|interface|telemetry|hud)/i.test(combined)
  const isMathOrOptics = /(数学|光学|棱镜|几何原理|物理|曲线|分形|时钟|math|optics|prism|physics|geometry)/i.test(combined)
  const isDrama = /(戏剧|冲突|英雄|命运|爆发|燃|漫画蒙太奇|drama|epic|hero|clash)/i.test(combined)
  const isCollageOrFashion = /(拼贴|时尚|潮流|故障|杂志|态度|混搭|mv|collage|glitch|fashion|zine)/i.test(combined)
  const isAbstractBrand = /(品牌|抽象|片头|logo|图形探索|动效语言|abstract|brand|ident|motion)/i.test(combined)
  const isAmbientOrCalm = /(氛围|舒缓|安静|冥想|自然|温暖|ambient|calm|warm|gentle)/i.test(combined)
  const hasSkeletonRig = Boolean(input.hasSkeletonRig) || /(骨骼动画|spine|live2d|rigged|skeletal)/i.test(combined)

  return {
    isInstructionalOrData,
    isCharacter,
    isLyricOrType,
    isProductOrArch,
    isFutureTech,
    isMathOrOptics,
    isDrama,
    isCollageOrFashion,
    isAbstractBrand,
    isAmbientOrCalm,
    hasSkeletonRig,
  }
}

/**
 * Evaluate all 8 aesthetic presets for a given task.
 * Returns heuristic fit scores (explicitly labeled `heuristic: true, not_measured: true`),
 * explicit rejections when `avoid_when` triggers, and tailored emotion_vector + tradeoffs.
 */
export function evaluateAestheticPresets(input = {}) {
  const flags = detectTaskFlags(input)
  const rejected = []
  const scored = []

  for (const preset of AESTHETIC_PRESETS_8) {
    let score = 0.35
    const factors = []
    let rejectReason = null

    if (preset.id === 'editorial_collage_glitch') {
      if (flags.isInstructionalOrData) {
        rejectReason = '任务包含教学/科普/数据或多语言清晰阅读需求，拒绝故障与高密度拼贴以免干扰信息识读'
      } else if (flags.isAmbientOrCalm) {
        rejectReason = '任务偏好舒缓/安静/温暖氛围，不适用高张力媒介故障拼贴'
      } else if (flags.isCollageOrFashion) {
        score += 0.48
        factors.push('匹配跨媒介拼贴/态度/MV 语境 (+0.48)')
      }
    } else if (preset.id === 'illustrated_drama') {
      if (flags.isInstructionalOrData) {
        rejectReason = '教学/数据类任务需保持克制与稳定阅读，拒绝高张力戏剧蒙太奇'
      } else if (flags.isAmbientOrCalm) {
        rejectReason = '轻松/温暖/舒缓目标不适用高冲突戏剧张力'
      } else if (flags.isDrama) {
        score += 0.45
        factors.push('匹配戏剧张力/冲突叙事 (+0.45)')
      } else if (flags.isCharacter) {
        score += 0.2
        factors.push('含角色视觉线索 (+0.20)')
      }
    } else if (preset.id === 'kinetic_lyric_type') {
      if (flags.isLyricOrType) {
        score += 0.5
        factors.push('文字/歌词/短句为主体 (+0.50)')
      }
      if (flags.isInstructionalOrData) {
        score += 0.22
        factors.push('clarity=0.86，适合需要清晰阅读节奏的说明文本 (+0.22)')
      }
    } else if (preset.id === 'character_scrapbook') {
      if (flags.isCharacter) {
        score += 0.48
        factors.push('人物/角色为主体，适合剪贴簿分层展示 (+0.48)')
      }
      if (flags.isProductOrArch && !flags.isCharacter) {
        rejectReason = '无角色主体的产品/建筑系统任务不适用剪贴簿贴纸装饰'
      }
    } else if (preset.id === 'future_signal_interface') {
      if (flags.isFutureTech) {
        score += 0.46
        factors.push('匹配未来信号/数字界面系统 (+0.46)')
      }
      if (flags.isInstructionalOrData && !flags.isFutureTech) {
        score -= 0.1
        factors.push('需避免伪仪表盘装饰误导真实数据 (-0.10)')
      }
    } else if (preset.id === 'abstract_geometric_motion') {
      if (flags.isAbstractBrand) {
        score += 0.36
        factors.push('匹配抽象图形/品牌空间探索 (+0.36)')
      }
      if (flags.isProductOrArch) {
        score += 0.1
        factors.push('可用于辅助空间路径，但严禁遮挡产品或真实主体 (+0.10)')
      }
    } else if (preset.id === 'mathematical_visualizer') {
      if (flags.isMathOrOptics) {
        score += 0.5
        factors.push('匹配数学/光学/原理可视化 (+0.50)')
      }
      if (flags.isInstructionalOrData) {
        score += 0.35
        factors.push('clarity=0.75 / refinement=0.85，适合清晰因果与结构推导 (+0.35)')
      }
    } else if (preset.id === 'architectural_product_system') {
      if (flags.isProductOrArch) {
        score += 0.5
        factors.push('匹配建筑/产品/系统拆解 (+0.50)')
      }
      if (flags.isInstructionalOrData) {
        score += 0.32
        factors.push('clarity=0.85，结构精准、低干扰背景适合教学/图解 (+0.32)')
      }
    }

    if (factors.length === 0 && !rejectReason) {
      factors.push('通用基线匹配 (+0.00)')
    }

    const fitValue = Number(Math.max(0.05, Math.min(0.98, score)).toFixed(2))
    if (rejectReason) {
      rejected.push({
        id: preset.id,
        display_name: preset.display_name,
        rejected: true,
        reason: rejectReason,
        avoid_when: preset.avoid_when,
      })
    } else {
      scored.push({
        id: preset.id,
        display_name: preset.display_name,
        mapped_style_id: preset.mapped_style_id,
        reference_ids: preset.reference_ids,
        fit_score: {
          value: fitValue,
          heuristic: true,
          not_measured: true,
          label: '启发式匹配分（非实测审美质量分）',
          factors,
        },
        expression: preset.expression,
        when_to_use: preset.when_to_use,
        adaptation_rules: preset.adaptation_rules,
        avoid_when: preset.avoid_when,
        starting_emotion_vector: preset.starting_emotion_vector,
      })
    }
  }

  scored.sort((a, b) => b.fit_score.value - a.fit_score.value)
  const primary = scored[0] || null
  const alternative = scored[1] || null

  // Adjust starting emotion vector slightly for instructional clarity or ambient calm, marked as suggestion
  const baseVec = primary
    ? { ...primary.starting_emotion_vector }
    : {
        scale: '0..1; design controls, not measured truth',
        energy: 0.5,
        tension: 0.25,
        playfulness: 0.25,
        warmth: 0.4,
        refinement: 0.7,
        density: 0.5,
        clarity: 0.85,
        wonder: 0.35,
      }
  if (flags.isInstructionalOrData) {
    baseVec.clarity = Number(Math.max(baseVec.clarity, 0.85).toFixed(2))
    baseVec.tension = Number(Math.min(baseVec.tension, 0.35).toFixed(2))
  }
  if (flags.isAmbientOrCalm) {
    baseVec.energy = Number(Math.min(baseVec.energy, 0.48).toFixed(2))
    baseVec.tension = Number(Math.min(baseVec.tension, 0.28).toFixed(2))
  }

  const contrast_axes = flags.isInstructionalOrData
    ? ['结构秩序 ↔ 逐层揭示', '高可读留白 ↔ 重点强调']
    : flags.isCharacter
      ? ['主体识别度 ↔ 环境层次', '静态留白 ↔ 局部微动']
      : ['焦点凝聚 ↔ 空间呼吸', '静帧安定 ↔ 节奏推进']

  const tradeoffs = []
  if (primary) {
    tradeoffs.push(`主方案「${primary.display_name}」强化${primary.expression}；代价与边界：${primary.avoid_when.join('；')}。`)
  }
  if (alternative) {
    tradeoffs.push(`备选方案「${alternative.display_name}」侧重${alternative.expression}，可在主方案信息密度过高或需要切换叙事视角时替换。`)
  }
  if (rejected.length > 0) {
    tradeoffs.push(`已明确排除 ${rejected.map((r) => `「${r.display_name}」`).join('、')}，避免模板错配。`)
  }

  const characterRigStatus = flags.isCharacter
    ? (flags.hasSkeletonRig ? 'skeletal-rig-declared' : 'static-layer-transform-only')
    : 'not-applicable'

  return {
    primary,
    alternative,
    candidates: scored.slice(0, 3),
    rejected,
    contrast_axes,
    tradeoffs,
    emotion_vector: baseVec,
    flash_policy: 'no full-screen high-intensity white flash by default',
    reduced_motion_available: true,
    characterRigStatus,
    characterRigNote: flags.isCharacter && !flags.hasSkeletonRig
      ? '静态立绘仅使用轻微位移/缩放/图层切换或图形隐喻；未接入真实骨骼/帧序列前，不得声称已实现骨骼动画。'
      : null,
  }
}

/**
 * Build audio contract that never fabricates verified BPM or beat grids.
 */
export function buildAudioContract(rawAudio = {}) {
  const ref = rawAudio && rawAudio.referenceId ? getReferenceVideo(rawAudio.referenceId) : null
  const userVerifiedBpm = Number.isFinite(rawAudio && rawAudio.verifiedBpm) && rawAudio.verifiedBpm > 0
    ? rawAudio.verifiedBpm
    : null
  const audioPresent = typeof (rawAudio && rawAudio.audioPresent) === 'boolean'
    ? rawAudio.audioPresent
    : (ref ? true : null)

  if (ref) {
    return {
      audio_present: true,
      human_listening_verified: false,
      subjective_inference: [
        makeEvidence({
          claim: `${ref.inferred.audioTendency}（模型声称 BPM：${ref.inferred.ai_bpm_claim_unverified}）`,
          evidence_type: 'inferred',
          source: `reference:${ref.id}`,
          method: 'AI 辅助听感记录（未人工核验）',
          confidence: 'low',
          verified: false,
          notes: ref.inferred.notes,
        }),
      ],
      measured_metrics: {
        lufs: ref.measured.lufs,
        lra: ref.measured.lra,
        evidence_type: 'measured',
        note: 'LUFS/LRA 仅描述音频信号响度，不直接推断情绪或音乐风格。',
      },
      rough_periodicity_candidates_bpm: ref.measured.rough_periodicity_candidates_bpm.map((c) => ({ ...c, verified: false })),
      verified_bpm: userVerifiedBpm,
      beat_grid_status: userVerifiedBpm ? 'user-supplied' : 'unknown',
      sync_confidence: userVerifiedBpm ? 'medium' : 'unknown',
      unknowns: ref.unknowns,
    }
  }

  return {
    audio_present: audioPresent,
    human_listening_verified: Boolean(userVerifiedBpm),
    subjective_inference: [],
    measured_metrics: {},
    rough_periodicity_candidates_bpm: [],
    verified_bpm: userVerifiedBpm,
    beat_grid_status: userVerifiedBpm ? 'user-supplied' : 'unknown',
    sync_confidence: userVerifiedBpm ? 'medium' : 'unknown',
    unknowns: userVerifiedBpm ? [] : ['verified_bpm', 'beat_grid', 'audio_sync', 'lyrics_language'],
  }
}












// ── 统一分类工作流目录（由 ./ae-workflow-catalog.js 统一维护，按 5 大类分组） ──
export {
  AE_WORKFLOW_CATEGORIES,
  AE_WORKFLOW_CATALOG,
  listAeWorkflowCategories,
  listAeWorkflows,
  getAeWorkflow,
}

// 以下导出保持向后兼容，均直接映射自统一目录 AE_WORKFLOW_CATALOG
const pickWorkflows = (...ids) => Object.freeze(ids.map((id) => getAeWorkflow(id)).filter(Boolean))

export const PORTAL_VFX_3D_10679 = getAeWorkflow('3d-tracked-electric-portal-vfx')
export const CARD_WIPE_TEXT_MORPH_10677 = getAeWorkflow('card-wipe-text-morph-rgb')
export const MAGAZINE_COLLAGE_3D_10676 = getAeWorkflow('anime-magazine-3d-collage-reverse')
export const SHATTER_DISINTEGRATION_10675 = getAeWorkflow('masked-shatter-disintegration')
export const EXTRA_MOTION_TECHNIQUES_10673_10674 = pickWorkflows(
  'corner-pin-sign-replacement',
  'depth-map-2d-to-3d-parallax',
)
export const SPATIAL_TILE_MATTE_REVEAL_10671 = getAeWorkflow('3d-camera-tracked-tile-matte-reveal')
export const EXTRA_MOTION_TECHNIQUES_10668_10670 = pickWorkflows(
  '3d-dof-text-flythrough',
  'elastic-shape-smear-reveal',
  'glitch-invert-box-montage',
)
export const CONSTRUCTIVIST_COLLAGE_RECIPE = getAeWorkflow('constructivist-klein-collage')
export const EXTRA_MOTION_TECHNIQUES_10662_10663 = pickWorkflows(
  'cobalt-wavy-split-card',
  'space-warp-3d-lyrics',
)
export const KINETIC_LYRIC_TECHNIQUES = pickWorkflows(
  '3d-perspective-room',
  'angled-matte-window',
  'filmstrip-mirror-stamp',
  '3d-folded-card-lockup',
  'hierarchy-trim-petals',
)

export const THREE_D_COMPOSITING_RULES = Object.freeze({
  workflow: [
    '先获取实景/参考素材并做主体抠图（RGBA 前景分离 + 结构边缘掩码），避免直接将未抠图的整张矩形照片硬贴进 3D 场景。',
    '若用户未上传对应素材，先联网检索合适且授权清晰的公开图片，下载并完成主体抠图后再进入 3D 合成。',
    '将抠出的主体置于中景 3D 空间（subject_z），背景层构建 3D 透视网格/地平线辉光/空间深度，禁止纯平铺。',
    '前景与背景 3D 几何体（轨道环、发光球体、体素矩阵）必须按 Z 深度拆分为「主体后方（z > subject_z）」与「主体前方（z < subject_z）」两层渲染，形成真实前后遮挡。',
    '沿主体结构边缘叠加可控能量脉冲、柔和辉光与 1–2px 微色差，同时遵守 flash_policy（默认不做全屏高强度白闪）。',
  ],
  occlusionMode: 'true-front-back-z-split',
  fallbackAssetPolicy: 'web-search-and-cutout-when-user-has-no-upload',
  nonOccludingConstraint: '3D 轨道与几何体不得遮挡主体核心识别区（如人物面部或关键结构焦点）。',
})

export function build3dSpatialRules(input = {}) {
  const hasUserAsset = Boolean(input.assetDescription && String(input.assetDescription).trim().length > 0)
  return {
    ...THREE_D_COMPOSITING_RULES,
    assetSourceStrategy: hasUserAsset
      ? 'cutout-user-supplied-asset'
      : 'search-web-image-and-cutout-subject',
  }
}

export function buildAestheticEnvelope({
  status = 'completed',
  tool = '',
  task_id = '',
  inputs_used = [],
  outputs = {},
  evidence = [],
  artifacts = [],
  checkpoints = [],
  unknowns = [],
  next_step = '',
} = {}) {
  return {
    status,
    tool,
    task_id,
    inputs_used,
    outputs,
    evidence,
    artifacts,
    checkpoints,
    unknowns,
    next_step,
  }
}
