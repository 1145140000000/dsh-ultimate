// v3.0.141 布料/刚体/流体模拟参数与烘焙验收门禁
// Note: Blender is licensed under GPL and must ONLY be invoked as an external tool/process, never embedded or linked code.

export const SIMULATION_BAKE_ERRORS = Object.freeze({
  FPS_AND_SCALE_FIRST: 'FPS_AND_SCALE_FIRST',
  UNKNOWN_SOLVER: 'UNKNOWN_SOLVER',
  CLOTH_EDGE_LENGTH_OUT_OF_RANGE: 'CLOTH_EDGE_LENGTH_OUT_OF_RANGE',
  CLOTH_NGON_FORBIDDEN: 'CLOTH_NGON_FORBIDDEN',
  RIGID_DENSITY_OUT_OF_RANGE: 'RIGID_DENSITY_OUT_OF_RANGE',
  RIGID_START_INTERPENETRATION: 'RIGID_START_INTERPENETRATION',
  RIGID_MARGIN_TOO_LARGE: 'RIGID_MARGIN_TOO_LARGE',
  RIGID_SUBSTEPS_TOO_LOW: 'RIGID_SUBSTEPS_TOO_LOW',
  RIGID_ITERATIONS_TOO_LOW: 'RIGID_ITERATIONS_TOO_LOW',
  DEACTIVATION_DISABLED: 'DEACTIVATION_DISABLED',
  CLOTH_QUALITY_STEPS_INVALID: 'CLOTH_QUALITY_STEPS_INVALID',
  CLOTH_COLLISION_DISTANCE_INVALID: 'CLOTH_COLLISION_DISTANCE_INVALID',
  CLOTH_PIN_WEIGHT_INVALID: 'CLOTH_PIN_WEIGHT_INVALID',
  CLOTH_SETTLE_TOO_SHORT: 'CLOTH_SETTLE_TOO_SHORT',
  FLUID_RESOLUTION_INVALID: 'FLUID_RESOLUTION_INVALID',
  FLUID_CACHE_FORMAT_INVALID: 'FLUID_CACHE_FORMAT_INVALID',
  WORKFLOW_ORDER_INVALID: 'WORKFLOW_ORDER_INVALID',
  CACHE_INCOMPLETE_NO_FRAME_SKIP: 'CACHE_INCOMPLETE_NO_FRAME_SKIP',
  CACHE_INCOMPLETE_NO_RENDER: 'CACHE_INCOMPLETE_NO_RENDER',
  ACCEPTANCE_FAILED: 'ACCEPTANCE_FAILED',
  BLENDER_GPL_EXTERNAL_ONLY: 'BLENDER_GPL_EXTERNAL_ONLY'
});

export const SOLVER_SELECTION_TABLE = Object.freeze([
  Object.freeze({
    id: 'rigidbody-convex-hull',
    label: '刚体凸包',
    meshRule: '闭合凸包近似或拆分为多凸包组合，严禁起始穿插',
    notes: '适合常规刚体碰撞、堆叠与物理下落；默认子步10、迭代10、边距1mm'
  }),
  Object.freeze({
    id: 'rigidbody-voronoi-prefracture',
    label: 'Voronoi预破碎',
    meshRule: '预破碎独立闭合碎片网格，碎片间保留安全间距',
    notes: '适合建筑坍塌与脆性破碎；禁用起始穿插并启用休眠'
  }),
  Object.freeze({
    id: 'cloth-quad',
    label: '布料四边形网格',
    meshRule: '均匀四边形网格，边长2-5cm (0.02-0.05m)，严禁N-gon',
    notes: '质量步数默认5（穿透时10-20），碰撞距离0.015m，pin权重1，settle约50帧'
  }),
  Object.freeze({
    id: 'fluid-domain',
    label: '流体域',
    meshRule: '密封流体域包围盒与封闭障碍物，法线朝向一致',
    notes: '预览分辨率64，最终128-256，缓存格式OpenVDB（half/full精度）'
  }),
  Object.freeze({
    id: 'hair-curves',
    label: '毛发曲线',
    meshRule: '连续样条曲线引导线，段长均匀避免零长度段',
    notes: '适合毛发、缆绳与柔性长丝动力学'
  }),
  Object.freeze({
    id: 'geometry-nodes-simulation-zone',
    label: '几何节点模拟区',
    meshRule: '状态属性与时间步一致，先设fps与真实尺寸后再驱动模拟区',
    notes: '适合自定义粒子、群集与程序化状态累积模拟'
  })
]);

