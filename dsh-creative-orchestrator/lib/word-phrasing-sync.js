/**
 * Third-party Reference Notice
 * - Projects: Cinetic (`Leonxlnx/cinetic`, Leonxlnx, MIT) & OpenFilm (`openfilm/openfilm`, OpenFilm Contributors, MIT)
 * - Referenced mechanisms: Voiceover-aligned word-level phrasing, breath-pause segmentation, and deterministic `t`-driven emphasis pulse for kinetic typography
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no code/assets/copy copied)
 * - Date: 2026-12-29
 */

const BLOCKED_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const SENTENCE_PUNCT_RE = /[.!?。？！;；:：…]+$/
const CLAUSE_PUNCT_RE = /[,，、—–]+$/

function finiteNum(val, fallback) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function clamp(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

function round3(val) {
  return Number(finiteNum(val, 0).toFixed(3))
}

function safeJsonForInlineScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function tokenizeScript(script) {
  const raw = String(script || '').trim()
  if (!raw) return []
  const tokens = []
  // Split whitespace chunks; further split CJK runs into compact word/clause units if no spaces exist
  const chunks = raw.split(/\s+/).filter(Boolean)
  for (const chunk of chunks) {
    if (/[\u4e00-\u9fff]{6,}/.test(chunk)) {
      const parts = chunk.match(/[\u4e00-\u9fff]{1,2}[，。！？；：、,.!?;:]?|[^\u4e00-\u9fff]+/g) || [chunk]
      for (const p of parts) {
        if (p.trim()) tokens.push(p.trim())
      }
    } else {
      tokens.push(chunk)
    }
  }
  return tokens
}

function lookupEnergyMultiplier(pace, tSec) {
  if (!pace || !Array.isArray(pace.energyCurve) || pace.energyCurve.length === 0) return 1
  for (const win of pace.energyCurve) {
    const start = finiteNum(win?.startSec, 0)
    const end = finiteNum(win?.endSec, start + 1)
    if (tSec >= start && tSec <= end) {
      const e = clamp(finiteNum(win?.avgEnergy, 0.4), 0, 1)
      // Higher energy -> slightly faster word cadence (smaller duration multiplier)
      return clamp(1.18 - e * 0.36, 0.82, 1.18)
    }
  }
  return 1
}

function estimateWordStress(text, explicitStress, emphasisSet) {
  if (explicitStress !== undefined && Number.isFinite(Number(explicitStress))) {
    return round3(clamp(Number(explicitStress), 0, 1))
  }
  const clean = String(text || '').replace(/[^\w\u4e00-\u9fff]/g, '').toLowerCase()
  if (clean && emphasisSet.has(clean)) return 1
  if (SENTENCE_PUNCT_RE.test(String(text || ''))) return 0.72
  if (/[A-Z]{2,}/.test(String(text || '')) || /\d+/.test(String(text || ''))) return 0.8
  return 0.35
}

/**
 * Aligns either explicit timed words `[{ text, startSec, endSec, stress? }]` or plain script text
 * into monotonic, non-overlapping word timings and natural breath phrases.
 */
export function alignWordPhrasing(input, options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const pace = opts.pace && typeof opts.pace === 'object' ? opts.pace : (input && typeof input === 'object' && !Array.isArray(input) ? input.pace : null)
  const emphasisWords = Array.isArray(opts.emphasisWords)
    ? opts.emphasisWords
    : (input && typeof input === 'object' && !Array.isArray(input) && Array.isArray(input.emphasisWords) ? input.emphasisWords : [])
  const emphasisSet = new Set(emphasisWords.map((w) => String(w || '').replace(/[^\w\u4e00-\u9fff]/g, '').toLowerCase()).filter(Boolean))
  const pauseSplitSec = clamp(finiteNum(opts.pauseSplitSec, 0.28), 0.05, 5)
  const minWordSec = clamp(finiteNum(opts.minWordSec, 0.08), 0.02, 2)

  let rawWords = null
  let rawScript = ''
  if (Array.isArray(input)) {
    rawWords = input
  } else if (typeof input === 'string') {
    rawScript = input
  } else if (input && typeof input === 'object') {
    if (Array.isArray(input.words) && input.words.length > 0) rawWords = input.words
    if (typeof input.script === 'string') rawScript = input.script
  }

  const targetDur = opts.durationSec !== undefined
    ? clamp(finiteNum(opts.durationSec, 8), 0.5, 600)
    : (input && typeof input === 'object' && !Array.isArray(input) && input.durationSec !== undefined
        ? clamp(finiteNum(input.durationSec, 8), 0.5, 600)
        : (pace && Number.isFinite(Number(pace.durationSec)) ? clamp(Number(pace.durationSec), 0.5, 600) : 8))

  const normalizedWords = []
  if (rawWords && rawWords.length > 0) {
    let cursor = 0
    for (let i = 0; i < rawWords.length; i += 1) {
      const item = rawWords[i]
      if (!item || typeof item !== 'object') continue
      const text = String(item.text ?? item.word ?? '').trim()
      if (!text || BLOCKED_PROTO_KEYS.has(text)) continue
      const rawStart = Number(item.startSec ?? item.start)
      const rawEnd = Number(item.endSec ?? item.end)
      let startSec = Number.isFinite(rawStart) && rawStart >= 0 ? rawStart : cursor
      if (startSec < cursor) startSec = cursor
      let endSec = Number.isFinite(rawEnd) && rawEnd > startSec ? rawEnd : startSec + minWordSec
      if (endSec - startSec < minWordSec) endSec = startSec + minWordSec
      const stress = estimateWordStress(text, item.stress, emphasisSet)
      normalizedWords.push({
        index: normalizedWords.length,
        text,
        startSec: round3(startSec),
        endSec: round3(endSec),
        durationSec: round3(endSec - startSec),
        stress,
        pauseAfterSec: 0,
      })
      cursor = endSec
    }
  } else {
    const tokens = tokenizeScript(rawScript)
    if (tokens.length > 0) {
      const weights = tokens.map((tok, i) => {
        const base = Math.max(1, tok.replace(/[^\w\u4e00-\u9fff]/g, '').length)
        const punctPause = SENTENCE_PUNCT_RE.test(tok) ? 0.34 : (CLAUSE_PUNCT_RE.test(tok) ? 0.18 : 0.04)
        const estT = (i / Math.max(1, tokens.length)) * targetDur
        const paceMul = lookupEnergyMultiplier(pace, estT)
        return {
          text: tok,
          speakWeight: Math.pow(base, 0.72) * paceMul,
          pauseWeight: i === tokens.length - 1 ? 0 : punctPause,
        }
      })
      const totalWeight = weights.reduce((acc, w) => acc + w.speakWeight + w.pauseWeight, 0) || 1
      let cursor = 0
      for (let i = 0; i < weights.length; i += 1) {
        const w = weights[i]
        const speakDur = Math.max(minWordSec, (w.speakWeight / totalWeight) * targetDur)
        const startSec = cursor
        const endSec = startSec + speakDur
        const pauseSec = w.pauseWeight > 0 ? (w.pauseWeight / totalWeight) * targetDur : 0
        normalizedWords.push({
          index: i,
          text: w.text,
          startSec: round3(startSec),
          endSec: round3(endSec),
          durationSec: round3(endSec - startSec),
          stress: estimateWordStress(w.text, undefined, emphasisSet),
          pauseAfterSec: round3(pauseSec),
        })
        cursor = endSec + pauseSec
      }
      // Fit total span strictly within targetDur if minWordSec pushed it over
      const lastEnd = normalizedWords[normalizedWords.length - 1].endSec
      if (lastEnd > targetDur && lastEnd > 0) {
        const scale = targetDur / lastEnd
        let prev = 0
        for (const wd of normalizedWords) {
          const ns = Math.max(prev, round3(wd.startSec * scale))
          const ne = Math.max(round3(ns + 0.01), round3(wd.endSec * scale))
          wd.startSec = ns
          wd.endSec = ne
          wd.durationSec = round3(ne - ns)
          wd.pauseAfterSec = round3(wd.pauseAfterSec * scale)
          prev = ne
        }
      }
    }
  }

  // Recompute pauseAfterSec honestly from word gaps when explicit timestamps were provided
  for (let i = 0; i < normalizedWords.length; i += 1) {
    const curr = normalizedWords[i]
    if (i < normalizedWords.length - 1) {
      const next = normalizedWords[i + 1]
      curr.pauseAfterSec = round3(Math.max(0, next.startSec - curr.endSec))
    } else if (rawWords && rawWords.length > 0) {
      curr.pauseAfterSec = 0
    }
  }

  // Segment into breath phrases by sentence/clause punctuation or pause threshold
  const phrases = []
  let bucket = []
  for (let i = 0; i < normalizedWords.length; i += 1) {
    const w = normalizedWords[i]
    bucket.push(w)
    const isLast = i === normalizedWords.length - 1
    const hasHardBreak = SENTENCE_PUNCT_RE.test(w.text)
    const hasSoftBreak = CLAUSE_PUNCT_RE.test(w.text) && bucket.length >= 3
    const hasPauseBreak = w.pauseAfterSec >= pauseSplitSec
    if (isLast || hasHardBreak || hasSoftBreak || hasPauseBreak) {
      const startSec = bucket[0].startSec
      const endSec = bucket[bucket.length - 1].endSec
      phrases.push({
        index: phrases.length,
        text: bucket.map((x) => x.text).join(' '),
        startSec: round3(startSec),
        endSec: round3(endSec),
        durationSec: round3(Math.max(0, endSec - startSec)),
        pauseAfterSec: round3(bucket[bucket.length - 1].pauseAfterSec),
        wordStartIndex: bucket[0].index,
        wordEndIndex: bucket[bucket.length - 1].index,
        wordCount: bucket.length,
        peakStress: round3(bucket.reduce((m, x) => Math.max(m, x.stress), 0)),
      })
      bucket = []
    }
  }

  const finalDurationSec = round3(
    Math.max(
      targetDur,
      normalizedWords.length > 0 ? normalizedWords[normalizedWords.length - 1].endSec : 0
    )
  )

  return {
    durationSec: finalDurationSec,
    wordCount: normalizedWords.length,
    phraseCount: phrases.length,
    pauseSplitSec: round3(pauseSplitSec),
    words: normalizedWords,
    phrases,
  }
}

/**
 * Deterministically evaluates the active phrase, active word, progress, and damped spring
 * emphasis pulse at timestamp `t`.
 */
export function evaluateWordPhraseAtTime(alignment, t) {
  const words = alignment && Array.isArray(alignment.words) ? alignment.words : []
  const phrases = alignment && Array.isArray(alignment.phrases) ? alignment.phrases : []
  const time = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0

  if (words.length === 0 || phrases.length === 0) {
    return {
      t: round3(time),
      activePhraseIndex: -1,
      activeWordIndex: -1,
      activeWord: null,
      progressInWord: 0,
      emphasisPulse: 0,
      visibleWords: [],
    }
  }

  let activeWordIndex = -1
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i]
    if (time >= w.startSec && time <= w.endSec) {
      activeWordIndex = i
      break
    }
  }

  // If between words, keep the most recently started word visible inside its phrase
  let anchorWordIndex = activeWordIndex
  if (anchorWordIndex === -1) {
    if (time < words[0].startSec) {
      anchorWordIndex = 0
    } else {
      for (let i = words.length - 1; i >= 0; i -= 1) {
        if (time >= words[i].startSec) {
          anchorWordIndex = i
          break
        }
      }
    }
  }

  let activePhraseIndex = -1
  for (let p = 0; p < phrases.length; p += 1) {
    const ph = phrases[p]
    if (anchorWordIndex >= ph.wordStartIndex && anchorWordIndex <= ph.wordEndIndex) {
      activePhraseIndex = p
      break
    }
  }

  const activeWord = activeWordIndex >= 0 ? words[activeWordIndex] : null
  let progressInWord = 0
  let emphasisPulse = 0
  if (activeWord) {
    const dur = Math.max(0.001, activeWord.endSec - activeWord.startSec)
    progressInWord = round3(clamp((time - activeWord.startSec) / dur, 0, 1))
    // Damped spring bump peaking early in the word and scaled by stress
    const attack = Math.sin(Math.min(1, progressInWord * 2.2) * Math.PI * 0.5)
    const decay = Math.exp(-progressInWord * 3.2)
    emphasisPulse = round3(clamp(attack * decay * 1.65 * (0.45 + 0.55 * activeWord.stress), 0, 1))
  }

  const phrase = activePhraseIndex >= 0 ? phrases[activePhraseIndex] : null
  const visibleWords = phrase
    ? words.slice(phrase.wordStartIndex, phrase.wordEndIndex + 1).map((w) => ({
        index: w.index,
        text: w.text,
        active: w.index === activeWordIndex,
        spoken: time > w.endSec,
        stress: w.stress,
        startSec: w.startSec,
        endSec: w.endSec,
      }))
    : []

  return {
    t: round3(time),
    activePhraseIndex,
    activeWordIndex,
    activeWord: activeWord ? activeWord.text : null,
    progressInWord,
    emphasisPulse,
    visibleWords,
  }
}

