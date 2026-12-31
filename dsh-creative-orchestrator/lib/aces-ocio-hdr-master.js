/**
 * DSH ACES / OCIO Color Pipeline & HDR Master v3.0.147
 * 机制自研（ACES/OCIO 为公开标准，参数登记不内嵌 LUT）：色彩管线是声明
 * 纪律——每素材一个输入变换、工作空间分工、每交付一个输出变换；HDR 不许
 * 由 SDR 导出反推扩张。先验带 sourceTier 'prior'、advisoryOnly、hardBlock
 * false（SDR→HDR 反推在校验层标 error，但不硬拦宿主渲染）。
 */
export const ACES_OCIO_VERSION = '3.0.147';
export const ACES_OCIO_META = Object.freeze({
  version: ACES_OCIO_VERSION, sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
});

/** 工作空间分工表（声明纪律核心） */
export const WORKING_SPACES = Object.freeze({
  'ACEScct': Object.freeze({ role: 'grading', sceneReferred: true, note: 'log-like, grading wheels behave' }),
  'ACEScg': Object.freeze({ role: 'compositing', sceneReferred: true, note: 'linear AP1, CG/compositing' }),
  'ACES2065-1': Object.freeze({ role: 'exchange-archive', sceneReferred: true, note: 'AP0 interchange/archival' }),
});
export const ACES_VERSIONS = Object.freeze(['1.3', '2.0']);
/** ACES 2.0 输出变换档位（nits） */
export const OUTPUT_TIERS = Object.freeze([
  Object.freeze({ id: 'sdr-rec709-100', kind: 'SDR', gamut: 'Rec.709', white: 'D65', nits: 100 }),
  Object.freeze({ id: 'sdr-p3d65-100', kind: 'SDR', gamut: 'P3-D65', white: 'D65', nits: 100 }),
  Object.freeze({ id: 'hdr-108', kind: 'HDR', gamut: 'Rec.2020', white: 'D65', nits: 108 }),
  Object.freeze({ id: 'hdr-400', kind: 'HDR', gamut: 'Rec.2020', white: 'D65', nits: 400 }),
  Object.freeze({ id: 'hdr-1000', kind: 'HDR', gamut: 'Rec.2020', white: 'D65', nits: 1000 }),
  Object.freeze({ id: 'hdr-2000', kind: 'HDR', gamut: 'Rec.2020', white: 'D65', nits: 2000 }),
  Object.freeze({ id: 'hdr-4000', kind: 'HDR', gamut: 'Rec.2020', white: 'D65', nits: 4000 }),
]);
export const HDR_NITS_RANGE = Object.freeze([108, 4000]);

export function outputTier(id) {
  const t = OUTPUT_TIERS.find((o) => o.id === id);
  if (!t) throw new RangeError(`unknown output tier: ${id}`);
  return t;
}
export function workingSpaceRole(space) {
  const w = WORKING_SPACES[space];
  if (!w) throw new RangeError(`unknown working space: ${space}`);
  return w;
}

/**
 * 三声明门禁：源（每素材 IDT）/ 查看（viewing target）/ 母版（编码声明）。
 * project: { acesVersion, workingSpace, gradingSpace?, sources:[{id,idt}],
 *            viewingTarget, deliveries:[{id,tier,derivedFrom,sharedGradeSource}] }
 */