export const MATERIAL_DENSITY_KG_M3 = Object.freeze({
  wood: Object.freeze({ min: 500, max: 700 }),
  concrete: Object.freeze({ min: 2400, max: 2400 }),
  steel: Object.freeze({ min: 7850, max: 7850 }),
  plastic: Object.freeze({ min: 950, max: 950 })
});

export const BAKE_WORKFLOW_STEPS = Object.freeze([
  Object.freeze({ id: 'mark', label: '标记' }),
  Object.freeze({ id: 'colliders', label: '碰撞体' }),
  Object.freeze({ id: 'rewind-frame-1', label: '回第1帧' }),
  Object.freeze({ id: 'preview', label: '预览' }),
  Object.freeze({ id: 'raise-quality', label: '提质量' }),
  Object.freeze({ id: 'bake', label: '烘焙' }),
  Object.freeze({ id: 'render', label: '渲染' })
]);

export const RIGIDBODY_DEFAULTS = Object.freeze({
  substeps: 10,
  iterations: 10,
  marginM: 0.001,
  deactivation: true,
  allowStartInterpenetration: false
});

export const CLOTH_DEFAULTS = Object.freeze({
  qualitySteps: 5,
  penetrationQualityStepsMin: 10,
  penetrationQualityStepsMax: 20,
  collisionDistanceM: 0.015,
  pinWeight: 1,
  settleFrames: 50
});

export const FLUID_DEFAULTS = Object.freeze({
  previewResolution: 64,
  finalResolutionMin: 128,
  finalResolutionMax: 256,
  cacheFormat: 'OpenVDB',
  precisions: Object.freeze(['half', 'full'])
});

export const ACCEPTANCE_THRESHOLDS = Object.freeze({
  minZFloorM: 0,
  minZToleranceM: 0.001,
  maxPenetrationCount: 0,
  maxRestJitterM: 0.0005,
  requireCacheComplete: true
});

export function selectSolver(id) {
  if (typeof id !== 'string' || id.length === 0) {
    return null;
  }
  return SOLVER_SELECTION_TABLE.find((entry) => entry.id === id) ?? null;
}

