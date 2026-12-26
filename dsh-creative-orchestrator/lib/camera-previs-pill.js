/**
 * Cinematic 3D Camera Previs & Striped-Pill Proxy Pipeline.
 * Inspired by the MIT-licensed workflow in sirioberati/ai-filmmaking-camera-control-seedance-2-5:
 * - Replaces human/product subjects with striped capsules or facing-dot pins (no limbs)
 *   so downstream video models copy exact camera path, framing, speed, and cut timing.
 * - Enforces >= 2.0s shot/effect hold and continuous camera motion.
 */

export const CAMERA_PREVIS_REFERENCE_REPO = 'https://github.com/sirioberati/ai-filmmaking-camera-control-seedance-2-5'

export const CINEMATIC_CAMERA_MOVES = Object.freeze([
  { id: 'CAM06-Orbit', label: 'Orbit 环绕运镜', proxy: 'capsule', minDurationSec: 2.0, description: '围绕主体平稳 360°/180° 环绕推进，保持焦距与构图锁死。' },
  { id: 'CAM05-DollyZoom', label: 'Dolly Zoom 希区柯克变焦', proxy: 'pin', minDurationSec: 2.5, description: '机位推进同时拉宽焦距（或反向），背景产生强烈空间压缩/拉伸。' },
  { id: 'CAM16-FPV', label: 'FPV Drone 第一人称穿梭', proxy: 'capsule', minDurationSec: 2.5, description: '高速低空俯冲穿障，带轻微滚转压弯银行角。' },
  { id: 'CAM28-BarrelRoll', label: 'Barrel Roll 滚转旋转', proxy: 'capsule', minDurationSec: 2.0, description: '镜头沿光轴平稳滚转 360°，强化失重或转场张力。' },
  { id: 'CAM21-PanReveal', label: 'Pan Reveal 摇镜揭示', proxy: 'pin', minDurationSec: 2.0, description: '从前景遮挡物横摇出主体与完整环境空间。' },
  { id: 'CAM25-ArcAndRise', label: 'Arc & Rise 弧线拉升', proxy: 'capsule', minDurationSec: 2.5, description: '低机位弧形环绕同时垂直拉升，兼顾主体气势与环境交代。' },
  { id: 'OBJ16-ProductSpin', label: 'Product Spin 产品旋转特写', proxy: 'capsule', minDurationSec: 2.0, description: '恒定角速度展示产品轮廓高光与材质层次。' },
  { id: 'ACT01-BulletTimeOrbit', label: 'Bullet-Time Orbit 子弹时间环绕', proxy: 'pin', minDurationSec: 3.0, description: '动作凝固或极慢速下高速环绕，突出戏剧瞬间。' },
  { id: 'SC04-CarInterior', label: 'Car Interior 车内狭小空间运镜', proxy: 'pin', minDurationSec: 2.5, description: '受限景深下的前挡/侧窗反打移动。' },
  { id: 'FAM01-Booth360', label: '360 Booth Spin 环拍转台', proxy: 'capsule', minDurationSec: 2.5, description: '匀速高帧率环拍，适合 MV 副歌高潮或人物亮相。' },
  { id: 'PRD06-Glambot', label: 'Glambot 机械臂甩摄', proxy: 'pin', minDurationSec: 2.0, description: '高速贴近接缓慢定格的经典红毯机械臂曲线。' },
  { id: 'SC07-AlleyFight', label: 'Alley Fight 窄巷跟拍', proxy: 'pin', minDurationSec: 3.0, description: '贴身动态跟拍，配合前后遮挡与快速焦点切换。' },
])

export function getCinematicCameraMove(moveId) {
  return CINEMATIC_CAMERA_MOVES.find(m => m.id === moveId) || null
}

export function buildPillProxySpec({
  subjectType = 'person',
  heightMeters = 1.72,
  facingDeg = 0,
  proxyStyle = 'capsule',
  label = 'MAIN_SUBJECT',
} = {}) {
  const safeHeight = Math.max(0.1, Math.min(20, Number(heightMeters) || 1.72))
  const safeFacing = ((Number(facingDeg) || 0) % 360 + 360) % 360
  const style = proxyStyle === 'pin' ? 'pin' : 'capsule'
  return {
    ok: true,
    label: String(label || 'MAIN_SUBJECT').trim(),
    subjectType: String(subjectType || 'person').trim(),
    proxyStyle: style,
    heightMeters: Number(safeHeight.toFixed(2)),
    facingDeg: safeFacing,
    hasEyeDotCue: true,
    hasLimbs: false,
    rule: 'striped-pill-no-limbs-copies-camera-only',
  }
}

export function validatePrevisShotTiming({ durationSec = 2.5, hasCameraMotion = true } = {}) {
  const dur = Number(durationSec) || 0
  const issues = []
  if (dur < 2.0) issues.push('shot-duration-under-2s')
  if (!hasCameraMotion) issues.push('locked-off-camera-not-recommended')
  return {
    ok: issues.length === 0,
    durationSec: dur,
    hasCameraMotion: Boolean(hasCameraMotion),
    issues,
  }
}

export function buildPrevisCameraPrompt({
  moveId = 'CAM06-Orbit',
  subjectDescription = 'the main character from the reference image',
  settingDescription = 'the target environment described in the brief',
  route = 'pill-video',
} = {}) {
  const move = getCinematicCameraMove(moveId) || CINEMATIC_CAMERA_MOVES[0]
  const safeRoute = route === 'sketch-sheet' ? 'sketch-sheet' : 'pill-video'
  const routeNote = safeRoute === 'pill-video'
    ? 'Exact frame-locked timing from the reference pill video.'
    : 'Approximate framing from the sketch contact sheet (expect ~0.5s cut drift).'

  return {
    ok: true,
    moveId: move.id,
    label: move.label,
    proxy: move.proxy,
    route: safeRoute,
    minDurationSec: move.minDurationSec,
    promptBlock: [
      `Camera move: ${move.id} (${move.label}) — ${move.description}`,
      `Subject replacement: Replace the striped ${move.proxy} stand-in with ${String(subjectDescription).trim()}.`,
      `Set reconstruction: Replace the grey 3D proxy geometry with ${String(settingDescription).trim()}.`,
      'Strict negative rule: No striped pill, capsule, pin, white eye-dot, or grey proxy block may appear in the final video.',
      `Timing route: ${routeNote}`,
      'QA workflow: Render a 480p draft first and compare camera framing against the previs clip before finalizing.',
    ].join('\n'),
  }
}
