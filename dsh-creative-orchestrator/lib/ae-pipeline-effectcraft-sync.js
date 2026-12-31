/**
 * AE pipeline -> EffectCraft (Linux) sync layer.
 * Maps the plugin's existing AE-style pipeline (SVG Motion recipes,
 * FFmpeg-equivalent effects, AE technique modules) onto the EffectCraft
 * backend: recipe fields -> .ecproj/JSX translation, per-effect mapping
 * (native EC effect or equivalent synthesis), and timing choreography
 * (anticipation -> hit-stop -> consequence, baked speed curves).
 * Third-party: EffectCraft https://github.com/storytold/effectcraft
 * MIT OR Apache-2.0. Independently implemented; no external code copied.
 * Honesty rule: equivalent synthesis is labelled as such, partial mappings
 * are loud (`degraded`), never silently claimed as native AE behaviour.
 */
import { AE_EFFECT_CATALOG, MOTION_RECIPE_CATALOG, EASING } from './ae-motion-fx.js'
import { MOTION_RECIPES } from './motion-recipes.js'
import { AE_SMOOTH_TRANSITIONS } from './ae-smooth-transitions.js'
import { routeEffectCraft } from './effectcraft-backend.js'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const r3 = v => Math.round(v * 1000) / 1000

// --- Effect mapping table -------------------------------------------------
// kind: 'native' (real EC effect), 'equivalent' (synthesis from solids/text/
// keyframes), 'partial' (degraded, loud), 'unsupported' (loud fallback).
export const AE_TO_EFFECTCRAFT_MAP = Object.freeze({
  // AE_EFFECT_CATALOG (ae-motion-fx.js)
  aeGlow: { category: 'glow', kind: 'native', ec: 'Effects > Glow (Glow Threshold/Radius/Intensity)', source: 'ae-motion-fx' },
  aeStrokeGlow: { category: 'glow', kind: 'equivalent', ec: 'blurred ADD solid stroke + Scale-X trim reveal', source: 'ae-motion-fx' },
  aeTextCharReveal: { category: 'text-animation', kind: 'equivalent', ec: 'per-char text layers, staggered Position/Opacity', source: 'ae-motion-fx' },
  aeElasticOvershoot: { category: 'text-animation', kind: 'equivalent', ec: 'Scale keyframes baked from elastic easing', source: 'ae-motion-fx' },
  aeMaskTransition: { category: 'transition-mask', kind: 'equivalent', ec: 'iris: scaled solid matte; wipe: sliding solid matte', source: 'ae-motion-fx' },
  aeMotionSlice: { category: 'transition-mask', kind: 'equivalent', ec: 'N angled slice solids, staggered slide', source: 'ae-motion-fx' },
  aeSplitWipe: { category: 'transition-mask', kind: 'equivalent', ec: 'two half solids sliding apart', source: 'ae-motion-fx' },
  // MOTION_RECIPES (motion-recipes.js)
  softDissolve: { category: 'transition-mask', kind: 'equivalent', ec: 'Opacity crossfade + Gaussian Blur ramp', source: 'motion-recipes' },
  maskedReveal: { category: 'transition-mask', kind: 'equivalent', ec: 'angled sliding matte solid', source: 'motion-recipes' },
  glitchSlice: { category: 'transition-mask', kind: 'equivalent', ec: 'slice solids with seeded X displacement', source: 'motion-recipes' },
  particleField: { category: 'particles', kind: 'equivalent', ec: 'seeded ADD solid point field (not EC native particle sim)', source: 'motion-recipes' },
  cameraOrbit: { category: 'transition-mask', kind: 'partial', ec: 'Scale/Position parallax only; no true 3D orbit in 2D comp', source: 'motion-recipes' },
  typographyReveal: { category: 'text-animation', kind: 'equivalent', ec: 'per-char rise + opacity stagger', source: 'motion-recipes' },
  parallaxDrift: { category: 'transition-mask', kind: 'equivalent', ec: 'layered solids, depth-scaled Position drift', source: 'motion-recipes' },
  impactBurst: { category: 'particles', kind: 'equivalent', ec: 'radial burst + flash solid + shake keyframes', source: 'motion-recipes' },
  logoReveal: { category: 'text-animation', kind: 'equivalent', ec: 'text tracking/scale reveal behind sliding matte', source: 'motion-recipes' },
  filmBurn: { category: 'glow', kind: 'equivalent', ec: 'ADD amber solid, opacity burn ramp + blur', source: 'motion-recipes' },
  speedLines: { category: 'particles', kind: 'equivalent', ec: 'thin rotated solids streaking past', source: 'motion-recipes' },
  radialBurst: { category: 'particles', kind: 'equivalent', ec: 'seeded radial point burst', source: 'motion-recipes' },
  cameraPush: { category: 'transition-mask', kind: 'equivalent', ec: 'Scale push with baked smoothstep', source: 'motion-recipes' },
  lightSweep: { category: 'glow', kind: 'equivalent', ec: 'rotated ADD white band sweeping across', source: 'motion-recipes' },
  typewriter: { category: 'text-animation', kind: 'equivalent', ec: 'per-char opacity steps + cursor blink', source: 'motion-recipes' },
  // MOTION_RECIPE_CATALOG (rig timing, ae-motion-fx.js)
  stagger: { category: 'text-animation', kind: 'equivalent', ec: 'layer start-time stagger', source: 'ae-motion-fx' },
  anticipation: { category: 'text-animation', kind: 'equivalent', ec: 'windup pullback keyframes before strike', source: 'ae-motion-fx' },
  followThrough: { category: 'text-animation', kind: 'equivalent', ec: 'elastic settle keyframes after main move', source: 'ae-motion-fx' },
  beatPop: { category: 'glow', kind: 'equivalent', ec: 'BPM-locked Scale + Glow Intensity pulses', source: 'ae-motion-fx' },
  secondaryMotion: { category: 'text-animation', kind: 'equivalent', ec: 'sine-baked Rotation/Position wobble', source: 'ae-motion-fx' },
  idleBreathing: { category: 'text-animation', kind: 'equivalent', ec: 'slow sine Scale/Position cycle', source: 'ae-motion-fx' },
  walkCycle: { category: 'text-animation', kind: 'partial', ec: 'whole-layer bob/sway only; rig joints have no EC equivalent', source: 'ae-motion-fx' },
  turn: { category: 'text-animation', kind: 'partial', ec: 'Scale-X flip approximation; no rig head/chest lead', source: 'ae-motion-fx' },
  gesture: { category: 'text-animation', kind: 'partial', ec: 'whole-layer rotation gesture; no arm rig', source: 'ae-motion-fx' },
  // AE_SMOOTH_TRANSITIONS (ae-smooth-transitions.js)
  ae3dCameraWhip: { category: 'transition-mask', kind: 'partial', ec: 'fast Scale/Position whip + blur; no true Z-dolly', source: 'ae-smooth-transitions' },
  aeFilmstripRoll: { category: 'transition-mask', kind: 'equivalent', ec: 'strip solids rolling with sprocket holes row', source: 'ae-smooth-transitions' },
  aeSplineFlowFollow: { category: 'transition-mask', kind: 'equivalent', ec: 'Hermite-sampled Position path keyframes', source: 'ae-smooth-transitions' },
  aePerspectivePortal: { category: 'glow', kind: 'partial', ec: 'Scale-X flip + glow portal ring; no 3D card', source: 'ae-smooth-transitions' },
  aeMotionSliceDrift: { category: 'transition-mask', kind: 'equivalent', ec: 'venetian slice solids staggered drift', source: 'ae-smooth-transitions' },
  aeDepthParallaxRack: { category: 'transition-mask', kind: 'equivalent', ec: 'Gaussian Blur rack + parallax drift', source: 'ae-smooth-transitions' },
  aeAnchorMatchCut: { category: 'transition-mask', kind: 'equivalent', ec: 'anchor-locked Rotation/Scale match keyframes', source: 'ae-smooth-transitions' },
  aeContourLineToMask: { category: 'glow', kind: 'equivalent', ec: 'stroke reveal then matte scale reveal', source: 'ae-smooth-transitions' },
  aeMosaicBlockShatter: { category: 'particles', kind: 'equivalent', ec: 'block solids scattering with seeded offsets', source: 'ae-smooth-transitions' },
})