export function validateSimulationPlan(plan) {
  const safePlan = plan && typeof plan === 'object' ? plan : {};
  const errors = [];
  const warnings = [];

  const addError = (code, message) => {
    errors.push({ code, message });
  };

  const fps = safePlan.fps;
  const scale = safePlan.realScaleMeters !== undefined
    ? safePlan.realScaleMeters
    : safePlan.sceneScaleMeters;

  if (
    typeof fps !== 'number' || !Number.isFinite(fps) || fps <= 0 ||
    typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0
  ) {
    addError(
      SIMULATION_BAKE_ERRORS.FPS_AND_SCALE_FIRST,
      '必须先设fps与真实尺寸（fps与realScaleMeters/sceneScaleMeters均须为正数）'
    );
  }

  if (safePlan.solverId !== undefined && safePlan.solverId !== null) {
    if (!selectSolver(safePlan.solverId)) {
      addError(
        SIMULATION_BAKE_ERRORS.UNKNOWN_SOLVER,
        `未知求解器类型: ${String(safePlan.solverId)}`
      );
    }
  }

  if (safePlan.blenderMode === 'embedded' || safePlan.blenderMode === 'linked') {
    addError(
      SIMULATION_BAKE_ERRORS.BLENDER_GPL_EXTERNAL_ONLY,
      'Blender为GPL协议软件，只能作为外部工具/独立进程调用，严禁内嵌或链接代码'
    );
  }

  if (safePlan.workflowSteps !== undefined) {
    if (!Array.isArray(safePlan.workflowSteps)) {
      addError(
        SIMULATION_BAKE_ERRORS.WORKFLOW_ORDER_INVALID,
        '烘焙工作流步骤必须为数组，且按既定顺序排列'
      );
    } else {
      const orderIndexMap = new Map(BAKE_WORKFLOW_STEPS.map((step, idx) => [step.id, idx]));
      let prevIdx = -1;
      for (const stepId of safePlan.workflowSteps) {
        const idx = orderIndexMap.get(stepId);
        if (idx === undefined || idx <= prevIdx) {
          addError(
            SIMULATION_BAKE_ERRORS.WORKFLOW_ORDER_INVALID,
            '工作流顺序无效：必须严格遵循 标记→碰撞体→回第1帧→预览→提质量→烘焙→渲染 且不可重复或逆序'
          );
          break;
        }
        prevIdx = idx;
      }
    }
  }

  if (safePlan.cacheComplete === false && safePlan.frameSkip === true) {
    addError(
      SIMULATION_BAKE_ERRORS.CACHE_INCOMPLETE_NO_FRAME_SKIP,
      '缓存未完成时禁止跳帧预览或跳帧烘焙'
    );
  }

  if (
    safePlan.cacheComplete === false &&
    Array.isArray(safePlan.workflowSteps) &&
    safePlan.workflowSteps.includes('render')
  ) {
    addError(
      SIMULATION_BAKE_ERRORS.CACHE_INCOMPLETE_NO_RENDER,
      '缓存未完成时禁止进入渲染阶段'
    );
  }

  if (safePlan.cloth && typeof safePlan.cloth === 'object') {
    const cloth = safePlan.cloth;

    if (cloth.edgeLengthM !== undefined) {
      if (
        typeof cloth.edgeLengthM !== 'number' ||
        !Number.isFinite(cloth.edgeLengthM) ||
        cloth.edgeLengthM < 0.02 ||
        cloth.edgeLengthM > 0.05
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.CLOTH_EDGE_LENGTH_OUT_OF_RANGE,
          '布料网格边长必须在2-5cm（0.02-0.05m）范围内'
        );
      }
    }

    if (cloth.hasNGon === true) {
      addError(
        SIMULATION_BAKE_ERRORS.CLOTH_NGON_FORBIDDEN,
        '布料网格严禁存在N-gon，必须使用四边形网格'
      );
    }

    if (cloth.qualitySteps !== undefined) {
      const q = cloth.qualitySteps;
      const validQuality = typeof q === 'number' && Number.isFinite(q) && (
        cloth.hasPenetration
          ? q >= CLOTH_DEFAULTS.penetrationQualityStepsMin && q <= CLOTH_DEFAULTS.penetrationQualityStepsMax
          : q >= CLOTH_DEFAULTS.qualitySteps
      );
      if (!validQuality) {
        addError(
          SIMULATION_BAKE_ERRORS.CLOTH_QUALITY_STEPS_INVALID,
          cloth.hasPenetration
            ? '布料出现穿透时质量步数必须提升至10-20'
            : '布料质量步数不得低于5'
        );
      }
    }

    if (cloth.collisionDistanceM !== undefined) {
      if (
        typeof cloth.collisionDistanceM !== 'number' ||
        !Number.isFinite(cloth.collisionDistanceM) ||
        Math.abs(cloth.collisionDistanceM - CLOTH_DEFAULTS.collisionDistanceM) > 1e-9
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.CLOTH_COLLISION_DISTANCE_INVALID,
          '布料碰撞距离必须为0.015m'
        );
      }
    }

    if (cloth.pinWeight !== undefined && cloth.pinWeight !== CLOTH_DEFAULTS.pinWeight) {
      addError(
        SIMULATION_BAKE_ERRORS.CLOTH_PIN_WEIGHT_INVALID,
        '布料固定点(pin)权重必须为1'
      );
    }

    if (cloth.settleFrames !== undefined) {
      if (
        typeof cloth.settleFrames !== 'number' ||
        !Number.isFinite(cloth.settleFrames) ||
        cloth.settleFrames < CLOTH_DEFAULTS.settleFrames
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.CLOTH_SETTLE_TOO_SHORT,
          '布料预平衡(settle)帧数过短，需约50帧以上'
        );
      }
    }
  }

  if (safePlan.rigidbody && typeof safePlan.rigidbody === 'object') {
    const rb = safePlan.rigidbody;

    if (
      typeof rb.material === 'string' &&
      Object.prototype.hasOwnProperty.call(MATERIAL_DENSITY_KG_M3, rb.material) &&
      rb.densityKgM3 !== undefined
    ) {
      const range = MATERIAL_DENSITY_KG_M3[rb.material];
      if (
        typeof rb.densityKgM3 !== 'number' ||
        !Number.isFinite(rb.densityKgM3) ||
        rb.densityKgM3 < range.min ||
        rb.densityKgM3 > range.max
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.RIGID_DENSITY_OUT_OF_RANGE,
          `刚体材质 ${rb.material} 密度必须位于 ${range.min}-${range.max} kg/m³`
        );
      }
    }

    if (rb.startInterpenetration === true) {
      addError(
        SIMULATION_BAKE_ERRORS.RIGID_START_INTERPENETRATION,
        '刚体严禁起始穿插'
      );
    }

    if (rb.marginM !== undefined) {
      if (
        typeof rb.marginM !== 'number' ||
        !Number.isFinite(rb.marginM) ||
        rb.marginM > RIGIDBODY_DEFAULTS.marginM
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.RIGID_MARGIN_TOO_LARGE,
          '刚体碰撞边距不得超过1mm（0.001m）'
        );
      }
    }

    if (rb.substeps !== undefined) {
      if (
        typeof rb.substeps !== 'number' ||
        !Number.isFinite(rb.substeps) ||
        rb.substeps < RIGIDBODY_DEFAULTS.substeps
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.RIGID_SUBSTEPS_TOO_LOW,
          '刚体子步数(substeps)不得低于10'
        );
      }
    }

    if (rb.iterations !== undefined) {
      if (
        typeof rb.iterations !== 'number' ||
        !Number.isFinite(rb.iterations) ||
        rb.iterations < RIGIDBODY_DEFAULTS.iterations
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.RIGID_ITERATIONS_TOO_LOW,
          '刚体求解器迭代次数(iterations)不得低于10'
        );
      }
    }

    if (rb.deactivation === false) {
      addError(
        SIMULATION_BAKE_ERRORS.DEACTIVATION_DISABLED,
        '刚体必须启用休眠(deactivation)以抑制静置抖动'
      );
    }
  }

  if (safePlan.fluid && typeof safePlan.fluid === 'object') {
    const fluid = safePlan.fluid;

    if (fluid.phase === 'preview') {
      if (fluid.resolution !== FLUID_DEFAULTS.previewResolution) {
        addError(
          SIMULATION_BAKE_ERRORS.FLUID_RESOLUTION_INVALID,
          '流体预览阶段分辨率必须为64'
        );
      }
    } else if (fluid.phase === 'final') {
      if (
        typeof fluid.resolution !== 'number' ||
        !Number.isFinite(fluid.resolution) ||
        fluid.resolution < FLUID_DEFAULTS.finalResolutionMin ||
        fluid.resolution > FLUID_DEFAULTS.finalResolutionMax
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.FLUID_RESOLUTION_INVALID,
          '流体最终阶段分辨率必须在128-256范围内'
        );
      }
    } else if (fluid.phase !== undefined) {
      addError(
        SIMULATION_BAKE_ERRORS.FLUID_RESOLUTION_INVALID,
        `未知流体阶段: ${String(fluid.phase)}`
      );
    }

    if (fluid.cacheFormat !== undefined && fluid.cacheFormat !== FLUID_DEFAULTS.cacheFormat) {
      addError(
        SIMULATION_BAKE_ERRORS.FLUID_CACHE_FORMAT_INVALID,
        '流体缓存格式必须为OpenVDB'
      );
    }

    if (fluid.precision !== undefined && !FLUID_DEFAULTS.precisions.includes(fluid.precision)) {
      addError(
        SIMULATION_BAKE_ERRORS.FLUID_CACHE_FORMAT_INVALID,
        '流体OpenVDB缓存精度必须为half或full'
      );
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings
  };
}

