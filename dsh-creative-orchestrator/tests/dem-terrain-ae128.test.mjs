import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import {
  ATTRIBUTION, SATELLITE_ATTRIBUTION, DEFAULT_DEM_ENDPOINTS, DEFAULT_SATELLITE_ENDPOINT_TEMPLATE,
  normalizeBbox, normalizeResolutionTier, copernicusTileName, normalizeDemEndpoint,
  planDemSampling, gridStatistics, slopeStatistics, planDownsampling, buildHeightfield,
  normalizeSatelliteEndpoint, lonLatToTileXY, planSatelliteTiles,
  syntheticElevationGrid, generateBlenderScript, planDemTerrain,
} from '../lib/dem-terrain.js';
import { validateBbox } from '../lib/map-site-selection.js';
import { heightAt } from '../lib/spline-clearance.js';

const require = createRequire(import.meta.url);
const cjsRoute = require('../../backend/mapc-dem-terrain-routes.cjs');
const esmRoute = require('../../backend/mapc-dem-terrain-routes.js');

function approx(a, b, tol, msg) { assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' ' + a + ' vs ' + b + ' tol=' + tol); }

const BBOX = { minLng: 116.398, minLat: 39.911, maxLng: 116.41, maxLat: 39.919 };
const GRID = [[100, 120, 110], [105, 130, 115], [90, 100, 95]];

test('Copernicus sampling plan: 1x1 tile naming, S3 endpoint slot, attribution, grid size', () => {
  const s = planDemSampling({ bbox: BBOX });
  assert.equal(s.ok, true);
  assert.equal(s.tier, 'GLO-30'); assert.equal(s.nominalResolutionM, 30);
  assert.equal(s.endpoint, 'https://copernicus-dem-30m.s3.amazonaws.com');
  assert.equal(s.endpointConfigured, false);
  assert.ok(s.attribution.includes('Copernicus') && s.attribution.includes('ESA'));
  assert.equal(s.tiles.length, 1);
  assert.equal(s.tiles[0].name, 'Copernicus_DSM_COG_10_N39_E116_DEM');
  assert.equal(s.tiles[0].tileName, s.tiles[0].name);
  assert.ok(s.rowCount >= 2 && s.colCount >= 2);
  assert.equal(s.samplePointCount, s.rowCount * s.colCount);
  assert.equal(s.samplePoints.length, s.samplePointCount);
  assert.equal(s.samplePoints[0].lng, BBOX.minLng); assert.equal(s.samplePoints[0].lat, BBOX.minLat);
  const last = s.samplePoints[s.samplePoints.length - 1];
  assert.equal(last.lng, BBOX.maxLng); assert.equal(last.lat, BBOX.maxLat);
  // GLO-90 tier: coarser grid, COG_30 tile code, 90m S3 endpoint
  const s90 = planDemSampling({ bbox: BBOX, resolutionTier: 'GLO-90' });
  assert.equal(s90.ok, true); assert.equal(s90.tier, 'GLO-90');
  assert.equal(s90.tiles[0].name, 'Copernicus_DSM_COG_30_N39_E116_DEM');
  assert.equal(s90.endpoint, 'https://copernicus-dem-90m.s3.amazonaws.com');
  assert.ok(s90.rowCount < s.rowCount && s90.colCount < s.colCount);
  // tile name helper: hemisphere padding
  assert.equal(copernicusTileName(39.9, 116.4, 'GLO-30').name, 'Copernicus_DSM_COG_10_N39_E116_DEM');
  assert.equal(copernicusTileName(-33.9, 151.2, 'GLO-30').name, 'Copernicus_DSM_COG_10_S34_E151_DEM');
  assert.equal(copernicusTileName(0, -0.5, 90).name, 'Copernicus_DSM_COG_30_N00_W001_DEM');
  // tier normalization forms
  for (const [inp, tier] of [['GLO-30', 'GLO-30'], ['glo-90', 'GLO-90'], ['30', 'GLO-30'], [30, 'GLO-30'], [90, 'GLO-90'], [undefined, 'GLO-30']]) {
    const r = normalizeResolutionTier(inp);
    assert.equal(r.ok, true, String(inp)); assert.equal(r.tier, tier);
  }
  assert.equal(normalizeResolutionTier('GLO-10').ok, false);
  assert.equal(normalizeResolutionTier(45).ok, false);
  assert.equal(normalizeResolutionTier({}).ok, false);
  // custom endpoint slot honoured, no key built in
  const custom = planDemSampling({ bbox: BBOX, demEndpoint: 'https://mirror.example.org/dem' });
  assert.equal(custom.ok, true); assert.equal(custom.endpointConfigured, true);
  assert.ok(custom.tiles[0].plannedUrl.startsWith('https://mirror.example.org/dem/'));
  assert.ok(!JSON.stringify([s, s90, custom]).includes('api_key') && !JSON.stringify([s, s90, custom]).includes('apikey'));
  assert.equal(normalizeDemEndpoint('ftp://x/y').ok, false);
  assert.equal(normalizeDemEndpoint('https://user:pass@example.org/dem').ok, false);
  // bbox format matches MAP-A validateBbox output shape
  const a = validateBbox(BBOX); assert.equal(a.ok, true);
  const b = normalizeBbox(BBOX); assert.equal(b.ok, true);
  assert.deepEqual(b.bbox, a.bbox); assert.deepEqual(b.center, a.center);
  // multi-tile bbox crossing tile boundaries
  const big = copernicusTileName(39.5, 116.5, 'GLO-30');
  assert.equal(big.ok, true);
  const sBig = planDemSampling({ bbox: { minLng: 115.9, minLat: 38.9, maxLng: 117.1, maxLat: 40.1 }, resolutionTier: 'GLO-90' });
  assert.equal(sBig.ok, true); assert.ok(sBig.tileCount >= 4, 'crossing 1deg tiles: ' + sBig.tileCount);
});

