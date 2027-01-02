'use strict';
/**
 * MAP-D (20270102-ae129): optional map sources routes (CJS mirror of lib/map-optional-sources.js).
 * GET describes registry/terms; POST plans quota/request/elevation sampling. CSRF enforced.
 * No builtin key, no real network request (fetchFn injectable by tests only, never called).
 */
/**
 * MAP-D (20270102-ae129): optional map sources framework for video production.
 * Google Elevation / Google Photorealistic 3D Tiles (Map Tiles API) / Amap static.
 * User-supplied keys only (MAP-A config slots googleMapsKey / amapKey); no builtin
 * key, no real network request is ever sent by this module (fetchFn may be injected
 * by tests only to prove it is NOT called). Plans only + quota estimates + terms.
 * Material pack: ~/workspace/dsh-refs/material-pack-map-modeling-20270102.md
 * (verified values there; always defer to official provider pricing/terms).
 */
const EARTH_R = 6378137;
const PI = Math.PI;
const OPEN_MAINLINE_FALLBACK = 'open-data OSM+Copernicus DEM 主线';
const FALLBACK_OPEN_DATA = OPEN_MAINLINE_FALLBACK;
const PRICE_SOURCE_NOTE = '单价来源：材料包 material-pack-map-modeling-20270102.md 核实值，以官方最新公布为准';

const OPTIONAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'google-elevation',
    name: 'Google Elevation API',
    provider: 'google',
    api: 'Elevation API',
    keyConfigKey: 'googleMapsKey',
    keyRequired: true,
    builtinKey: false,
    usageUnit: 'sample-points',
    unitLabel: '采样点',
    freeQuota: 5000,
    freeQuotaUnit: '次/月 (采样点)',
    pricePer1000USD: null,
    priceNote: '5000 次/月免费档；超额计费（材料包未核实超额单价，预估区间不编造，以 Google 官方 Elevation API 价格为准）',
    terms: Object.freeze([
      'Key 由用户自备（配置位 googleMapsKey），包内不内置任何 key。',
      '5000 次/月免费档，超额按次计费，调用前先用 planQuotaEstimate 估算。',
      '使用即须保留 Google 署名（attribution: Google）。',
      '采样高程可生成地形网格（计划输出 grid heightfield，与 MAP-C dem-terrain 同格式），但须遵守 Elevation API 条款与署名。',
      '无 key 或未确认条款时仅输出请求计划（planned-only），绝不真实发请求。',
    ]),
    attribution: 'Google',
    degradation: '无 key/未确认条款 -> planned-only，fallback: open-data OSM+Copernicus DEM 主线',
    endpointTemplate: 'https://maps.googleapis.com/maps/api/elevation/json?locations={locations}&key={REDACTED}',
    allowsExport: true,
    exportNote: '高程采样点可转为 grid heightfield 地形网格（保留 Google 署名）',
    streamingOnly: false,
  }),
  Object.freeze({
    id: 'google-3d-tiles',
    name: 'Google Map Tiles API — Photorealistic 3D Tiles',
    provider: 'google',
    api: 'Map Tiles API (Photorealistic 3D Tiles)',
    keyConfigKey: 'googleMapsKey',
    keyRequired: true,
    builtinKey: false,
    usageUnit: 'tile-sessions',
    unitLabel: '流式预览会话',
    freeQuota: 1000,
    freeQuotaUnit: '次/月 (会话)',
    pricePer1000USD: 6,
    priceNote: '1000 次/月免费，超额 $6/千次（材料包核实值，以官方为准）；需绑定计费账号（绑卡）',
    terms: Object.freeze([
      '流式预览专用：禁止导出、缓存或离线提取 Google 3D 网格（mesh）数据。',
      '只能实时流式显示且必须带 Google 署名（attribution: Google）。',
      '成片不直接使用谷歌网格渲染（final film must not render Google meshes directly）；不能进 Blender 成片资产。',
      '允许用途：按相机轨迹流式预览并截参考帧，喂 AI 生图/生视频做构图与地理连贯参考（参考帧须带署名，缓存限制见官方条款）。',
      '需绑卡计费账号；无 key 或未确认条款时仅输出截帧计划（planned-only），不声称已截帧。',
    ]),
    attribution: 'Google',
    degradation: '无 key/未确认条款 -> planned-only，fallback: open-data OSM+Copernicus DEM 主线（OSM 白模+DEM 锚点帧）',
    endpointTemplate: 'https://tile.googleapis.com/v1/3dtiles/root.json?key={REDACTED}',
    allowsExport: false,
    exportNote: '禁止导出/缓存/离线提取网格；仅流式预览截参考帧喂 AI 构图参考',
    streamingOnly: true,
  }),
  Object.freeze({
    id: 'amap-static',
    name: '高德静态图 / 选址预览',
    provider: 'amap',
    api: '高德静态图 API',
    keyConfigKey: 'amapKey',
    keyRequired: true,
    builtinKey: false,
    usageUnit: 'static-images',
    unitLabel: '静态图',
    freeQuota: null,
    freeQuotaUnit: '未核实（以高德官方配额为准）',
    pricePer1000USD: null,
    priceNote: 'Key 用户自备（配置位 amapKey）；材料包未核实免费额度与超额单价，以高德官方为准，不编造',
    terms: Object.freeze([
      'Key 由用户自备（配置位 amapKey），包内不内置 key。',
      '坐标为 GCJ-02 偏移系：与 WGS84 主线混用时必须先做坐标转换（复用 MAP-A gcj02<->wgs84），偏移提示须展示给用户。',
      '高德 3D 楼块仅为瓦片渲染白模，拿不到建筑轮廓/高度结构化数据：3D 楼块不可导出结构化数据，只适合选址预览/POI/路网参考。',
      '静态图仅作选址预览参考，不作建模数据源导出。',
      '无 key 或未确认条款时仅输出请求计划（planned-only），回退开放主线。',
    ]),
    attribution: '高德地图（GCJ-02）',
    degradation: '无 key/未确认条款 -> planned-only，fallback: open-data OSM+Copernicus DEM 主线',
    endpointTemplate: 'https://restapi.amap.com/v3/staticmap?location={location}&zoom={zoom}&size={size}&key={REDACTED}',
    allowsExport: false,
    exportNote: '仅选址预览；3D 楼块不可导出结构化轮廓/高度数据',
    streamingOnly: false,
  }),
]);
const OPTIONAL_SOURCE_IDS = Object.freeze(OPTIONAL_SOURCES.map(function (s) { return s.id; }));

