import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import {
  OPTIONAL_SOURCES, OPTIONAL_SOURCE_IDS, getOptionalSource, termsChecklist,
  planQuotaEstimate, planOptionalSourceRequest, planElevationSampling, planMapOptionalSources,
} from '../lib/map-optional-sources.js';
import { buildHeightfield } from '../lib/dem-terrain.js';
import { heightAt } from '../lib/spline-clearance.js';

const require = createRequire(import.meta.url);
const cjsRoute = require('../../backend/mapd-optional-sources-routes.cjs');
const esmRoute = require('../../backend/mapd-optional-sources-routes.js');
const BBOX = { minLng: 116.398, minLat: 39.911, maxLng: 116.41, maxLat: 39.919 };
const SECRET = 'SECRETKEY-ae129-should-never-leak';

test('source registry: three sources complete with terms/quota/key fields', () => {
  assert.equal(OPTIONAL_SOURCES.length, 3);
  assert.deepEqual([...OPTIONAL_SOURCE_IDS], ['google-elevation', 'google-3d-tiles', 'amap-static']);
  const elev = getOptionalSource('google-elevation');
  const tiles = getOptionalSource('google-3d-tiles');
  const amap = getOptionalSource('amap-static');
  assert.equal(elev.keyConfigKey, 'googleMapsKey'); assert.equal(elev.freeQuota, 5000);
  assert.equal(elev.attribution, 'Google'); assert.equal(elev.builtinKey, false);
  assert.equal(tiles.keyConfigKey, 'googleMapsKey'); assert.equal(tiles.freeQuota, 1000);
  assert.equal(tiles.pricePer1000USD, 6); assert.equal(tiles.streamingOnly, true); assert.equal(tiles.allowsExport, false);
  assert.ok(tiles.priceNote.includes('$6') && tiles.priceNote.includes('1000'));
  assert.ok(tiles.terms.join(' ').includes('禁止导出') && tiles.terms.join(' ').includes('成片') && tiles.terms.join(' ').includes('参考帧'));
  assert.equal(amap.keyConfigKey, 'amapKey');
  assert.ok(amap.terms.join(' ').includes('GCJ-02'));
  assert.ok(amap.terms.join(' ').includes('不可导出结构化'));
  for (const s of OPTIONAL_SOURCES) {
    for (const f of ['id','name','keyConfigKey','freeQuota','priceNote','terms','attribution','degradation']) assert.ok(f in s, s.id+':'+f);
    assert.ok(Array.isArray(s.terms) && s.terms.length >= 3);
    assert.ok(typeof s.degradation === 'string' && s.degradation.includes('planned-only'));
    assert.notEqual(s.builtinKey, true);
  }
  const tc = termsChecklist({});
  assert.equal(tc.ok, true); assert.equal(tc.sources.length, 3);
  assert.ok(tc.sources.find(s => s.sourceId === 'google-3d-tiles').terms.join(' ').includes('流式'));
  assert.ok(JSON.stringify(tc).includes('material-pack') || JSON.stringify(tc).includes('官方'));
});

test('quota estimate: within free / over quota / fee range / samples', () => {
  const e6000 = planQuotaEstimate({ sourceId: 'google-elevation', plannedUsage: 6000 });
  assert.equal(e6000.ok, true); assert.equal(e6000.withinFreeQuota, false);
  assert.equal(e6000.overFreeQuota, 1000); assert.equal(e6000.freeQuota, 5000);
  assert.ok(e6000.suggestions.length >= 1); assert.ok(e6000.summary.includes('6000'));
  const t800 = planQuotaEstimate({ sourceId: 'google-3d-tiles', plannedUsage: 800 });
  assert.equal(t800.ok, true); assert.equal(t800.withinFreeQuota, true); assert.equal(t800.overFreeQuota, 0);
  assert.equal(t800.estimatedFeeUSD, 0);
  const tOver = planQuotaEstimate({ sourceId: 'google-3d-tiles', plannedUsage: 2000 });
  assert.equal(tOver.overFreeQuota, 1000); assert.equal(tOver.estimatedFeeUSD, 6);
  assert.equal(tOver.estimatedFeeRangeUSD.low, 4.8); assert.equal(tOver.estimatedFeeRangeUSD.high, 7.2);
  assert.ok(tOver.priceSourceNote.includes('material-pack') && tOver.priceSourceNote.includes('官方'));
  const used = planQuotaEstimate('google-elevation', 1000, { alreadyUsed: 4500 });
  assert.equal(used.ok, true); assert.equal(used.overFreeQuota, 500);
  const amap = planQuotaEstimate({ sourceId: 'amap-static', plannedUsage: 10 });
  assert.equal(amap.ok, true); assert.equal(amap.freeQuota, null); assert.equal(amap.withinFreeQuota, null);
  assert.ok(amap.suggestions.join(' ').includes('官方'));
  assert.equal(e6000.networkRequestSent, false);
});