test('heightfield: grid format matches spline-clearance heightAt truth source', () => {
  const hf = buildHeightfield(GRID, { widthM: 300, heightM: 200 });
  assert.equal(hf.ok, true);
  assert.equal(hf.heightfield.type, 'grid');
  assert.ok(Array.isArray(hf.heightfield.origin) && hf.heightfield.origin.length === 2);
  assert.ok(hf.heightfield.cellSize > 0);
  assert.deepEqual(hf.heightfield.rows, GRID);
  // centre of the grid (origin is bbox-centre local metres) interpolates near middle cell
  const hCentre = heightAt(hf.heightfield, hf.heightfield.origin[0] + hf.heightfield.cellSize, hf.heightfield.origin[1] + hf.heightfield.cellSize);
  approx(hCentre, GRID[1][1], 0.001, 'heightAt at centre grid point equals centre elevation');
  const hCorner = heightAt(hf.heightfield, hf.heightfield.origin[0], hf.heightfield.origin[1]);
  approx(hCorner, GRID[0][0], 0.001, 'heightAt at origin corner equals rows[0][0]');
  // origin is bbox-centre based: symmetric about 0
  const hf2 = buildHeightfield(GRID, { bbox: BBOX });
  assert.equal(hf2.ok, true);
  approx(hf2.heightfield.origin[0], -hf2.heightfield.origin[0] === 0 ? 0 : hf2.heightfield.origin[0], 0);
  const halfW = (hf2.colCount - 1) * hf2.heightfield.cellSize / 2;
  approx(Math.abs(hf2.heightfield.origin[0]), halfW, 1.0, 'origin x is -halfWidth (bbox centre origin)');
  // stats + slopes
  const st = gridStatistics(GRID);
  assert.equal(st.ok, true);
  assert.equal(st.minM, 90); assert.equal(st.maxM, 130);
  approx(st.meanM, 107.222, 0.01); assert.equal(st.reliefM, 40);
  const sl = slopeStatistics(GRID, 125);
  assert.equal(sl.ok, true);
  assert.ok(sl.maxSlopeDeg > sl.meanSlopeDeg && sl.meanSlopeDeg > 0, JSON.stringify(sl));
  approx(sl.maxSlopeDeg, 13.54, 0.5);
  // flat grid -> zero slopes
  const flat = slopeStatistics([[50, 50], [50, 50]], 30);
  assert.equal(flat.maxSlopeDeg, 0); assert.equal(flat.meanSlopeDeg, 0);
  // downsampling plan: stride picks endpoints, cellSize scales
  const dp = planDownsampling({ rows: 100, cols: 120, maxRows: 25, maxCols: 25 });
  assert.equal(dp.ok, true); assert.equal(dp.stepRow, 4); assert.equal(dp.stepCol, 5);
  assert.ok(dp.outputRows <= 26 && dp.outputCols <= 25);
  assert.equal(dp.rowIndices[dp.rowIndices.length - 1], 99);
  assert.equal(dp.colIndices[dp.colIndices.length - 1], 119);
  const bigGrid = Array.from({ length: 20 }, (_, r) => Array.from({ length: 20 }, (_, c) => r * 20 + c));
  const hfDown = buildHeightfield(bigGrid, { cellSize: 30, maxRows: 5, maxCols: 5 });
  assert.equal(hfDown.ok, true);
  assert.ok(hfDown.rowCount <= 6 && hfDown.colCount <= 6);
  assert.equal(hfDown.heightfield.rows[0][0], bigGrid[0][0]);
  assert.ok(hfDown.downsampling.downsampled);
  assert.ok(hfDown.cellSize > 30, 'cellSize scaled after downsampling');
  // heightAt accepts the downsampled field too
  assert.ok(Number.isFinite(heightAt(hfDown.heightfield, 0, 0)));
});

