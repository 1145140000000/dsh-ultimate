import { assertValidToolDefinitions } from '../core/spec-engine.js'
/**
 * First extracted registrar from index.js (per docs/INDEX-SPLIT-PLAN.md).
 * Preserves exact tool names, schemas, descriptions, and handlers.
 */
export function registerAudioAndTimelineTools({
  makeTool,
  arr,
  str,
  obj,
  validateTimeline,
  buildBeatGrid,
  annotateAudioSections,
  synchronizeTwoTracks,
}) {
  return assertValidToolDefinitions('audio-and-timeline-tools', [
    makeTool('creative_timeline_validate','检查多轨时间线的区间（按 startSec 排序后判重叠与间隙）、重复 ID、durationSec 边界与缺少镜头目的，返回结构化 issues[]。',{tracks:arr,durationSec:{type:'number'}},['tracks'],a=>validateTimeline(a)),
    makeTool('creative_audio_beat_grid','推荐流水线：先调用 creative_audio_analyze 获取实测结果，并将原始输出（含 metadata.durationSec、analysis.tempo.bpm/source 与 HMAC evidenceToken）作为 analyzeEvidence 传入；token 绑定 BPM 与 durationSec（误差<=0.5s），默认使用进程内台账（ledgerScope=same-process，跨进程/重启失效；配置 DSH_AUDIO_EVIDENCE_LEDGER 可落盘共享，DSH_AUDIO_EVIDENCE_SECRET 固定密钥）；无有效 token 时显式标注 bpmSource=user-supplied 与 measured=false。',{bpm:{type:'number'},durationSec:{type:'number'},offsetSec:{type:'number'},confidence:{type:'number'},source:str,analyzeEvidence:obj,bpmSource:str},['durationSec'],a=>buildBeatGrid(a)),
    makeTool('creative_two_track_sync','两轨同步 MVP：两组 onset 时间（秒）粗对齐+精修，输出 offsetMs/driftClass/confidence；置信门不过返回 status=unmatched 且无可用 offset（candidateOffsetMs 仅诊断），周期性节拍歧义与静默轨显式 unmatched，绝不静默放置。',{onsetsA:arr,onsetsB:arr,options:obj},['onsetsA','onsetsB'],a=>synchronizeTwoTracks(a)),
    makeTool('creative_audio_sections_validate','校验人工或分析器提供的音乐段落边界，并保留证据来源；不凭空推断段落。',{durationSec:{type:'number'},sections:arr},['durationSec','sections'],a=>annotateAudioSections(a.sections,a.durationSec)),
  ], { requireExecute: false, requireDescription: false })
}
