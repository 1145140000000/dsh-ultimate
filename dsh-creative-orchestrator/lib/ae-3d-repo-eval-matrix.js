export const MATRIX_POLICY = Object.freeze({
  sourceTier: 'prior',
  advisoryOnly: true,
  hardBlock: false,
  cleanRoomRule: 'learn_mechanism_only_no_code_or_asset_copy',
});

export const VALID_CATEGORIES = Object.freeze(['ae_alt', 'repo_3d', 'layer_engine']);
export const VALID_LICENSE_TIERS = Object.freeze(['permissive', 'copyleft', 'noncommercial', 'unknown']);
export const VALID_VERDICTS = Object.freeze(['adopt_mechanism', 'evaluate_only', 'exclude_embed']);
export const VALID_CLAIM_STATUSES = Object.freeze(['verified', 'prior', 'unverified']);

const RAW_REPO_EVAL_ENTRIES = [
  {
    id: 'blender-mcp',
    name: 'Blender MCP',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'cross-platform/python',
    mechanism: '通过 MCP 工具协议桥接外部编排器与 Blender 3D 场景参数控制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'ltx-video',
    name: 'LTX-Video',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'python/cuda',
    mechanism: '基于扩散潜空间时空注意力联合建模的端到端视频生成机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'motion',
    name: 'Motion',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'web/js',
    mechanism: '基于时间轴关键帧与物理弹簧插值的声明式 Web 动效调度机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'sam2',
    name: 'SAM2',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'python/cuda',
    mechanism: '流式记忆银行跨帧传播点选提示实现视频目标分割遮罩机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'hyperframes',
    name: 'HyperFrames',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'web/node',
    mechanism: '以结构化时间线状态驱动多帧画面合成与批量导出的编排机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'framepack',
    name: 'FramePack',
    category: 'ae_alt',
    license: 'Apache-2.0',
    licenseTier: 'permissive',
    vramGB: 6,
    platform: 'python/cuda',
    mechanism: '按重要性压缩历史上下文帧长度以在约 6GB 显存运行分钟级生成机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
  {
    id: 'whisperx',
    name: 'WhisperX',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'python/cuda',
    mechanism: '语音分段与音素强制对齐实现词级字幕时间戳同步机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'anime-js',
    name: 'anime.js',
    category: 'ae_alt',
    license: 'MIT',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'web/js',
    mechanism: '轻量级时间轴与错峰交错（stagger）关键帧属性插值机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
  {
    id: 'ffmpeg',
    name: 'FFmpeg',
    category: 'ae_alt',
    license: 'LGPL/GPL',
    licenseTier: 'copyleft',
    vramGB: null,
    platform: 'cross-platform/cli',
    mechanism: '基于滤镜有向无环图（filtergraph）的音视频编解码与合流管线机制（许可视构建而定，按 copyleft 隔离评估）。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'manim',
    name: 'Manim',
    category: 'ae_alt',
    license: 'MIT',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'python',
    mechanism: '以场景对象变换与矢量插值为核心的程序化数学动画渲染机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
  {
    id: 'hunyuan-video',
    name: 'HunyuanVideo',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'python/cuda',
    mechanism: '双流转单流多模态扩散主干结合 3D VAE 的长序列视频合成机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'pyscenedetect',
    name: 'PySceneDetect',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'python/cli',
    mechanism: '基于 HSV 帧差与内容阈值突变的自动镜头切分与片段索引机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'remotion',
    name: 'Remotion',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'web/node',
    mechanism: '以无头浏览器逐帧驱动前端组件状态渲染视频（源码可见但商用需付费许可，licenseTier 标 unknown 待核）。',
    verdict: 'evaluate_only',
    claimStatus: 'unverified',
  },
  {
    id: 'auto-editor',
    name: 'auto-editor',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'python/cli',
    mechanism: '基于音频响度与画面运动阈值自动裁剪静音与低信息片段的粗剪机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'revideo',
    name: 'Revideo',
    category: 'ae_alt',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'typescript/node',
    mechanism: '基于 TypeScript 代码化时间线节点与 Canvas 渲染的模板视频 API 机制。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'video2x',
    name: 'video2x',
    category: 'ae_alt',
    license: 'AGPL-3.0',
    licenseTier: 'copyleft',
    vramGB: null,
    platform: 'cross-platform/cpp',
    mechanism: '集成超分与补帧模型的视频画质增强管线机制（AGPL-3.0 强传染性，只评估不引入）。',
    verdict: 'exclude_embed',
    claimStatus: 'prior',
  },
  {
    id: 'better-effects',
    name: 'BetterEffects',
    category: 'layer_engine',
    license: 'Apache-2.0',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'rust/desktop (linux unverified)',
    mechanism: '3D 模型当图层、图层树增量渲染与 AI 接口机制（宣称兼容 Ae 工程/插件/脚本与快 4-14 倍未实测，Linux 支持待核，只学机制不抄素材）。',
    verdict: 'adopt_mechanism',
    claimStatus: 'unverified',
  },
  {
    id: 'blender-skills',
    name: 'blender-skills',
    category: 'repo_3d',
    license: 'MIT',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'python/blender',
    mechanism: '将 3D 建模、材质与布光操作封装为可组合技能指令的自动化工作流机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
  {
    id: 'infinigen',
    name: 'infinigen',
    category: 'repo_3d',
    license: 'BSD-3',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'python/blender',
    mechanism: '基于节点图与随机规则的程序化自然地貌、植被与写实场景生成机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
  {
    id: 'kimodo',
    name: 'kimodo',
    category: 'repo_3d',
    license: 'Apache-2.0',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'python',
    mechanism: '基于条件控制信号与骨骼时空表征的角色动作生成机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
  {
    id: '00gamedevs-vfx',
    name: '00GameDevs VFX',
    category: 'repo_3d',
    license: 'MIT',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'cross-platform/shader',
    mechanism: '基于粒子发射器、噪声扰动与着色器参数化组合的实时特效机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
  {
    id: 'papercraft',
    name: 'papercraft',
    category: 'repo_3d',
    license: 'MIT',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'cross-platform',
    mechanism: '将三维网格面片展开为带折痕与粘合边约束的平面折纸拓扑映射机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
  {
    id: 'oripa',
    name: 'oripa',
    category: 'repo_3d',
    license: 'GPL-3.0',
    licenseTier: 'copyleft',
    vramGB: null,
    platform: 'java/desktop',
    mechanism: '依据折痕图几何约束求解折纸折叠态与层叠顺序的几何推演机制（GPL-3.0 只评估）。',
    verdict: 'evaluate_only',
    claimStatus: 'prior',
  },
  {
    id: 'blosm',
    name: 'blosm',
    category: 'repo_3d',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'python/blender',
    mechanism: '解析地理矢量与高程数据重建真实城市建筑群与地形网格机制。',
    verdict: 'evaluate_only',
    claimStatus: 'unverified',
  },
  {
    id: 'vggt',
    name: 'vggt',
    category: 'repo_3d',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'python/cuda',
    mechanism: '多视角图像直接前馈预测相机位姿、深度与稠密点云的照片重建机制。',
    verdict: 'evaluate_only',
    claimStatus: 'unverified',
  },
  {
    id: 'mesh2motion',
    name: 'mesh2motion',
    category: 'repo_3d',
    license: 'unknown',
    licenseTier: 'unknown',
    vramGB: null,
    platform: 'web/3d',
    mechanism: '根据网格体型自动匹配骨骼拓扑并计算蒙皮权重的自动绑骨机制。',
    verdict: 'evaluate_only',
    claimStatus: 'unverified',
  },
  {
    id: 'sfx-kit',
    name: 'sfx-kit',
    category: 'repo_3d',
    license: 'CC0',
    licenseTier: 'permissive',
    vramGB: null,
    platform: 'cross-platform/audio',
    mechanism: '面向互动与空间化场景的模块化音效触发与混音编排机制。',
    verdict: 'adopt_mechanism',
    claimStatus: 'prior',
  },
];

function collectNotEvaluatedFields(entry) {
  const missing = [];
  if (entry.license === 'unknown' || entry.licenseTier === 'unknown') {
    missing.push('license');
  }
  if (entry.vramGB === null) {
    missing.push('vramGB');
  }
  if (entry.platform === 'unknown') {
    missing.push('platform');
  }
  if (entry.claimStatus === 'unverified') {
    missing.push('claims');
  }
  return missing;
}

export function sanitizeRepoEvalEntry(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const id = typeof src.id === 'string' && src.id.trim() ? src.id.trim() : 'unknown_entry';
  const name = typeof src.name === 'string' && src.name.trim() ? src.name.trim() : id;
  const category = VALID_CATEGORIES.includes(src.category) ? src.category : 'ae_alt';
  const license = typeof src.license === 'string' && src.license.trim() ? src.license.trim() : 'unknown';
  const licenseTier = VALID_LICENSE_TIERS.includes(src.licenseTier) ? src.licenseTier : 'unknown';

  const vramGB =
    typeof src.vramGB === 'number' && Number.isFinite(src.vramGB) && src.vramGB >= 0
      ? src.vramGB
      : null;

  const platform = typeof src.platform === 'string' && src.platform.trim() ? src.platform.trim() : 'unknown';
  const mechanism =
    typeof src.mechanism === 'string' && src.mechanism.trim() ? src.mechanism.trim() : 'not_evaluated';
  const verdict = VALID_VERDICTS.includes(src.verdict) ? src.verdict : 'evaluate_only';
  const claimStatus = VALID_CLAIM_STATUSES.includes(src.claimStatus) ? src.claimStatus : 'unverified';
  const declaredIntent =
    typeof src.declaredIntent === 'string' && src.declaredIntent.trim() ? src.declaredIntent.trim() : null;

  const normalized = {
    id,
    name,
    category,
    license,
    licenseTier,
    vramGB,
    platform,
    mechanism,
    verdict,
    claimStatus,
    sourceTier: MATRIX_POLICY.sourceTier,
    advisoryOnly: MATRIX_POLICY.advisoryOnly,
    hardBlock: MATRIX_POLICY.hardBlock,
  };

  if (declaredIntent) {
    normalized.declaredIntent = declaredIntent;
  }

  const missing = collectNotEvaluatedFields(normalized);
  if (missing.length > 0) {
    normalized.notEvaluated = missing;
    normalized.evalCompleteness = 'partial_not_evaluated';
  } else {
    normalized.notEvaluated = [];
    normalized.evalCompleteness = 'evaluated';
  }

  return normalized;
}

export const REPO_EVAL_ENTRIES = Object.freeze(
  RAW_REPO_EVAL_ENTRIES.map((item) => Object.freeze(sanitizeRepoEvalEntry(item)))
);

export function filterRepoEvalEntries(entries = REPO_EVAL_ENTRIES, options = {}) {
  const list = Array.isArray(entries) ? entries : REPO_EVAL_ENTRIES;
  const opts = options && typeof options === 'object' ? options : {};
  const {
    maxVramGB,
    licenseTiers,
    categories,
    includeUnknownVram,
  } = opts;

  const hasMaxVram = typeof maxVramGB === 'number' && Number.isFinite(maxVramGB) && maxVramGB >= 0;
  const allowUnknownVram =
    includeUnknownVram === true ? true : includeUnknownVram === false ? false : !hasMaxVram;

  const tierSet = Array.isArray(licenseTiers) && licenseTiers.length > 0 ? new Set(licenseTiers) : null;
  const catSet = Array.isArray(categories) && categories.length > 0 ? new Set(categories) : null;

  const results = [];
  for (const raw of list) {
    const entry = sanitizeRepoEvalEntry(raw);

    if (catSet && !catSet.has(entry.category)) {
      continue;
    }
    if (tierSet && !tierSet.has(entry.licenseTier)) {
      continue;
    }

    if (entry.vramGB === null) {
      if (!allowUnknownVram) {
        continue;
      }
      results.push({
        ...entry,
        vramStatus: 'not_evaluated',
      });
      continue;
    }

    if (hasMaxVram && entry.vramGB > maxVramGB) {
      continue;
    }

    results.push({
      ...entry,
      vramStatus: 'evaluated',
    });
  }

  return results;
}

export function scoreRepoEvalEntry(rawEntry) {
  const entry = sanitizeRepoEvalEntry(rawEntry);
  const reasons = [];
  let score = 0;

  if (entry.licenseTier === 'permissive') {
    score += 40;
    reasons.push('licenseTier=permissive (+40)');
  } else if (entry.licenseTier === 'noncommercial') {
    score += 15;
    reasons.push('licenseTier=noncommercial (+15)');
  } else if (entry.licenseTier === 'copyleft') {
    score += 10;
    reasons.push('licenseTier=copyleft (+10, embed restricted)');
  } else {
    score += 5;
    reasons.push('licenseTier=unknown (+5)');
  }

  if (typeof entry.vramGB === 'number') {
    if (entry.vramGB <= 8) {
      score += 25;
      reasons.push(`vramGB=${entry.vramGB}<=8 (+25)`);
    } else if (entry.vramGB <= 16) {
      score += 18;
      reasons.push(`vramGB=${entry.vramGB}<=16 (+18)`);
    } else {
      score += 12;
      reasons.push(`vramGB=${entry.vramGB}>16 (+12)`);
    }
  } else {
    reasons.push('vramGB=null (not_evaluated, +0)');
  }

  if (entry.mechanism === 'not_evaluated') {
    score += 5;
    reasons.push('mechanism=not_evaluated (+5)');
  } else if (entry.category === 'layer_engine') {
    score += 25;
    reasons.push('category=layer_engine mechanism fit (+25)');
  } else if (entry.category === 'ae_alt') {
    score += 22;
    reasons.push('category=ae_alt mechanism fit (+22)');
  } else {
    score += 20;
    reasons.push('category=repo_3d mechanism fit (+20)');
  }

  if (entry.verdict === 'adopt_mechanism') {
    score += 10;
    reasons.push('verdict=adopt_mechanism (+10)');
  } else if (entry.verdict === 'evaluate_only') {
    score += 5;
    reasons.push('verdict=evaluate_only (+5)');
  } else {
    reasons.push('verdict=exclude_embed (+0)');
  }

  let capped = false;
  if (entry.licenseTier === 'unknown') {
    const cap = 30;
    if (score > cap) {
      score = cap;
      capped = true;
    }
    reasons.push(`capped<=${cap} due to unknown licenseTier`);
  } else if (entry.verdict === 'exclude_embed') {
    const cap = 25;
    if (score > cap) {
      score = cap;
      capped = true;
    }
    reasons.push(`capped<=${cap} due to exclude_embed verdict`);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    id: entry.id,
    score,
    maxScore: 100,
    capped,
    reasons,
    sourceTier: MATRIX_POLICY.sourceTier,
    advisoryOnly: MATRIX_POLICY.advisoryOnly,
  };
}

export function validateRepoEvalMatrix(entries = REPO_EVAL_ENTRIES) {
  const list = Array.isArray(entries) ? entries : [];
  const errors = [];
  const warnings = [];
  const notEvaluated = [];
  const declaredIntents = [];
  const seenIds = new Set();

  for (let i = 0; i < list.length; i += 1) {
    const raw = list[i] && typeof list[i] === 'object' ? list[i] : {};
    const entry = sanitizeRepoEvalEntry(raw);

    if (seenIds.has(entry.id)) {
      errors.push(`duplicate_id:${entry.id}`);
    } else {
      seenIds.add(entry.id);
    }

    if (
      (entry.licenseTier === 'unknown' || entry.licenseTier === 'copyleft') &&
      entry.verdict === 'adopt_mechanism'
    ) {
      errors.push(
        `forbidden_adopt_mechanism:${entry.id}:licenseTier=${entry.licenseTier}`
      );
    }

    if (entry.vramGB === null && entry.claimStatus === 'verified') {
      errors.push(`ungrounded_verified_claim:${entry.id}:vramGB=null`);
    }

    if (entry.verdict === 'adopt_mechanism' && entry.claimStatus === 'unverified') {
      warnings.push(`unverified_claims_on_adopt:${entry.id}`);
    }

    if (entry.licenseTier === 'noncommercial' && entry.verdict === 'adopt_mechanism') {
      warnings.push(`noncommercial_adopt_review:${entry.id}`);
    }

    if (entry.declaredIntent) {
      declaredIntents.push({
        id: entry.id,
        declaredIntent: entry.declaredIntent,
        verdict: entry.verdict,
        licenseTier: entry.licenseTier,
      });
      warnings.push(`declared_intent_recorded:${entry.id}:${entry.declaredIntent}`);
    }

    const missing = collectNotEvaluatedFields(entry);
    if (missing.length > 0) {
      notEvaluated.push({
        id: entry.id,
        name: entry.name,
        status: 'not_evaluated',
        missing,
      });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    notEvaluated,
    declaredIntents,
    advisoryOnly: MATRIX_POLICY.advisoryOnly,
    hardBlock: MATRIX_POLICY.hardBlock,
    sourceTier: MATRIX_POLICY.sourceTier,
  };
}

export function buildRepoEvalSnapshot(entries = REPO_EVAL_ENTRIES, opts = {}) {
  const list = (Array.isArray(entries) ? entries : REPO_EVAL_ENTRIES).map((item) =>
    sanitizeRepoEvalEntry(item)
  );
  const topN =
    opts && typeof opts.topN === 'number' && Number.isFinite(opts.topN) && opts.topN > 0
      ? Math.floor(opts.topN)
      : 5;

  const byVerdict = {
    adopt_mechanism: 0,
    evaluate_only: 0,
    exclude_embed: 0,
  };
  const byLicenseTier = {
    permissive: 0,
    copyleft: 0,
    noncommercial: 0,
    unknown: 0,
  };
  const byCategory = {
    ae_alt: 0,
    repo_3d: 0,
    layer_engine: 0,
  };

  for (const entry of list) {
    byVerdict[entry.verdict] += 1;
    byLicenseTier[entry.licenseTier] += 1;
    byCategory[entry.category] += 1;
  }

  const scored = list
    .filter((entry) => entry.verdict !== 'exclude_embed')
    .map((entry) => {
      const scoredResult = scoreRepoEvalEntry(entry);
      return {
        id: entry.id,
        name: entry.name,
        category: entry.category,
        license: entry.license,
        licenseTier: entry.licenseTier,
        vramGB: entry.vramGB,
        verdict: entry.verdict,
        claimStatus: entry.claimStatus,
        score: scoredResult.score,
        capped: scoredResult.capped,
        reasons: scoredResult.reasons,
      };
    })
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

  const validation = validateRepoEvalMatrix(list);

  return {
    total: list.length,
    byVerdict,
    byLicenseTier,
    byCategory,
    counts: {
      byVerdict,
      byLicenseTier,
      byCategory,
    },
    topCandidates: scored.slice(0, topN),
    notEvaluated: validation.notEvaluated,
    not_evaluated: validation.notEvaluated,
    validation,
    advisoryOnly: MATRIX_POLICY.advisoryOnly,
    hardBlock: MATRIX_POLICY.hardBlock,
    sourceTier: MATRIX_POLICY.sourceTier,
  };
}
