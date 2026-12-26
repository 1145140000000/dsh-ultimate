import { createHash } from 'node:crypto'
import { resolveVisualStyleCard } from './visual-style-cards.js'

const hash = (s) => createHash('sha256').update(s).digest('hex')

export function createPromptVersion(input = {}) {
  const body = String(input.body || '')
  if (!body.trim()) throw new Error('prompt body is required')
  const name =
    String(input.name || 'prompt')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60) || 'prompt'
  return {
    schemaVersion: 1,
    id: `${name}-${hash(body).slice(0, 12)}`,
    name,
    body,
    modelTarget: String(input.modelTarget || 'agnostic').slice(0, 100),
    variables: Array.isArray(input.variables) ? input.variables.slice(0, 50) : [],
    rubric: Array.isArray(input.rubric) ? input.rubric.slice(0, 30) : [],
    createdAt: new Date().toISOString(),
    sha256: hash(body),
  }
}

export function comparePromptRuns(a, b) {
  const score = (x) => (Number.isFinite(Number(x?.score)) ? Number(x.score) : null)
  const sa = score(a)
  const sb = score(b)
  return {
    comparable: sa !== null && sb !== null,
    delta: sa !== null && sb !== null ? +(sb - sa).toFixed(4) : null,
    a: sa,
    b: sb,
    warning: 'A/B 结果只有在相同测试集、模型配置、采样参数和评分规则下才可比较。',
  }
}

/**
 * 先定造型、色彩、材质、构图、光影，再写故事内容：
 * 生成标准化的关键帧生图提示词，返回可直接复用的提示词与连续性检查清单。
 */
export function buildKeyframePrompt(input = {}) {
  const styleRes = input.styleCard
    ? resolveVisualStyleCard(input.styleCard, { emotion: input.emotion })
    : null
  if (styleRes && !styleRes.ok) return styleRes

  const card = styleRes ? styleRes.card : null
  const subject = String(input.subject || '').trim()
  const action = String(input.action || '').trim()
  const scene = String(input.scene || '').trim()
  if (!subject || !scene) {
    return { ok: false, error: 'subject and scene are required to build keyframe prompt' }
  }

  const shape = String(input.shape || (card ? card.controls.split('；')[0] : '清晰主体轮廓与稳定比例')).trim()
  const styleRef = String(input.styleRef || (card ? card.stylePrompt : '统一视觉风格与克制光影')).trim()
  const color = String(input.color || (card ? `参考配色 ${card.motionMapping.palette.join(' / ')}` : '主色与辅助色对比明确')).trim()
  const material = String(input.material || (card ? card.coreIdentity : '真实可触材质，避免塑料感')).trim()
  const composition = String(input.composition || '主体焦点明确，充足留白，避免无关遮挡').trim()
  const lighting = String(input.lighting || '柔和方向光与真实接触阴影').trim()
  const focus = String(input.focus || `${subject} 的核心造型、情绪与场景关系`).trim()
  const negative = String(
    input.negativeConstraints ||
      (card ? `避免：${card.avoidList.join('、')}` : '避免造型漂移、塑料质感、多余文字与无关角色')
  ).trim()
  const aspectRatio = String(input.aspectRatio || '16:9 横幅').trim()

  const prompt = [
    `为【${subject}】生成一张关键帧画面：主体正在【${action || '保持稳定叙事姿态'}】，位于【${scene}】。`,
    `造型：【${shape}】；风格参考：【${styleRef}】。`,
    `色彩：【${color}】；材质：【${material}】；构图：【${composition}】；光影：【${lighting}】。`,
    `画面重点：【${focus}】。`,
    `负面约束：【${negative}】。`,
    `画幅：【${aspectRatio}】。`,
    '保持主体身份与关键设计清晰，画面中不要添加未指定的文字、标志或角色。',
  ].join('\n')

  return {
    ok: true,
    stage: 'keyframe-image',
    styleCard: card ? { id: card.id, code: card.code, name: card.name } : null,
    emotionMotion: styleRes ? styleRes.emotionMotion : null,
    prompt,
    continuityChecklist: card ? { lock: card.continuityLock, avoid: card.avoidList } : null,
  }
}

/**
 * 选定关键帧后，填入图生视频模板；动作从小幅、单一、易保持的变化开始。
 */
