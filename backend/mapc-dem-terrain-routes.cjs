'use strict';
/**
 * MAP-C (20270102-ae128): DEM terrain routes (CJS mirror of lib/dem-terrain.js).
 * GET describes DEM/satellite config slots; POST plans sampling/heightfield/
 * satellite tiles/Blender script, or honest synthetic degradation.
 * blenderRender:false always; Copernicus/ESA + Esri attribution always present. No key built in.
 */

const EARTH_R = 6378137;
const PI = Math.PI;

const ATTRIBUTION = 'Copernicus DEM © ESA（开放数据，署名要求：Copernicus Programme / ESA）';
const DEM_ATTRIBUTION = ATTRIBUTION;
const COPERNICUS_ATTRIBUTION = ATTRIBUTION;
const SATELLITE_ATTRIBUTION = '© Esri, Maxar, Earthstar Geographics（Esri World Imagery 公开瓦片，署名保留）';
const DEFAULT_SATELLITE_ATTRIBUTION = SATELLITE_ATTRIBUTION;
const DEFAULT_DEMO_BBOX = Object.freeze({ minLng: 116.398, minLat: 39.911, maxLng: 116.41, maxLat: 39.919 });
const DEFAULT_SATELLITE_ENDPOINT_TEMPLATE = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const DEFAULT_DEM_ENDPOINTS = Object.freeze({
  'GLO-30': 'https://copernicus-dem-30m.s3.amazonaws.com',
  'GLO-90': 'https://copernicus-dem-90m.s3.amazonaws.com',
});
const DEM_TIERS = Object.freeze({
  'GLO-30': Object.freeze({ tier: 'GLO-30', nominalResolutionM: 30, cogCode: '10', endpoint: DEFAULT_DEM_ENDPOINTS['GLO-30'] }),
  'GLO-90': Object.freeze({ tier: 'GLO-90', nominalResolutionM: 90, cogCode: '30', endpoint: DEFAULT_DEM_ENDPOINTS['GLO-90'] }),
});
const MAX_SAMPLING_DIM = 4000;
const MAX_LISTED_SAMPLE_POINTS = 10000;