test('satellite tile plan: XYZ range, zoom derivation, texture size, UV corners, no download claimed', () => {
  const sat = planSatelliteTiles({ bbox: BBOX });
  assert.equal(sat.ok, true);
  assert.equal(sat.attribution, SATELLITE_ATTRIBUTION);
  assert.ok(SATELLITE_ATTRIBUTION.includes('Esri'));
  assert.equal(sat.endpointTemplate, DEFAULT_SATELLITE_ENDPOINT_TEMPLATE);
  assert.equal(sat.endpointConfigured, false);
  assert.equal(sat.downloaded, false);
  assert.ok(Number.isInteger(sat.zoom) && sat.zoom >= 0 && sat.zoom <= 18);
  assert.ok(sat.xRange.max >= sat.xRange.min && sat.yRange.max >= sat.yRange.min);
  assert.equal(sat.tileCount, (sat.xRange.max - sat.xRange.min + 1) * (sat.yRange.max - sat.yRange.min + 1));
  assert.equal(sat.textureWidthPx, sat.tilesX * 256);
  assert.equal(sat.textureHeightPx, sat.tilesY * 256);
  const t = lonLatToTileXY(116.404, 39.915, sat.zoom);
  assert.equal(t.ok, true); assert.ok(t.x >= sat.xRange.min && t.x <= sat.xRange.max);
  // UV maps (0,0)=SW to (1,1)=NE corners of the terrain grid
  assert.deepEqual(sat.uv.corners.sw, [0, 0]); assert.deepEqual(sat.uv.corners.ne, [1, 1]);
  assert.deepEqual(sat.uv.corners.se, [1, 0]); assert.deepEqual(sat.uv.corners.nw, [0, 1]);
  // custom endpoint template honoured
  const custom = planSatelliteTiles({ bbox: BBOX, satelliteEndpoint: 'https://tiles.example.org/{z}/{y}/{x}.jpg' });
  assert.equal(custom.ok, true); assert.equal(custom.endpointConfigured, true);
  assert.ok(custom.firstTileUrl.startsWith('https://tiles.example.org/'));
  assert.equal(normalizeSatelliteEndpoint('https://example.org/no-placeholders').ok, false);
  assert.equal(normalizeSatelliteEndpoint('ftp://example.org/{z}/{y}/{x}').ok, false);
  // coarser target resolution -> lower-or-equal zoom
  const coarse = planSatelliteTiles({ bbox: BBOX, targetResolutionM: 500 });
  assert.equal(coarse.ok, true); assert.ok(coarse.zoom <= sat.zoom);
});

test('Blender script: grid mesh + height displacement + satellite material + attribution comments', () => {
  const hf = buildHeightfield(GRID, { widthM: 300, heightM: 200 });
  const sat = planSatelliteTiles({ bbox: BBOX });
  const bl = generateBlenderScript(hf.heightfield, sat, {});
  assert.equal(bl.ok, true);
  const s = bl.script;
  assert.ok(s.includes('import bpy'));
  assert.ok(s.includes('from_pydata'));
  assert.ok(s.includes('DemTerrain'));
  assert.ok(s.includes('Copernicus') && s.includes('ESA'), 'DEM attribution in script');
  assert.ok(s.includes('Esri'), 'satellite attribution in script');
  assert.ok(s.includes('ShaderNodeTexImage'), 'satellite texture node present');
  assert.ok(s.includes('Principled BSDF'));
  assert.ok(s.includes('blenderRender: false'));
  assert.ok(s.includes('SatelliteTexture'));
  assert.ok(s.includes('UVMap'));
  assert.equal(bl.rowCount, 3); assert.equal(bl.colCount, 3);
  assert.ok(bl.lineCount > 30);
  assert.equal(generateBlenderScript(null, {}).ok, false);
  assert.equal(generateBlenderScript({ type: 'grid', origin: [0, 0], cellSize: 30, rows: [[1]] }, {}).ok, false);
});

