import { deflateSync } from 'node:zlib'
import { createChromiumWebGLRendererAdapter } from './chromium-webgl-renderer.js'
import { BUNDLED_THREE_ASSET_PATH, BUNDLED_THREE_REVISION, hasBundledThreeBundle, withBundledThree } from './threejs-bundle.js'

const escapeScript = source => String(source).replace(/<\/script/gi, '<\\/script')
const MAX_THREE_BUNDLE_BYTES = 8 * 1024 * 1024
const MAX_SCENE_SCRIPT_BYTES = 1024 * 1024
const MAX_AUDIO_MOTION_BYTES = 2 * 1024 * 1024
const cleanColor = value => typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value) ? value : '#000000'
const TRANSIENT_RENDER_ERROR_RE = /context lost|target closed|session closed|protocol error|timeout|timed out|crashed|broken pipe|econnreset/i

function parseHexColorRgba(hex) {
  const clean = cleanColor(hex).slice(1)
  if (clean.length === 3 || clean.length === 4) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    const a = clean.length === 4 ? parseInt(clean[3] + clean[3], 16) : 255
    return [r, g, b, a]
  }
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) : 255
  return [r, g, b, a]
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function encodeSolidPng(width, height, hexColor) {
  const [r, g, b, a] = parseHexColorRgba(hexColor)
  const stride = 1 + width * 4
  const raw = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride
    raw[rowStart] = 0
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 4
      raw[px] = r
      raw[px + 1] = g
      raw[px + 2] = b
      raw[px + 3] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  const idat = deflateSync(raw)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function resolveProjectBundle(rawProject, assetPath) {
  if (!rawProject || typeof rawProject !== 'object') return rawProject
  return (typeof rawProject.threeBundle !== 'string' || !rawProject.threeBundle.trim()) && hasBundledThreeBundle(assetPath)
    ? withBundledThree(rawProject, assetPath)
    : rawProject
}

function validateProjectObject(project) {
  const errors = []
  if (!project || typeof project !== 'object') return ['project must be an object']
  if (typeof project.threeBundle !== 'string' || !project.threeBundle.trim()) errors.push('project.threeBundle must contain a self-contained Three.js browser bundle')
  else if (Buffer.byteLength(project.threeBundle) > MAX_THREE_BUNDLE_BYTES) errors.push('project.threeBundle exceeds 8 MiB')
  if (typeof project.threeSceneScript !== 'string' || !project.threeSceneScript.trim()) errors.push('project.threeSceneScript must initialize scene/camera and may define window.update(t, frameIndex, audioControls, directorContext)')
  else if (Buffer.byteLength(project.threeSceneScript) > MAX_SCENE_SCRIPT_BYTES) errors.push('project.threeSceneScript exceeds 1 MiB')
  if (!Number.isInteger(project.width) || project.width < 16 || project.width > 4096) errors.push('width must be an integer in [16, 4096]')
  if (!Number.isInteger(project.height) || project.height < 16 || project.height > 4096) errors.push('height must be an integer in [16, 4096]')
  if (!Number.isInteger(project.durationFrames) || project.durationFrames < 1 || project.durationFrames > 300000) errors.push('durationFrames must be an integer in [1, 300000]')
  if (!Number.isFinite(project.fps) || project.fps < 1 || project.fps > 120) errors.push('fps must be in [1, 120]')
  if (project.threeRevision !== undefined && (typeof project.threeRevision !== 'string' || !/^\d{1,4}(\.\d{1,4}){0,2}$/.test(project.threeRevision))) errors.push('threeRevision must be a numeric Three.js revision string')
  if (project.deterministicSeed !== undefined) {
    const validSeed = (typeof project.deterministicSeed === 'number' && Number.isFinite(project.deterministicSeed))
      || (typeof project.deterministicSeed === 'string' && project.deterministicSeed.length > 0 && project.deterministicSeed.length <= 256)
    if (!validSeed) errors.push('deterministicSeed must be a finite number or non-empty string (<= 256 chars)')
  }
  if (project.audioMotionPlan !== undefined) errors.push(...validateAudioMotionPlan(project.audioMotionPlan, project))
  return errors
}

function normalizeRenderTime(timeSec, project) {
  if (!Number.isFinite(timeSec)) throw new Error('render time must be a finite number')
  const durationSec = project.durationFrames / project.fps
  if (timeSec < -1e-9 || timeSec >= durationSec) {
    throw new Error(`render time ${timeSec}s is outside project duration [0, ${durationSec})`)
  }
  return timeSec < 0 ? 0 : timeSec
}

function resolveFrameIndex(timeSec, explicitFrameIndex, project) {
  if (explicitFrameIndex !== undefined) {
    if (!Number.isInteger(explicitFrameIndex) || explicitFrameIndex < 0 || explicitFrameIndex >= project.durationFrames) {
      throw new Error(`frameIndex ${explicitFrameIndex} is outside [0, ${project.durationFrames})`)
    }
    return explicitFrameIndex
  }
  return Math.min(project.durationFrames - 1, Math.max(0, Math.round(timeSec * project.fps + 1e-9)))
}

function validateAudioMotionPlan(plan, project) {
  const errors = []
  if (!plan || typeof plan !== 'object' || plan.ok !== true) return ['audioMotionPlan must be a successful plan returned by creative_audio_motion_plan']
  if (!plan.timing || plan.timing.fps !== project.fps) errors.push('audioMotionPlan fps must match project.fps')
  if (plan.timing?.totalFrames !== project.durationFrames) errors.push('audioMotionPlan totalFrames must match project.durationFrames')
  if (!Array.isArray(plan.controlPoints) || plan.controlPoints.length < 1 || plan.controlPoints.length > 20000) errors.push('audioMotionPlan.controlPoints must contain 1–20000 points')
  else {
    let previous = -1
    for (let i = 0; i < plan.controlPoints.length; i++) {
      const point = plan.controlPoints[i]
      if (!Number.isSafeInteger(point?.frame) || point.frame < 0 || point.frame >= project.durationFrames || point.frame <= previous) { errors.push(`audioMotionPlan control point ${i} has a non-monotonic or out-of-range frame`); break }
      previous = point.frame
      for (const key of ['energy', 'drive', 'typographyScale', 'cameraImpulse', 'particleEmission', 'chromaticEnergy', 'lowFrequencyWeight', 'highFrequencyWeight']) {
        if (!Number.isFinite(point[key])) { errors.push(`audioMotionPlan control point ${i}.${key} must be finite`); break }
      }
    }
  }
  if (plan.beatEvents !== undefined && !Array.isArray(plan.beatEvents)) errors.push('audioMotionPlan.beatEvents must be an array')
  else if (Array.isArray(plan.beatEvents) && plan.beatEvents.length > 20000) errors.push('audioMotionPlan.beatEvents exceeds 20000 events')
  try { if (Buffer.byteLength(JSON.stringify(plan)) > MAX_AUDIO_MOTION_BYTES) errors.push('audioMotionPlan exceeds 2 MiB') } catch { errors.push('audioMotionPlan must be JSON serializable') }
  return errors
}

async function runWithTransientRetry(fn, maxRetries, isRetryable = err => TRANSIENT_RENDER_ERROR_RE.test(String(err?.message || err))) {
  const attempts = Number.isInteger(maxRetries) && maxRetries >= 0 ? maxRetries + 1 : 1
  let lastError
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await fn(attempt)
    } catch (err) {
      lastError = err
      if (attempt + 1 >= attempts || !isRetryable(err)) throw err
    }
  }
  throw lastError
}

