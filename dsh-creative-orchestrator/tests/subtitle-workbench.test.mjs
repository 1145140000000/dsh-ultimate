import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSubtitles, validateSubtitles, exportSubtitles, buildSubtitleBurnInPlan, normalizeSubtitleBurnInStyle, compileSubtitleForceStyle } from '../lib/subtitle-workbench.js'

test('SRT parses and round-trips timestamps and multiline text', () => {
  const source = '1\n00:00:01,250 --> 00:00:03,500\nHello\nworld\n\n2\n00:00:04,000 --> 00:00:05,000\nNext'
  const parsed = parseSubtitles(source)
  assert.equal(parsed.cueCount, 2)
  assert.equal(parsed.cues[0].startSec, 1.25)
  assert.match(exportSubtitles(parsed.cues), /00:00:01,250 --> 00:00:03,500/)
})
test('WebVTT parses cue settings and exports valid WEBVTT header', () => {
  const parsed = parseSubtitles('WEBVTT\n\n00:00:01.000 --> 00:00:02.000 line:90%\nCaption', { format: 'auto' })
  assert.equal(parsed.format, 'vtt')
  assert.equal(parsed.cues[0].settings.raw, 'line:90%')
  assert.match(exportSubtitles(parsed.cues, { format: 'vtt' }), /^WEBVTT/)
})
test('subtitle validation detects overlap, duration overflow and safe-area errors', () => {
  const result = validateSubtitles([{ id: 'a', startSec: 0, endSec: 3, text: 'A' }, { id: 'b', startSec: 2, endSec: 5, text: 'B' }], { durationSec: 4, safeArea: { left: 0.8 } })
  assert.equal(result.ok, false)
  assert.ok(result.warnings.some(x => x.includes('overlaps')))
  assert.ok(result.errors.some(x => x.includes('exceeds media duration')))
  assert.ok(result.errors.some(x => x.includes('safeArea.left')))
  const duplicate = validateSubtitles([{ id: 'same', startSec: 0, endSec: 1, text: 'A' }, { id: 'same', startSec: 1, endSec: 2, text: 'B' }])
  assert.ok(duplicate.errors.some(x => x.includes('duplicate cue id')))
})
test('subtitle burn-in creates an explicit non-executed plan with bounded style', () => {
  const plan = buildSubtitleBurnInPlan({ filePath: '/media/in.mp4', outputPath: '/media/out.mp4', subtitlePath: '/media/a.srt', style: { fontSize: 200, outline: -1 } })
  assert.equal(plan.status, 'plan-only-not-executed')
  assert.match(plan.filter, /FontSize=96/)
  assert.match(plan.filter, /Outline=0/)
})
test('subtitle parser rejects malformed timestamps and oversized inputs', () => {
  assert.throws(() => parseSubtitles('1\n00:99:99,000 --> 00:00:03,000\nX'), /invalid subtitle timestamp/)
  assert.throws(() => parseSubtitles('x'.repeat(2 * 1024 * 1024 + 1)), /under 2 MiB/)
})


test('subtitle burn-in style is a strict ASS whitelist with deterministic force-style output', () => {
  const style = normalizeSubtitleBurnInStyle({ fontSize: 36, marginV: 88, marginL: 60, marginR: 60, outline: 3, shadow: 1, alignment: 8, bold: true, italic: false, primaryColour: '&H00E8EDF2' })
  assert.equal(style.fontSize, 36)
  assert.equal(style.bold, true)
  assert.match(compileSubtitleForceStyle(style), /FontSize=36,MarginV=88,MarginL=60,MarginR=60/)
  assert.match(compileSubtitleForceStyle(style), /Bold=-1,Italic=0/)
  assert.throws(() => normalizeSubtitleBurnInStyle({ fontName: 'x\'\,FontSize=99' }), /unsupported subtitle style field/)
  assert.equal(normalizeSubtitleBurnInStyle({ fontSize: 0 }).fontSize, 12)
  assert.throws(() => normalizeSubtitleBurnInStyle({ bold: 'false' }), /must be boolean/)
  assert.throws(() => normalizeSubtitleBurnInStyle({ primaryColour: "&H00FFFFFF,BorderStyle=3" }), /ASS colour/)
  const plan = buildSubtitleBurnInPlan({ filePath: '/media/a.mp4', outputPath: '/media/b.mp4', subtitlePath: "/media/a'b.srt", style: { fontSize: 24 } })
  assert.equal(plan.style.fontSize, 24)
  assert.match(plan.filter, /force_style=/)
})