test('synthetic honest degradation: no data labelled synthetic, real data not mislabelled, fetchFn injection', async () => {
  const synth = await planDemTerrain({ synthetic: true, bbox: BBOX });
  assert.equal(synth.ok, true);
  assert.equal(synth.synthetic, true);
  assert.equal(synth.source, 'synthetic-sample');
  assert.equal(synth.blenderRender, false);
  assert.ok(synth.attribution.includes('Copernicus'));
  assert.ok(synth.note.includes('合成地形'));
  assert.ok(synth.rowCount >= 2 && synth.colCount >= 2);
  assert.ok(synth.maxM > synth.minM);
  assert.ok(synth.scriptLineCount > 20);
  assert.ok(synth.satelliteTileCount >= 1);
  // heightfield from the combined plan feeds spline-clearance directly
  const h = heightAt(synth.heightfield, synth.origin[0], synth.origin[1]);
  assert.ok(Number.isFinite(h));
  // deterministic: same seed -> identical grid
  const a = syntheticElevationGrid({ rows: 9, cols: 9, seed: 42 });
  const b = syntheticElevationGrid({ rows: 9, cols: 9, seed: 42 });
  assert.deepEqual(a.rows, b.rows);
  assert.equal(a.synthetic, true);
  const c = syntheticElevationGrid({ rows: 9, cols: 9, seed: 7 });
  assert.notDeepEqual(a.rows, c.rows);
  // no input at all -> honest synthetic with default demo bbox
  const dflt = await planDemTerrain({});
  assert.equal(dflt.ok, true); assert.equal(dflt.synthetic, true); assert.equal(dflt.defaultBboxUsed, true);
  // provided real elevation -> synthetic:false
  const real = await planDemTerrain({ bbox: BBOX, elevationGrid: GRID });
  assert.equal(real.ok, true); assert.equal(real.synthetic, false); assert.equal(real.source, 'provided-data');
  assert.equal(real.minM, 90); assert.equal(real.maxM, 130); assert.equal(real.reliefM, 40);
  // injected fetchFn success -> live source, not synthetic
  const liveOk = await planDemTerrain({ bbox: BBOX, live: true }, { fetchFn: async (url) => {
    assert.ok(String(url).includes('Copernicus_DSM_COG'));
    return { ok: true, status: 200, json: async () => GRID };
  } });
  assert.equal(liveOk.ok, true); assert.equal(liveOk.synthetic, false); assert.equal(liveOk.source, 'dem-live');
  // injected fetchFn failure -> honest synthetic degradation with fetchError, never pretends live
  const liveBad = await planDemTerrain({ bbox: BBOX, live: true }, { fetchFn: async () => { throw new Error('network down'); } });
  assert.equal(liveBad.ok, true); assert.equal(liveBad.synthetic, true); assert.equal(liveBad.source, 'synthetic-sample');
  assert.ok(String(liveBad.fetchError).includes('network down'));
});

test('invalid inputs return ok:false and never throw', async () => {
  const bads = [
    () => normalizeBbox(null), () => normalizeBbox('x'), () => normalizeBbox([]),
    () => normalizeBbox({ minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 }),
    () => normalizeBbox({ minLng: 117, minLat: 39, maxLng: 116, maxLat: 40 }),
    () => normalizeBbox({ minLng: 116, minLat: 40, maxLng: 117, maxLat: 39 }),
    () => planDemSampling({ bbox: { minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 } }),
    () => planDemSampling({ bbox: BBOX, resolutionTier: 'NOPE' }),
    () => planDemSampling({ bbox: BBOX, demEndpoint: 'javascript:alert(1)' }),
    () => buildHeightfield(null), () => buildHeightfield([[1]]),
    () => buildHeightfield([[1, 'x'], [2, 3]]), () => buildHeightfield([[1, 2], [3]]),
    () => buildHeightfield([[1, 2], [3, 999999]]), () => buildHeightfield(GRID, { cellSize: -5 }),
    () => gridStatistics([[1]]), () => slopeStatistics(GRID, 0), () => slopeStatistics(GRID, NaN),
    () => planDownsampling({ rows: 1, cols: 5 }), () => planDownsampling({ rows: 10, cols: 10, maxRows: 1 }),
    () => planSatelliteTiles({ bbox: BBOX, targetResolutionM: -1 }),
    () => planSatelliteTiles({ bbox: BBOX, satelliteEndpoint: 'not a url' }),
    () => syntheticElevationGrid({ rows: 1 }), () => syntheticElevationGrid({ cols: 9999 }),
    () => copernicusTileName(999, 0), () => lonLatToTileXY(0, 999, 10), () => lonLatToTileXY(0, 0, 99),
  ];
  for (const fn of bads) {
    let r; assert.doesNotThrow(() => { r = fn(); });
    assert.equal(r.ok, false, JSON.stringify(r));
    assert.equal(typeof r.error, 'string');
  }
  const asyncBads = [
    () => planDemTerrain('nope'), () => planDemTerrain([]),
    () => planDemTerrain({ bbox: { minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 } }),
    () => planDemTerrain({ bbox: BBOX, elevationGrid: [[1]] }),
    () => planDemTerrain({ bbox: BBOX, elevationGrid: [[1, 'x'], [2, 3]] }),
    () => planDemTerrain({ bbox: BBOX, resolutionTier: 'BAD' }),
    () => planDemTerrain({ bbox: BBOX, maxRows: 1 }),
    () => planDemTerrain({ bbox: BBOX, demEndpoint: 'ftp://x' }),
  ];
  for (const fn of asyncBads) {
    let r; await assert.doesNotReject(async () => { r = await fn(); });
    assert.equal(r.ok, false, JSON.stringify(r));
    assert.equal(typeof r.error, 'string');
  }
});