/**
 * Three.js adapter (`threejs-webgl`). Automatically falls back to bundled static
 * `assets/libs/three-0.147.0.min.js` (revision 147) via `withBundledThree(project)`
 * when present, while preserving caller-supplied `project.threeBundle` verbatim.
 *
 * Scene script scope: THREE, renderer, scene, camera, and project are available.
 * Define window.update(t, frameIndex, audioControls) for deterministic scene updates.
 * Define window.dispose() to release application-owned resources; the wrapper preserves
 * and awaits it before disposing scene and renderer-owned resources.
 */
export function createThreeJsRendererAdapter(options = {}) {
  const chromium = options.chromiumAdapter || createChromiumWebGLRendererAdapter(options)
  const assetPath = options.threeAssetPath || BUNDLED_THREE_ASSET_PATH
  const defaultMaxRetries = Number.isInteger(options.maxRetries) && options.maxRetries >= 0 ? options.maxRetries : 1

  return {
    ...chromium,
    id: 'threejs-webgl',
    capabilities: async () => ({
      ...(await chromium.capabilities()),
      engine: 'Three.js',
      threeBundle: hasBundledThreeBundle(assetPath) ? `bundled r${BUNDLED_THREE_REVISION} ready (or caller-supplied override)` : 'caller-supplied self-contained bundle (or place assets/libs/three-0.147.0.min.js)',
      sceneLifecycle: ['initialize', 'update(t, frameIndex, audioControls, directorContext)', 'dispose'],
      audioMotion: 'optional deterministic global-frame control curve injected as window.audioMotionAt(t)',
      deterministicContract: 'scene update must derive all state from supplied time/frame/audio controls; no wall clock or unseeded randomness',
      deterministicRng: 'window.seededRandom(offset) & per-frame Math.random seeding when deterministicSeed or strictDeterminism is set',
      resourceDisposal: 'idempotent dispose covering scene.background, scene.environment, uniforms, skeletons, geometries, materials, and WebGL context loss',
      failureDegradation: 'bounded transient retry + optional fallbackAdapter or deterministic PNG degradation',
    }),
    validate: async rawProject => {
      const project = resolveProjectBundle(rawProject, assetPath)
      const errors = validateProjectObject(project)
      return { ok: errors.length === 0, errors }
    },
    renderFrame: async (timeSec, context = {}) => {
      const proj = resolveProjectBundle(context.project, assetPath)
      const errors = validateProjectObject(proj)
      if (errors.length > 0) throw new Error(`Invalid Three.js project: ${errors.join('; ')}`)
      const safeTime = normalizeRenderTime(timeSec, proj)
      const frameIndex = resolveFrameIndex(safeTime, context.frameIndex, proj)
      const htmlProject = toHtmlProject(proj)
      const nextContext = { ...context, frameIndex, project: htmlProject }
      const retries = Number.isInteger(context.maxRetries) ? context.maxRetries : defaultMaxRetries

      try {
        return await runWithTransientRetry(() => chromium.renderFrame(safeTime, nextContext), retries)
      } catch (err) {
        const fallbackAdapter = context.fallbackAdapter || options.fallbackAdapter
        if (fallbackAdapter && typeof fallbackAdapter.renderFrame === 'function') {
          const fallbackResult = await fallbackAdapter.renderFrame(safeTime, { ...context, frameIndex, project: proj })
          return { ...fallbackResult, degraded: true, fallbackSource: 'adapter', fallbackReason: err.message, degradations: [{ source: 'threejs', code: 'FALLBACK_ADAPTER_FRAME', reason: err.message, fallback: 'adapter' }] }
        }
        if (context.allowDegradedFrame === true || options.allowDegradedFrame === true) {
          return {
            format: 'image/png',
            data: encodeSolidPng(proj.width, proj.height, proj.background),
            width: proj.width,
            height: proj.height,
            frameIndex,
            degraded: true,
            fallbackSource: 'solid-png',
            fallbackReason: err.message,
            degradations: [{ source: 'threejs', code: 'SOLID_PNG_DEGRADED_FRAME', reason: err.message, fallback: 'solid-png' }],
          }
        }
        throw err
      }
    },
    renderSegment: async (segment, context = {}) => {
      const proj = resolveProjectBundle(context.project, assetPath)
      const errors = validateProjectObject(proj)
      if (errors.length > 0) throw new Error(`Invalid Three.js project: ${errors.join('; ')}`)
      if (segment && typeof segment === 'object') {
        if (segment.startFrame !== undefined && (!Number.isInteger(segment.startFrame) || segment.startFrame < 0 || segment.startFrame >= proj.durationFrames)) {
          throw new Error(`segment.startFrame ${segment.startFrame} is outside [0, ${proj.durationFrames})`)
        }
        if (segment.endFrame !== undefined && (!Number.isInteger(segment.endFrame) || segment.endFrame < 0 || segment.endFrame >= proj.durationFrames)) {
          throw new Error(`segment.endFrame ${segment.endFrame} is outside [0, ${proj.durationFrames})`)
        }
        if (Number.isInteger(segment.startFrame) && Number.isInteger(segment.endFrame) && segment.endFrame < segment.startFrame) {
          throw new Error('segment.endFrame must be >= segment.startFrame')
        }
      }
      const htmlProject = toHtmlProject(proj)
      const nextContext = { ...context, project: htmlProject }
      const retries = Number.isInteger(context.maxRetries) ? context.maxRetries : defaultMaxRetries

      try {
        return await runWithTransientRetry(() => chromium.renderSegment(segment, nextContext), retries)
      } catch (err) {
        const fallbackAdapter = context.fallbackAdapter || options.fallbackAdapter
        if (fallbackAdapter && typeof fallbackAdapter.renderSegment === 'function') {
          const fallbackResult = await fallbackAdapter.renderSegment(segment, { ...context, project: proj })
          return { ...fallbackResult, degraded: true, fallbackSource: 'adapter', fallbackReason: err.message, degradations: [{ source: 'threejs', code: 'FALLBACK_ADAPTER_SEGMENT', reason: err.message, fallback: 'adapter' }] }
        }
        throw err
      }
    },
  }
}