export function validateColorPipeline(project = {}) {
  if (!project || typeof project !== 'object' || Array.isArray(project)) throw new TypeError('project must be an object');
  const warnings = [], errors = [];
  if (!project.acesVersion) warnings.push('ACES version not declared: pin 1.3 or 2.0 for the whole project');
  else if (!ACES_VERSIONS.includes(String(project.acesVersion)))
    errors.push(`unknown ACES version: ${project.acesVersion}`);
  if (project.acesVersionChangedMidProject)
    warnings.push('ACES version changed mid-project: 1.3 and 2.0 default looks differ, re-approve the grade');
  if (project.workingSpace) {
    try { workingSpaceRole(project.workingSpace); }
    catch { errors.push(`unknown working space: ${project.workingSpace}`); }
  } else warnings.push('working space not declared (ACEScct grading / ACEScg compositing / ACES2065-1 exchange)');
  if (project.gradingSpace && project.gradingSpace !== 'ACEScct')
    warnings.push(`grading in ${project.gradingSpace}: ACEScct is the grading space in the division table`);
  if (project.compositingSpace && project.compositingSpace !== 'ACEScg')
    warnings.push(`compositing in ${project.compositingSpace}: ACEScg is the compositing space in the division table`);

  const sources = project.sources ?? [];
  if (!Array.isArray(sources)) throw new TypeError('sources must be an array');
  for (const s of sources) {
    if (!s || typeof s !== 'object') { errors.push('source entry must be an object'); continue; }
    if (!s.idt) warnings.push(`source ${s.id ?? '(unnamed)'} has no IDT declaration`);
  }
  if (!project.viewingTarget) warnings.push('viewing target not declared: grade is meaningless without a declared view');

  const deliveries = project.deliveries ?? [];
  if (!Array.isArray(deliveries)) throw new TypeError('deliveries must be an array');
  const gradeSources = new Set();
  for (const d of deliveries) {
    if (!d || typeof d !== 'object') { errors.push('delivery entry must be an object'); continue; }
    let tier = null;
    if (!d.tier) warnings.push(`delivery ${d.id ?? '(unnamed)'} has no output transform (tier) declaration`);
    else {
      try { tier = outputTier(d.tier); } catch { errors.push(`delivery ${d.id ?? ''} unknown tier: ${d.tier}`); }
    }
    if (tier && tier.kind === 'HDR' && d.derivedFrom === 'sdr-export')
      errors.push(`delivery ${d.id ?? ''}: HDR must not be reverse-expanded from an SDR export`);
    if (tier && tier.kind === 'HDR' && (tier.nits < HDR_NITS_RANGE[0] || tier.nits > HDR_NITS_RANGE[1]))
      errors.push(`HDR tier nits ${tier.nits} outside [108, 4000]`);
    if (!d.masterEncoding) warnings.push(`delivery ${d.id ?? '(unnamed)'} master encoding not declared`);
    if (d.sharedGradeSource) gradeSources.add(d.sharedGradeSource);
  }
  if (deliveries.length > 1 && gradeSources.size > 1)
    warnings.push('branch deliveries use different grade sources: branches must share one scene-referred grade');
  if (deliveries.length > 1 && gradeSources.size === 0)
    warnings.push('branch deliveries do not declare a shared scene-referred grade source');
  return { ok: errors.length === 0, warnings, errors, ...ACES_OCIO_META };
}

/** HDR 分支登记：nit 档 + 共用调色源 + 来源合法性。 */
export function planHdrBranch({ tier, derivedFrom = 'scene-referred', sharedGradeSource } = {}) {
  const t = outputTier(tier);
  if (t.kind !== 'HDR') throw new RangeError(`tier ${tier} is not HDR`);
  if (derivedFrom === 'sdr-export')
    return { ok: false, tier: t, reason: 'HDR reverse-expanded from SDR export is rejected', ...ACES_OCIO_META };
  return {
    ok: true, tier: t, derivedFrom, sharedGradeSource: sharedGradeSource ?? null,
    reason: sharedGradeSource ? 'branch shares scene-referred grade source'
      : 'declare the shared scene-referred grade source',
    ...ACES_OCIO_META,
  };
}

/** OCIO config 登记（只登记名称/版本，不内嵌 LUT）。 */
export function ocioConfigDeclaration({ configName, acesVersion } = {}) {
  if (typeof configName !== 'string' || !configName.trim()) throw new TypeError('configName must be a non-empty string');
  const warnings = [];
  if (acesVersion === '2.0' && !/studio|cg/i.test(configName))
    warnings.push('ACES 2.0 ships via OCIO 2.5 built-in Studio/CG configs: check config name matches');
  if (!acesVersion) warnings.push('ACES version not declared alongside OCIO config');
  return { configName, acesVersion: acesVersion ?? null, embedsLut: false, warnings, ...ACES_OCIO_META };
}

export const DEFAULT_COLOR_PROJECT = Object.freeze({
  acesVersion: '2.0', workingSpace: 'ACEScg', gradingSpace: 'ACEScct', compositingSpace: 'ACEScg',
  sources: Object.freeze([Object.freeze({ id: 'plate-a', idt: 'camera-vendor-idt' })]),
  viewingTarget: 'sdr-rec709-100',
  deliveries: Object.freeze([
    Object.freeze({ id: 'sdr', tier: 'sdr-rec709-100', derivedFrom: 'scene-referred', sharedGradeSource: 'grade-v1', masterEncoding: 'ProRes 422 HQ' }),
    Object.freeze({ id: 'hdr', tier: 'hdr-1000', derivedFrom: 'scene-referred', sharedGradeSource: 'grade-v1', masterEncoding: 'ProRes 4444 XQ' }),
  ]),
});

export function colorPipelineSummary(project = DEFAULT_COLOR_PROJECT) {
  const v = validateColorPipeline(project);
  return {
    version: ACES_OCIO_VERSION, ok: v.ok, warnings: v.warnings, errors: v.errors,
    acesVersion: project.acesVersion ?? null,
    deliveries: (project.deliveries ?? []).map((d) => ({ id: d.id, tier: d.tier })),
    sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
  };
}