async function postJson(port, path, body, token) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({ host: '127.0.0.1', port, path, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), ...(token ? { 'x-dsh-csrf-token': token } : {}) } }, (res) => {
      let buf = ''; res.on('data', (c) => { buf += c; }); res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(buf) }));
    });
    req.on('error', reject); req.end(data);
  });
}
async function getJson(port, path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path }, (res) => {
      let buf = ''; res.on('data', (c) => { buf += c; }); res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(buf) }));
    }).on('error', reject);
  });
}

test('CJS and ESM-mirror routes agree; CSRF enforced; GET describes config', async () => {
  const token = 'test-csrf-token-ae128';
  const payload = { action: 'plan', synthetic: true, bbox: BBOX };
  const results = [];
  for (const factory of [cjsRoute.createMapcDemTerrainRoutes, esmRoute.createMapcDemTerrainRoutes]) {
    assert.equal(typeof factory, 'function');
    const mod = factory({ csrfToken: token });
    assert.ok(mod.MUTATING_PATHS.includes('/api/studio/dem-terrain'));
    const server = http.createServer(async (req, res) => {
      const handled = await mod.handleRequest(req, res, new URL(req.url, 'http://127.0.0.1').pathname);
      if (!handled) { res.writeHead(404); res.end('{}'); }
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    try {
      const noCsrf = await postJson(port, '/api/studio/dem-terrain', payload, null);
      assert.equal(noCsrf.status, 403); assert.equal(noCsrf.body.ok, false);
      const okRes = await postJson(port, '/api/studio/dem-terrain', payload, token);
      assert.equal(okRes.status, 200, JSON.stringify(okRes.body).slice(0, 400));
      assert.equal(okRes.body.ok, true);
      assert.equal(okRes.body.synthetic, true);
      assert.equal(okRes.body.blenderRender, false);
      assert.ok(okRes.body.attribution.includes('Copernicus'));
      assert.ok(okRes.body.heightfield && okRes.body.heightfield.type === 'grid');
      assert.equal(heightAt(okRes.body.heightfield, okRes.body.origin[0], okRes.body.origin[1]) !== null, true);
      results.push(okRes.body);
      const getRes = await getJson(port, '/api/studio/dem-terrain');
      assert.equal(getRes.status, 200);
      assert.ok(getRes.body.attribution.includes('Copernicus'));
      assert.ok(getRes.body.satelliteAttribution.includes('Esri'));
      assert.equal(getRes.body.blenderRender, false);
      assert.equal(getRes.body.demEndpoints['GLO-30'], DEFAULT_DEM_ENDPOINTS['GLO-30']);
      const sp = await postJson(port, '/api/studio/dem-terrain', { action: 'sampling-plan', bbox: BBOX }, token);
      assert.equal(sp.status, 200);
      assert.equal(sp.body.tiles[0].name, 'Copernicus_DSM_COG_10_N39_E116_DEM');
      const satp = await postJson(port, '/api/studio/dem-terrain', { action: 'satellite-plan', bbox: BBOX }, token);
      assert.equal(satp.status, 200); assert.ok(satp.body.tileCount >= 1);
      const hfp = await postJson(port, '/api/studio/dem-terrain', { action: 'heightfield', bbox: BBOX, elevationGrid: GRID }, token);
      assert.equal(hfp.status, 200); assert.equal(hfp.body.heightfield.type, 'grid');
      const bad = await postJson(port, '/api/studio/dem-terrain', { action: 'plan', bbox: { minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 } }, token);
      assert.equal(bad.status, 400); assert.equal(bad.body.ok, false);
    } finally { await new Promise((r) => server.close(r)); }
  }
  assert.deepEqual(results[0], results[1], 'CJS and ESM-mirror responses must be identical');
});