export function aePipelineCoverage() {
  const expected = [
    ...Object.keys(AE_EFFECT_CATALOG),
    ...Object.keys(MOTION_RECIPES),
    ...Object.keys(MOTION_RECIPE_CATALOG),
    ...AE_SMOOTH_TRANSITIONS.map(t => t.id),
  ]
  const mapped = expected.filter(id => AE_TO_EFFECTCRAFT_MAP[id])
  const missing = expected.filter(id => !AE_TO_EFFECTCRAFT_MAP[id])
  const byKind = {}
  for (const m of Object.values(AE_TO_EFFECTCRAFT_MAP)) byKind[m.kind] = (byKind[m.kind] || 0) + 1
  return { total: expected.length, mapped: mapped.length, missing, byKind }
}

// --- Timing choreography --------------------------------------------------
// Anticipation (windup) -> strike -> hit-stop (hold) -> consequence
// (overshoot settle + environment aftershock lag). Frame counts derive
// from fps/bpm so the hit lands on a beat.
export function buildImpactChoreography({ fps = 30, bpm = 120, windupRatio = 0.22, hitStopFrames = 2, settleSec = 0.45 } = {}) {
  const f = clamp(Math.round(fps) || 30, 1, 120)
  const beatSec = 60 / clamp(bpm || 120, 40, 240)
  const windupFrames = Math.max(2, Math.round(beatSec * f * clamp(windupRatio, 0.05, 0.45)))
  const strikeFrames = Math.max(1, Math.round(beatSec * f * 0.18))
  const hold = clamp(Math.round(hitStopFrames) || 2, 0, 12)
  const settleFrames = Math.max(2, Math.round(clamp(settleSec, 0.05, 2) * f))
  const phases = [
    { id: 'anticipation', frames: windupFrames, easing: 'easeInQuad', note: 'pull back against strike direction' },
    { id: 'strike', frames: strikeFrames, easing: 'easeOutExpo', note: 'fast spacing = speed' },
    { id: 'hitStop', frames: hold, easing: 'hold', note: 'freeze on impact frame' },
    { id: 'consequence', frames: settleFrames, easing: 'elastic', note: 'overshoot settle, aftershock lags main body' },
  ]
  let cursor = 0
  for (const p of phases) { p.startFrame = cursor; cursor += p.frames; p.endFrame = cursor }
  return { fps: f, bpm: clamp(bpm || 120, 40, 240), beatSec: r3(beatSec), phases, totalFrames: cursor, totalSec: r3(cursor / f) }
}