export function buildImageToVideoPrompt(input = {}) {
  const styleRes = input.styleCard
    ? resolveVisualStyleCard(input.styleCard, { emotion: input.emotion })
    : null
  if (styleRes && !styleRes.ok) return styleRes

  const card = styleRes ? styleRes.card : null
  const referenceKeyframe = String(input.referenceKeyframe || '已确认的首帧/关键帧画面').trim()
  const subjectMotion = String(
    input.subjectMotion || (card ? card.i2vMotion : '主体做单次、小幅、克制的呼吸与微动作')
  ).trim()
  const environmentMotion = String(input.environmentMotion || '基本静止').trim()
  const cameraMotion = String(input.cameraMotion || '固定镜头或极轻微推近，一次只指定单一运动').trim()
  const pacing = String(
    input.pacing ||
      (styleRes
        ? `${styleRes.emotionMotion.label}节奏（speed=${styleRes.emotionMotion.motion.speed}, amplitude=${styleRes.emotionMotion.motion.amplitude}, ease=${styleRes.emotionMotion.motion.ease}）`
        : '4–6 秒稳定节奏，避免突兀加速')
  ).trim()
  const mustPreserve = String(
    input.mustPreserve ||
      (card
        ? `${card.continuityLock} 保持角色身份、五官、服装道具、配色与构图景别不变。`
        : '身份/脸部与身体特征、服装与道具、材质纹理、配色、构图与景别、光线方向、背景结构')
  ).trim()
  const forbidden = String(
    input.forbidden ||
      `变脸、人数变化、造型或材质漂移、比例突变、融化、闪烁、额外物体、强烈镜头抖动、未授权切镜${
        card ? `，以及：${card.avoidList.join('、')}` : ''
      }`
  ).trim()

  const prompt = [
    `参考关键帧：【${referenceKeyframe}】。`,
    `主体动作：【${subjectMotion}】。`,
    `环境动作：【${environmentMotion}】。`,
    `镜头动作：【${cameraMotion}】。`,
    `节奏：【${pacing}】。`,
    `必须保持不变：【${mustPreserve}】。`,
    `禁止项：【${forbidden}】。`,
  ].join('\n')

  return {
    ok: true,
    stage: 'image-to-video',
    styleCard: card ? { id: card.id, code: card.code, name: card.name } : null,
    emotionMotion: styleRes ? styleRes.emotionMotion : null,
    prompt,
    continuityChecklist: card ? { lock: card.continuityLock, avoid: card.avoidList } : null,
  }
}

/**
 * 对照风格卡“连续性锁定/避坑”与单维度迭代原则做提示词自检。
 */
export function auditVideoPromptContinuity(input = {}) {
  const promptText = String(input.promptText || '')
  if (!promptText.trim()) return { ok: false, error: 'promptText is required' }

  const issues = []
  const warnings = []
  let card = null

  if (input.styleCard) {
    const res = resolveVisualStyleCard(input.styleCard)
    if (!res.ok) return res
    card = res.card
    // 检查正向描述中是否误触了该风格卡的避坑词（忽略出现在“负面约束/禁止项/避免”之后的部分）
    const positiveSegment = promptText.split(/(?:负面约束|禁止项|避免[:：])/)[0]
    for (const term of card.avoidList) {
      const compact = term.replace(/\s+/g, '')
      if (positiveSegment.includes(term) || (compact.length >= 2 && positiveSegment.replace(/\s+/g, '').includes(compact))) {
        issues.push({
          code: 'avoid-term-in-positive-prompt',
          term,
          message: `正向提示词命中风格卡 ${card.code}（${card.name}）避坑项「${term}」。`,
        })
      }
    }
  }

  if (input.stage === 'image-to-video') {
    if (!promptText.includes('必须保持不变')) {
      warnings.push({ code: 'missing-must-preserve', message: '图生视频提示词缺少「必须保持不变」锁定段。' })
    }
    if (!promptText.includes('禁止项')) {
      warnings.push({ code: 'missing-forbidden', message: '图生视频提示词缺少「禁止项」约束段。' })
    }
  }

  if (Array.isArray(input.changedDimensions) && input.changedDimensions.length > 1) {
    warnings.push({
      code: 'multi-dimension-iteration',
      changedDimensions: input.changedDimensions,
      message: `本轮同时修改了 ${input.changedDimensions.length} 个维度（${input.changedDimensions.join('、')}），违背“每轮只改一个维度”的迭代原则，建议拆轮验证。`,
    })
  }

  return {
    ok: issues.length === 0,
    passed: issues.length === 0,
    styleCard: card ? { id: card.id, code: card.code, name: card.name } : null,
    issues,
    warnings,
  }
}
