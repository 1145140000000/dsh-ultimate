#!/usr/bin/env node
/**
 * atomstudy · 分析 CLI（tools/analyze-cli.mjs）
 *
 * 作用：把 `analyzeVideo` 这条链路从命令行跑通，用于自检、排障、单条视频试跑。
 * 默认输出人读的摘要；`--json` 只输出分析结果 JSON（供自检脚本解析），
 * `--markdown` 追加风格卡转出的技能正文。
 *
 * 用法：
 *   node tools/analyze-cli.mjs <视频路径> [选项]
 *   node tools/analyze-cli.mjs "/home/jeson/下载/路辰_概念片_v1.mp4" --json
 *
 * 选项：
 *   --json                 只打 JSON
 *   --markdown             追加 cardToSkillMarkdown 输出
 *   --allow-write          允许落盘（抽帧写到 ~/.dsh/atomstudy/out/）
 *   --out-dir <dir>        指定输出根目录
 *   --samples <n>          运动序列抽样帧数（默认 48）
 *   --max-samples <n>      抽帧计划上限（默认 24）
 *   --per-shot <n>         每镜头采样点（默认 3 = 初/中/末）
 *   --threshold <x>        切点阈值（默认 0.3）
 *   --min-shot <s>         最短镜头秒数（默认 0.4）
 *   --width <px>           抽帧宽度（默认 960）
 *
 * @module dsh-atomstudy/tools/analyze-cli
 */

import process from 'node:process'
import { analyzeVideo } from '../src/analyze.js'
import { cardToSkillMarkdown } from '../src/params.js'

/** 解析 argv：位置参数当视频路径，其余按 --key value / --flag。 */
function parseArgs(argv) {
  const out = { path: '', json: false, markdown: false, allowWrite: false }
  const needValue = new Set(['out-dir', 'samples', 'max-samples', 'per-shot', 'threshold', 'min-shot', 'width'])
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--help' || a === '-h') {
      out.help = true
      continue
    }
    if (a === '--json') {
      out.json = true
      continue
    }
    if (a === '--markdown') {
      out.markdown = true
      continue
    }
    if (a === '--allow-write') {
      out.allowWrite = true
      continue
    }
    if (a.startsWith('--')) {
      const key = a.slice(2)
      if (!needValue.has(key)) continue
      out[key] = argv[i + 1]
      i += 1
      continue
    }
    if (!out.path) out.path = a
  }
  return out
}

/** 数字参数：非法值返回 undefined，让 analyze 用默认值。 */
function num(v) {
  if (v === undefined) return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

function fmt(v, unit = '', digits = 2) {
  return typeof v === 'number' && Number.isFinite(v) ? `${Number(v.toFixed(digits))}${unit}` : 'null'
}

const HELP = `atomstudy analyze CLI
用法: node tools/analyze-cli.mjs <视频路径> [--json] [--markdown] [--allow-write]
      [--out-dir DIR] [--samples N] [--max-samples N] [--per-shot N]
      [--threshold X] [--min-shot S] [--width PX]
`

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help || !opts.path) {
    process.stdout.write(HELP)
    process.exit(opts.help ? 0 : 2)
  }

  const result = await analyzeVideo(opts.path, {
    allowWrite: opts.allowWrite,
    outDir: opts['out-dir'],
    samples: num(opts.samples),
    maxSamples: num(opts['max-samples']),
    perShot: num(opts['per-shot']),
    threshold: num(opts.threshold),
    minShotSec: num(opts['min-shot']),
    width: num(opts.width),
  })

  if (opts.json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
    if (!result.ok) process.exitCode = 3
    return
  }

  if (!result.ok) {
    process.stderr.write(`分析失败: ${result.video && result.video.error}\n`)
    process.exitCode = 3
    return
  }

  const v = result.video
  const s = result.motion.stats
  const c = result.styleCard
  process.stdout.write(
    [
      `atomstudy analyze · ${v.path}`,
      `video    : ${v.width}x${v.height} ${v.codec} ${fmt(v.fps, 'fps', 3)} ${fmt(v.durationSec, 's', 2)} ${fmt(v.bitrateKbps, 'kbps', 0)} audio=${v.hasAudio}`,
      `shots    : ${result.shots.length} 个（切点 ${result.sampling.cuts.length}，阈值 ${result.evidence.threshold}，最短镜头 ${result.evidence.minShotSec}s）`,
      `sampling : ${result.sampling.rule} → ${result.sampling.total} 点，落盘 ${result.evidence.framesWritten} 帧${result.evidence.framesCleaned ? '（临时目录已清理）' : ''}`,
      `motion   : motionMean=${fmt(s.motionMean, '', 3)} p95=${fmt(s.motionP95, '', 3)} lumaMean=${fmt(s.lumaMean)} lumaStd=${fmt(s.lumaStd)}`,
      `color    : sat=${fmt(result.motion.color.saturation)} contrast=${fmt(result.motion.color.contrast)} palette=${result.motion.color.palette.slice(0, 6).join(' ')}`,
      `style    : cutsPerMin=${fmt(c.pace.cutsPerMin)} avgShotSec=${fmt(c.pace.avgShotSec)} cutCount=${fmt(c.pace.cutCount, '', 0)} confidence=${fmt(c.confidence, '', 3)}`,
      `validate : ${result.evidence.validate.ok ? 'ok' : 'errors=' + result.evidence.validate.errors.join('; ')}`,
      `todo     : ${result.todo.length} 项`,
      ...result.todo.map((t) => `           - ${t}`),
      `elapsed  : ${result.evidence.elapsedMs}ms（抽样 ${result.evidence.sampleFrames} 帧 @ ${result.evidence.sampledFps}fps）`,
    ].join('\n') + '\n',
  )

  if (opts.markdown) {
    const md = cardToSkillMarkdown(c, { title: '视频风格卡', styleId: 'atomstudy-style' })
    process.stdout.write(`\n----- skill markdown (${md.length} chars) -----\n${md}\n`)
  }
}

main().catch((err) => {
  process.stderr.write(`未捕获异常: ${err && err.stack ? err.stack : err}\n`)
  process.exitCode = 1
})
