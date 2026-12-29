/**
 * Third-party Reference Notice
 * - Project: Cinetic (`Leonxlnx/cinetic`)
 * - Author: Leonxlnx
 * - License: MIT
 * - Referenced mechanism: Timed script rehearsal sheet combining manual `overrides` preservation, `pace.json` energy annotations, and browser-scrubbable rehearsal stage
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no code/assets/copy copied)
 * - Date: 2026-12-29
 */

import { applyOverridesLayer } from './overrides-layer.js'
import { alignWordPhrasing, buildInlineWordPhrasingScript } from './word-phrasing-sync.js'

const REHEARSAL_ALLOWED_KEYS = [
  'script',
  'words',
  'durationSec',
  'emphasisWords',
  'title',
  'subtitle',
  'accent',
  'bg',
  'notes',
  'scenes',
]

function finiteNum(val, fallback) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function round3(val) {
  return Number(finiteNum(val, 0).toFixed(3))
}

function escapeHtmlText(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeJsonForInlineScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function overlapsRange(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart
}

function resolvePacingFlag(startSec, endSec, pace) {
  if (!pace || typeof pace !== 'object') return 'balanced'
  if (Array.isArray(pace.deadStretches)) {
    for (const ds of pace.deadStretches) {
      if (ds && overlapsRange(startSec, endSec, finiteNum(ds.startSec, 0), finiteNum(ds.endSec, 0))) {
        return 'dead-stretch'
      }
    }
  }
  const b = pace.busiestWindow
  if (b && overlapsRange(startSec, endSec, finiteNum(b.startSec, 0), finiteNum(b.endSec, 0))) {
    return 'busy'
  }
  const q = pace.quietestWindow
  if (q && overlapsRange(startSec, endSec, finiteNum(q.startSec, 0), finiteNum(q.endSec, 0))) {
    return 'quiet'
  }
  return 'balanced'
}

/**
 * Builds a deterministic timed script rehearsal merging manual `overrides`,
 * word-level phrasing alignment, and `pace.json` energy window flags.
 */
export function buildTimedScriptRehearsal(input = {}) {
  const opts = (input && typeof input === 'object' && !Array.isArray(input)) ? input : {}
  const baseSpec = {
    script: typeof opts.script === 'string' ? opts.script : '',
    words: Array.isArray(opts.words) ? opts.words : undefined,
    durationSec: finiteNum(opts.durationSec, finiteNum(opts.pace?.durationSec, 8)),
    emphasisWords: Array.isArray(opts.emphasisWords) ? opts.emphasisWords : [],
    title: typeof opts.title === 'string' ? opts.title : 'DSH Timed Script Rehearsal',
    subtitle: typeof opts.subtitle === 'string' ? opts.subtitle : '',
    accent: typeof opts.accent === 'string' ? opts.accent : '#38bdf8',
    bg: typeof opts.bg === 'string' ? opts.bg : '#0b0f19',
    notes: typeof opts.notes === 'string' ? opts.notes : '',
  }

  const ovResult = opts.overrides && typeof opts.overrides === 'object'
    ? applyOverridesLayer(baseSpec, opts.overrides, { allowedKeys: REHEARSAL_ALLOWED_KEYS })
    : { spec: baseSpec, appliedKeys: [], ignoredKeys: [], protectedFields: [] }
  const eff = ovResult.spec
  const pace = opts.pace && typeof opts.pace === 'object' ? opts.pace : null

  const wordPhrasing = alignWordPhrasing(
    {
      script: eff.script,
      words: eff.words,
      durationSec: eff.durationSec,
      emphasisWords: eff.emphasisWords,
      pace,
    },
    { durationSec: eff.durationSec, pace, emphasisWords: eff.emphasisWords }
  )

  const durationSec = round3(Math.max(0.5, wordPhrasing.durationSec || finiteNum(eff.durationSec, 8)))
  const scenes = wordPhrasing.phrases.map((ph, idx) => ({
    id: `scene-${idx + 1}`,
    index: idx,
    label: `S${String(idx + 1).padStart(2, '0')}`,
    text: ph.text,
    startSec: ph.startSec,
    endSec: ph.endSec,
    durationSec: ph.durationSec,
    pauseAfterSec: ph.pauseAfterSec,
    wordStartIndex: ph.wordStartIndex,
    wordEndIndex: ph.wordEndIndex,
    pacingFlag: resolvePacingFlag(ph.startSec, ph.endSec, pace),
  }))

  const flagCounts = { balanced: 0, quiet: 0, busy: 0, 'dead-stretch': 0 }
  for (const sc of scenes) {
    flagCounts[sc.pacingFlag] = (flagCounts[sc.pacingFlag] || 0) + 1
  }

  const pacingSummary = {
    verdict: pace && typeof pace.verdict === 'string' ? pace.verdict : 'UNSCORED',
    cutCount: pace ? finiteNum(pace.cutCount, 0) : 0,
    cutDensityPerMin: pace ? finiteNum(pace.cutDensityPerMin, 0) : 0,
    quietestWindow: pace?.quietestWindow || null,
    busiestWindow: pace?.busiestWindow || null,
    deadStretches: Array.isArray(pace?.deadStretches) ? pace.deadStretches : [],
    energyCurve: Array.isArray(pace?.energyCurve) ? pace.energyCurve : [],
    flagCounts,
  }

  return {
    title: eff.title,
    subtitle: eff.subtitle,
    accent: eff.accent,
    bg: eff.bg,
    notes: eff.notes,
    durationSec,
    scenes,
    wordPhrasing,
    pacingSummary,
    appliedOverrides: ovResult.appliedKeys,
    ignoredOverrides: ovResult.ignoredKeys,
    protectedOverrideFields: ovResult.protectedFields,
  }
}

/**
 * Formats a concise Chinese summary string for `dsh-studio rehearse-script --format summary`.
 */
export function formatRehearsalSummary(rehearsal) {
  const ps = rehearsal?.pacingSummary || {}
  const fc = ps.flagCounts || {}
  const lines = [
    `=== DSH 带时间分镜排练 (${rehearsal?.title || 'untitled'}) ===`,
    `时长: ${rehearsal?.durationSec ?? 0}s | 分镜幕数: ${rehearsal?.scenes?.length ?? 0} | 词数: ${rehearsal?.wordPhrasing?.wordCount ?? 0}`,
    `节奏评估: ${ps.verdict || 'UNSCORED'} | 切镜: ${ps.cutCount ?? 0} (${ps.cutDensityPerMin ?? 0}/min)`,
    `幕级标注: balanced=${fc.balanced ?? 0}, quiet=${fc.quiet ?? 0}, busy=${fc.busy ?? 0}, dead-stretch=${fc['dead-stretch'] ?? 0}`,
  ]
  if (Array.isArray(rehearsal?.appliedOverrides) && rehearsal.appliedOverrides.length > 0) {
    lines.push(`保留人工覆写: ${rehearsal.appliedOverrides.join(', ')}`)
  }
  return lines.join('\n')
}

/**
 * Generates a self-contained, zero-CDN, pure-DOM (`textContent` / `replaceChildren`)
 * rehearsal stage HTML with ES5 inline script and `window.renderRehearsalFrame(t)`.
 */
export function buildRehearsalStageHtml(rehearsal) {
  const title = escapeHtmlText(rehearsal?.title || 'DSH Timed Script Rehearsal')
  const accent = String(rehearsal?.accent || '#38bdf8').replace(/[^#a-zA-Z0-9(),.\s%-]/g, '')
  const bg = String(rehearsal?.bg || '#0b0f19').replace(/[^#a-zA-Z0-9(),.\s%-]/g, '')
  const phrasingScript = buildInlineWordPhrasingScript(rehearsal?.wordPhrasing || {})
  const rehearsalJson = safeJsonForInlineScript({
    title: rehearsal?.title || 'DSH Timed Script Rehearsal',
    durationSec: finiteNum(rehearsal?.durationSec, 8),
    scenes: Array.isArray(rehearsal?.scenes) ? rehearsal.scenes : [],
    pacingSummary: rehearsal?.pacingSummary || {},
    appliedOverrides: Array.isArray(rehearsal?.appliedOverrides) ? rehearsal.appliedOverrides : [],
  })

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:${bg};color:#e5e7eb;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px}
.stage{width:min(980px,100%);background:rgba(15,23,42,.92);border:1px solid rgba(148,163,184,.26);border-radius:16px;padding:26px 28px;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.hdr{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px}
.title{font-size:15px;font-weight:600;color:#e2e8f0}
.timecode{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;font-size:15px;font-weight:700;letter-spacing:.03em;color:${accent}}
.scene-card{min-height:122px;border-radius:12px;background:rgba(30,41,59,.72);border:1px solid rgba(148,163,184,.2);padding:18px 20px;margin-bottom:16px}
.scene-meta{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;color:#94a3b8}
.badge{padding:2px 8px;border-radius:999px;font-weight:600;font-size:11px;background:rgba(56,189,248,.18);color:${accent}}
.badge-dead{background:rgba(248,113,113,.22);color:#fca5a5}
.badge-busy{background:rgba(251,191,36,.22);color:#fde68a}
.badge-quiet{background:rgba(148,163,184,.2);color:#cbd5e1}
.phrase-track{display:flex;flex-wrap:wrap;gap:8px;min-height:56px;max-height:140px;overflow-y:auto;align-items:center;padding:8px 2px}
.word{position:relative;display:inline-block;padding:5px 10px;border-radius:8px;font-size:23px;font-weight:600;color:#64748b;background:rgba(15,23,42,.25);cursor:pointer;overflow:hidden;opacity:.7;transition:color .14s cubic-bezier(.22,1,.36,1),background-color .14s cubic-bezier(.22,1,.36,1),transform .14s cubic-bezier(.22,1,.36,1),opacity .14s ease}
.word:hover{color:#e2e8f0;opacity:1}
.word-near{color:#cbd5e1;opacity:.92}
.word-spoken{color:#94a3b8;opacity:.85}
.word-active{color:#f8fafc;background:rgba(56,189,248,.22);border:1px solid rgba(56,189,248,.55);opacity:1}
.word-fill{position:absolute;left:0;bottom:0;height:3px;width:0;background:${accent};transition:width .08s linear;pointer-events:none}
.timeline-wrap{position:relative;margin:14px 0 8px}
.cut-ticks{position:relative;height:8px;margin-bottom:2px}
.cut-tick{position:absolute;top:0;bottom:0;width:2px;border-radius:2px;background:rgba(248,250,252,.55);transform:translateX(-1px)}
.heatmap{position:relative;height:22px;border-radius:8px;background:rgba(51,65,85,.82);overflow:hidden;display:flex;gap:2px;padding:2px;cursor:pointer;user-select:none}
.heat-seg{height:100%;flex:1;border-radius:4px;opacity:.78;transition:transform .14s ease,opacity .14s ease,box-shadow .14s ease}
.heat-seg:hover{opacity:1}
.heat-seg-active{opacity:1;box-shadow:0 0 0 1px rgba(255,255,255,.75) inset;animation:heatPulse 1.1s ease-in-out infinite}
@keyframes heatPulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.28)}}
.heat-marker{position:absolute;top:0;bottom:0;width:3px;background:#fff;border-radius:2px;box-shadow:0 0 10px rgba(255,255,255,.9);pointer-events:none;transform:translateX(-1.5px)}
.controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px}
.btn{cursor:pointer;border:1px solid rgba(148,163,184,.35);background:rgba(30,41,59,.92);color:#f8fafc;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:600;transition:background-color .14s ease,border-color .14s ease}
.btn:hover{border-color:${accent}}
.btn-speed-active{background:${accent};color:#0b0f19;border-color:${accent}}
.speeds{display:inline-flex;gap:4px;align-items:center}
.kbd-hint{font-size:11px;color:#64748b;margin-left:auto}
.scrubber{flex:1;min-width:140px;accent-color:${accent}}
body.capture-mode .controls{display:none}
@media (prefers-reduced-motion: reduce){
  .word,.word-fill,.heat-seg,.btn{transition:none!important}
  .heat-seg-active{animation:none!important}
  .word-active{transform:none!important}
}
</style>
</head>
<body>
<div class="stage">
  <div class="hdr">
    <div class="title" id="rehearsalTitle">${title}</div>
    <div class="timecode" id="timecode">00:00.00 / 00:00.00</div>
  </div>
  <div class="scene-card">
    <div class="scene-meta">
      <span id="sceneLabel">S01</span>
      <span class="badge" id="pacingBadge">balanced</span>
    </div>
    <div class="phrase-track" id="phraseTrack"></div>
  </div>
  <div class="timeline-wrap">
    <div class="cut-ticks" id="cutTicks"></div>
    <div class="heatmap" id="energyHeatmap" role="slider" aria-label="Pace Energy Timeline" tabindex="0">
      <div class="heat-marker" id="heatMarker"></div>
    </div>
  </div>
  <div class="controls" id="controlsBar">
    <button type="button" class="btn" id="playBtn">Play</button>
    <input type="range" class="scrubber" id="scrubber" min="0" max="8" step="0.02" value="0">
    <div class="speeds" id="speedGroup" role="group" aria-label="Playback Speed">
      <button type="button" class="btn" data-speed="0.5">0.5x</button>
      <button type="button" class="btn btn-speed-active" data-speed="1">1x</button>
      <button type="button" class="btn" data-speed="1.5">1.5x</button>
      <button type="button" class="btn" data-speed="2">2x</button>
    </div>
    <span class="kbd-hint">Space / J K L</span>
  </div>
</div>
<script>
${phrasingScript}
(function(){
  var R=${rehearsalJson};
  var isCapture=/[?&]capture=1(?:&|$)/.test((window.location&&window.location.search)||'');
  if(isCapture&&document.body&&document.body.classList){document.body.classList.add('capture-mode');}
  var dur=Math.max(0.5,Number(R.durationSec)||8);
  var tcEl=document.getElementById('timecode');
  var slEl=document.getElementById('sceneLabel');
  var pbEl=document.getElementById('pacingBadge');
  var ptEl=document.getElementById('phraseTrack');
  var ctEl=document.getElementById('cutTicks');
  var hmEl=document.getElementById('energyHeatmap');
  var mkEl=document.getElementById('heatMarker');
  var playBtn=document.getElementById('playBtn');
  var scrubber=document.getElementById('scrubber');
  var speedGroup=document.getElementById('speedGroup');
  if(scrubber){scrubber.max=String(dur);}

  var heatSegs=[];
  var playbackRate=1;
  var playing=false;
  var cur=0;
  var last=0;
  var raf=0;
  var dragging=false;

  function pad2(n){var s=String(Math.floor(Math.max(0,n)));return s.length<2?'0'+s:s;}
  function formatTimecode(sec){
    var s=Math.max(0,Number(sec)||0);
    var mm=Math.floor(s/60);
    var ss=Math.floor(s%60);
    var ff=Math.floor((s-Math.floor(s))*30);
    return pad2(mm)+':'+pad2(ss)+'.'+pad2(ff);
  }
  function clearChildren(el){
    if(!el)return;
    if(typeof el.replaceChildren==='function'){el.replaceChildren();return;}
    while(el.firstChild){el.removeChild(el.firstChild);}
  }
  function seekTo(sec){
    cur=Math.max(0,Math.min(dur,Number(sec)||0));
    renderFrame(cur);
  }
  function togglePlay(forceState){
    playing=typeof forceState==='boolean'?forceState:!playing;
    if(playBtn){playBtn.textContent=playing?'Pause':'Play';}
    if(playing){
      last=0;
      if(window.requestAnimationFrame){raf=window.requestAnimationFrame(tick);}
    }else if(raf&&window.cancelAnimationFrame){
      window.cancelAnimationFrame(raf);
      raf=0;
    }
  }
  function setSpeed(rate){
    var r=Number(rate);
    if(!isFinite(r)||r<=0)return;
    playbackRate=r;
    if(speedGroup&&speedGroup.querySelectorAll){
      var btns=speedGroup.querySelectorAll('button[data-speed]');
      for(var i=0;i<btns.length;i++){
        var active=Number(btns[i].getAttribute('data-speed'))===playbackRate;
        btns[i].className='btn'+(active?' btn-speed-active':'');
      }
    }
  }

  function buildTimeline(){
    if(ctEl&&document.createElement){
      var scenes=R.scenes||[];
      for(var s=0;s<scenes.length;s++){
        var tick=document.createElement('div');
        tick.className='cut-tick';
        var leftPct=Math.max(0,Math.min(100,((Number(scenes[s].startSec)||0)/dur)*100));
        tick.style.left=leftPct.toFixed(2)+'%';
        ctEl.appendChild(tick);
      }
    }
    if(!hmEl||!document.createElement)return;
    var curve=(R.pacingSummary&&R.pacingSummary.energyCurve)||[];
    if(curve.length===0)return;
    for(var i=0;i<curve.length;i++){
      (function(win){
        var seg=document.createElement('div');
        seg.className='heat-seg';
        var e=Math.max(0,Math.min(1,Number(win.avgEnergy)||0));
        seg.style.backgroundColor='rgba(56,189,248,'+(0.16+e*0.78).toFixed(2)+')';
        if(seg.setAttribute){
          seg.setAttribute('data-start',String(Number(win.startSec)||0));
          seg.setAttribute('data-end',String(Number(win.endSec)||0));
        }
        if(seg.addEventListener){
          seg.addEventListener('click',function(){seekTo(Number(win.startSec)||0);});
        }
        heatSegs.push({el:seg,start:Number(win.startSec)||0,end:Number(win.endSec)||0});
        if(mkEl&&hmEl.insertBefore){hmEl.insertBefore(seg,mkEl);}else{hmEl.appendChild(seg);}
      })(curve[i]);
    }
  }
  buildTimeline();

  function seekFromPointer(evt){
    if(!hmEl||!hmEl.getBoundingClientRect)return;
    var rect=hmEl.getBoundingClientRect();
    var w=Math.max(1,Number(rect.width)||1);
    var clientX=typeof evt.clientX==='number'?evt.clientX:0;
    var ratio=Math.max(0,Math.min(1,(clientX-rect.left)/w));
    seekTo(ratio*dur);
  }
  if(hmEl&&hmEl.addEventListener){
    hmEl.addEventListener('mousedown',function(e){dragging=true;seekFromPointer(e);});
    if(window.addEventListener){
      window.addEventListener('mousemove',function(e){if(dragging){seekFromPointer(e);}});
      window.addEventListener('mouseup',function(){dragging=false;});
    }
  }

  function renderFrame(t){
    var time=typeof t==='number'&&isFinite(t)?Math.max(0,Math.min(dur,t)):0;
    var ph=window.__DSH_PHRASING__?window.__DSH_PHRASING__.evaluateAt(time):{activePhraseIndex:-1,activeWordIndex:-1,activeWord:null,progressInWord:0,emphasisPulse:0,visibleWords:[]};
    var scenes=R.scenes||[];
    var scene=null;
    for(var i=0;i<scenes.length;i++){
      if(i===ph.activePhraseIndex||(time>=scenes[i].startSec&&time<=scenes[i].endSec)){scene=scenes[i];break;}
    }
    if(!scene&&scenes.length>0){scene=scenes[0];}
    if(tcEl){tcEl.textContent=formatTimecode(time)+' / '+formatTimecode(dur);}
    if(slEl){slEl.textContent=scene?(scene.label+' · '+formatTimecode(scene.startSec)+'–'+formatTimecode(scene.endSec)):'S00';}
    if(pbEl){
      var flag=scene?scene.pacingFlag:'balanced';
      pbEl.textContent=flag;
      pbEl.className='badge'+(flag==='dead-stretch'?' badge-dead':(flag==='busy'?' badge-busy':(flag==='quiet'?' badge-quiet':'')));
    }
    if(mkEl&&mkEl.style){mkEl.style.left=((time/dur)*100).toFixed(2)+'%';}
    if(scrubber){scrubber.value=String(time);}
    for(var h=0;h<heatSegs.length;h++){
      var hs=heatSegs[h];
      var isActive=time>=hs.start&&time<=hs.end;
      hs.el.className='heat-seg'+(isActive?' heat-seg-active':'');
    }
    if(ptEl&&document.createElement){
      clearChildren(ptEl);
      var words=ph.visibleWords||[];
      for(var j=0;j<words.length;j++){
        (function(w){
          var dist=ph.activeWordIndex>=0?Math.abs(w.index-ph.activeWordIndex):99;
          var span=document.createElement('span');
          span.className='word'+(w.active?' word-active':(w.spoken?' word-spoken':(dist<=1?' word-near':'')));
          span.textContent=w.text;
          var fill=document.createElement('span');
          fill.className='word-fill';
          if(w.active){
            var pct=Math.max(0,Math.min(100,Math.round((Number(ph.progressInWord)||0)*100)));
            fill.style.width=pct+'%';
            if(span.style){
              var sc=1+(Number(ph.emphasisPulse)||0)*0.12;
              var ty=-2*(Number(ph.emphasisPulse)||0);
              span.style.transform='translateY('+ty.toFixed(2)+'px) scale('+sc.toFixed(3)+')';
            }
            if(typeof span.scrollIntoView==='function'){
              try{span.scrollIntoView({block:'nearest',inline:'nearest'});}catch(err){}
            }
          }else if(w.spoken&&fill.style){
            fill.style.width='100%';
          }
          span.appendChild(fill);
          if(span.addEventListener){
            span.addEventListener('click',function(){seekTo(Number(w.startSec)||0);});
          }
          ptEl.appendChild(span);
        })(words[j]);
      }
    }
    return {
      t:Number(time.toFixed(3)),
      durationSec:dur,
      playbackRate:playbackRate,
      timecode:formatTimecode(time),
      activeSceneId:scene?scene.id:null,
      pacingFlag:scene?scene.pacingFlag:'balanced',
      activeWordIndex:ph.activeWordIndex,
      activeWord:ph.activeWord,
      progressInWord:ph.progressInWord,
      emphasisPulse:ph.emphasisPulse,
      captureMode:isCapture
    };
  }

  window.renderRehearsalFrame=renderFrame;
  function tick(now){
    if(!playing)return;
    if(!last)last=now;
    cur+=((now-last)/1000)*playbackRate;
    last=now;
    if(cur>dur){cur=0;}
    renderFrame(cur);
    if(window.requestAnimationFrame){raf=window.requestAnimationFrame(tick);}
  }
  if(playBtn&&playBtn.addEventListener){
    playBtn.addEventListener('click',function(){togglePlay();});
  }
  if(scrubber&&scrubber.addEventListener){
    scrubber.addEventListener('input',function(){seekTo(Number(scrubber.value)||0);});
  }
  if(speedGroup&&speedGroup.addEventListener){
    speedGroup.addEventListener('click',function(e){
      var tgt=e&&e.target;
      if(tgt&&tgt.getAttribute&&tgt.getAttribute('data-speed')){setSpeed(tgt.getAttribute('data-speed'));}
    });
  }
  if(window.addEventListener){
    window.addEventListener('keydown',function(e){
      var tag=e&&e.target&&e.target.tagName?String(e.target.tagName).toUpperCase():'';
      if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
      var k=e&&e.key?String(e.key):'';
      if(k===' '){if(e.preventDefault)e.preventDefault();togglePlay();}
      else if(k==='j'||k==='J'){seekTo(cur-1.0);}
      else if(k==='k'||k==='K'){togglePlay(false);}
      else if(k==='l'||k==='L'){seekTo(cur+1.0);}
    });
  }
  renderFrame(0);
})();
</script>
</body>
</html>
`
}