test('request plan: no-key degradation, terms-not-acknowledged degradation, redacted endpoint', async () => {
  let fetchCalled = 0;
  const fetchFn = async () => { fetchCalled++; throw new Error('must not be called'); };
  const noKey = planOptionalSourceRequest({ sourceId: 'google-3d-tiles', keyConfigured: false, cameraTrajectoryFrames: [{ center: { lng: 116.4, lat: 39.9 } }] }, { fetchFn });
  assert.equal(noKey.ok, true); assert.equal(noKey.mode, 'planned-only'); assert.equal(noKey.keyConfigured, false);
  assert.equal(noKey.fallback, 'open-data OSM+Copernicus DEM 主线');
  assert.equal(noKey.networkRequestSent, false); assert.equal(noKey.fetchCalled, false);
  const noTerms = planOptionalSourceRequest({ sourceId: 'google-3d-tiles', keyConfigured: true, googleMapsKey: SECRET, termsAcknowledged: false, cameraTrajectoryFrames: [{}] }, { fetchFn });
  assert.equal(noTerms.mode, 'planned-only'); assert.equal(noTerms.reason, 'terms-not-acknowledged');
  assert.ok(!JSON.stringify(noTerms).includes(SECRET));
  const okPlan = planOptionalSourceRequest({ sourceId: 'google-elevation', keyConfigured: true, googleMapsKey: SECRET, termsAcknowledged: true, bbox: BBOX }, { fetchFn });
  assert.equal(okPlan.ok, true); assert.equal(okPlan.mode, 'planned'); assert.equal(okPlan.termsAcknowledged, true);
  assert.ok(okPlan.endpoint.includes('{REDACTED}') || okPlan.endpointTemplate.includes('REDACTED'));
  assert.ok(!JSON.stringify(okPlan).includes(SECRET));
  assert.equal(okPlan.attribution, 'Google');
  assert.ok(okPlan.elevationSamplingPlan && okPlan.elevationSamplingPlan.samplePointCount > 0);
  const okTiles = planOptionalSourceRequest({ sourceId: 'google-3d-tiles', keyConfigured: true, termsAcknowledged: true, cameraTrajectoryFrames: [{ a: 1 }, { a: 2 }] }, { fetchFn });
  assert.equal(okTiles.mode, 'planned'); assert.equal(okTiles.streamingOnly, true); assert.equal(okTiles.allowsExport, false);
  assert.equal(fetchCalled, 0);
  // via config slot (MAP-A googleMapsKey) also counts as configured, still no leak
  const viaCfg = planOptionalSourceRequest({ sourceId: 'amap-static', config: { amapKey: SECRET }, termsAcknowledged: true, plannedUsage: 2 }, { fetchFn });
  assert.equal(viaCfg.mode, 'planned'); assert.ok(!JSON.stringify(viaCfg).includes(SECRET));
  assert.equal(fetchCalled, 0);
});

test('elevation sampling plan converts to MAP-C grid heightfield', () => {
  const s = planElevationSampling({ bbox: BBOX, rows: 5, cols: 6 });
  assert.equal(s.ok, true); assert.equal(s.samplePointCount, 30); assert.equal(s.plannedUsage, 30);
  assert.equal(s.heightfieldPlan.type, 'grid'); assert.deepEqual(s.heightfieldPlan.origin, s.gridHeightfieldFormat.origin);
  assert.ok(s.heightfieldPlan.format.includes('MAP-C') && s.heightfieldPlan.format.includes('dem-terrain'));
  const grid = Array.from({ length: 5 }, (_, r) => Array.from({ length: 6 }, (_, c) => 100 + r * 10 + c));
  const hf = buildHeightfield(grid, { bbox: BBOX });
  assert.equal(hf.ok, true); assert.equal(hf.heightfield.type, 'grid');
  assert.ok(Number.isFinite(heightAt(hf.heightfield, hf.heightfield.origin[0], hf.heightfield.origin[1])));
  const auto = planElevationSampling({ bbox: BBOX });
  assert.equal(auto.ok, true); assert.ok(auto.rows >= 2 && auto.cols >= 2);
});

