/**
 * dsh-svg-motion · 蒸馏导演段工具组
 *
 * 三个确定性工具，把《SVG 动效蒸馏导演段》的流程落成模型可直调的结构化产出：
 *   svg_distill_ingest — 参考片采样计划（ffprobe/ffmpeg 命令 + 8 点取样角色表）
 *   svg_req_extract    — 手写页/截图 → 需求表（分类/优先级/验收项/【待确认】）
 *   svg_distill_emit   — 需求表 + 风格指纹 + 分镜 → 三件套（可选择性落盘）
 *
 * 边界：不联网、不代调模型、不静默写盘（落盘需设置里 allowWrite=true 且给绝对目录）。
 */

import { spawnSync } from 'node:child_process'
import { mkdir, rename, unlink, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { isAbsolute, join } from 'node:path'
import { executeDistillIngest } from './distill-ingest-execute.js'

function markdownCell(value) {
  return String(value ?? '')
    .replace(/\r\n?|\n/g, ' ')
    .replace(/\t/g, ' ')
    .replace(/\|/g, '\\|')
    .trim()
}

const objectOutput = {
  schema: { type: 'object', additionalProperties: true },
  render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
}

function hasBinary(cmd) {
  try {
    return spawnSync('which', [cmd], { encoding: 'utf8' }).status === 0
  } catch {
    return false
  }
}

const SAMPLE_ROLES = [
  ['首帧', '定色彩、材质、构图重心'],
  ['首切点前', '第一次转场的手法与预备拍'],
  ['第 1 个转场后', '转场是否改变了色彩/景别/信息层级'],
  ['节拍峰值', '卡点时刻画面做了什么'],
  ['信息峰值', '一屏最多承载多少信息'],
  ['第 2 次转场', '同一手法是否复用出变化'],
  ['结尾前', '收束方式：静止/回环/留白'],
  ['末帧', '落版、水印、最后一句话'],
]

const CATEGORY_RULES = [
  ['剪辑', /(剪辑|转场|卡点|关键帧|曲线|倒放|闪回|画中画|倍速|分镜|镜头)/],
  ['动效', /(动效|缓动|动画|描线|绘制|进入|出现|粒子|形变|聚合|消散|呼吸|晃动)/],
  ['素材', /(素材|生图|抠图|立绘|图片|图库|画布|裁切|透明底)/],
  ['风格', /(风格|审美|配色|色块|字体|高级感|活人感|幽默|梗|质感|滤镜)/],
  ['交互', /(交互|按钮|滑块|进度条|点击|拖动|按住|选项)/],
  ['音频', /(音频|音效|BGM|旁白|配乐|静音|节拍)/],
  ['交付', /(交付|验收|文件|README|导出|渲染|mp4|工程)/],
  ['待办', /(待办|下次|之后|以后|将来|计划)/],
  ['边界', /(版权|授权|封号|风险|侵权|不要用|禁止)/],
]

const ACCEPTANCE = {
  剪辑: '分镜表里能指出该手法的起止时间码，且转场前后有连续性依据',
  动效: '动画暂停在关键帧仍成立；运动能归入解释/引导/转场/反馈/节奏之一',
  素材: '素材有来源与用途说明；透明底边缘干净，尺寸与图层位置可复现',
  风格: '色板 ≤5 色且写进设计令牌；去掉发光/阴影后构图仍成立',
  交互: '控件有按下/悬停/焦点三态，键盘可达；视频导出说明交互不可用的降级',
  音频: '每个音效对应一个具体事件与时间码；保留安静段落',
  交付: '交付目录齐全，未验证项显式标注',
  待办: '登记为后续行动，不混进当期验收',
  边界: '风险项显式写明适用条件与替代路径',
  通用: '能对应到某个镜头或模块，并有可观察的验收现象',
}

const PRIORITY = [
  ['P0', /(必须|不要|禁止|不得|一定|只能|绝不|硬性)/],
  ['P1', /(最好|建议|尽量|优先|希望)/],
]

function classify(text) {
  for (const [name, re] of CATEGORY_RULES) if (re.test(text)) return name
  return '通用'
}

function priorityOf(text) {
  for (const [p, re] of PRIORITY) if (re.test(text)) return p
  return 'P2'
}

function splitLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((s) => s.replace(/^[-*·•\d.、)\s]+/, '').trim())
    .filter((s) => s.length >= 4)
}