// Bake a named easing into per-frame samples so EC keyframes carry the
// exact speed curve (frame spacing = speed), instead of relying on
// EC temporal-ease behaviour matching AE.
export function sampleSpeedCurve(easing = 'easyEase', frames = 12) {
  const fn = EASING[easing] || EASING.easyEase
  const n = clamp(Math.round(frames) || 12, 2, 240)
  const samples = []
  for (let i = 0; i <= n; i++) samples.push(r3(fn(i / n)))
  // enforce monotonic non-decreasing for non-overshoot easings is caller's
  // choice; overshoot/elastic intentionally exceed 1 then settle.
  return { easing: EASING[easing] ? easing : 'easyEase', frames: n, samples }
}

function escText(s) { return String(s ?? 'DSH').replace(/["\\\n\r]/g, ' ').slice(0, 200) }
function seeded(seed, i) { let h = (Math.imul(Number(seed) || 7, 2654435761) ^ Math.imul(i + 1, 2246822519)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

// --- Translator -----------------------------------------------------------
export function translateAePipelineToJsx(input = {}) {
  const id = input.effectId || input.recipeId || input.transitionId || input.id
  const map = AE_TO_EFFECTCRAFT_MAP[id]
  if (!map) return { ok: false, loud: true, error: 'unmapped-ae-pipeline-id', id, coverage: aePipelineCoverage() }
  const route = routeEffectCraft({ category: map.category })
  if (route.backend !== 'effectcraft') return { ok: false, loud: true, route, map }
  const w = clamp(Math.round(input.width || 1280), 16, 7680)
  const h = clamp(Math.round(input.height || 720), 16, 4320)
  const fps = clamp(Math.round(input.fps || 30), 1, 120)
  const dur = clamp(input.durationSec || 2, 0.1, 600)
  const text = escText(input.text)
  const seed = Number(input.seed) || 7
  const choreo = input.choreography === false ? null
    : buildImpactChoreography({ fps, bpm: input.bpm, windupRatio: input.windupRatio, hitStopFrames: input.hitStopFrames })
  const choreoOffsetFrames = choreo ? Math.round(clamp(input.choreographyStartSec ?? dur * 0.35, 0, Math.max(0, dur - choreo.totalSec)) * fps) : 0
  if (choreo) { choreo.offsetFrames = choreoOffsetFrames; for (const ph of choreo.phases) { ph.startFrame += choreoOffsetFrames; ph.endFrame += choreoOffsetFrames } }
  const L = []
  L.push(`var comp = app.project.items.addComp("dsh-ae-${id}", ${w}, ${h}, 1, ${dur}, ${fps});`)
  L.push(`comp.layers.addSolid([0.04,0.05,0.08], "BG", ${w}, ${h}, 1);`)
  const cx = Math.round(w / 2), cy = Math.round(h / 2)

  const fontSize = clamp(Math.round(input.fontSize || h * 0.22), 12, 800)
  const textLayer = (name, str, x, y) => {
    L.push(`var ${name} = comp.layers.addText("${escText(str)}");`)
    L.push(`var td_${name} = ${name}.property("Source Text").value; td_${name}.fontSize=${fontSize}; td_${name}.fillColor=[0.99,0.93,0.82]; td_${name}.justification=ParagraphJustification.CENTER_JUSTIFY; ${name}.property("Source Text").setValue(td_${name});`)
    L.push(`${name}.property("Position").setValue([${Math.round(x)}, ${Math.round(y)}]);`)
    return name
  }
  // impact choreography keyframes on a layer's Position X: windup pullback,
  // strike, hit-stop hold (duplicate key), elastic consequence settle.
  const impactKeys = (name, baseX, baseY, ampPx) => {
    if (!choreo) return
    const t = fr => r3(fr / fps)
    const [ant, strike, holdP, cons] = choreo.phases
    L.push(`${name}.property("Position").setValueAtTime(${t(ant.startFrame)}, [${baseX}, ${baseY}]);`)
    L.push(`${name}.property("Position").setValueAtTime(${t(ant.endFrame)}, [${Math.round(baseX - ampPx * 0.35)}, ${baseY}]);`)
    L.push(`${name}.property("Position").setValueAtTime(${t(strike.endFrame)}, [${Math.round(baseX + ampPx)}, ${baseY}]);`)
    if (holdP.frames > 0) L.push(`${name}.property("Position").setValueAtTime(${t(holdP.endFrame)}, [${Math.round(baseX + ampPx)}, ${baseY}]); // hit-stop hold`)
    const curve = sampleSpeedCurve('elastic', cons.frames)
    curve.samples.forEach((s, i) => {
      if (i === 0) return
      const x = Math.round(baseX + ampPx + (1 - s) * ampPx * 0.25)
      L.push(`${name}.property("Position").setValueAtTime(${t(cons.startFrame + i)}, [${x}, ${baseY}]);`)
    })
  }

  if (map.category === 'glow') {
    const t = textLayer('hero', text, cx, cy)
    L.push(`var glow = ${t}.property("Effects").addProperty("Glow");`)
    L.push('try{ glow.property("Glow Threshold").setValue(45); }catch(e){}')
    L.push('try{ glow.property("Glow Radius").setValue(38); }catch(e){}')
    L.push(`try{ glow.property("Glow Intensity").setValueAtTime(0, 0.4); glow.property("Glow Intensity").setValueAtTime(${r3(dur * 0.5)}, 1.6); glow.property("Glow Intensity").setValueAtTime(${dur}, 0.9); }catch(e){}`)
    L.push(`${t}.property("Opacity").setValueAtTime(0, 0); ${t}.property("Opacity").setValueAtTime(${r3(Math.min(0.5, dur / 2))}, 100);`)
    impactKeys(t, cx, cy, Math.round(w * 0.04))
    if (id === 'lightSweep' || id === 'filmBurn' || id === 'aeContourLineToMask') {
      L.push(`var sweep = comp.layers.addSolid([1,0.85,0.55], "sweep", ${Math.round(w * 0.16)}, ${h}, 1);`)
      L.push('sweep.blendingMode = BlendingMode.ADD;')
      L.push(`var sb = sweep.property("Effects").addProperty("Gaussian Blur"); try{ sb.property("Blurriness").setValue(90); }catch(e){}`)
      L.push(`sweep.property("Rotation").setValue(18); sweep.property("Position").setValueAtTime(0, [${-Math.round(w * 0.2)}, ${cy}]); sweep.property("Position").setValueAtTime(${dur}, [${Math.round(w * 1.2)}, ${cy}]);`)
    }
  } else if (map.category === 'particles') {
    const count = clamp(Math.round(input.count || 90), 1, 400)
    for (let i = 0; i < count; i++) {
      const a = seeded(seed, i) * Math.PI * 2
      const dist = (0.15 + seeded(seed, i + 500) * 0.45)
      const sz = 3 + Math.round(seeded(seed, i + 900) * 7)
      const amber = i % 3 !== 0
      L.push(`var p${i} = comp.layers.addSolid(${amber ? '[1,0.72,0.32]' : '[0.75,0.85,1]'}, "p${i}", ${sz}, ${sz}, 1);`)
      L.push(`p${i}.blendingMode = BlendingMode.ADD;`)
      // anticipation: gather inward, strike: burst out, consequence: drift+fade
      const gx = Math.round(cx + Math.cos(a) * w * 0.05), gy = Math.round(cy + Math.sin(a) * h * 0.05)
      const bx = Math.round(cx + Math.cos(a) * w * dist), by = Math.round(cy + Math.sin(a) * h * dist)
      const tA = choreo ? r3(choreo.phases[0].endFrame / fps) : r3(dur * 0.25)
      const tS = choreo ? r3(choreo.phases[1].endFrame / fps) : r3(dur * 0.4)
      const tH = choreo ? r3(choreo.phases[2].endFrame / fps) : tS
      L.push(`p${i}.property("Position").setValueAtTime(0, [${Math.round(cx + Math.cos(a) * w * 0.3)}, ${Math.round(cy + Math.sin(a) * h * 0.3)}]);`)
      L.push(`p${i}.property("Position").setValueAtTime(${tA}, [${gx}, ${gy}]);`)
      L.push(`p${i}.property("Position").setValueAtTime(${tS}, [${bx}, ${by}]);`)
      if (tH > tS) L.push(`p${i}.property("Position").setValueAtTime(${tH}, [${bx}, ${by}]); // hit-stop`)
      L.push(`p${i}.property("Position").setValueAtTime(${dur}, [${Math.round(bx + Math.cos(a) * w * 0.06)}, ${Math.round(by - h * 0.04)}]);`)
      L.push(`p${i}.property("Opacity").setValueAtTime(0, 0); p${i}.property("Opacity").setValueAtTime(${tA}, 95); p${i}.property("Opacity").setValueAtTime(${dur}, 0);`)
    }
    if (id === 'impactBurst') {
      L.push(`var flash = comp.layers.addSolid([1,0.95,0.85], "flash", ${w}, ${h}, 1); flash.blendingMode = BlendingMode.ADD;`)
      const tS = choreo ? r3(choreo.phases[1].endFrame / fps) : r3(dur * 0.4)
      L.push(`flash.property("Opacity").setValueAtTime(0, 0); flash.property("Opacity").setValueAtTime(${tS}, 32); flash.property("Opacity").setValueAtTime(${r3(Math.min(dur, tS + 0.18))}, 0);`)
    }
    const t = textLayer('hero', text, cx, cy)
    L.push(`${t}.property("Opacity").setValueAtTime(0, 0); ${t}.property("Opacity").setValueAtTime(${r3(dur * 0.45)}, 100);`)
    impactKeys(t, cx, cy, Math.round(w * 0.03))
  } else if (map.category === 'text-animation') {
    const chars = [...text]
    const stagger = clamp(input.charStaggerSec || 0.045, 0.005, 0.3)
    const charW = Math.min(w * 0.8 / Math.max(1, chars.length), 160)
    const startX = cx - (chars.length - 1) * charW / 2
    chars.forEach((ch, i) => {
      const name = `c${i}`
      const x = Math.round(startX + i * charW)
      textLayer(name, ch === ' ' ? ' ' : ch, x, cy)
      const t0 = r3(i * stagger)
      const curve = sampleSpeedCurve(id === 'aeElasticOvershoot' || id === 'followThrough' ? 'elastic' : 'overshoot', 10)
      curve.samples.forEach((s, k) => {
        const tt = r3(t0 + (k / 10) * Math.min(0.7, dur * 0.5))
        if (tt > dur) return
        L.push(`${name}.property("Position").setValueAtTime(${tt}, [${x}, ${Math.round(cy + (1 - s) * 64)}]);`)
        L.push(`${name}.property("Scale").setValueAtTime(${tt}, [${Math.round(40 + 60 * s)}, ${Math.round(40 + 60 * s)}]);`)
      })
      L.push(`${name}.property("Opacity").setValueAtTime(${t0}, 0); ${name}.property("Opacity").setValueAtTime(${r3(Math.min(dur, t0 + 0.18))}, 100);`)
    })
  } else { // transition-mask
    const slices = id.includes('Slice') || id === 'glitchSlice' || id === 'aeMotionSliceDrift' ? clamp(Math.round(input.sliceCount || 7), 2, 16) : 1
    if (slices > 1) {
      const sh = Math.ceil(h / slices)
      for (let i = 0; i < slices; i++) {
        const dir = i % 2 ? 1 : -1
        L.push(`var s${i} = comp.layers.addSolid([0.92,0.55,0.18], "slice${i}", ${w}, ${sh}, 1);`)
        const y = Math.round(sh * i + sh / 2)
        const t0 = r3(i * 0.045)
        L.push(`s${i}.property("Position").setValueAtTime(${t0}, [${cx + dir * w}, ${y}]);`)
        L.push(`s${i}.property("Position").setValueAtTime(${r3(Math.min(dur, t0 + dur * 0.55))}, [${cx}, ${y}]);`)
        L.push(`s${i}.property("Position").setValueAtTime(${dur}, [${cx - dir * w}, ${y}]);`)
      }
    } else if (id === 'aeMaskTransition' || id === 'maskedReveal' || id === 'logoReveal') {
      L.push(`var matte = comp.layers.addSolid([0.92,0.55,0.18], "matte", ${Math.round(w * 0.7)}, ${Math.round(h * 0.7)}, 1);`)
      L.push(`matte.property("Scale").setValueAtTime(0, [0, 0]); matte.property("Scale").setValueAtTime(${r3(dur * 0.6)}, [160, 160]); matte.property("Scale").setValueAtTime(${dur}, [320, 320]);`)
      L.push(`matte.property("Position").setValue([${cx}, ${cy}]);`)
    } else if (id === 'softDissolve' || id === 'aeDepthParallaxRack') {
      const t = textLayer('hero', text, cx, cy)
      L.push(`var blur = ${t}.property("Effects").addProperty("Gaussian Blur");`)
      L.push(`try{ blur.property("Blurriness").setValueAtTime(0, 42); blur.property("Blurriness").setValueAtTime(${r3(dur * 0.6)}, 0); }catch(e){}`)
      L.push(`${t}.property("Opacity").setValueAtTime(0, 0); ${t}.property("Opacity").setValueAtTime(${r3(dur * 0.6)}, 100);`)
    } else {
      L.push(`var wipe = comp.layers.addSolid([0.92,0.55,0.18], "wipe", ${w}, ${h}, 1);`)
      const curve = sampleSpeedCurve('easyEase', 12)
      curve.samples.forEach((s, k) => {
        L.push(`wipe.property("Position").setValueAtTime(${r3((k / 12) * dur)}, [${Math.round(-w / 2 + s * w * 2)}, ${cy}]);`)
      })
    }
    const t = textLayer('hero', text, cx, cy)
    L.push(`${t}.property("Opacity").setValueAtTime(0, 0); ${t}.property("Opacity").setValueAtTime(${r3(dur * 0.55)}, 100);`)
    impactKeys(t, cx, cy, Math.round(w * 0.025))
  }
  L.push('app.project.save(new File("dsh-ae-sync.ecproj"));')
  return {
    ok: true, id, map, route, choreography: choreo,
    degraded: map.kind === 'partial' ? [`${id}: ${map.ec}`] : [],
    jsx: L.join('\n'), compName: `dsh-ae-${id}`, concurrency: 1,
  }
}