test('invalid inputs return ok:false and never throw', async () => {
  const bads = [
    () => planQuotaEstimate(null), () => planQuotaEstimate({}),
    () => planQuotaEstimate({ sourceId: 'nope', plannedUsage: 1 }),
    () => planQuotaEstimate({ sourceId: 'google-elevation', plannedUsage: -1 }),
    () => planQuotaEstimate({ sourceId: 'google-elevation', plannedUsage: 1.5 }),
    () => planQuotaEstimate({ sourceId: 'google-elevation', plannedUsage: 'x' }),
    () => planQuotaEstimate({ sourceId: 'google-elevation', plannedUsage: 10, alreadyUsed: -5 }),
    () => planOptionalSourceRequest(null), () => planOptionalSourceRequest({}),
    () => planOptionalSourceRequest({ sourceId: 'nope', keyConfigured: true, termsAcknowledged: true }),
    () => planOptionalSourceRequest({ sourceId: 'google-elevation', keyConfigured: true, termsAcknowledged: true, bbox: { minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 } }),
    () => planOptionalSourceRequest({ sourceId: 'google-3d-tiles', keyConfigured: true, termsAcknowledged: true, cameraTrajectoryFrames: [] }),
    () => planOptionalSourceRequest({ sourceId: 'google-3d-tiles', keyConfigured: true, termsAcknowledged: true, cameraTrajectoryFrames: 'x' }),
    () => planElevationSampling({}),
    () => planElevationSampling({ bbox: BBOX, rows: 1 }),
    () => planElevationSampling({ bbox: BBOX, cellSizeM: -1 }),
    () => planMapOptionalSources('nope'),
    () => planMapOptionalSources({ action: 'bogus' }),
  ];
  for (const fn of bads) {
    let r; assert.doesNotThrow(() => { r = fn(); });
    assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(typeof r.error, 'string');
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

test('CJS and ESM-mirror routes agree; CSRF enforced; GET describes registry; fetchFn never called', async () => {
  const token = 'test-csrf-token-ae129';
  const results = [];
  for (const factory of [cjsRoute.createMapdOptionalSourcesRoutes, esmRoute.createMapdOptionalSourcesRoutes]) {
    assert.equal(typeof factory, 'function');
    let fetchCalled = 0;
    const mod = factory({ csrfToken: token, fetchFn: async () => { fetchCalled++; throw new Error('must not'); } });
    assert.ok(mod.MUTATING_PATHS.includes('/api/studio/map-optional-sources'));
    const server = http.createServer(async (req, res) => {
      const handled = await mod.handleRequest(req, res, new URL(req.url, 'http://127.0.0.1').pathname);
      if (!handled) { res.writeHead(404); res.end('{}'); }
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    try {
      const noCsrf = await postJson(port, '/api/studio/map-optional-sources', { action: 'quota-estimate', sourceId: 'google-elevation', plannedUsage: 6000 }, null);
      assert.equal(noCsrf.status, 403); assert.equal(noCsrf.body.ok, false);
      const q = await postJson(port, '/api/studio/map-optional-sources', { action: 'quota-estimate', sourceId: 'google-elevation', plannedUsage: 6000 }, token);
      assert.equal(q.status, 200); assert.equal(q.body.overFreeQuota, 1000);
      results.push(q.body);
      const getRes = await getJson(port, '/api/studio/map-optional-sources');
      assert.equal(getRes.status, 200); assert.equal(getRes.body.sources.length, 3);
      assert.ok(getRes.body.sources.map(s => s.id).includes('google-3d-tiles'));
      const rp = await postJson(port, '/api/studio/map-optional-sources', { action: 'request-plan', sourceId: 'google-3d-tiles', keyConfigured: false, cameraTrajectoryFrames: [{}] }, token);
      assert.equal(rp.status, 200); assert.equal(rp.body.mode, 'planned-only'); assert.equal(rp.body.networkRequestSent, false);
      const tc = await postJson(port, '/api/studio/map-optional-sources', { action: 'terms-checklist' }, token);
      assert.equal(tc.status, 200); assert.equal(tc.body.sources.length, 3);
      const bad = await postJson(port, '/api/studio/map-optional-sources', { action: 'quota-estimate', sourceId: 'nope', plannedUsage: 1 }, token);
      assert.equal(bad.status, 400); assert.equal(bad.body.ok, false);
      assert.equal(fetchCalled, 0);
    } finally { await new Promise((r) => server.close(r)); }
  }
  assert.deepEqual(results[0], results[1], 'CJS and ESM-mirror responses must be identical');
  // mount order: mapd first (CJS mount)
  const mount = require('../../backend/mount-hw-routes.cjs');
  assert.equal(mount.MOUNT_ORDER[0], 'mapd');
  // module-level fetchFn injection never called, planMapOptionalSources passthrough
  let called = 0;
  const r = planMapOptionalSources({ action: 'request-plan', sourceId: 'google-elevation', keyConfigured: true, termsAcknowledged: true, bbox: BBOX }, { fetchFn: async () => { called++; } });
  assert.equal(r.ok, true); assert.equal(r.mode, 'planned'); assert.equal(called, 0);
});