export function diagnosePenetration(input = {}) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const {
    penetrationCount = 0,
    substeps,
    collisionDistanceM
  } = safeInput;

  if (typeof penetrationCount !== 'number' || !Number.isFinite(penetrationCount) || penetrationCount <= 0) {
    return [];
  }

  const currentSubsteps = typeof substeps === 'number' && Number.isFinite(substeps)
    ? substeps
    : RIGIDBODY_DEFAULTS.substeps;
  const currentDist = typeof collisionDistanceM === 'number' && Number.isFinite(collisionDistanceM)
    ? collisionDistanceM
    : CLOTH_DEFAULTS.collisionDistanceM;

  return [
    {
      order: 1,
      action: 'raise-substeps-and-quality-steps',
      detail: `穿透计数为${penetrationCount}，先提升子步数与质量步数（当前substeps=${currentSubsteps}，刚体>=10、布料穿透时10-20）`
    },
    {
      order: 2,
      action: 'adjust-collision-distance',
      detail: `在提高子步数后再微调碰撞距离（当前collisionDistanceM=${currentDist}，布料参考0.015m，刚体边距<=0.001m）`
    }
  ];
}

export function evaluateBakeAcceptance(metrics) {
  const safeMetrics = metrics && typeof metrics === 'object' ? metrics : {};
  const failures = [];

  const minZFloorAllowed = ACCEPTANCE_THRESHOLDS.minZFloorM - ACCEPTANCE_THRESHOLDS.minZToleranceM;
  const minZOk =
    typeof safeMetrics.minZ === 'number' &&
    Number.isFinite(safeMetrics.minZ) &&
    safeMetrics.minZ >= minZFloorAllowed;
  if (!minZOk) {
    failures.push({
      code: SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED,
      message: `min_z 验收未通过：要求 >= ${minZFloorAllowed}m，实际为 ${String(safeMetrics.minZ)}`
    });
  }

  const penetrationOk =
    typeof safeMetrics.penetrationCount === 'number' &&
    Number.isFinite(safeMetrics.penetrationCount) &&
    safeMetrics.penetrationCount >= 0 &&
    safeMetrics.penetrationCount <= ACCEPTANCE_THRESHOLDS.maxPenetrationCount;
  if (!penetrationOk) {
    failures.push({
      code: SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED,
      message: `穿透计数验收未通过：要求 <= ${ACCEPTANCE_THRESHOLDS.maxPenetrationCount}，实际为 ${String(safeMetrics.penetrationCount)}`
    });
  }

  const restJitterOk =
    typeof safeMetrics.restJitterM === 'number' &&
    Number.isFinite(safeMetrics.restJitterM) &&
    safeMetrics.restJitterM >= 0 &&
    safeMetrics.restJitterM <= ACCEPTANCE_THRESHOLDS.maxRestJitterM;
  if (!restJitterOk) {
    failures.push({
      code: SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED,
      message: `静置抖动验收未通过：要求 <= ${ACCEPTANCE_THRESHOLDS.maxRestJitterM}m，实际为 ${String(safeMetrics.restJitterM)}`
    });
  }

  const cacheCompleteOk = safeMetrics.cacheComplete === true;
  if (!cacheCompleteOk) {
    failures.push({
      code: SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED,
      message: `缓存完整性验收未通过：cacheComplete 必须为 true，实际为 ${String(safeMetrics.cacheComplete)}`
    });
  }

  return {
    ok: failures.length === 0,
    failures,
    checks: {
      minZ: minZOk,
      penetration: penetrationOk,
      restJitter: restJitterOk,
      cacheComplete: cacheCompleteOk
    }
  };
}