function safeJsonForScript(v) {
  return JSON.stringify(v)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function toHtmlProject(project) {
  const bundle = escapeScript(project.threeBundle)
  const scene = escapeScript(project.threeSceneScript)
  const background = cleanColor(project.background)
  const audioMotionPlan = project.audioMotionPlan || null
  const audioMotionJson = safeJsonForScript(audioMotionPlan ? {
    timing: audioMotionPlan.timing,
    controlPoints: audioMotionPlan.controlPoints,
    beatEvents: audioMotionPlan.beatEvents || [],
  } : null)
  const projectConfig = {
    width: project.width,
    height: project.height,
    fps: project.fps,
    durationFrames: project.durationFrames,
    background,
    deterministicSeed: project.deterministicSeed !== undefined ? project.deterministicSeed : null,
    strictDeterminism: Boolean(project.strictDeterminism || project.deterministicSeed !== undefined),
  }
  const revisionJson = project.threeRevision ? safeJsonForScript(String(project.threeRevision)) : null
  const revisionCheck = revisionJson
    ? `if(String(THREE.REVISION)!==${revisionJson})throw new Error('Three.js revision mismatch: expected '+${revisionJson}+', got '+THREE.REVISION);`
    : ''
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob: data:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:${background};}canvas{display:block;width:100%;height:100%}</style></head><body><script>${bundle}</script><script>
if(typeof THREE!=='object'||typeof THREE.WebGLRenderer!=='function')throw new Error('Three.js bundle must expose the THREE global and WebGLRenderer');
${revisionCheck}
const project=${safeJsonForScript(projectConfig)};
const audioMotionPlan=${audioMotionJson};
const __hashSeed=(input)=>{const s=String(input);let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const __mulberry32=(a)=>{let t=a>>>0;return()=>{t=(t+0x6d2b79f5)>>>0;let r=Math.imul(t^(t>>>15),1|t);r=(r+Math.imul(r^(r>>>7),61|r))^r;return((r^(r>>>14))>>>0)/4294967296;};};
window.createSeededRandom=(seed)=>__mulberry32(__hashSeed(seed));
let __currentFrameRng=__mulberry32(__hashSeed(project.deterministicSeed!==null?project.deterministicSeed:0));
window.seededRandom=(offset=0)=>{const base=project.deterministicSeed!==null?project.deterministicSeed:0;const frame=window.__DSH_FRAME_STATE__?.frameIndex??0;return offset===0?__currentFrameRng():__mulberry32(__hashSeed(base+':'+frame+':'+offset))();};
const __origMathRandom=Math.random;
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(project.width,project.height,false);renderer.setClearColor(project.background,1);document.body.appendChild(renderer.domElement);
window.__DSH_WEBGL_CONTEXT_LOST__=false;
renderer.domElement?.addEventListener?.('webglcontextlost',()=>{window.__DSH_WEBGL_CONTEXT_LOST__=true;});
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(45,project.width/project.height,0.1,2000);camera.position.set(0,0,10);
${scene}
const __userUpdate=typeof window.update==='function'?window.update.bind(window):null;
const __userDispose=typeof window.dispose==='function'?window.dispose.bind(window):null;
const __sceneDispose=typeof window.__sceneDispose==='function'?window.__sceneDispose.bind(window):null;
const __disposeScene=typeof window.disposeScene==='function'?window.disposeScene.bind(window):null;
window.audioMotionAt=(t,frameIndex)=>{const points=audioMotionPlan?.controlPoints||[];if(!points.length)return null;const frame=Number.isInteger(frameIndex)?frameIndex:t*project.fps;let lo=0,hi=points.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].frame<frame)lo=mid+1;else hi=mid;}const right=points[lo],left=points[Math.max(0,lo-1)];const keys=['energy','drive','typographyScale','cameraImpulse','particleEmission','chromaticEnergy','lowFrequencyWeight','highFrequencyWeight'];if(!right){const last=points[points.length-1];const out={frame,timeSec:t};for(const key of keys)out[key]=last[key];return out;}if(!left||left===right||right.frame===left.frame||frame<=left.frame){const src=frame<=left.frame?left:right;const out={frame,timeSec:t};for(const key of keys)out[key]=src[key];return out;}const u=Math.max(0,Math.min(1,(frame-left.frame)/(right.frame-left.frame)));const out={frame,timeSec:t};for(const key of keys)out[key]=left[key]+(right[key]-left[key])*u;return out;};
window.update=async(t,frameIndex)=>{const audio=window.audioMotionAt(t,frameIndex);const director=window.__DSH_DIRECTOR_CONTEXT__||null;if(__userUpdate)await __userUpdate(t,frameIndex,audio,director);};
window.renderAt=async(t,frameIndex)=>{if(window.__DSH_WEBGL_CONTEXT_LOST__)throw new Error('WebGL context lost before render');if(!Number.isFinite(t)||t<-1e-9||t>=project.durationFrames/project.fps)throw new Error('render time must be within project duration');const safeT=t<0?0:t;const frame=Number.isInteger(frameIndex)?frameIndex:Math.min(project.durationFrames-1,Math.max(0,Math.round(safeT*project.fps+1e-9)));if(frame<0||frame>=project.durationFrames)throw new Error('global frame index is outside project duration');const seedBase=project.deterministicSeed!==null?project.deterministicSeed:0;__currentFrameRng=__mulberry32(__hashSeed(seedBase+':frame:'+frame));if(project.strictDeterminism){Math.random=__currentFrameRng;}window.__DSH_FRAME_STATE__={t:safeT,frameIndex:frame,fps:project.fps,durationFrames:project.durationFrames,progress:project.durationFrames>1?frame/(project.durationFrames-1):0};try{await window.update(safeT,frame);if(window.__DSH_WEBGL_CONTEXT_LOST__)throw new Error('WebGL context lost during update');renderer.render(scene,camera);if(window.__DSH_WEBGL_CONTEXT_LOST__)throw new Error('WebGL context lost during render');}finally{if(project.strictDeterminism){Math.random=__origMathRandom;}}};
let __dshDisposePromise=null;
window.dispose=async()=>{if(__dshDisposePromise)return __dshDisposePromise;__dshDisposePromise=(async()=>{try{if(__userDispose)await __userDispose();if(__sceneDispose&&__sceneDispose!==__userDispose)await __sceneDispose();if(__disposeScene&&__disposeScene!==__userDispose&&__disposeScene!==__sceneDispose)await __disposeScene();}finally{const disposed=new WeakSet();const release=value=>{if(!value||typeof value!=='object'||disposed.has(value))return;disposed.add(value);if(typeof value.dispose==='function'){try{value.dispose()}catch{}}};try{release(scene.background);release(scene.environment);scene.traverse?.(o=>{release(o.geometry);release(o.skeleton);const materials=Array.isArray(o.material)?o.material:[o.material];for(const material of materials){if(!material)continue;if(material.uniforms&&typeof material.uniforms==='object'){for(const uniform of Object.values(material.uniforms)){const uVal=uniform?.value;if(Array.isArray(uVal))for(const item of uVal)release(item);else release(uVal);}}for(const value of Object.values(material)){if(Array.isArray(value))for(const item of value)release(item);else release(value);}release(material);}if(o!==scene&&typeof o.dispose==='function')release(o);});scene.clear?.();}catch{}try{renderer.renderLists?.dispose?.();renderer.dispose();renderer.forceContextLoss?.();if(renderer.domElement){renderer.domElement.width=0;renderer.domElement.height=0;renderer.domElement.remove?.();}}catch{}}})();return __dshDisposePromise;};
</script></body></html>`
  return { ...project, html }
}

/**
 * Builds a deterministic Three.js PBR + Rim-Light + 400-Particle Ember + 3D Voxel Stage script
 * compatible with createThreeJsRendererAdapter (works 100% offline with bundled three-0.147.0.min.js).
 */
export function buildThreeJsCinemaSceneScript({
  accentHex = 0xDC2626,
  goldHex = 0xF59E0B,
  particleCount = 400,
} = {}) {
  return `