function createIngestTool(rt) {
  return {
    name: 'svg_distill_ingest',
    description: '参考片采样：真跑 ffprobe 取元数据、ffmpeg 抽帧到 outDir 并写 manifest.json，同时给出 8 个采样点的角色与理由。',
    parameters: {
      type: 'object',
      properties: {
        video: { type: 'string', description: '参考视频路径（绝对或工作目录相对）' },
        durationSec: { type: 'number', description: '已知时长（秒）；省略时先返回取时长的命令' },
        sampleCount: { type: 'number', description: '采样点数，默认取设置值（8），最少 8' },
        outDir: { type: 'string', description: '抽帧输出目录，默认 ./distill/frames' },
      },
      required: ['video'],
      additionalProperties: false,
    },
    output: objectOutput,
    async execute(args) {
      if (!rt.enableDistill) {
        return { enabled: false, note: '蒸馏导演段已关闭（设置 → SVG 动效工坊 → 蒸馏导演段）。' }
      }
      const count = Math.max(8, Number(args && args.sampleCount) || rt.distillSampleCount)
      const dur = Number(args && args.durationSec)
      const outDir = (args && args.outDir) || './distill/frames'
      const video = String((args && args.video) || 'VIDEO')
      const ffprobe = hasBinary('ffprobe')
      const ffmpeg = hasBinary('ffmpeg')

      const points = []
      if (Number.isFinite(dur) && dur > 0) {
        for (let i = 0; i < count; i += 1) {
          const ratio = i / (count - 1)
          points.push({
            index: i + 1,
            atSec: Math.round(dur * ratio * 100) / 100,
            role: SAMPLE_ROLES[i % SAMPLE_ROLES.length][0],
            why: SAMPLE_ROLES[i % SAMPLE_ROLES.length][1],
          })
        }
      }

      const ingest = await executeDistillIngest({ inputPath: video, outDir })
      return {
        enabled: true,
        video,
        binaries: { ffprobe, ffmpeg },
        ingest,
        binaryNote: ffprobe && ffmpeg ? '已真跑 ffprobe/ffmpeg 抽帧' : '缺少 ffmpeg/ffprobe：先安装再抽帧，或改用播放器手动截图',
        probeCommand: `ffprobe -v error -show_entries format=duration,size:stream=width,height,r_frame_rate,codec_name -of json "${video}"`,
        extractCommand: Number.isFinite(dur) && dur > 0
          ? points.map((p) => `ffmpeg -ss ${p.atSec} -i "${video}" -frames:v 1 -q:v 2 "${outDir}/f${String(p.index).padStart(2, '0')}.jpg"`).join('\n')
          : `ffmpeg -i "${video}" -vf "fps=${Math.max(1, Math.round(count / Math.max(1, dur || 30)))}" -q:v 2 "${outDir}/f%02d.jpg"`,
        points,
        roles: SAMPLE_ROLES.map(([role, why]) => ({ role, why })),
        recordPerPoint: ['画面（主体/构图/密度）', '运动（元素如何进出与形变）', '节奏（停留/加速度）', '转场（手法与遮蔽方式）', '证据等级：观察到的事实 / 推断的规则 / 待验证的假设'],
        next: '把每点观察填进 svg_req_extract（category=风格），再跑 svg_distill_emit 出三件套。',
        executed: ingest.status === 'completed',
        honesty: ingest.status === 'completed' ? '已实际抽帧，帧清单见 ingest。' : '抽帧未完成，见 ingest.error；不得声称已解析视频。',
      }
    },
  }
}

