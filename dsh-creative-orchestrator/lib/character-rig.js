/**
 * SVG Motion Character Rig Data Model, Constraint Validator & Hierarchical Kinematics (P2).
 * Prevents head-torso detachment (R8.5.1 f05 regression) by enforcing strict parent-child
 * local coordinate transforms around explicit (pivotX, pivotY) anchors.
 */

export const STANDARD_RIG_JOINTS = Object.freeze([
  'root',
  'pelvis',
  'spine',
  'chest',
  'neck',
  'head',
  'shoulder.L',
  'elbow.L',
  'wrist.L',
  'shoulder.R',
  'elbow.R',
  'wrist.R',
  'hip.L',
  'knee.L',
  'ankle.L',
  'hip.R',
  'knee.R',
  'ankle.R',
])

export const CRITICAL_RIG_JOINTS = Object.freeze(['root', 'pelvis', 'spine', 'chest', 'neck', 'head'])

export const DEFAULT_HUMANOID_RIG = Object.freeze({
  id: 'nachoneko-street-rig-v1',
  schemaVersion: 1,
  joints: {
    root: { parent: null, pivotX: 0, pivotY: 0, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -15, maxRot: 15 } },
    pelvis: { parent: 'root', pivotX: 0, pivotY: -78, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -20, maxRot: 20 } },
    spine: { parent: 'pelvis', pivotX: 0, pivotY: -18, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -25, maxRot: 25 } },
    chest: { parent: 'spine', pivotX: 0, pivotY: -28, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -20, maxRot: 20 } },
    neck: { parent: 'chest', pivotX: 0, pivotY: -22, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -18, maxRot: 18 } },
    head: { parent: 'neck', pivotX: 0, pivotY: -12, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -30, maxRot: 30 } },
    'shoulder.L': { parent: 'chest', pivotX: -18, pivotY: -14, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -75, maxRot: 75 } },
    'elbow.L': { parent: 'shoulder.L', pivotX: 0, pivotY: 28, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -95, maxRot: 45 } },
    'wrist.L': { parent: 'elbow.L', pivotX: 0, pivotY: 24, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -45, maxRot: 45 } },
    'shoulder.R': { parent: 'chest', pivotX: 18, pivotY: -14, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -75, maxRot: 75 } },
    'elbow.R': { parent: 'shoulder.R', pivotX: 0, pivotY: 28, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -95, maxRot: 45 } },
    'wrist.R': { parent: 'elbow.R', pivotX: 0, pivotY: 24, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -45, maxRot: 45 } },
    'hip.L': { parent: 'pelvis', pivotX: -11, pivotY: 6, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -55, maxRot: 55 } },
    'knee.L': { parent: 'hip.L', pivotX: 0, pivotY: 36, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -15, maxRot: 85 } },
    'ankle.L': { parent: 'knee.L', pivotX: 0, pivotY: 36, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -35, maxRot: 35 } },
    'hip.R': { parent: 'pelvis', pivotX: 11, pivotY: 6, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -55, maxRot: 55 } },
    'knee.R': { parent: 'hip.R', pivotX: 0, pivotY: 36, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -15, maxRot: 85 } },
    'ankle.R': { parent: 'knee.R', pivotX: 0, pivotY: 36, rotation: 0, translation: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, constraints: { minRot: -35, maxRot: 35 } },
  },
})

function mulMat(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ]
}

