import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { VIDEO_TOOLBOX_CATALOG, VIDEO_WORKFLOW_PRESETS, compileVideoWorkflow } from '../lib/video-presets.js'

test('media and audio production tools are registered and discoverable in the toolbox', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-media-capabilities-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const out = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root, mediaRoots: [root] })
  const names = new Set(out.tools.map(item => item.name))
  const expected = [
    'creative_media_probe', 'creative_media_library_scan', 'creative_video_signal_analyze', 'creative_video_integrity_analyze', 'creative_video_scene_detect',
    'creative_video_contact_sheet', 'creative_video_frame_extract', 'creative_audio_silence_detect',
    'creative_audio_loudness_normalize', 'creative_video_transcode', 'creative_media_audio_extract',
    'creative_video_subtitle_extract', 'creative_video_lut_inspect',
  ]
  for (const name of expected) assert.ok(names.has(name), `${name} not registered`)
  for (const group of VIDEO_TOOLBOX_CATALOG) for (const name of group.tools) assert.ok(names.has(name) || name.startsWith('diagram_') || name.startsWith('motion_') || name.startsWith('shotcraft_'), `${group.id} missing ${name}`)
  const editingTools = ['creative_video_timeline_init','creative_video_track_add','creative_video_clip_add','creative_video_clip_split','creative_video_clip_trim','creative_video_timeline_ripple_insert','creative_video_clip_move','creative_video_clip_ripple_delete','creative_video_track_state','creative_video_clip_keyframes','creative_video_timeline_undo','creative_video_timeline_redo','creative_video_timeline_validate','creative_video_timeline_history','creative_video_timeline_compile','creative_director_timeline_assemble','creative_subtitle_parse','creative_subtitle_validate','creative_subtitle_export','creative_subtitle_burnin_plan','creative_video_clip_color_grade','creative_video_color_grade_validate','creative_video_color_grade_preview','creative_video_color_grade_render','creative_video_color_match_suggest']
  for (const name of editingTools) assert.ok(names.has(name), `${name} not registered`)
  const editingCategory = VIDEO_TOOLBOX_CATALOG.find(group => group.id === 'video-editing')
  assert.ok(editingCategory)
  assert.ok(editingCategory.tools.includes('creative_video_clip_trim'))
  assert.ok(editingCategory.tools.includes('creative_video_timeline_ripple_insert'))
  assert.ok(names.has('creative_video_color_grade_render'))
  assert.equal(out.tools.length, names.size, 'public tool names must be unique')
  assert.ok(out.tools.length >= 130)
  const native = out.dispatcher.listProviders().find(item => item.providerId === 'native')
  assert.ok(native.tools.includes('creative_video_integrity_analyze'))
  assert.ok(native.tools.includes('creative_video_scene_detect'))
  assert.ok(native.tools.includes('creative_audio_loudness_normalize'))
})

test('video preflight workflow composes probe, scene candidates and contact sheet by output bindings', () => {
  const result = compileVideoWorkflow('video-preflight', {
    stepInputs: {
      probe: { inputPath: '/media/source.mp4' },
      'contact-sheet': { outputPath: '/media/source-contact.jpg', columns: 5, rows: 4, intervalSec: 3 },
    },
  })
  assert.equal(result.ok, true)
  const integrity = result.steps.find(item => item.id === 'integrity')
  const signal = result.steps.find(item => item.id === 'signal')
  const scenes = result.steps.find(item => item.id === 'scenes')
  const sheet = result.steps.find(item => item.id === 'contact-sheet')
  assert.equal(integrity.inputBindings.inputPath.$ref, 'steps.probe.output.path')
  assert.equal(signal.inputBindings.inputPath.$ref, 'steps.probe.output.path')
  assert.equal(scenes.inputBindings.inputPath.$ref, 'steps.probe.output.path')
  assert.equal(sheet.inputBindings.inputPath.$ref, 'steps.probe.output.path')
  assert.equal(sheet.inputBindings.outputPath, '/media/source-contact.jpg')
  assert.deepEqual(sheet.dependsOn, ['probe'])
})

test('audio mastering workflow binds downstream quality and safety checks to the normalized output', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-master-workflow-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const out = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root })
  const create = out.tools.find(item => item.name === 'creative_workflow_task_create')
  const result = await create.execute({
    id: 'audio-mastering-chain',
    taskId: 'mastering-task',
    stepInputs: {
      silence: { inputPath: '/media/voice.wav' },
      master: { inputPath: '/media/voice.wav', outputPath: '/media/voice-master.wav', targetI: -16, targetTp: -1.5, targetLra: 11 },
    },
  })
  assert.equal(result.ok, true)
  const step = id => result.task.steps.find(item => item.id === id)
  const master = step('master')
  assert.equal(master.sideEffect, 'filesystem')
  assert.equal(master.approvalPolicy, 'always')
  const quality = JSON.parse(step('quality').action)
  const safety = JSON.parse(step('safety').action)
  assert.equal(quality.inputBindings.filePath.$ref, 'steps.master.output.path')
  assert.equal(safety.inputBindings.filePath.$ref, 'steps.master.output.path')
  assert.deepEqual(step('quality').dependsOn, ['master'])
})

test('color-match workflow keeps a human review gate between preview and final render', () => {
  const result = compileVideoWorkflow('color-match-grade', {
    stepInputs: {
      match: { referencePath: '/media/reference.mp4', targetPath: '/media/shot.mp4' },
      preview: { inputPath: '/media/shot.mp4', outputPath: '/media/shot-preview.png', atSec: 1 },
      render: { inputPath: '/media/shot.mp4', outputPath: '/media/shot-graded.mp4' },
    },
  })
  assert.equal(result.ok, true)
  const step = id => result.steps.find(item => item.id === id)
  assert.equal(step('preview').inputBindings.grade.$ref, 'steps.match.output.grade')
  assert.equal(step('render').inputBindings.grade.$ref, 'steps.match.output.grade')
  assert.equal(step('preview').requiresApproval, true)
  assert.equal(step('render').requiresApproval, true)
  assert.ok(result.gates.some(item => item.stepId === 'review'))
  assert.equal(result.execution.automaticToolExecution, false)
})

test('all newly added built-in media workflows point only to registered tools', () => {
  const root = '/tmp/dsh-workflow-capability-smoke'
  const out = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root })
  const registered = new Set(out.tools.map(item => item.name))
  for (const workflow of VIDEO_WORKFLOW_PRESETS.filter(item => ['video-preflight', 'audio-mastering-chain', 'media-proxy-transcode', 'color-match-grade'].includes(item.id))) {
    for (const item of workflow.steps) if (item.type === 'tool') assert.ok(registered.has(item.tool), `${workflow.id}.${item.id} references missing ${item.tool}`)
  }
})