function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function fail(error, extra) { return { ok: false, error, ...(extra || {}) }; }
function fmt(n) { return Number(Number(n).toFixed(7)); }
function round(n, d) { const p = 10 ** d; return Math.round(Number(n) * p) / p; }
function validCoord(lng, lat) { return isNum(lng) && isNum(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// --- bbox (MAP-A format {minLng,minLat,maxLng,maxLat}, WGS84) ---------------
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
    return { ok: true, bbox, center, widthM, heightM, system: 'wgs84' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const validateBbox = normalizeBbox;

function bboxFromCenterFallback(input) {
  const c = isPlainObject(input.center) ? input.center : { lng: input.centerLng !== undefined ? input.centerLng : input.lng, lat: input.centerLat !== undefined ? input.centerLat : input.lat };
  const widthM = input.widthM !== undefined ? input.widthM : input.width;
  const heightM = input.heightM !== undefined ? input.heightM : input.height;
  if (!validCoord(c.lng, c.lat)) return fail('center lng/lat must be finite numbers in [-180,180]/[-90,90]');
  if (!isNum(widthM) || widthM <= 0 || widthM > 200000) return fail('widthM must be a positive finite number <= 200000');
  if (!isNum(heightM) || heightM <= 0 || heightM > 200000) return fail('heightM must be a positive finite number <= 200000');
  const cosLat = Math.cos((c.lat * PI) / 180);
  if (Math.abs(cosLat) < 1e-6) return fail('center latitude too close to a pole');
  const halfLat = ((heightM / 2) / EARTH_R) * (180 / PI);
  const halfLng = ((widthM / 2) / (EARTH_R * cosLat)) * (180 / PI);
  return normalizeBbox({ minLng: c.lng - halfLng, minLat: c.lat - halfLat, maxLng: c.lng + halfLng, maxLat: c.lat + halfLat });
}
function resolveBbox(input) {
  const inp = isPlainObject(input) ? input : {};
  if (inp.bbox !== undefined && inp.bbox !== null) return normalizeBbox(inp.bbox);
  if (inp.center !== undefined || inp.centerLng !== undefined || inp.lng !== undefined) return bboxFromCenterFallback(inp);
  return { ok: true, bbox: { ...DEFAULT_DEMO_BBOX }, center: { lng: fmt((DEFAULT_DEMO_BBOX.minLng + DEFAULT_DEMO_BBOX.maxLng) / 2), lat: fmt((DEFAULT_DEMO_BBOX.minLat + DEFAULT_DEMO_BBOX.maxLat) / 2) }, widthM: null, heightM: null, system: 'wgs84', defaultBboxUsed: true };
}

// --- resolution tier + Copernicus tile naming -------------------------------
function normalizeResolutionTier(input) {
  const raw = input === undefined || input === null || input === '' ? 'GLO-30' : input;
  if (isNum(raw)) {
    if (raw === 30) return { ok: true, tier: 'GLO-30', ...DEM_TIERS['GLO-30'], configured: true };
    if (raw === 90) return { ok: true, tier: 'GLO-90', ...DEM_TIERS['GLO-90'], configured: true };
    return fail('resolutionM must be 30 （约 GLO-30） or 90 （约 GLO-90）');
  }
  if (typeof raw !== 'string') return fail('resolutionTier must be a string like GLO-30/GLO-90 or a number 30/90');
  const s = raw.trim().toUpperCase().replace(/[\s_]+/g, '-');
  for (const t of ['GLO-30', 'GLO-90']) {
    if (s === t || s === t.replace('GLO-', '') || s === t.replace('GLO', '') || s === 'COPERNICUS-DEM-' + t.slice(4) || s === 'DEM-' + t.slice(4)) {
      return { ok: true, tier: t, ...DEM_TIERS[t], configured: true };
    }
  }
  return fail('unsupported DEM resolution tier: ' + raw + ' (expected GLO-30 约30m or GLO-90 约90m)');
}
const normalizeDemTier = normalizeResolutionTier;

function copernicusTileName(lat, lng, tier) {
  const t = normalizeResolutionTier(tier);
  if (!t.ok) return t;
  if (!isNum(lat) || !isNum(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return fail('copernicusTileName: lat/lng must be finite in range');
  const latTile = Math.floor(clamp(lat, -90, 89.999999));
  const lngTile = Math.floor(clamp(lng, -180, 179.999999));
  const ns = latTile >= 0 ? 'N' : 'S';
  const ew = lngTile >= 0 ? 'E' : 'W';
  const name = 'Copernicus_DSM_COG_' + t.cogCode + '_' + ns + String(Math.abs(latTile)).padStart(2, '0') + '_' + ew + String(Math.abs(lngTile)).padStart(3, '0') + '_DEM';
  return { ok: true, name, tileName: name, latTile, lngTile, tier: t.tier };
}
const demTileName = copernicusTileName;
const copernicusDemTileName = copernicusTileName;

function normalizeDemEndpoint(input, tier) {
  const t = normalizeResolutionTier(tier);
  const fallback = t.ok ? t.endpoint : DEFAULT_DEM_ENDPOINTS['GLO-30'];
  if (input === undefined || input === null || input === '') return { ok: true, endpoint: fallback, configured: false };
  if (typeof input !== 'string') return fail('demEndpoint must be a string URL');
  let u;
  try { u = new URL(input.trim()); } catch (e) { return fail('demEndpoint is not a valid URL: ' + input); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return fail('demEndpoint must use http(s)');
  if (u.username || u.password) return fail('demEndpoint must not embed credentials');
  return { ok: true, endpoint: u.href.replace(/\/$/, ''), configured: true };
}

// --- Copernicus sampling plan ----------------------------------------------
function planDemSampling(input) {
  try {
    const inp = isPlainObject(input) ? input : {};
    const nb = resolveBbox(inp);
    if (!nb.ok) return nb;
    const tierInfo = normalizeResolutionTier(inp.resolutionTier !== undefined ? inp.resolutionTier : (inp.tier !== undefined ? inp.tier : inp.resolutionM));
    if (!tierInfo.ok) return tierInfo;
    const ep = normalizeDemEndpoint(inp.demEndpoint !== undefined ? inp.demEndpoint : inp.endpoint, tierInfo.tier);
    if (!ep.ok) return ep;
    const b = nb.bbox;
    const widthM = nb.widthM !== null && nb.widthM !== undefined ? nb.widthM : round((b.maxLng - b.minLng) * (PI / 180) * EARTH_R * Math.cos((nb.center.lat * PI) / 180), 2);
    const heightM = nb.heightM !== null && nb.heightM !== undefined ? nb.heightM : round((b.maxLat - b.minLat) * (PI / 180) * EARTH_R, 2);
    const resM = tierInfo.nominalResolutionM;
    const cols = Math.max(2, Math.ceil(widthM / resM) + 1);
    const rows = Math.max(2, Math.ceil(heightM / resM) + 1);
    if (cols > MAX_SAMPLING_DIM || rows > MAX_SAMPLING_DIM) return fail('sampling grid too large (' + rows + 'x' + cols + ') at ' + tierInfo.tier + '; shrink the bbox or use GLO-90');
    const tiles = [];
    const latStart = Math.floor(b.minLat), latEnd = Math.floor(clamp(b.maxLat - 1e-9, -90, 89.999999));
    const lngStart = Math.floor(b.minLng), lngEnd = Math.floor(clamp(b.maxLng - 1e-9, -180, 179.999999));
    for (let lt = latStart; lt <= latEnd; lt++) {
      for (let lg = lngStart; lg <= lngEnd; lg++) {
        const tn = copernicusTileName(lt + 0.5, lg + 0.5, tierInfo.tier);
        tiles.push({
          name: tn.name, tileName: tn.name, latTile: lt, lngTile: lg,
          bbox1x1: { minLng: lg, minLat: lt, maxLng: lg + 1, maxLat: lt + 1 },
          plannedUrl: ep.endpoint + '/' + tn.name + '.tif',
        });
      }
    }
    const total = rows * cols;
    const listAll = total <= MAX_LISTED_SAMPLE_POINTS;
    const samplePoints = [];
    if (listAll) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          samplePoints.push({
            row: r, col: c,
            lng: fmt(b.minLng + ((b.maxLng - b.minLng) * c) / (cols - 1)),
            lat: fmt(b.minLat + ((b.maxLat - b.minLat) * r) / (rows - 1)),
          });
        }
      }
    }
    return {
      ok: true, tier: tierInfo.tier, resolutionTier: tierInfo.tier, nominalResolutionM: resM,
      bbox: b, center: nb.center, ...(nb.defaultBboxUsed ? { defaultBboxUsed: true } : {}),
      widthM, heightM, system: 'wgs84',
      grid: { rows, cols, rowCount: rows, colCount: cols, samplePointCount: total },
      rowCount: rows, colCount: cols, samplePointCount: total,
      samplePoints, samplePointsListed: listAll, samplePointsTruncated: !listAll,
      samplePointStride: listAll ? 1 : Math.ceil(total / MAX_LISTED_SAMPLE_POINTS),
      tiles, tileCount: tiles.length, demTiles: tiles,
      endpoint: ep.endpoint, endpointConfigured: ep.configured,
      attribution: ATTRIBUTION,
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const buildDemSamplingPlan = planDemSampling;
const planCopernicusSampling = planDemSampling;

// --- elevation grid validation / statistics / slopes ------------------------
function validateElevationGrid(grid) {
  if (!Array.isArray(grid) || grid.length < 2) return fail('elevation grid must be a 2D array with at least 2 rows');
  const cols = Array.isArray(grid[0]) ? grid[0].length : 0;
  if (cols < 2) return fail('elevation grid must have at least 2 columns per row');
  for (let r = 0; r < grid.length; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== cols) return fail('elevation grid rows must all have equal length (row ' + r + ')');
    for (let c = 0; c < cols; c++) {
      const v = grid[r][c];
      if (!isNum(v)) return fail('elevation grid non-finite/non-numeric value at [' + r + '][' + c + ']');
      if (v < -1000 || v > 10000) return fail('elevation value out of plausible range [-1000, 10000] at [' + r + '][' + c + ']: ' + v);
    }
  }
  return { ok: true, rows: grid.length, cols };
}

function gridStatistics(rows) {
  try {
    const v = validateElevationGrid(rows);
    if (!v.ok) return v;
    let min = Infinity, max = -Infinity, sum = 0, n = 0;
    for (const row of rows) for (const x of row) { if (x < min) min = x; if (x > max) max = x; sum += x; n++; }
    const mean = sum / n;
    let sq = 0;
    for (const row of rows) for (const x of row) sq += (x - mean) * (x - mean);
    return {
      ok: true, rowCount: rows.length, colCount: rows[0].length, sampleCount: n,
      minM: round(min, 3), maxM: round(max, 3), meanM: round(mean, 3),
      reliefM: round(max - min, 3), stddevM: round(Math.sqrt(sq / n), 3),
      min, max, mean: round(mean, 3), relief: round(max - min, 3),
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const elevationStatistics = gridStatistics;

function slopeStatistics(rows, cellSize) {
  try {
    const v = validateElevationGrid(rows);
    if (!v.ok) return v;
    if (!isNum(cellSize) || cellSize <= 0) return fail('slopeStatistics: cellSize must be a positive finite number');
    const R = rows.length, C = rows[0].length;
    let maxDeg = 0, sumDeg = 0, n = 0, flat = 0;
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const gx = (((c + 1 < C ? rows[r][c + 1] : rows[r][c]) - (c > 0 ? rows[r][c - 1] : rows[r][c])) / ((c > 0 && c + 1 < C ? 2 : 1) * cellSize));
        const gz = (((r + 1 < R ? rows[r + 1][c] : rows[r][c]) - (r > 0 ? rows[r - 1][c] : rows[r][c])) / ((r > 0 && r + 1 < R ? 2 : 1) * cellSize));
        const deg = Math.atan(Math.hypot(gx, gz)) * (180 / PI);
        if (deg > maxDeg) maxDeg = deg;
        sumDeg += deg; n++;
        if (deg < 0.01) flat++;
      }
    }
    return {
      ok: true, cellSizeM: round(cellSize, 3), sampleCount: n,
      maxSlopeDeg: round(maxDeg, 2), meanSlopeDeg: round(sumDeg / n, 2),
      maxSlope: round(maxDeg, 2), meanSlope: round(sumDeg / n, 2),
      flatCellCount: flat,
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const computeSlopeStatistics = slopeStatistics;

// --- downsampling plan --------------------------------------------------------
function planDownsampling(input) {
  try {
    const inp = isPlainObject(input) ? input : {};
    const rowsIn = inp.rows !== undefined ? inp.rows : inp.rowCount;
    const colsIn = inp.cols !== undefined ? inp.cols : inp.colCount;
    if (!Number.isInteger(rowsIn) || rowsIn < 2 || !Number.isInteger(colsIn) || colsIn < 2) return fail('planDownsampling: rows/cols must be integers >= 2');
    const maxRows = inp.maxRows !== undefined ? inp.maxRows : (inp.targetRows !== undefined ? inp.targetRows : 257);
    const maxCols = inp.maxCols !== undefined ? inp.maxCols : (inp.targetCols !== undefined ? inp.targetCols : 257);
    if (!Number.isInteger(maxRows) || maxRows < 2 || !Number.isInteger(maxCols) || maxCols < 2) return fail('planDownsampling: maxRows/maxCols must be integers >= 2');
    const stepRow = Math.max(1, Math.ceil(rowsIn / maxRows));
    const stepCol = Math.max(1, Math.ceil(colsIn / maxCols));
    const pick = (nIn, step) => {
      const idx = [];
      for (let i = 0; i < nIn; i += step) idx.push(i);
      if (idx[idx.length - 1] !== nIn - 1) idx.push(nIn - 1);
      return idx;
    };
    return {
      ok: true, inputRows: rowsIn, inputCols: colsIn, maxRows, maxCols,
      stepRow, stepCol, rowStride: stepRow, colStride: stepCol,
      rowIndices: pick(rowsIn, stepRow), colIndices: pick(colsIn, stepCol),
      outputRows: pick(rowsIn, stepRow).length, outputCols: pick(colsIn, stepCol).length,
      downsampled: stepRow > 1 || stepCol > 1,
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const downsamplingPlan = planDownsampling;

function downsampleGrid(rows, plan) {
  try {
    const v = validateElevationGrid(rows);
    if (!v.ok) return v;
    const p = plan && Array.isArray(plan.rowIndices) ? plan : planDownsampling({ rows: rows.length, cols: rows[0].length, ...(isPlainObject(plan) ? plan : {}) });
    if (!p.ok) return p;
    const out = p.rowIndices.map((r) => p.colIndices.map((c) => rows[r][c]));
    return { ok: true, rows: out, rowCount: out.length, colCount: out[0].length, plan: p };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}

// --- heightfield (spline-clearance truth-source format) ----------------------
function buildHeightfield(elevationGrid, opts) {
  try {
    const o = isPlainObject(opts) ? opts : {};
    const v = validateElevationGrid(elevationGrid);
    if (!v.ok) return v;
    let rowsData = elevationGrid.map((r) => r.slice());
    let plan = null;
    if (o.maxRows !== undefined || o.maxCols !== undefined || o.targetRows !== undefined || o.targetCols !== undefined) {
      plan = planDownsampling({ rows: rowsData.length, cols: rowsData[0].length, maxRows: o.maxRows, maxCols: o.maxCols, targetRows: o.targetRows, targetCols: o.targetCols });
      if (!plan.ok) return plan;
      if (plan.downsampled) rowsData = plan.rowIndices.map((r) => plan.colIndices.map((c) => rowsData[r][c]));
    }
    const R = rowsData.length, C = rowsData[0].length;
    let cellSize = null;
    let origin = null;
    if (o.cellSize !== undefined && (!isNum(o.cellSize) || o.cellSize <= 0)) return fail('buildHeightfield: cellSize must be a positive finite number');
    if (o.cellSizeM !== undefined && (!isNum(o.cellSizeM) || o.cellSizeM <= 0)) return fail('buildHeightfield: cellSizeM must be a positive finite number');
    if (isNum(o.cellSize) && o.cellSize > 0) cellSize = o.cellSize;
    else if (isNum(o.cellSizeM) && o.cellSizeM > 0) cellSize = o.cellSizeM;
    let widthM = isNum(o.widthM) ? o.widthM : null;
    let heightM = isNum(o.heightM) ? o.heightM : null;
    if (o.bbox) {
      const nb = normalizeBbox(o.bbox);
      if (!nb.ok) return nb;
      widthM = nb.widthM; heightM = nb.heightM;
    }
    if (cellSize === null && widthM !== null && heightM !== null) {
      const srcCols = v.cols, srcRows = v.rows;
      const cellX = srcCols > 1 ? widthM / (srcCols - 1) : widthM;
      const cellZ = srcRows > 1 ? heightM / (srcRows - 1) : heightM;
      cellSize = round((cellX + cellZ) / 2, 3);
      if (!(cellSize > 0)) return fail('buildHeightfield: derived cellSize must be positive');
    }
    if (cellSize === null) {
      const tierInfo = normalizeResolutionTier(o.resolutionTier !== undefined ? o.resolutionTier : o.tier);
      cellSize = tierInfo.ok ? tierInfo.nominalResolutionM : 30;
    }
    if (plan && plan.downsampled && cellSize !== null) {
      // The caller-supplied cellSize (or tier default) describes the SOURCE grid
      // spacing; thinning by the sampling stride widens the effective cell.
      // A bbox/width-derived cellSize, however, already spans the downsampled
      // grid when computed below from width/height, so do not double-scale it.
      const stride = Math.max(plan.stepRow, plan.stepCol);
      const derivedFromSpan = o.cellSize === undefined && o.cellSizeM === undefined && widthM !== null && heightM !== null;
      if (!derivedFromSpan) cellSize = round(cellSize * stride, 3);
    }
    if (Array.isArray(o.origin) && o.origin.length === 2 && isNum(o.origin[0]) && isNum(o.origin[1])) {
      origin = [round(o.origin[0], 3), round(o.origin[1], 3)];
    } else if (widthM !== null && heightM !== null) {
      // bbox-centre local metres: x east, z south (row 0 = south edge), metres.
      // spline-clearance heightAt uses a single cellSize for both axes, so the
      // origin must be derived from that same cellSize to stay consistent.
      origin = [round(-((C - 1) * cellSize) / 2, 3), round(-((R - 1) * cellSize) / 2, 3)];
    } else {
      origin = [0, 0];
    }
    const stats = gridStatistics(rowsData);
    const slopes = slopeStatistics(rowsData, cellSize);
    if (!stats.ok) return stats;
    if (!slopes.ok) return slopes;
    const heightfield = { type: 'grid', origin, cellSize: round(cellSize, 3), rows: rowsData };
    return {
      ok: true, heightfield,
      origin, cellSize: heightfield.cellSize,
      rowCount: R, colCount: C, rows: R, cols: C,
      widthM: widthM !== null ? round((C - 1) * cellSize, 3) : null,
      heightM: heightM !== null ? round((R - 1) * cellSize, 3) : null,
      stats, statistics: stats,
      minM: stats.minM, maxM: stats.maxM, meanM: stats.meanM, reliefM: stats.reliefM,
      slopeStats: slopes, slopes,
      maxSlopeDeg: slopes.maxSlopeDeg, meanSlopeDeg: slopes.meanSlopeDeg,
      ...(plan ? { downsampling: plan, inputRowCount: v.rows, inputColCount: v.cols } : {}),
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const createHeightfield = buildHeightfield;
const elevationGridToHeightfield = buildHeightfield;

// --- satellite XYZ tile plan ---------------------------------------------------
function normalizeSatelliteEndpoint(input) {
  if (input === undefined || input === null || input === '') return { ok: true, endpointTemplate: DEFAULT_SATELLITE_ENDPOINT_TEMPLATE, configured: false };
  if (typeof input !== 'string') return fail('satelliteEndpoint must be a string URL template');
  const tpl = input.trim();
  if (!tpl) return { ok: true, endpointTemplate: DEFAULT_SATELLITE_ENDPOINT_TEMPLATE, configured: false };
  let u;
  try { u = new URL(tpl.replace('{z}', '0').replace('{y}', '0').replace('{x}', '0')); } catch (e) { return fail('satelliteEndpoint is not a valid URL template: ' + tpl); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return fail('satelliteEndpoint must use http(s)');
  if (u.username || u.password) return fail('satelliteEndpoint must not embed credentials');
  if (!tpl.includes('{z}') || !tpl.includes('{y}') || !tpl.includes('{x}')) return fail('satelliteEndpoint template must contain {z}/{y}/{x} placeholders');
  return { ok: true, endpointTemplate: tpl, configured: true };
}

function lonLatToTileXY(lng, lat, zoom) {
  if (!validCoord(lng, lat) || !Number.isInteger(zoom) || zoom < 0 || zoom > 23) return fail('lonLatToTileXY: invalid lng/lat/zoom');
  const n = 2 ** zoom;
  const x = Math.floor(((lng + 180) / 360) * n);
  const latR = (lat * PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latR) + 1 / Math.cos(latR)) / PI) / 2) * n);
  return { ok: true, x: clamp(x, 0, n - 1), y: clamp(y, 0, n - 1), zoom };
}

function planSatelliteTiles(input) {
  try {
    const inp = isPlainObject(input) ? input : {};
    const nb = resolveBbox(inp);
    if (!nb.ok) return nb;
    const ep = normalizeSatelliteEndpoint(inp.satelliteEndpoint !== undefined ? inp.satelliteEndpoint : inp.endpointTemplate);
    if (!ep.ok) return ep;
    const widthM = nb.widthM !== null && nb.widthM !== undefined ? nb.widthM : round((nb.bbox.maxLng - nb.bbox.minLng) * (PI / 180) * EARTH_R * Math.cos((nb.center.lat * PI) / 180), 2);
    let targetResolutionM = inp.targetResolutionM !== undefined ? inp.targetResolutionM : (inp.satelliteResolutionM !== undefined ? inp.satelliteResolutionM : null);
    if (targetResolutionM === null) {
      const tierInfo = normalizeResolutionTier(inp.resolutionTier !== undefined ? inp.resolutionTier : inp.tier);
      targetResolutionM = tierInfo.ok ? tierInfo.nominalResolutionM : 30;
    }
    if (!isNum(targetResolutionM) || targetResolutionM <= 0 || targetResolutionM > 10000) return fail('targetResolutionM must be a positive finite number <= 10000');
    const tileSize = 256;
    const mppAt0 = 156543.03392 * Math.cos((nb.center.lat * PI) / 180);
    let zoom = Math.ceil(Math.log2(Math.max(1, mppAt0 / targetResolutionM)));
    zoom = clamp(zoom, 0, 18);
    const b = nb.bbox;
    const nw = lonLatToTileXY(b.minLng, b.maxLat, zoom);
    const se = lonLatToTileXY(b.maxLng, b.minLat, zoom);
    if (!nw.ok) return nw;
    if (!se.ok) return se;
    const xMin = nw.x, xMax = se.x, yMin = nw.y, yMax = se.y;
    const countX = xMax - xMin + 1, countY = yMax - yMin + 1;
    const tileCount = countX * countY;
    if (tileCount > 100000) return fail('satellite tile plan too large (' + tileCount + ' tiles); shrink bbox or raise targetResolutionM');
    const url = (z, y, x) => ep.endpointTemplate.replace('{z}', String(z)).replace('{y}', String(y)).replace('{x}', String(x));
    return {
      ok: true, provider: 'Esri World Imagery', source: 'esri-world-imagery',
      attribution: SATELLITE_ATTRIBUTION,
      endpointTemplate: ep.endpointTemplate, endpoint: ep.endpointTemplate, endpointConfigured: ep.configured,
      bbox: b, center: nb.center, ...(nb.defaultBboxUsed ? { defaultBboxUsed: true } : {}),
      zoom, zoomLevel: zoom, tileSizePx: tileSize,
      targetResolutionM, metersPerPixel: round(mppAt0 / (2 ** zoom), 3),
      xRange: { min: xMin, max: xMax }, yRange: { min: yMin, max: yMax },
      minX: xMin, maxX: xMax, minY: yMin, maxY: yMax,
      tilesX: countX, tilesY: countY, tileCount, count: tileCount,
      textureWidthPx: countX * tileSize, textureHeightPx: countY * tileSize,
      textureSizePx: { width: countX * tileSize, height: countY * tileSize },
      firstTileUrl: url(zoom, yMin, xMin),
      urlTemplate: ep.endpointTemplate,
      uv: {
        min: [0, 0], max: [1, 1],
        corners: { sw: [0, 0], se: [1, 0], nw: [0, 1], ne: [1, 1] },
        gridCorners: { sw: { u: 0, v: 0 }, se: { u: 1, v: 0 }, nw: { u: 0, v: 1 }, ne: { u: 1, v: 1 } },
        note: 'UV (0,0) maps to the terrain grid south-west corner (row 0, col 0, bbox minLng/minLat); (1,1) to the north-east corner; Blender image textures use origin bottom-left so v grows northward.',
      },
      downloaded: false,
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const buildSatelliteTilePlan = planSatelliteTiles;
const planSatelliteImagery = planSatelliteTiles;

// --- deterministic synthetic hills (honest degradation only) ------------------
function mulberry32(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function syntheticElevationGrid(opts) {
  try {
    const o = isPlainObject(opts) ? opts : {};
    const rows = o.rows !== undefined ? o.rows : 33;
    const cols = o.cols !== undefined ? o.cols : 33;
    if (!Number.isInteger(rows) || rows < 2 || rows > 512 || !Number.isInteger(cols) || cols < 2 || cols > 512) return fail('syntheticElevationGrid: rows/cols must be integers in [2, 512]');
    const seed = o.seed !== undefined ? o.seed : 128;
    const baseM = isNum(o.baseM) ? o.baseM : 120;
    const reliefM = isNum(o.reliefM) && o.reliefM > 0 ? o.reliefM : 180;
    const rand = mulberry32(seed);
    const hills = [];
    for (let i = 0; i < 6; i++) hills.push({ x: rand(), y: rand(), amp: 0.45 + rand() * 0.55, sig: 0.12 + rand() * 0.22, ph: rand() * PI * 2 });
    const out = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      const v = r / (rows - 1);
      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1);
        let h = 0;
        for (const hill of hills) {
          const d2 = ((u - hill.x) ** 2 + (v - hill.y) ** 2) / (2 * hill.sig * hill.sig);
          h += hill.amp * Math.exp(-d2);
        }
        h += 0.12 * Math.sin(u * 9 + hillPhase(hills, 0)) * Math.cos(v * 7 + hillPhase(hills, 1));
        h += 0.05 * Math.sin((u + v) * 22 + (Number(seed) % 97));
        row.push(round(baseM + reliefM * Math.max(0, h), 3));
      }
      out.push(row);
    }
    return { ok: true, rows: out, elevationGrid: out, rowCount: rows, colCount: cols, seed: Number(seed) >>> 0, synthetic: true };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
function hillPhase(hills, i) { return hills[i] ? hills[i].ph : 0; }
const buildSyntheticElevationGrid = syntheticElevationGrid;

// --- Blender script -------------------------------------------------------------
function generateBlenderScript(heightfield, satellitePlan, opts) {
  try {
    const hf = isPlainObject(heightfield) ? heightfield : {};
    const rowsData = Array.isArray(hf.rows) ? hf.rows : (Array.isArray(heightfield) ? heightfield : null);
    if (!rowsData) return fail('generateBlenderScript: heightfield with 2D rows is required');
    const v = validateElevationGrid(rowsData);
    if (!v.ok) return v;
    const o = isPlainObject(opts) ? opts : {};
    const origin = Array.isArray(hf.origin) ? hf.origin : [0, 0];
    const cellSize = isNum(hf.cellSize) ? hf.cellSize : (isNum(o.cellSizeM) ? o.cellSizeM : 30);
    const sat = isPlainObject(satellitePlan) ? satellitePlan : {};
    const R = rowsData.length, C = rowsData[0].length;
    const objectName = typeof o.objectName === 'string' && o.objectName ? o.objectName : 'DemTerrain';
    const satImage = typeof o.satelliteImagePath === 'string' && o.satelliteImagePath ? o.satelliteImagePath : 'satellite_texture.png';
    const lines = [];
    lines.push('# MAP-C DEM terrain (ae128) — generated bpy script, pure planning output');
    lines.push('# blenderRender: false — this string was NOT executed in Blender; no render is claimed.');
    lines.push('# DEM attribution: ' + ATTRIBUTION);
    lines.push('# Satellite attribution: ' + SATELLITE_ATTRIBUTION);
    lines.push('# Grid: ' + R + ' rows x ' + C + ' cols, cellSize=' + cellSize + ' m, origin=' + JSON.stringify(origin) + ' (bbox-centre local metres).');
    lines.push('import bpy');
    lines.push('');
    lines.push('# --- clear scene objects (keep this generated mesh only) ---');
    lines.push('bpy.ops.object.select_all(action="DESELECT")');
    lines.push('for ob in list(bpy.data.objects):');
    lines.push('    bpy.data.objects.remove(ob, do_unlink=True)');
    lines.push('');
    lines.push('ORIGIN = (' + origin[0] + ', ' + origin[1] + ')  # [x, z] local metres, bbox centre origin');
    lines.push('CELL = ' + cellSize);
    lines.push('ROWS = ' + R + '  # z (south->north) rows');
    lines.push('COLS = ' + C + '  # x (west->east) cols');
    lines.push('HEIGHTS = [');
    for (let r = 0; r < R; r++) lines.push('    [' + rowsData[r].map((x) => round(x, 3)).join(', ') + '],  # row ' + r);
    lines.push(']');
    lines.push('');
    lines.push('# --- grid mesh with height displacement (x east, z south, y up) ---');
    lines.push('verts = []');
    lines.push('for r in range(ROWS):');
    lines.push('    for c in range(COLS):');
    lines.push('        verts.append((ORIGIN[0] + c * CELL, ORIGIN[1] + r * CELL, float(HEIGHTS[r][c])))');
    lines.push('faces = []');
    lines.push('for r in range(ROWS - 1):');
    lines.push('    for c in range(COLS - 1):');
    lines.push('        a = r * COLS + c');
    lines.push('        faces.append((a, a + 1, a + 1 + COLS, a + COLS))');
    lines.push('mesh = bpy.data.meshes.new("DemTerrainMesh")');
    lines.push('mesh.from_pydata(verts, [], faces)');
    lines.push('mesh.update()');
    lines.push('obj = bpy.data.objects.new("' + objectName + '", mesh)');
    lines.push('bpy.context.collection.objects.link(obj)');
    lines.push('bpy.context.view_layer.objects.active = obj');
    lines.push('');
    lines.push('# --- UVs: (0,0)=SW corner (row0,col0) -> (1,1)=NE corner ---');
    lines.push('uv_layer = mesh.uv_layers.new(name="UVMap")');
    lines.push('for loop in mesh.loops:');
    lines.push('    vx, vy = mesh.vertices[loop.vertex_index].co[0], mesh.vertices[loop.vertex_index].co[1]');
    lines.push('    uv_layer.data[loop.index].uv = ((vx - ORIGIN[0]) / max(1e-9, (COLS - 1) * CELL), (vy - ORIGIN[1]) / max(1e-9, (ROWS - 1) * CELL))');
    lines.push('');
    lines.push('# --- satellite texture material (image slot only; no download performed here) ---');
    lines.push('mat = bpy.data.materials.new(name="DemTerrainSatellite")');
    lines.push('mat.use_nodes = True');
    lines.push('nodes = mat.node_tree.nodes');
    lines.push('links = mat.node_tree.links');
    lines.push('bsdf = nodes.get("Principled BSDF")');
    lines.push('tex = nodes.new("ShaderNodeTexImage")');
    lines.push('tex.name = "SatelliteTexture"');
    lines.push('# Satellite image file (compose/download separately): ' + JSON.stringify(satImage));
    lines.push('# Satellite tile plan: zoom=' + (isNum(sat.zoom) ? sat.zoom : 'null') + ', tiles=' + (isNum(sat.tileCount) ? sat.tileCount : 'null') + ', texture=' + (isNum(sat.textureWidthPx) ? sat.textureWidthPx : '?') + 'x' + (isNum(sat.textureHeightPx) ? sat.textureHeightPx : '?') + 'px, template=' + JSON.stringify(isNum(sat.zoom) || typeof sat.urlTemplate === 'string' ? (sat.urlTemplate || '') : '') );
    lines.push('try:');
    lines.push('    tex.image = bpy.data.images.load(' + JSON.stringify(satImage) + ')');
    lines.push('except Exception:');
    lines.push('    tex.image = None  # no image yet: material stays valid, honest placeholder');
    lines.push('if bsdf is not None and tex.image is not None:');
    lines.push('    links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])');
    lines.push('obj.data.materials.append(mat)');
    lines.push('obj["attribution"] = "' + ATTRIBUTION.replace(/"/g, '') + '"');
    lines.push('obj["satelliteAttribution"] = "' + SATELLITE_ATTRIBUTION.replace(/"/g, '') + '"');
    lines.push('obj["cellSize"] = CELL');
    lines.push('obj["rows"] = ROWS');
    lines.push('obj["cols"] = COLS');
    lines.push('');
    lines.push('# End MAP-C DEM terrain. Attribution required: ' + ATTRIBUTION + ' | ' + SATELLITE_ATTRIBUTION);
    const script = lines.join('\n') + '\n';
    return { ok: true, script, lineCount: lines.length, rowCount: R, colCount: C, attribution: ATTRIBUTION, satelliteAttribution: SATELLITE_ATTRIBUTION, blenderRender: false };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const buildBlenderScript = generateBlenderScript;
const generateDemTerrainBlenderScript = generateBlenderScript;

// --- combined entry ---------------------------------------------------------------
async function fetchElevationGrid(fetchFn, sampling) {
  const firstUrl = sampling.tiles.length ? sampling.tiles[0].plannedUrl : sampling.endpoint;
  const res = await fetchFn(firstUrl, { method: 'GET', headers: { 'User-Agent': 'DSH-FilmWorks-MAPC/3.2.2 (DEM terrain planning)' } });
  if (!res) throw new Error('empty fetch response');
  let payload = res;
  if (typeof res === 'object' && 'json' in res) {
    if (res.ok === false) throw new Error('DEM HTTP ' + (res.status !== undefined ? res.status : 'error'));
    payload = await res.json();
  }
  if (Array.isArray(payload)) return payload;
  if (isPlainObject(payload)) {
    if (Array.isArray(payload.rows)) return payload.rows;
    if (Array.isArray(payload.elevations)) return payload.elevations;
    if (Array.isArray(payload.elevationGrid)) return payload.elevationGrid;
    if (Array.isArray(payload.grid)) return payload.grid;
  }
  throw new Error('fetchFn response is not an elevation grid (expected 2D array or {rows})');
}

async function planDemTerrain(input, deps) {
  try {
    const inp = input === undefined ? {} : input;
    if (!isPlainObject(inp)) return fail('input must be an object（DEM 地形入参须为对象）');
    const dep = isPlainObject(deps) ? deps : {};
    const sampling = planDemSampling(inp);
    if (!sampling.ok) return sampling;
    const satellite = planSatelliteTiles({ bbox: sampling.bbox, resolutionTier: sampling.tier, targetResolutionM: inp.targetResolutionM !== undefined ? inp.targetResolutionM : inp.satelliteResolutionM, satelliteEndpoint: inp.satelliteEndpoint });
    if (!satellite.ok) return satellite;
    const maxRows = inp.maxRows !== undefined ? inp.maxRows : inp.targetRows;
    const maxCols = inp.maxCols !== undefined ? inp.maxCols : inp.targetCols;
    if ((maxRows !== undefined && (!Number.isInteger(maxRows) || maxRows < 2)) || (maxCols !== undefined && (!Number.isInteger(maxCols) || maxCols < 2))) return fail('maxRows/maxCols must be integers >= 2');
    let grid = null; let synthetic = false; let source = null; let fetchError = null;
    const provided = inp.elevationGrid !== undefined ? inp.elevationGrid : (inp.elevations !== undefined ? inp.elevations : (inp.gridRows !== undefined ? inp.gridRows : (inp.rows !== undefined ? inp.rows : null)));
    if (provided !== null) {
      const v = validateElevationGrid(provided);
      if (!v.ok) return v;
      grid = provided; source = 'provided-data';
    } else if (inp.synthetic === true || inp.useSynthetic === true) {
      const sRows = Math.min(sampling.rowCount, isNum(inp.syntheticRows) ? inp.syntheticRows : 49);
      const sCols = Math.min(sampling.colCount, isNum(inp.syntheticCols) ? inp.syntheticCols : 49);
      const sg = syntheticElevationGrid({ rows: Math.max(2, sRows), cols: Math.max(2, sCols), seed: inp.seed !== undefined ? inp.seed : 128, baseM: inp.baseM, reliefM: inp.reliefM });
      if (!sg.ok) return sg;
      grid = sg.rows; synthetic = true; source = 'synthetic-sample';
    } else {
      const fetchFn = typeof dep.fetchFn === 'function' ? dep.fetchFn : (inp.live === true ? (typeof fetch === 'function' ? fetch : null) : null);
      if (fetchFn) {
        try {
          grid = await fetchElevationGrid(fetchFn, sampling);
          const v = validateElevationGrid(grid);
          if (!v.ok) throw new Error(v.error);
          source = 'dem-live';
        } catch (e) {
          fetchError = e instanceof Error ? e.message : String(e);
          const sg = syntheticElevationGrid({ rows: Math.min(sampling.rowCount, 49), cols: Math.min(sampling.colCount, 49), seed: inp.seed !== undefined ? inp.seed : 128, baseM: inp.baseM, reliefM: inp.reliefM });
          grid = sg.rows; synthetic = true; source = 'synthetic-sample';
        }
      } else {
        const sg = syntheticElevationGrid({ rows: Math.min(sampling.rowCount, 49), cols: Math.min(sampling.colCount, 49), seed: inp.seed !== undefined ? inp.seed : 128, baseM: inp.baseM, reliefM: inp.reliefM });
        if (!sg.ok) return sg;
        grid = sg.rows; synthetic = true; source = 'synthetic-sample';
        fetchError = inp.live === true ? 'no fetch implementation available' : 'no elevation data provided and no live fetch requested; honest synthetic degradation (no network, no fake DEM)';
      }
    }
    const hfOpts = { bbox: sampling.bbox, widthM: sampling.widthM, heightM: sampling.heightM };
    if (maxRows !== undefined) hfOpts.maxRows = maxRows;
    if (maxCols !== undefined) hfOpts.maxCols = maxCols;
    if (inp.cellSize !== undefined) hfOpts.cellSize = inp.cellSize;
    const hf = buildHeightfield(grid, hfOpts);
    if (!hf.ok) return hf;
    const blender = generateBlenderScript(hf.heightfield, satellite, { satelliteImagePath: inp.satelliteImagePath });
    if (!blender.ok) return blender;
    return {
      ok: true, engine: 'pure-js',
      synthetic, degraded: synthetic, source,
      ...(synthetic ? { syntheticSampleCount: hf.rowCount * hf.colCount } : {}),
      ...(fetchError ? { fetchError } : {}),
      note: synthetic
        ? '合成地形降级：未取得真实 DEM 高程（原因见 fetchError），当前为确定性 seed 解析式山丘网格（synthetic:true），不得当作真实 Copernicus DEM；真实模式可注入 elevationGrid 或 fetchFn。'
        : '使用真实/提供的 DEM 高程数据（source=' + source + '，署名 ' + ATTRIBUTION + '）。',
      attribution: ATTRIBUTION, demAttribution: ATTRIBUTION,
      satelliteAttribution: SATELLITE_ATTRIBUTION,
      bbox: sampling.bbox, center: sampling.center, ...(sampling.defaultBboxUsed ? { defaultBboxUsed: true } : {}),
      widthM: sampling.widthM, heightM: sampling.heightM,
      resolutionTier: sampling.tier, tier: sampling.tier, nominalResolutionM: sampling.nominalResolutionM,
      demEndpoint: sampling.endpoint, demEndpointConfigured: sampling.endpointConfigured,
      samplingPlan: sampling, demSamplingPlan: sampling,
      demTiles: sampling.tiles, tiles: sampling.tiles, tileCount: sampling.tileCount,
      heightfield: hf.heightfield,
      grid: { rows: hf.rowCount, cols: hf.colCount, rowCount: hf.rowCount, colCount: hf.colCount, cellSizeM: hf.cellSize, origin: hf.origin },
      rowCount: hf.rowCount, colCount: hf.colCount, rows: hf.rowCount, cols: hf.colCount,
      cellSizeM: hf.cellSize, origin: hf.origin,
      stats: hf.stats, statistics: hf.stats,
      minM: hf.stats.minM, maxM: hf.stats.maxM, meanM: hf.stats.meanM, reliefM: hf.stats.reliefM,
      slopeStats: hf.slopeStats, maxSlopeDeg: hf.slopeStats.maxSlopeDeg, meanSlopeDeg: hf.slopeStats.meanSlopeDeg,
      ...(hf.downsampling ? { downsampling: hf.downsampling } : {}),
      satellitePlan: satellite, satelliteTiles: satellite,
      satelliteTileCount: satellite.tileCount,
      blenderScript: blender.script,
      blenderScriptLineCount: blender.lineCount, scriptLineCount: blender.lineCount,
      blenderRender: false,
      summary: 'DEM 地形（' + (synthetic ? '合成降级 synthetic' : '真实高程') + ' ' + sampling.tier + '）：网格 ' + hf.rowCount + 'x' + hf.colCount + '，高程 ' + hf.stats.minM + '~' + hf.stats.maxM + 'm（relief ' + hf.stats.reliefM + 'm），最大坡度 ' + hf.slopeStats.maxSlopeDeg + '°，卫星瓦片计划 ' + satellite.tileCount + ' 块（zoom ' + satellite.zoom + '），Blender 脚本 ' + blender.lineCount + ' 行（blenderRender:false，未真渲染）。' + ATTRIBUTION + '；' + SATELLITE_ATTRIBUTION + '。',
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const buildDemTerrain = planDemTerrain;
const createDemTerrain = planDemTerrain;
const planDEMPrimary = planDemTerrain;

function sendJson(res, status, payload) { const b = JSON.stringify(payload); res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(b); }
function readJsonBody(req, maxBytes = 1024 * 1024) { return new Promise((resolve, reject) => { const chunks = []; let total = 0; req.on('data', (c) => { total += c.length; if (total > maxBytes) { reject(Object.assign(new Error('Request body too large'), { status: 413 })); req.destroy(); return; } chunks.push(c); }); req.on('end', () => { const raw = Buffer.concat(chunks).toString('utf8').trim(); if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch (_e) { reject(Object.assign(new Error('Invalid JSON body'), { status: 400 })); } }); req.on('error', (err) => reject(err)); }); }

function createMapcDemTerrainRoutes(options = {}) {
  const crypto = require('node:crypto');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;
  const fetchFn = typeof options.fetchFn === 'function' ? options.fetchFn : null;
  function checkCsrf(req) { if (verifyCsrf) return Boolean(verifyCsrf(req)); const provided = String(req.headers['x-dsh-csrf-token'] || ''); if (!csrfToken || !provided) return false; const a = Buffer.from(provided); const b = Buffer.from(csrfToken); if (a.length !== b.length) return false; return crypto.timingSafeEqual(a, b); }
  const mutatingPaths = ['/api/studio/dem-terrain'];
  async function handleRequest(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();
    if (pathname !== '/api/studio/dem-terrain') return false;
    if (method === 'GET') {
      const ep = normalizeSatelliteEndpoint(options.satelliteEndpoint);
      const dep = normalizeDemEndpoint(options.demEndpoint);
      return sendJson(res, 200, { ok: true, engine: 'pure-js', actions: ['plan', 'sampling-plan', 'satellite-plan', 'heightfield'], attribution: ATTRIBUTION, demAttribution: ATTRIBUTION, satelliteAttribution: SATELLITE_ATTRIBUTION, demEndpoints: DEFAULT_DEM_ENDPOINTS, demEndpoint: dep.ok ? dep.endpoint : DEFAULT_DEM_ENDPOINTS['GLO-30'], demEndpointConfigured: dep.ok ? dep.configured : false, satelliteEndpointTemplate: ep.ok ? ep.endpointTemplate : DEFAULT_SATELLITE_ENDPOINT_TEMPLATE, satelliteEndpointConfigured: ep.ok ? ep.configured : false, tiers: DEM_TIERS, blenderRender: false }), true;
    }
    if (method === 'POST') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const action = body && body.action;
      let result;
      if (action === 'sampling-plan' || action === 'plan-sampling') result = planDemSampling(body || {});
      else if (action === 'satellite-plan' || action === 'plan-satellite') result = planSatelliteTiles(body || {});
      else if (action === 'heightfield' || action === 'build-heightfield') {
        const gridIn = body.elevationGrid !== undefined ? body.elevationGrid : (body.rows !== undefined ? body.rows : body.elevations);
        const hf = buildHeightfield(gridIn, body);
        if (!hf.ok) result = hf;
        else { const sat = planSatelliteTiles(body || {}); if (!sat.ok) result = sat; else { const blender = generateBlenderScript(hf.heightfield, sat, {}); result = { ok: true, engine: 'pure-js', synthetic: false, source: 'provided-data', attribution: ATTRIBUTION, satelliteAttribution: SATELLITE_ATTRIBUTION, heightfield: hf.heightfield, stats: hf.stats, slopeStats: hf.slopeStats, minM: hf.minM, maxM: hf.maxM, reliefM: hf.reliefM, maxSlopeDeg: hf.maxSlopeDeg, meanSlopeDeg: hf.meanSlopeDeg, rowCount: hf.rowCount, colCount: hf.colCount, cellSizeM: hf.cellSize, origin: hf.origin, blenderScript: blender.script, scriptLineCount: blender.lineCount, blenderRender: false }; } }
      } else if (action === undefined || action === 'plan' || action === 'terrain' || action === 'generate') {
        result = await planDemTerrain(body, fetchFn ? { fetchFn } : {});
      } else result = { ok: false, error: 'unknown action: ' + String(action) + ' (expected plan|sampling-plan|satellite-plan|heightfield)' };
      return sendJson(res, result.ok ? 200 : 400, result), true;
    }
    return false;
  }
  return { name: 'mapc-dem-terrain', MUTATING_PATHS: mutatingPaths, mutatingPaths, handleRequest };
}

module.exports = { EARTH_R, PI, ATTRIBUTION, DEM_ATTRIBUTION, COPERNICUS_ATTRIBUTION, SATELLITE_ATTRIBUTION, DEFAULT_SATELLITE_ATTRIBUTION, DEFAULT_DEMO_BBOX, DEFAULT_SATELLITE_ENDPOINT_TEMPLATE, DEFAULT_DEM_ENDPOINTS, DEM_TIERS, MAX_SAMPLING_DIM, MAX_LISTED_SAMPLE_POINTS, isPlainObject, isNum, fail, fmt, round, validCoord, clamp, normalizeBbox, validateBbox, bboxFromCenterFallback, resolveBbox, normalizeResolutionTier, normalizeDemTier, copernicusTileName, demTileName, copernicusDemTileName, normalizeDemEndpoint, planDemSampling, buildDemSamplingPlan, planCopernicusSampling, validateElevationGrid, gridStatistics, elevationStatistics, slopeStatistics, computeSlopeStatistics, planDownsampling, downsamplingPlan, downsampleGrid, buildHeightfield, createHeightfield, elevationGridToHeightfield, normalizeSatelliteEndpoint, lonLatToTileXY, planSatelliteTiles, buildSatelliteTilePlan, planSatelliteImagery, mulberry32, syntheticElevationGrid, hillPhase, buildSyntheticElevationGrid, generateBlenderScript, buildBlenderScript, generateDemTerrainBlenderScript, fetchElevationGrid, planDemTerrain, buildDemTerrain, createDemTerrain, planDEMPrimary, createMapcDemTerrainRoutes };