function makeLocalMatrix(joint) {
  const px = Number(joint.pivotX) || 0
  const py = Number(joint.pivotY) || 0
  const tx = Number(joint.translation?.x) || 0
  const ty = Number(joint.translation?.y) || 0
  const sx = Number.isFinite(joint.scale?.x) ? joint.scale.x : 1
  const sy = Number.isFinite(joint.scale?.y) ? joint.scale.y : 1
  const rad = ((Number(joint.rotation) || 0) * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  // Translate to pivot + local offset, rotate + scale around local origin
  const tr = [1, 0, 0, 1, px + tx, py + ty]
  const rs = [cos * sx, sin * sx, -sin * sy, cos * sy, 0, 0]
  return mulMat(tr, rs)
}

export function validateCharacterRig(rig) {
  const errors = []
  const warnings = []
  if (!rig || typeof rig !== 'object' || !rig.joints || typeof rig.joints !== 'object') {
    return {
      ok: false,
      valid: false,
      errors: ['rig.joints must be an object'],
      warnings: [],
      missingJoints: [...STANDARD_RIG_JOINTS],
      jointOrder: [],
    }
  }
  const joints = rig.joints
  if (!joints.root) {
    errors.push('missing required root joint')
  } else if (joints.root.parent !== null && joints.root.parent !== undefined) {
    errors.push('root joint must have parent=null')
  }

  const missingCritical = CRITICAL_RIG_JOINTS.filter(j => !joints[j])
  const missingOptional = STANDARD_RIG_JOINTS.filter(j => !joints[j] && !CRITICAL_RIG_JOINTS.includes(j))
  if (missingCritical.length) {
    errors.push(`missing critical joints: ${missingCritical.join(', ')}`)
  }
  if (missingOptional.length) {
    warnings.push(`missing optional joints (safe subset mode): ${missingOptional.join(', ')}`)
  }

  for (const [name, joint] of Object.entries(joints)) {
    if (!joint || typeof joint !== 'object') {
      errors.push(`joint ${name} must be an object`)
      continue
    }
    if (!Number.isFinite(joint.pivotX) || !Number.isFinite(joint.pivotY)) {
      errors.push(`joint ${name} has invalid pivot (${joint.pivotX}, ${joint.pivotY})`)
    }
    if (joint.rotation !== undefined && !Number.isFinite(joint.rotation)) {
      errors.push(`joint ${name} has non-finite rotation`)
    }
    if (joint.scale !== undefined) {
      const sx = joint.scale?.x ?? 1
      const sy = joint.scale?.y ?? 1
      if (!Number.isFinite(sx) || !Number.isFinite(sy) || sx <= 0 || sy <= 0) {
        errors.push(`joint ${name} has invalid scale (${sx}, ${sy})`)
      }
    }
    if (joint.parent !== null && joint.parent !== undefined && !joints[joint.parent]) {
      errors.push(`joint ${name} references missing parent "${joint.parent}"`)
    }
    if (joint.constraints) {
      const { minRot, maxRot } = joint.constraints
      if (minRot !== undefined && maxRot !== undefined && minRot > maxRot) {
        errors.push(`joint ${name} has invalid constraints (minRot ${minRot} > maxRot ${maxRot})`)
      }
    }
  }

  // Cycle detection & topological order
  const visited = new Map() // 0=visiting, 1=done
  const order = []
  const visit = (name) => {
    const st = visited.get(name)
    if (st === 0) {
      errors.push(`cycle detected in rig hierarchy involving "${name}"`)
      return false
    }
    if (st === 1) return true
    visited.set(name, 0)
    const j = joints[name]
    if (j?.parent && joints[j.parent]) {
      if (!visit(j.parent)) return false
    }
    visited.set(name, 1)
    order.push(name)
    return true
  }
  for (const name of Object.keys(joints)) {
    visit(name)
  }

  return {
    ok: errors.length === 0,
    valid: errors.length === 0,
    errors,
    warnings,
    missingJoints: [...missingCritical, ...missingOptional],
    jointOrder: order,
  }
}

export function evaluateRigPose(rig = DEFAULT_HUMANOID_RIG, overrides = {}) {
  const validation = validateCharacterRig(rig)
  if (!validation.ok) {
    return { ok: false, validation, worldMatrices: {}, jointStates: {} }
  }
  const worldMatrices = {}
  const jointStates = {}
  const clampedWarnings = []

  for (const name of validation.jointOrder) {
    const base = rig.joints[name]
    const ov = overrides[name] || {}
    let rotation = Number.isFinite(ov.rotation) ? ov.rotation : (Number(base.rotation) || 0)
    const minRot = base.constraints?.minRot
    const maxRot = base.constraints?.maxRot
    if (Number.isFinite(minRot) && rotation < minRot) {
      clampedWarnings.push(`${name}: rotation ${rotation.toFixed(1)} clamped to minRot ${minRot}`)
      rotation = minRot
    }
    if (Number.isFinite(maxRot) && rotation > maxRot) {
      clampedWarnings.push(`${name}: rotation ${rotation.toFixed(1)} clamped to maxRot ${maxRot}`)
      rotation = maxRot
    }
    const merged = {
      ...base,
      rotation,
      translation: {
        x: (Number(base.translation?.x) || 0) + (Number(ov.translation?.x) || 0),
        y: (Number(base.translation?.y) || 0) + (Number(ov.translation?.y) || 0),
      },
      scale: {
        x: (Number.isFinite(base.scale?.x) ? base.scale.x : 1) * (Number.isFinite(ov.scale?.x) ? ov.scale.x : 1),
        y: (Number.isFinite(base.scale?.y) ? base.scale.y : 1) * (Number.isFinite(ov.scale?.y) ? ov.scale.y : 1),
      },
    }
    const localMatrix = makeLocalMatrix(merged)
    const parentMatrix = merged.parent ? worldMatrices[merged.parent] : [1, 0, 0, 1, 0, 0]
    const worldMatrix = mulMat(parentMatrix, localMatrix)
    worldMatrices[name] = worldMatrix
    jointStates[name] = {
      ...merged,
      localMatrix,
      worldMatrix,
      worldOrigin: { x: worldMatrix[4], y: worldMatrix[5] },
    }
  }

  return {
    ok: true,
    validation: {
      ...validation,
      warnings: [...validation.warnings, ...clampedWarnings],
    },
    worldMatrices,
    jointStates,
  }
}

export function renderRiggedCharacterSvg(poseResult, { rootX = 640, rootY = 560, scale = 1.6, accent = '#7dd3fc', coat = '#1e293b', hair = '#e2e8f0' } = {}) {
  const js = poseResult.jointStates || {}
  const tr = (name) => {
    const j = js[name]
    if (!j) return ''
    const tx = (j.pivotX || 0) + (j.translation?.x || 0)
    const ty = (j.pivotY || 0) + (j.translation?.y || 0)
    const rot = j.rotation || 0
    const sx = j.scale?.x ?? 1
    const sy = j.scale?.y ?? 1
    return `translate(${tx.toFixed(2)},${ty.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(3)},${sy.toFixed(3)})`
  }

  return `<g data-rig-id="nachoneko-street-rig-v1" transform="translate(${rootX},${rootY}) scale(${scale})">
  <g data-joint="root" transform="${tr('root')}">
    <ellipse cx="0" cy="4" rx="30" ry="6" fill="rgba(0,0,0,0.35)"/>
    <g data-joint="pelvis" transform="${tr('pelvis')}">
      <g data-joint="hip.L" transform="${tr('hip.L')}">
        <rect x="-6" y="0" width="12" height="38" rx="6" fill="#0f172a"/>
        <g data-joint="knee.L" transform="${tr('knee.L')}">
          <rect x="-5" y="0" width="10" height="36" rx="5" fill="#1e293b"/>
          <g data-joint="ankle.L" transform="${tr('ankle.L')}">
            <path d="M-6,0 L12,0 L14,8 L-6,8 Z" fill="#f8fafc"/>
          </g>
        </g>
      </g>
      <g data-joint="hip.R" transform="${tr('hip.R')}">
        <rect x="-6" y="0" width="12" height="38" rx="6" fill="#1e293b"/>
        <g data-joint="knee.R" transform="${tr('knee.R')}">
          <rect x="-5" y="0" width="10" height="36" rx="5" fill="#334155"/>
          <g data-joint="ankle.R" transform="${tr('ankle.R')}">
            <path d="M-6,0 L12,0 L14,8 L-6,8 Z" fill="#e2e8f0"/>
          </g>
        </g>
      </g>
      <path d="M-16,-6 L16,-6 L14,10 L-14,10 Z" fill="${coat}"/>
      <g data-joint="spine" transform="${tr('spine')}">
        <rect x="-13" y="-28" width="26" height="30" rx="8" fill="${coat}"/>
        <g data-joint="chest" transform="${tr('chest')}">
          <path d="M-18,-22 L18,-22 L15,4 L-15,4 Z" fill="${coat}" stroke="${accent}" stroke-width="1.2"/>
          <g data-joint="shoulder.L" transform="${tr('shoulder.L')}">
            <rect x="-5" y="0" width="10" height="30" rx="5" fill="#334155"/>
            <g data-joint="elbow.L" transform="${tr('elbow.L')}">
              <rect x="-4" y="0" width="8" height="25" rx="4" fill="#fde68a"/>
              <g data-joint="wrist.L" transform="${tr('wrist.L')}">
                <circle cx="0" cy="3" r="4.5" fill="#fef3c7"/>
              </g>
            </g>
          </g>
          <g data-joint="shoulder.R" transform="${tr('shoulder.R')}">
            <rect x="-5" y="0" width="10" height="30" rx="5" fill="#475569"/>
            <g data-joint="elbow.R" transform="${tr('elbow.R')}">
              <rect x="-4" y="0" width="8" height="25" rx="4" fill="#fde68a"/>
              <g data-joint="wrist.R" transform="${tr('wrist.R')}">
                <circle cx="0" cy="3" r="4.5" fill="#fef3c7"/>
              </g>
            </g>
          </g>
          <g data-joint="neck" transform="${tr('neck')}">
            <rect x="-5" y="-12" width="10" height="14" rx="4" fill="#fef3c7"/>
            <g data-joint="head" transform="${tr('head')}">
              <circle cx="0" cy="-18" r="20" fill="#fef3c7"/>
              <path d="M-21,-20 C-22,-40 22,-40 21,-20 L18,-28 L8,-22 L0,-30 L-9,-22 L-18,-28 Z" fill="${hair}"/>
              <polygon points="-16,-32 -8,-44 -2,-33" fill="${hair}" stroke="${accent}" stroke-width="1"/>
              <polygon points="16,-32 8,-44 2,-33" fill="${hair}" stroke="${accent}" stroke-width="1"/>
              <circle cx="-7" cy="-16" r="2.6" fill="#0f172a"/>
              <circle cx="7" cy="-16" r="2.6" fill="#0f172a"/>
              <path d="M-4,-9 Q0,-6 4,-9" fill="none" stroke="#f43f5e" stroke-width="1.6" stroke-linecap="round"/>
            </g>
          </g>
        </g>
      </g>
    </g>
  </g>
</g>`
}