function createReqExtractTool(rt) {
  return {
    name: 'svg_req_extract',
    description: '把手写页/截图的抄录文本转成需求表：按行拆分，逐条给分类、优先级、验收项与置信度；看不清的保留【待确认】，不补写。输出 Markdown 表。',
    parameters: {
      type: 'object',
      properties: {
        project: { type: 'string', description: '项目名（写进表头）' },
        pages: {
          type: 'array',
          description: '手写页清单：page=页号/文件名，text=抄录正文，confident=false 表示该页有辨认不清处',
          items: {
            type: 'object',
            properties: {
              page: { type: 'string' },
              text: { type: 'string' },
              confident: { type: 'boolean' },
            },
            required: ['page', 'text'],
            additionalProperties: false,
          },
        },
      },
      required: ['pages'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      if (!rt.enableDistill) {
        return { enabled: false, note: '蒸馏导演段已关闭（设置 → SVG 动效工坊 → 蒸馏导演段）。' }
      }
      if (!Array.isArray(args?.pages) || args.pages.length === 0) {
        return {
          enabled: false,
          error: 'pages_required',
          note: '请提供至少一页已提取的需求文本。',
        }
      }
      const pages = args.pages
      const rows = []
      const unresolved = []
      for (const page of pages) {
        for (const line of splitLines(page && page.text)) {
          const category = classify(line)
          const needConfirm = page && page.confident === false || /待确认|看不清|不确定/.test(line)
          const row = {
            id: `REQ-${String(rows.length + 1).padStart(2, '0')}`,
            page: String((page && page.page) || '?'),
            raw: line,
            category,
            priority: priorityOf(line),
            acceptance: ACCEPTANCE[category] || ACCEPTANCE.通用,
            confidence: needConfirm ? '待确认' : '已辨认',
            status: needConfirm ? 'blocked' : 'ready',
          }
          rows.push(row)
          if (needConfirm) unresolved.push({ id: row.id, page: row.page, raw: row.raw })
        }
      }
      const byCategory = {}
      for (const row of rows) byCategory[row.category] = (byCategory[row.category] || 0) + 1
      const md = [
        `# 需求提取表 · ${(args && args.project) || '未命名项目'}`,
        '',
        `共 ${rows.length} 条，待确认 ${unresolved.length} 条。优先级：P0 硬约束 / P1 倾向 / P2 参考。`,
        '',
        '| ID | 页 | 原文 | 类别 | 优先级 | 验收项 | 置信度 |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        ...rows.map((r) => `| ${markdownCell(r.id)} | ${markdownCell(r.page)} | ${markdownCell(r.raw)} | ${markdownCell(r.category)} | ${markdownCell(r.priority)} | ${markdownCell(r.acceptance)} | ${markdownCell(r.confidence)} |`),
        '',
        unresolved.length > 0 ? `## 待确认（不得当作事实）\n${unresolved.map((u) => `- ${u.id} · ${u.page}：${u.raw}`).join('\n')}` : '## 待确认\n无。',
      ].join('\n')
      return { enabled: true, project: (args && args.project) || null, total: rows.length, byCategory, unresolvedCount: unresolved.length, rows, markdown: md }
    },
  }
}

function createEmitTool(rt) {
  return {
    name: 'svg_distill_emit',
    description: '把需求表 + 风格指纹 + 分镜组装成三件套（style_distillation.md / user_requirements.md / storyboard.md）。默认只回文本；设置里 distillAllowWrite=true 且给绝对 outDir 时才落盘。',
    parameters: {
      type: 'object',
      properties: {
        project: { type: 'string', description: '项目名' },
        style: {
          type: 'object',
          description: '风格指纹：palette 色值数组、mood 情绪词、material 材质、forbid 禁止照搬项、transfer 可迁移规则',
          properties: {
            palette: { type: 'array', items: { type: 'string' } },
            mood: { type: 'array', items: { type: 'string' } },
            material: { type: 'string' },
            transfer: { type: 'array', items: { type: 'string' } },
            forbid: { type: 'array', items: { type: 'string' } },
          },
          additionalProperties: false,
        },
        requirements: { type: 'array', description: 'svg_req_extract 的 rows（原样传回）', items: { type: 'object', additionalProperties: true } },
        shots: {
          type: 'array',
          description: '分镜：durSec 时长、subject 主体、action 画面动作、text 文字、transition 转场、sound 音效、purpose 目的',
          items: { type: 'object', additionalProperties: true },
        },
        outDir: { type: 'string', description: '落盘目录（绝对路径）；省略则不写盘' },
      },
      required: ['project'],
      additionalProperties: false,
    },
    output: objectOutput,
    async execute(args) {
      if (!rt.enableDistill) {
        return { enabled: false, note: '蒸馏导演段已关闭（设置 → SVG 动效工坊 → 蒸馏导演段）。' }
      }
      const project = String((args && args.project) || '未命名项目')
      const style = (args && args.style) || {}
      const reqs = Array.isArray(args && args.requirements) ? args.requirements : []
      const shots = Array.isArray(args && args.shots) ? args.shots : []
      const palette = Array.isArray(style.palette) && style.palette.length > 0 ? style.palette : [rt.paletteBg, rt.paletteInk, rt.paletteAccent]
      const mood = Array.isArray(style.mood) && style.mood.length > 0 ? style.mood : ['克制']

      const styleDoc = [
        `# 风格蒸馏 · ${project}`,
        '',
        '## 风格指纹',
        `- 色板：${palette.join(' / ')}（≤5 色；强调色只给关键动作）`,
        `- 情绪：${mood.join('、')}`,
        `- 材质：${style.material || '低噪声、有限玻璃质感，参数须在可见度范围内微调'}`,
        `- 画布：${rt.canvasWidth}×${rt.canvasHeight} @ ${rt.fpsTarget}fps`,
        `- 字体层级：标题 / 正文 / 标注三级，中英混排检查基线与字距`,
        `- 画面密度：单屏一个一级焦点；信息密度高的段落用分层揭示`,
        '',
        '## 可迁移规则',
        ...(Array.isArray(style.transfer) && style.transfer.length > 0 ? style.transfer.map((t) => `- ${t}`) : ['- 先描线后填充；连线先于节点，节点先于标签', '- 文字按语义顺序进入，不做整页同时弹出', '- 转场按段落语义选择，不重复同一种手法']),
        '',
        '## 禁止照搬',
        ...(Array.isArray(style.forbid) && style.forbid.length > 0 ? style.forbid.map((t) => `- ${t}`) : ['- 参考片的文案、Logo、可识别图形与镜头编排', '- 无来源的全屏闪白与满屏粒子']),
        '',
        '## 参数建议',
        `- 缓动：outCubic 主体进入 / inOutCubic 转场 / 线性仅用于机械位移`,
        `- 时长：小元素 240–420ms、主体 450–800ms、场景转场 500–1000ms`,
        `- 发光强度：光晕 opacity 0.08–0.22，须有光源逻辑`,
        '',
        '## 证据等级',
        '- 观察到的事实 / 推断出的规则 / 待验证的假设 —— 三者在分镜表里分开标注。',
      ].join('\n')

      const reqDoc = [
        `# 需求与验收 · ${project}`,
        '',
        reqs.length === 0 ? '（未提供需求表：先跑 svg_req_extract）' : '',
        '| ID | 页 | 原文 | 类别 | 优先级 | 验收项 | 置信度 |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        ...reqs.map((r) => `| ${markdownCell(r.id || '-')} | ${markdownCell(r.page || '-')} | ${markdownCell(r.raw || '')} | ${markdownCell(r.category || '-')} | ${markdownCell(r.priority || '-')} | ${markdownCell(r.acceptance || '-')} | ${markdownCell(r.confidence || '-')} |`),
        '',
        '## 不可妥协约束',
        ...reqs.filter((r) => r.priority === 'P0').map((r) => `- ${r.id || ''} ${r.raw}`),
        reqs.filter((r) => r.priority === 'P0').length === 0 ? '- 无 P0 项（用户未标硬约束）' : '',
      ].filter(Boolean).join('\n')

      let cursor = 0
      const storyRows = shots.map((s, i) => {
        const rawDuration = Number(s.durSec)
        const dur =
          Number.isFinite(rawDuration) && rawDuration > 0
            ? rawDuration
            : 3
        const from = cursor
        cursor += dur
        return `| S${i + 1} | ${from.toFixed(1)}–${cursor.toFixed(1)}s | ${markdownCell(s.subject || '-')} | ${markdownCell(s.action || '-')} | ${markdownCell(s.text || '-')} | ${markdownCell(s.transition || '-')} | ${markdownCell(s.sound || '-')} | ${markdownCell(s.purpose || '-')} |`
      })
      const storyDoc = [
        `# 分镜表 · ${project}`,
        '',
        `总时长 ${cursor.toFixed(1)}s（未给时长按内容密度估；成片前复核）`,
        '',
        '| 镜头 | 时间码 | 主体 | 画面动作 | 文字/旁白 | 转场 | 音效 | 目的 |',
        '| --- | --- | --- | --- | --- | --- | --- | --- |',
        ...storyRows,
        '',
        '## 连续性检查',
        '- 位置/色彩/运动方向/形状匹配至少一项在相邻镜头间连续',
        '- 同一母题复用时必须产生语义变化，不重复同一动画',
        '- 每个镜头只承担一个主要信息任务',
      ].join('\n')

      let written = []
      let note = '未落盘：设置里 distillAllowWrite=false，或未给 outDir。'
      if (rt.distillAllowWrite) {
        const outDir = (args && args.outDir) || rt.distillOutDir
        if (typeof outDir === 'string' && isAbsolute(outDir)) {
          await mkdir(outDir, { recursive: true })
          const files = {
            'style_distillation.md': styleDoc,
            'user_requirements.md': reqDoc,
            'storyboard.md': storyDoc,
          }
          const outputs = Object.entries(files).map(([name, body]) => [join(outDir, name), body])
          const staged = []
          try {
            for (const [target, body] of outputs) {
              const tempPath = `${target}.tmp-${process.pid}-${randomUUID()}`
              await writeFile(tempPath, body, {
                encoding: 'utf8',
                flag: 'wx',
                mode: 0o600,
              })
              staged.push([tempPath, target])
            }
            for (const [tempPath, target] of staged) {
              await rename(tempPath, target)
              written.push(target)
            }
            note = `已落盘 ${written.length} 个文件。`
          } catch (error) {
            for (const [tempPath] of staged) {
              try {
                await unlink(tempPath)
              } catch {}
            }
            return {
              enabled: false,
              error: 'distill_write_failed',
              note: String(error?.message || error),
            }
          }
        } else {
          note = '未落盘：allowWrite=true 但 outDir 不是绝对路径。'
        }
      }

      return { enabled: true, project, note, written, docs: { style_distillation: styleDoc, user_requirements: reqDoc, storyboard: storyDoc } }
    },
  }
}

export function createDistillTools(rt) {
  return [createIngestTool(rt), createReqExtractTool(rt), createEmitTool(rt)]
}