renderer.setClearColor(0x05060a, 1);
renderer.shadowMap.enabled = true;
camera.position.set(0, 1.2, 9.5);
camera.lookAt(0, 0, 0);

const ambient = new THREE.AmbientLight(0xffffff, 0.35);
scene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xfff1e6, 1.65);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);

const rimLight = new THREE.PointLight(${Number(accentHex)}, 3.8, 24);
rimLight.position.set(-5, 2.5, -3);
scene.add(rimLight);

const warmLight = new THREE.PointLight(${Number(goldHex)}, 3.2, 22);
warmLight.position.set(4, -2, 4);
scene.add(warmLight);

// 3D Beveled Voxel Calligraphy Wall
const voxelGroup = new THREE.Group();
const boxGeo = new THREE.BoxGeometry(0.42, 0.42, 0.22);
const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.38, metalness: 0.65 });
const redMat = new THREE.MeshStandardMaterial({ color: ${Number(accentHex)}, emissive: ${Number(accentHex)}, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.5 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.18, roughness: 0.2, metalness: 0.4 });

const voxels = [];
const cols = 15, rows = 7;
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const isAccent = (r === 1 || r === 5 || c === 3 || c === 7 || c === 11);
    const mat = isAccent ? (c > 7 ? redMat : whiteMat) : darkMat;
    const mesh = new THREE.Mesh(boxGeo, mat);
    mesh.position.set((c - (cols - 1) / 2) * 0.48, ((rows - 1) / 2 - r) * 0.48, 0);
    voxelGroup.add(mesh);
    voxels.push({ mesh, r, c, isAccent });
  }
}
scene.add(voxelGroup);