function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function fail(error, extra) { const o = { ok: false, error: error }; if (extra) { for (const k in extra) o[k] = extra[k]; } return o; }
function fmt(n) { return Number(Number(n).toFixed(7)); }
function round(n, d) { const p = Math.pow(10, d); return Math.round(Number(n) * p) / p; }
function validCoord(lng, lat) { return isNum(lng) && isNum(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90; }

function getOptionalSource(id) {
  if (typeof id !== 'string') return null;
  const wanted = id.trim();
  for (const s of OPTIONAL_SOURCES) { if (s.id === wanted) return s; }
  return null;
}
function normalizeBbox(input) {
  try {
    if (!isPlainObject(input)) return fail('bbox must be an object {minLng,minLat,maxLng,maxLat}');
    const b = {
      minLng: input.minLng !== undefined ? input.minLng : input.west,
      minLat: input.minLat !== undefined ? input.minLat : input.south,
      maxLng: input.maxLng !== undefined ? input.maxLng : input.east,
      maxLat: input.maxLat !== undefined ? input.maxLat : input.north,
    };
    if (!validCoord(b.minLng, b.minLat) || !validCoord(b.maxLng, b.maxLat)) return fail('bbox corners must be finite lng in [-180,180], lat in [-90,90]');
    if (!(b.minLng < b.maxLng)) return fail('bbox.minLng must be < bbox.maxLng');
    if (!(b.minLat < b.maxLat)) return fail('bbox.minLat must be < bbox.maxLat');
    const bbox = { minLng: fmt(b.minLng), minLat: fmt(b.minLat), maxLng: fmt(b.maxLng), maxLat: fmt(b.maxLat) };
    const center = { lng: fmt((bbox.minLng + bbox.maxLng) / 2), lat: fmt((bbox.minLat + bbox.maxLat) / 2) };
    const cosLat = Math.cos((center.lat * PI) / 180);
    const widthM = round((bbox.maxLng - bbox.minLng) * (PI / 180) * EARTH_R * cosLat, 2);
    const heightM = round((bbox.maxLat - bbox.minLat) * (PI / 180) * EARTH_R, 2);
    return { ok: true, bbox: bbox, center: center, widthM: widthM, heightM: heightM, system: 'wgs84' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const validateBbox = normalizeBbox;

function resolveKeyConfigured(input, source) {
  const inp = isPlainObject(input) ? input : {};
  if (typeof inp.keyConfigured === 'boolean') return inp.keyConfigured;
  if (typeof inp.hasKey === 'boolean') return inp.hasKey;
  const cfg = isPlainObject(inp.config) ? inp.config : inp;
  const field = source.keyConfigKey;
  const v = cfg[field];
  if (typeof v === 'string' && v.length > 0) return true;
  if (field === 'googleMapsKey' && inp.hasGoogleMapsKey === true) return true;
  if (field === 'amapKey' && inp.hasAmapKey === true) return true;
  if (isPlainObject(inp.config) && typeof inp.config[field] === 'string' && inp.config[field].length > 0) return true;
  return false;
}

function termsChecklist(input) {
  try {
    const inp = isPlainObject(input) ? input : {};
    const items = OPTIONAL_SOURCES.map(function (s) {
      return {
        sourceId: s.id, id: s.id, name: s.name, provider: s.provider,
        keyConfigKey: s.keyConfigKey, keyConfigured: resolveKeyConfigured(inp, s),
        builtinKey: false, attribution: s.attribution,
        freeQuota: s.freeQuota, freeQuotaUnit: s.freeQuotaUnit, priceNote: s.priceNote,
        terms: s.terms.slice(), degradation: s.degradation,
        streamingOnly: s.streamingOnly, allowsExport: s.allowsExport,
      };
    });
    return { ok: true, sources: items, checklist: items, termsChecklist: items, count: items.length, priceSourceNote: PRICE_SOURCE_NOTE, fallback: OPEN_MAINLINE_FALLBACK, networkRequestSent: false };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const describeOptionalSources = termsChecklist;
const listOptionalSources = termsChecklist;

function pickSourceId(input) {
  if (typeof input === 'string') return input;
  if (!isPlainObject(input)) return null;
  return input.sourceId || input.id || input.source || null;
}
function pickUsage(input) {
  if (isNum(input)) return input;
  if (!isPlainObject(input)) return undefined;
  const keys = ['plannedUsage', 'usage', 'planned', 'count', 'amount', 'samplePoints', 'samplePointCount', 'elevationSamplePoints', 'tileSessions', 'sessions', 'staticImages', 'imageCount', 'images'];
  for (const k of keys) { if (input[k] !== undefined) return input[k]; }
  return undefined;
}

function planQuotaEstimate(a, b, c) {
  try {
    let sourceId; let usage; let alreadyUsed = 0; let raw = null;
    if (typeof a === 'string') { sourceId = a; usage = b; raw = isPlainObject(c) ? c : {}; if (isPlainObject(b)) { usage = pickUsage(b); alreadyUsed = b.alreadyUsed !== undefined ? b.alreadyUsed : (b.used !== undefined ? b.used : 0); raw = b; } else if (isNum(c)) alreadyUsed = c; else if (isPlainObject(c)) { alreadyUsed = c.alreadyUsed !== undefined ? c.alreadyUsed : (c.used !== undefined ? c.used : 0); } }
    else if (isPlainObject(a)) { raw = a; sourceId = pickSourceId(a); usage = pickUsage(a); alreadyUsed = a.alreadyUsed !== undefined ? a.alreadyUsed : (a.used !== undefined ? a.used : (a.alreadyUsedCount !== undefined ? a.alreadyUsedCount : 0)); }
    else return fail('planQuotaEstimate: sourceId and planned usage are required');
    const source = getOptionalSource(sourceId);
    if (!source) return fail('unknown optional source: ' + String(sourceId) + ' (expected ' + OPTIONAL_SOURCE_IDS.join('|') + ')');
    if (!isNum(usage) || usage < 0 || !Number.isInteger(usage)) return fail('planned usage must be a non-negative integer (' + source.unitLabel + ')');
    if (!isNum(alreadyUsed) || alreadyUsed < 0 || !Number.isInteger(alreadyUsed)) return fail('alreadyUsed must be a non-negative integer');
    const totalPlanned = alreadyUsed + usage;
    const freeQuota = source.freeQuota;
    let withinFree = null; let overFree = null; let feeUSD = null; let feeLow = null; let feeHigh = null;
    if (freeQuota !== null) {
      const remainingFree = Math.max(0, freeQuota - alreadyUsed);
      withinFree = Math.min(usage, remainingFree);
      overFree = Math.max(0, totalPlanned - freeQuota);
      if (source.pricePer1000USD !== null) {
        feeUSD = round(overFree / 1000 * source.pricePer1000USD, 4);
        feeLow = round(feeUSD * 0.8, 4); feeHigh = round(feeUSD * 1.2, 4);
      }
    }
    const suggestions = [];
    if (freeQuota !== null && overFree > 0) {
      suggestions.push('超额 ' + overFree + ' ' + source.unitLabel + '：建议降采样/缩小 bbox，或把计划内结果缓存复用（同一网格不重复采样）。');
      suggestions.push('或改用开放主线 OSM+Copernicus DEM（无配额费用、数据可缓存）。');
    } else if (freeQuota !== null) {
      suggestions.push('在免费额度内（剩余额度 ' + Math.max(0, freeQuota - totalPlanned) + '）。');
    } else {
      suggestions.push('材料包未核实该源免费额度/单价：以' + source.provider + '官方配额为准，先小批量试跑再放大。');
      suggestions.push('或改用开放主线 OSM+Copernicus DEM 主线。');
    }
    if (source.id === 'google-elevation' && usage > 0) suggestions.push('把采样网格下采样到 GLO-30 粗细常可减半用量；同一 bbox 网格结果应在计划内缓存，不重复请求。');
    if (source.id === 'google-3d-tiles' && usage > 0) suggestions.push('按相机轨迹只截关键参考帧，减少流式会话数；参考帧带 Google 署名，不得导出/缓存网格。');
    return {
      ok: true, sourceId: source.id, id: source.id, name: source.name, usageUnit: source.usageUnit, unitLabel: source.unitLabel,
      plannedUsage: usage, alreadyUsed: alreadyUsed, totalPlanned: totalPlanned,
      keyConfigKey: source.keyConfigKey,
      freeQuota: freeQuota, freeQuotaUnit: source.freeQuotaUnit,
      withinFreeQuota: freeQuota !== null ? (overFree === 0) : null,
      withinFree: withinFree, overFreeQuota: overFree, overage: overFree, overFree: overFree,
      pricePer1000USD: source.pricePer1000USD, priceNote: source.priceNote, priceSourceNote: PRICE_SOURCE_NOTE,
      estimatedFeeUSD: feeUSD, estimatedCostUSD: feeUSD,
      estimatedFeeRangeUSD: feeUSD === null ? null : { low: feeLow, high: feeHigh, currency: 'USD', note: '按 $6/千次超额单价 ±20% 估算区间，' + PRICE_SOURCE_NOTE },
      feeRange: feeUSD === null ? null : [feeLow, feeHigh],
      attribution: source.attribution, terms: source.terms.slice(), degradation: source.degradation,
      suggestions: suggestions, recommendation: suggestions.join(' '),
      fallback: OPEN_MAINLINE_FALLBACK, networkRequestSent: false,
      summary: source.name + '：计划 ' + usage + ' ' + source.unitLabel + '（已用 ' + alreadyUsed + '）' + (freeQuota !== null ? ('，免费额度 ' + freeQuota + '，超额 ' + overFree + (feeUSD !== null ? ('，预估费用 $' + feeLow + '~$' + feeHigh + ' USD（±20%，以官方为准）') : '，超额费用以官方为准（材料包未核实单价）')) : '，免费额度/单价材料包未核实，以官方为准') + '。' + suggestions.join(' '),
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const estimateQuota = planQuotaEstimate;
const quotaEstimate = planQuotaEstimate;

function planElevationSampling(input) {
  try {
    const inp = isPlainObject(input) ? input : {};
    const nb = normalizeBbox(inp.bbox);
    if (!nb.ok) return nb;
    let rows; let cols;
    if (inp.rows !== undefined || inp.rowCount !== undefined) rows = inp.rows !== undefined ? inp.rows : inp.rowCount;
    if (inp.cols !== undefined || inp.colCount !== undefined) cols = inp.cols !== undefined ? inp.cols : inp.colCount;
    const spacingM = inp.cellSizeM !== undefined ? inp.cellSizeM : (inp.spacingM !== undefined ? inp.spacingM : (inp.targetResolutionM !== undefined ? inp.targetResolutionM : 30));
    if (!isNum(spacingM) || spacingM <= 0 || spacingM > 100000) return fail('spacingM/cellSizeM must be a positive finite number <= 100000');
    if (rows !== undefined && (!Number.isInteger(rows) || rows < 2 || rows > 4000)) return fail('rows must be an integer in [2,4000]');
    if (cols !== undefined && (!Number.isInteger(cols) || cols < 2 || cols > 4000)) return fail('cols must be an integer in [2,4000]');
    if (rows === undefined) rows = Math.max(2, Math.min(4000, Math.floor(nb.heightM / spacingM) + 1));
    if (cols === undefined) cols = Math.max(2, Math.min(4000, Math.floor(nb.widthM / spacingM) + 1));
    const samplePointCount = rows * cols;
    const cellWidthM = cols > 1 ? nb.widthM / (cols - 1) : spacingM;
    const cellHeightM = rows > 1 ? nb.heightM / (rows - 1) : spacingM;
    const cellSize = round(Math.max(cellWidthM, cellHeightM), 2);
    const listed = [];
    const cap = 10000;
    for (let r = 0; r < rows && listed.length < cap; r++) {
      for (let cIdx = 0; cIdx < cols && listed.length < cap; cIdx++) {
        const lng = cols > 1 ? nb.bbox.minLng + (nb.bbox.maxLng - nb.bbox.minLng) * (cIdx / (cols - 1)) : nb.bbox.minLng;
        const lat = rows > 1 ? nb.bbox.minLat + (nb.bbox.maxLat - nb.bbox.minLat) * (r / (rows - 1)) : nb.bbox.minLat;
        listed.push({ row: r, col: cIdx, lng: fmt(lng), lat: fmt(lat) });
      }
    }
    const origin = [round(-nb.widthM / 2, 2), round(-nb.heightM / 2, 2)];
    return {
      ok: true, sourceId: 'google-elevation', id: 'google-elevation',
      bbox: nb.bbox, center: nb.center, widthM: nb.widthM, heightM: nb.heightM, system: 'wgs84',
      rows: rows, cols: cols, rowCount: rows, colCount: cols,
      cellSizeM: cellSize, spacingM: spacingM,
      samplePointCount: samplePointCount, plannedUsage: samplePointCount, usage: samplePointCount,
      samplePoints: listed, samplePointsTruncated: samplePointCount > listed.length, listedSamplePoints: listed.length,
      heightfieldPlan: {
        format: 'grid heightfield (same as MAP-C dem-terrain buildHeightfield / spline-clearance heightAt truth source)',
        type: 'grid', origin: origin, cellSize: cellSize, rows: rows, cols: cols, rowCount: rows, colCount: cols,
        note: 'Returned elevations grid (rows x cols numbers) converts directly: buildHeightfield(elevations,{bbox,widthM,heightM}) -> {type:grid,origin:[x,z],cellSize,rows}; feed to spline-clearance heightAt.',
      },
      gridHeightfieldFormat: { type: 'grid', origin: origin, cellSize: cellSize, rows: rows, cols: cols },
      attribution: 'Google', networkRequestSent: false,
      summary: 'Google Elevation 采样计划：bbox ' + rows + 'x' + cols + ' 网格 = ' + samplePointCount + ' 采样点（cellSize 约 ' + cellSize + 'm），结果可转 MAP-C 同格式 grid heightfield（origin ' + JSON.stringify(origin) + '）。',
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const planGoogleElevationSampling = planElevationSampling;
const elevationSamplingPlan = planElevationSampling;

function normalizeFrames(input) {
  const inp = isPlainObject(input) ? input : {};
  let frames = inp.cameraTrajectoryFrames || inp.trajectoryFrames || inp.referenceFrames || inp.frames || inp.cameraTrajectory || inp.trajectory || inp.keyframes || null;
  if (frames === null && inp.bbox) frames = [{ center: { lng: (inp.bbox.minLng + inp.bbox.maxLng) / 2, lat: (inp.bbox.minLat + inp.bbox.maxLat) / 2 }, bbox: inp.bbox }];
  if (!Array.isArray(frames)) return fail('camera trajectory frames must be an array (cameraTrajectoryFrames/keyframes)');
  if (frames.length === 0) return fail('camera trajectory frames must not be empty');
  if (frames.length > 10000) return fail('too many camera trajectory frames');
  const out = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (!isPlainObject(f)) return fail('frame[' + i + '] must be an object');
    out.push(f);
  }
  return { ok: true, frames: out };
}

function planOptionalSourceRequest(input, deps) {
  try {
    const inp = isPlainObject(input) ? input : {};
    if (!isPlainObject(input)) return fail('planOptionalSourceRequest: input object required');
    const sourceId = pickSourceId(inp);
    const source = getOptionalSource(sourceId);
    if (!source) return fail('unknown optional source: ' + String(sourceId) + ' (expected ' + OPTIONAL_SOURCE_IDS.join('|') + ')');
    const keyConfigured = resolveKeyConfigured(inp, source);
    const termsAcknowledged = inp.termsAcknowledged === true;
    const quota = planQuotaEstimate({ sourceId: source.id, plannedUsage: pickUsage(inp) !== undefined ? pickUsage(inp) : (source.id === 'google-elevation' ? undefined : source.id === 'google-3d-tiles' ? (Array.isArray(inp.cameraTrajectoryFrames || inp.cameraTrajectory || inp.keyframes || inp.frames) ? (inp.cameraTrajectoryFrames || inp.cameraTrajectory || inp.keyframes || inp.frames).length : 1) : 1), alreadyUsed: inp.alreadyUsed !== undefined ? inp.alreadyUsed : 0 });
    let sampling = null; let frames = null; let requestParams = {};
    if (source.id === 'google-elevation') {
      const pts = inp.samplePoints || inp.locations || null;
      if (Array.isArray(pts) && pts.length > 0) {
        for (let i = 0; i < pts.length; i++) { const p = pts[i]; const lng = isPlainObject(p) ? (p.lng !== undefined ? p.lng : p.longitude) : undefined; const lat = isPlainObject(p) ? (p.lat !== undefined ? p.lat : p.latitude) : undefined; if (!validCoord(lng, lat)) return fail('samplePoints[' + i + '] lng/lat invalid'); }
        requestParams = { locations: pts.map(function (p) { return fmt(p.lat !== undefined ? p.lat : p.latitude) + ',' + fmt(p.lng !== undefined ? p.lng : p.longitude); }).join('|'), samplePointCount: pts.length };
      } else {
        const s = planElevationSampling({ bbox: inp.bbox, rows: inp.rows, cols: inp.cols, cellSizeM: inp.cellSizeM, spacingM: inp.spacingM, targetResolutionM: inp.targetResolutionM });
        if (!s.ok) return s;
        sampling = s;
        requestParams = { samplePointCount: s.samplePointCount, rows: s.rows, cols: s.cols, bbox: s.bbox };
      }
    } else if (source.id === 'google-3d-tiles') {
      const nf = normalizeFrames(inp);
      if (!nf.ok) return nf;
      frames = nf.frames;
      requestParams = { frameCount: frames.length, purpose: 'streaming-preview-reference-frames-for-ai-composition', captureMode: 'streaming-only-no-export-no-cache' };
    } else if (source.id === 'amap-static') {
      const b = inp.bbox ? normalizeBbox(inp.bbox) : null;
      if (inp.bbox && !b.ok) return b;
      const count = pickUsage(inp) !== undefined ? pickUsage(inp) : 1;
      if (!isNum(count) || !Number.isInteger(count) || count < 0) return fail('static image count must be a non-negative integer');
      requestParams = { imageCount: count, coordSystem: 'gcj02', gcj02OffsetNote: '高德为 GCJ-02 偏移系，与 WGS84 bbox 混用前须做 MAP-A 坐标转换', bboxWgs84: b ? b.bbox : undefined, centerWgs84: b ? b.center : undefined };
    }
    const degraded = function (reason) {
      return {
        ok: true, sourceId: source.id, id: source.id, name: source.name,
        mode: 'planned-only', keyConfigured: keyConfigured, termsAcknowledged: termsAcknowledged, reason: reason,
        fallback: OPEN_MAINLINE_FALLBACK,
        keyConfigKey: source.keyConfigKey, builtinKey: false,
        attribution: source.attribution, attributionRequired: source.attribution,
        terms: source.terms.slice(), termsChecklist: source.terms.slice(),
        endpointTemplate: source.endpointTemplate, endpoint: source.endpointTemplate,
        requestParams: requestParams, params: requestParams,
        quotaEstimate: quota.ok ? quota : { ok: false, error: quota.error },
        elevationSamplingPlan: sampling, samplingPlan: sampling,
        cameraTrajectoryFrames: frames, referenceFrames: frames,
        networkRequestSent: false, fetchCalled: false, realRequestSent: false,
        summary: source.name + ' planned-only（' + reason + '）：未真实发请求（无内置 key），回退 ' + OPEN_MAINLINE_FALLBACK + '。',
      };
    };
    if (!keyConfigured) return degraded('no-key');
    if (!termsAcknowledged) return degraded('terms-not-acknowledged');
    return {
      ok: true, sourceId: source.id, id: source.id, name: source.name,
      mode: 'planned', keyConfigured: true, termsAcknowledged: true, reason: null,
      fallback: OPEN_MAINLINE_FALLBACK,
      keyConfigKey: source.keyConfigKey, builtinKey: false, keyValueExposed: false,
      attribution: source.attribution, attributionRequired: source.attribution, attributionSlot: source.attribution,
      terms: source.terms.slice(), termsChecklist: source.terms.slice(),
      endpointTemplate: source.endpointTemplate, endpoint: source.endpointTemplate,
      endpointRedacted: source.endpointTemplate,
      requestParams: requestParams, params: requestParams,
      quotaEstimate: quota.ok ? quota : { ok: false, error: quota.error },
      elevationSamplingPlan: sampling, samplingPlan: sampling,
      cameraTrajectoryFrames: frames, referenceFrames: frames,
      streamingOnly: source.streamingOnly, allowsExport: source.allowsExport, exportNote: source.exportNote,
      networkRequestSent: false, fetchCalled: false, realRequestSent: false,
      note: '仅输出请求计划（endpoint 模板已脱敏、不含 key 值）；本模块绝不真发请求。fetchFn 仅为测试注入位，默认且始终不调用。',
      summary: source.name + ' 请求计划（planned）：' + source.endpointTemplate + '，署名 ' + source.attribution + '，条款已确认；未真实发请求。',
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const planRequest = planOptionalSourceRequest;
const buildOptionalSourceRequestPlan = planOptionalSourceRequest;

function planMapOptionalSources(input, deps) {
  try {
    const inp = isPlainObject(input) ? input : {};
    if (!isPlainObject(input)) return fail('planMapOptionalSources: input object required');
    const action = inp.action || 'plan';
    if (action === 'describe' || action === 'list' || action === 'sources' || action === 'registry') return termsChecklist(inp);
    if (action === 'terms-checklist' || action === 'terms' || action === 'checklist') return termsChecklist(inp);
    if (action === 'quota-estimate' || action === 'quota' || action === 'estimate') return planQuotaEstimate(inp);
    if (action === 'elevation-sampling' || action === 'sampling-plan' || action === 'plan-elevation-sampling') return planElevationSampling(inp);
    if (action === 'request-plan' || action === 'plan-request' || action === 'request') return planOptionalSourceRequest(inp, deps);
    if (action === 'plan' || action === 'all') {
      const sources = termsChecklist(inp);
      const quota = planQuotaEstimate(inp);
      const req = planOptionalSourceRequest(inp, deps);
      const sampling = pickSourceId(inp) === 'google-elevation' || inp.bbox ? planElevationSampling(inp) : null;
      return { ok: true, action: 'plan', sources: sources.sources, termsChecklist: sources.checklist, quotaEstimate: quota, requestPlan: req, elevationSamplingPlan: sampling, fallback: OPEN_MAINLINE_FALLBACK, networkRequestSent: false, summary: 'MAP-D 可选源计划：三源注册表+配额估算+请求计划（无 key/未确认条款诚实降级 planned-only）。' };
    }
    return fail('unknown action: ' + String(action) + ' (expected plan|describe|quota-estimate|request-plan|elevation-sampling|terms-checklist)');
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const validateMapOptionalSources = planMapOptionalSources;

function sendJson(res, status, payload) { const b = JSON.stringify(payload); res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(b); }
function readJsonBody(req, maxBytes = 1048576) { return new Promise((resolve, reject) => { const chunks = []; let total = 0; req.on('data', (c) => { total += c.length; if (total > maxBytes) { reject(Object.assign(new Error('Request body too large'), { status: 413 })); req.destroy(); return; } chunks.push(c); }); req.on('end', () => { const raw = Buffer.concat(chunks).toString('utf8').trim(); if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch (_e) { reject(Object.assign(new Error('Invalid JSON body'), { status: 400 })); } }); req.on('error', (err) => reject(err)); }); }
function createMapdOptionalSourcesRoutes(options = {}) {
  const crypto = require('node:crypto');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;
  const fetchFn = typeof options.fetchFn === 'function' ? options.fetchFn : null;
  function checkCsrf(req) { if (verifyCsrf) return Boolean(verifyCsrf(req)); const provided = String(req.headers['x-dsh-csrf-token'] || ''); if (!csrfToken || !provided) return false; const a = Buffer.from(provided); const b = Buffer.from(csrfToken); if (a.length !== b.length) return false; return crypto.timingSafeEqual(a, b); }
  const mutatingPaths = ['/api/studio/map-optional-sources'];
  async function handleRequest(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();
    if (pathname !== '/api/studio/map-optional-sources') return false;
    if (method === 'GET') {
      const tc = termsChecklist({});
      return sendJson(res, 200, { ok: true, engine: 'pure-js', actions: ['plan','describe','quota-estimate','request-plan','elevation-sampling','terms-checklist'], sources: tc.sources, checklist: tc.checklist, termsChecklist: tc.termsChecklist, count: tc.count, priceSourceNote: tc.priceSourceNote, fallback: tc.fallback, attribution: 'Google', networkRequestSent: false, realRequestSent: false }), true;
    }
    if (method === 'POST') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      let result;
      const action = body && body.action;
      try {
        if (action === 'quota-estimate' || action === 'quota' || action === 'estimate') result = planQuotaEstimate(body || {});
        else if (action === 'request-plan' || action === 'plan-request' || action === 'request') result = planOptionalSourceRequest(body || {}, fetchFn ? { fetchFn: fetchFn } : {});
        else if (action === 'elevation-sampling' || action === 'sampling-plan') result = planElevationSampling(body || {});
        else if (action === 'terms-checklist' || action === 'terms' || action === 'describe' || action === 'list') result = termsChecklist(body || {});
        else if (action === undefined || action === 'plan' || action === 'all') result = planMapOptionalSources(body || {}, fetchFn ? { fetchFn: fetchFn } : {});
        else result = { ok: false, error: 'unknown action: ' + String(action) + ' (expected plan|describe|quota-estimate|request-plan|elevation-sampling|terms-checklist)' };
      } catch (e) { result = { ok: false, error: e instanceof Error ? e.message : String(e) }; }
      return sendJson(res, result.ok ? 200 : 400, result), true;
    }
    return false;
  }
  return { name: 'mapd-optional-sources', MUTATING_PATHS: mutatingPaths, mutatingPaths: mutatingPaths, handleRequest: handleRequest };
}

module.exports = { OPEN_MAINLINE_FALLBACK, FALLBACK_OPEN_DATA, PRICE_SOURCE_NOTE, OPTIONAL_SOURCES, OPTIONAL_SOURCE_IDS, getOptionalSource, normalizeBbox, validateBbox, termsChecklist, describeOptionalSources, listOptionalSources, planQuotaEstimate, estimateQuota, quotaEstimate, planElevationSampling, planGoogleElevationSampling, elevationSamplingPlan, planOptionalSourceRequest, planRequest, buildOptionalSourceRequestPlan, planMapOptionalSources, validateMapOptionalSources, createMapdOptionalSourcesRoutes };
