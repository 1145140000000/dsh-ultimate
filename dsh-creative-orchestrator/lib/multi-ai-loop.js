import { realpathSync } from 'node:fs'
/**
 * 多 AI 交叉评审循环状态机（Phase 17）
 *
 * 融合用户上传的 `multi-ai-loop-20261219.zip` 6 大机制：
 * 1. 单一优先级来源：每轮只把上一轮评审清单交给实现方，防止发散
 * 2. 评审方严格只读（read-only）：强制参数数组不走 shell 拼接
 * 3. 报告走最终回复收集（-o <file>），提示词禁止子 AI 自写报告文件
 * 4. 额度/限流检测：退出码非零 且 日志命中限流正则 → 写 STOPPED 并终止
 * 5. 断点续跑：缺失 round-(N-1) 评审时回退到最新存在的评审报告
 * 6. 路径白名单校验：cwd / roundDir 不得越界
 */

import { readdirSync, existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'

export const QUOTA_ERROR_PATTERN = /hit your usage limit|usage limit reached|rate limit|429 Too Many|Individual quota reached/i

export function detectQuotaStop({ exitCode = 0, logText = '' } = {}) {
  const code = Number(exitCode)
  const hit = code !== 0 && QUOTA_ERROR_PATTERN.test(String(logText || ''))
  return {
    stop: hit,
    reason: hit ? 'quota-or-rate-limit' : null,
    exitCode: code,
  }
}

export function validateLoopPaths({ cwd, roundDir, allowedRoots = [] } = {}) {
  const safeReal = (p) => { try { return realpathSync(resolve(String(p))) } catch { return resolve(String(p)) } }
  const absCwd = safeReal(cwd || '.')
  const absRoundDir = safeReal(roundDir || absCwd)
  const roots = (Array.isArray(allowedRoots) ? allowedRoots : []).map(r => safeReal(r))

  const inRoot = (target, root) => target === root || target.startsWith(root.endsWith(sep) ? root : root + sep)

  if (roots.length > 0) {
    if (!roots.some(r => inRoot(absCwd, r))) {
      return { ok: false, error: `cwd 越出允许目录白名单: ${absCwd}` }
    }
    if (!roots.some(r => inRoot(absRoundDir, r))) {
      return { ok: false, error: `roundDir 越出允许目录白名单: ${absRoundDir}` }
    }
  }
  return { ok: true, cwd: absCwd, roundDir: absRoundDir }
}

/**
 * 断点续跑：优先查找 round-(targetRound-1)/2-*-review.md，缺失则回退到最新存在的评审文件。
 */
export function resolveResumeReviewPath(roundDir, targetRound = 2) {
  const dir = resolve(String(roundDir || '.'))
  if (!existsSync(dir)) return null

  const findReviewInRound = (roundNum) => {
    const rDir = resolve(dir, `round-${roundNum}`)
    if (!existsSync(rDir)) return null
    const files = readdirSync(rDir).filter(f => /^2-.*review\.md$/i.test(f)).sort()
    return files.length ? resolve(rDir, files[files.length - 1]) : null
  }

  const prev = findReviewInRound(Number(targetRound) - 1)
  if (prev) return prev

  const candidates = readdirSync(dir)
    .map(name => {
      const m = /^round-(\d+)$/.exec(name)
      return m ? { num: Number(m[1]), name } : null
    })
    .filter(Boolean)
    .sort((a, b) => b.num - a.num)

  for (const c of candidates) {
    const hit = findReviewInRound(c.num)
    if (hit) return hit
  }
  return null
}

/**
 * 构建无 shell 拼接的 CLI 参数数组；role === 'reviewer' 严格强制只读模式。
 */
export function buildAdapterCommandArgs({
  adapter = 'codex',
  role = 'reviewer',
  model = '',
  reasoningEffort = '',
  outputFile = '',
  cwd = '.',
} = {}) {
  const isReadOnly = role === 'reviewer'
  const args = []

  if (adapter === 'codex') {
    args.push('exec')
    args.push('-s', isReadOnly ? 'read-only' : 'workspace-write')
    if (model) args.push('-m', String(model))
    if (reasoningEffort) args.push('-c', `model_reasoning_effort=${reasoningEffort}`)
    if (cwd) args.push('-C', String(cwd))
    if (outputFile) args.push('-o', String(outputFile))
    return { ok: true, bin: 'codex', args, readOnly: isReadOnly, shell: false }
  }

  if (adapter === 'gemini-cli') {
    if (model) args.push('-m', String(model))
    args.push('--output-format', 'json')
    if (isReadOnly) args.push('--sandbox', '--approval-mode', 'plan')
    return { ok: true, bin: 'gemini', args, readOnly: isReadOnly, shell: false }
  }

  if (adapter === 'agy') {
    args.push(isReadOnly ? '--read-only' : '--write')
    if (model) args.push('--model', String(model))
    if (outputFile) args.push('--output', String(outputFile))
    return { ok: true, bin: 'agy', args, readOnly: isReadOnly, shell: false }
  }

  return { ok: false, error: `不支持的 adapter: ${adapter}`, readOnly: isReadOnly, shell: false }
}

export function createLoopRoundPlan({
  implementer = { adapter: 'codex', model: '', reasoningEffort: '' },
  reviewer = { adapter: 'codex', model: '', reasoningEffort: '' },
  cwd = '.',
  roundDir = 'rounds',
  allowedRoots = [],
  startRound = 1,
  maxRounds = 1,
  dryRun = true,
  stopOnQuota = true,
  testCommand = 'node --test',
  brief = '',
  evidenceFiles = [],
} = {}) {
  const pathCheck = validateLoopPaths({ cwd, roundDir, allowedRoots })
  if (!pathCheck.ok) return pathCheck

  const start = Math.max(1, Math.round(Number(startRound) || 1))
  const count = Math.max(1, Math.min(50, Math.round(Number(maxRounds) || 1)))
  const rounds = []

  for (let i = 0; i < count; i++) {
    const r = start + i
    const rDir = `${pathCheck.roundDir}/round-${r}`
    const implOut = `${rDir}/1-${implementer.adapter || 'codex'}-implement.md`
    const revOut = `${rDir}/2-${reviewer.adapter || 'codex'}-review.md`

    rounds.push({
      round: r,
      dir: rDir,
      resumeReviewFrom: r > 1 ? resolveResumeReviewPath(pathCheck.roundDir, r) : null,
      implement: {
        promptFile: `${rDir}/prompt-implement.md`,
        outputFile: implOut,
        command: buildAdapterCommandArgs({ ...implementer, role: 'implementer', outputFile: implOut, cwd: pathCheck.cwd }),
      },
      review: {
        promptFile: `${rDir}/prompt-review.md`,
        outputFile: revOut,
        command: buildAdapterCommandArgs({ ...reviewer, role: 'reviewer', outputFile: revOut, cwd: pathCheck.cwd }),
      },
      stateFile: `${rDir}/state.json`,
      eventLog: `${rDir}/events.jsonl`,
    })
  }

  return {
    ok: true,
    dryRun: Boolean(dryRun),
    stopOnQuota: Boolean(stopOnQuota),
    testCommand,
    brief,
    evidenceFiles: Array.isArray(evidenceFiles) ? evidenceFiles : [],
    reportPolicy: '禁止子 AI 直接写报告文件；统一由宿主通过 -o 收集最终回复正文（含 file:line / 改动 / 证据 / 剩余风险）。',
    diffPolicy: '评审阶段强制附加基线 diff -ru 结果供只读核验。',
    rounds,
  }
}

import { execFile as _execFile } from 'node:child_process'
import { promisify as _promisify } from 'node:util'
const _execFileAsync = _promisify(_execFile)

/**
 * 评审阶段无 shell 基线 diff（`diff -ru baselineDir cwd`），超长安全截断。
 */
export async function evaluateLoopBaselineDiff({
  baselineDir,
  cwd,
  execFileImpl = _execFileAsync,
  maxBytes = 65536,
} = {}) {
  try {
    const { stdout } = await execFileImpl('diff', ['-ru', String(baselineDir), String(cwd)], {
      maxBuffer: Math.max(maxBytes * 2, 1024 * 1024),
    })
    const raw = String(stdout || '')
    return { ok: true, hasDiff: raw.length > 0, truncated: raw.length > maxBytes, diffText: raw.slice(0, maxBytes) }
  } catch (err) {
    // diff exits 1 when differences exist
    if (err && err.code === 1) {
      const raw = String(err.stdout || '')
      return { ok: true, hasDiff: raw.length > 0, truncated: raw.length > maxBytes, diffText: raw.slice(0, maxBytes) }
    }
    return { ok: false, hasDiff: false, truncated: false, diffText: '', error: err?.message || 'diff failed' }
  }
}