// Orbital Metallic Rings
const ringGeo = new THREE.TorusGeometry(3.8, 0.035, 16, 120);
const ringMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6, metalness: 0.85, roughness: 0.15 });
const ring1 = new THREE.Mesh(ringGeo, ringMat);
ring1.rotation.x = Math.PI * 0.36;
scene.add(ring1);

// 400 Glowing Ember Particles
const pCount = ${Math.max(50, Math.min(1200, Number(particleCount) || 400))};
const pPos = new Float32Array(pCount * 3);
for (let i = 0; i < pCount; i++) {
  const a = (i * 2.39996);
  const rad = 1.5 + ((i * 17) % 100) / 18;
  pPos[i * 3] = Math.cos(a) * rad;
  pPos[i * 3 + 1] = (((i * 31) % 100) / 100 - 0.5) * 6.5;
  pPos[i * 3 + 2] = Math.sin(a) * rad;
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const pMat = new THREE.PointsMaterial({ color: ${Number(goldHex)}, size: 0.085, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending });
const particles = new THREE.Points(pGeo, pMat);
scene.add(particles);

window.update = function(t, frameIndex, audioControls) {
  const energy = audioControls?.energy || 0.3;
  camera.position.x = Math.sin(t * 0.55) * 2.2;
  camera.position.y = 0.8 + Math.cos(t * 0.4) * 0.7;
  camera.position.z = 8.4 - Math.sin(t * 0.35) * 1.4 - energy * 0.6;
  camera.lookAt(0, 0, 0);

  voxelGroup.rotation.y = Math.sin(t * 0.7) * 0.35;
  for (const v of voxels) {
    if (v.isAccent) {
      v.mesh.rotation.y = Math.sin(t * 2.4 + v.c * 0.25) * 0.65;
      v.mesh.position.z = Math.sin(t * 2.4 + v.r * 0.35) * 0.35;
    }
  }
  ring1.rotation.z = t * 0.45;
  ring1.rotation.y = Math.sin(t * 0.6) * 0.3;
  particles.rotation.y = t * 0.22;
  rimLight.intensity = 3.2 + energy * 3.5;
};
`;
}