/**
 * Emits an ES5-safe, XSS-escaped browser runtime script registering `window.__DSH_PHRASING__`.
 */
export function buildInlineWordPhrasingScript(alignment) {
  const payload = safeJsonForInlineScript({
    durationSec: finiteNum(alignment?.durationSec, 0),
    words: Array.isArray(alignment?.words) ? alignment.words : [],
    phrases: Array.isArray(alignment?.phrases) ? alignment.phrases : [],
  })
  return (
    '(function(){'
    + 'var DATA=' + payload + ';'
    + 'function clamp(v,a,b){return v<a?a:(v>b?b:v);}'
    + 'function evalAt(t){'
    + 'var time=typeof t==="number"&&isFinite(t)&&t>=0?t:0;'
    + 'var words=DATA.words||[];var phrases=DATA.phrases||[];'
    + 'if(!words.length||!phrases.length){return{t:time,activePhraseIndex:-1,activeWordIndex:-1,activeWord:null,progressInWord:0,emphasisPulse:0,visibleWords:[]};}'
    + 'var aw=-1;var i;'
    + 'for(i=0;i<words.length;i++){if(time>=words[i].startSec&&time<=words[i].endSec){aw=i;break;}}'
    + 'var anc=aw;'
    + 'if(anc===-1){if(time<words[0].startSec){anc=0;}else{for(i=words.length-1;i>=0;i--){if(time>=words[i].startSec){anc=i;break;}}}}'
    + 'var ap=-1;'
    + 'for(i=0;i<phrases.length;i++){if(anc>=phrases[i].wordStartIndex&&anc<=phrases[i].wordEndIndex){ap=i;break;}}'
    + 'var prog=0;var pulse=0;var w=aw>=0?words[aw]:null;'
    + 'if(w){var d=Math.max(0.001,w.endSec-w.startSec);prog=clamp((time-w.startSec)/d,0,1);'
    + 'var atk=Math.sin(Math.min(1,prog*2.2)*Math.PI*0.5);var dec=Math.exp(-prog*3.2);'
    + 'pulse=clamp(atk*dec*1.65*(0.45+0.55*(w.stress||0.35)),0,1);}'
    + 'var vis=[];var ph=ap>=0?phrases[ap]:null;'
    + 'if(ph){for(i=ph.wordStartIndex;i<=ph.wordEndIndex;i++){var cw=words[i];'
    + 'vis.push({index:cw.index,text:cw.text,active:i===aw,spoken:time>cw.endSec,stress:cw.stress,startSec:cw.startSec,endSec:cw.endSec});}}'
    + 'return{t:Number(time.toFixed(3)),activePhraseIndex:ap,activeWordIndex:aw,activeWord:w?w.text:null,progressInWord:Number(prog.toFixed(3)),emphasisPulse:Number(pulse.toFixed(3)),visibleWords:vis};'
    + '}'
    + 'window.__DSH_PHRASING__={data:DATA,evaluateAt:evalAt};'
    + '})();'
  )
}