export function buildSimulationBakeChecklist() {
  return [
    '1. 先设fps与真实尺寸（realScaleMeters/sceneScaleMeters > 0），再配置求解器与物理参数',
    '2. 严格按顺序执行工作流：标记→碰撞体→回第1帧→预览→提质量→烘焙→渲染',
    '3. 缓存未完成禁跳帧，且缓存未完成时严禁进入渲染阶段',
    '4. 刚体参数：材质密度(木500-700/混凝土2400/钢7850/塑料950 kg/m³)、子步10、迭代10、边距1mm(0.001m)、禁起始穿插、启用休眠',
    '5. 布料参数：四边形网格(禁N-gon)、边长2-5cm(0.02-0.05m)、质量步5(穿透时10-20)、碰撞距离0.015m、pin权重1、settle约50帧',
    '6. 流体参数：预览分辨率64、最终128-256、缓存格式OpenVDB(half/full精度)',
    '7. 穿透修复先升子步后调距离，禁止直接放大边距掩盖穿插',
    '8. 烘焙验收指标：min_z >= -0.001m、穿透计数=0、静置抖动 <= 0.0005m、缓存完整(cacheComplete=true)',
    '9. 合规约束：Blender GPL只作外部工具/独立进程调用，严禁内嵌或链接代码'
  ];
}
