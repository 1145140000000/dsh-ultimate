import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import {
  ATTRIBUTION, DEFAULT_OVERPASS_ENDPOINT, normalizeOverpassEndpoint,
  buildOverpassQuery, normalizeBbox, projectLonLat,
  resolveBuildingHeight, parseOverpassElements, buildExtrusionPlan,
  generateBlenderScript, syntheticOverpassData, planOsmWhitemodel,
} from '../lib/osm-whitemodel.js';
import { validateBbox } from '../lib/map-site-selection.js';

const require = createRequire(import.meta.url);
const cjsRoute = require('../../backend/mapb-osm-whitemodel-routes.cjs');
const esmRoute = require('../../backend/mapb-osm-whitemodel-routes.js');

function approx(a, b, tol, msg) { assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' ' + a + ' vs ' + b + ' tol=' + tol); }

const BBOX = { minLng: 116.398, minLat: 39.911, maxLng: 116.41, maxLat: 39.919 };

test('Overpass QL generation: way+relation building, out geom, bbox arg order, endpoint config', () => {
  const q = buildOverpassQuery({ bbox: BBOX });
  assert.equal(q.ok, true);
  assert.ok(q.query.includes('way["building"](39.911,116.398,39.919,116.41)'));
  assert.ok(q.query.includes('relation["building"](39.911,116.398,39.919,116.41)'));
  assert.ok(q.query.includes('out geom'));
  assert.ok(q.query.includes('[out:json]'));
  assert.equal(q.endpoint, DEFAULT_OVERPASS_ENDPOINT);
  assert.equal(q.endpointConfigured, false);
  assert.equal(q.attribution, ATTRIBUTION);
  assert.ok(ATTRIBUTION.includes('OpenStreetMap') && ATTRIBUTION.includes('ODbL'));
  // custom mirror endpoint is honoured, no key is built in
  const q2 = buildOverpassQuery({ bbox: BBOX, overpassEndpoint: 'https://overpass.example.org/api/interpreter' });
  assert.equal(q2.ok, true);
  assert.equal(q2.endpointConfigured, true);
  assert.ok(q2.endpoint.startsWith('https://overpass.example.org/'));
  assert.ok(!JSON.stringify([q, q2]).includes('apikey') && !JSON.stringify([q, q2]).includes('api_key'));
  // invalid endpoints / bbox are ok:false, never throw
  assert.equal(normalizeOverpassEndpoint('ftp://x/y').ok, false);
  assert.equal(normalizeOverpassEndpoint('not a url').ok, false);
  assert.equal(normalizeOverpassEndpoint('https://user:pass@example.org/api').ok, false);
  assert.equal(buildOverpassQuery({ bbox: { minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 } }).ok, false);
  // bbox format matches MAP-A validateBbox output shape
  const a = validateBbox(BBOX);
  assert.equal(a.ok, true);
  const b = normalizeBbox(BBOX);
  assert.equal(b.ok, true);
  assert.deepEqual(b.bbox, a.bbox);
  assert.deepEqual(b.center, a.center);
});

test('height resolution four levels: tag > levels > estimated > default, always labelled', () => {
  assert.deepEqual(
    (() => { const r = resolveBuildingHeight({ building: 'house', height: '12.5' }); return { h: r.heightM, s: r.heightSource }; })(),
    { h: 12.5, s: 'tag' });
  // tag wins over levels, and 'm' suffix / numeric forms parse
  let r = resolveBuildingHeight({ building: 'house', height: '9m', 'building:levels': '9' });
  assert.equal(r.heightM, 9); assert.equal(r.heightSource, 'tag');
  r = resolveBuildingHeight({ building: 'apartments', 'building:levels': '6' });
  assert.equal(r.heightM, 18); assert.equal(r.heightSource, 'levels'); assert.equal(r.levels, 6);
  r = resolveBuildingHeight({ building: 'apartments', 'building:levels': 4 }, { floorHeightM: 3.5 });
  assert.equal(r.heightM, 14); assert.equal(r.heightSource, 'levels');
  // unparsable height falls through to levels
  r = resolveBuildingHeight({ building: 'house', height: 'abc', 'building:levels': '2' });
  assert.equal(r.heightM, 6); assert.equal(r.heightSource, 'levels');
  // type estimates for known types
  for (const [type, h] of [['house', 6], ['apartments', 12], ['office', 15], ['industrial', 7], ['hotel', 15]]) {
    const rr = resolveBuildingHeight({ building: type });
    assert.equal(rr.heightM, h, type); assert.equal(rr.heightSource, 'estimated'); assert.equal(rr.estimatedForType, type);
  }
  // building:yes / unknown type -> honest default
  r = resolveBuildingHeight({ building: 'yes' });
  assert.equal(r.heightM, 6); assert.equal(r.heightSource, 'default');
  r = resolveBuildingHeight({});
  assert.equal(r.heightSource, 'default');
});

test('coordinate projection: bbox centre origin, metres scale correct', () => {
  const center = { lng: 116.404, lat: 39.915 };
  const c = projectLonLat(116.404, 39.915, center);
  assert.equal(c.ok, true); assert.equal(c.x, 0); assert.equal(c.y, 0);
  // 0.001 deg lat ~ 111.32 m
  const n = projectLonLat(116.404, 39.916, center);
  approx(n.y, 111.32, 1.5, 'lat 0.001deg in metres');
  approx(n.x, 0, 0.01, 'same lng x=0');
  // 0.001 deg lng at lat 39.915 ~ 85.4 m (cos scaled)
  const e = projectLonLat(116.405, 39.915, center);
  approx(e.x, 85.4, 1.5, 'lng 0.001deg in metres at 39.9N');
  assert.equal(projectLonLat(999, 0, center).ok, false);
  assert.equal(projectLonLat(116, 39, null).ok, false);
});

test('Overpass parsing + extrusion plan: footprint metrics, vertices, roof, distribution', () => {
  const data = syntheticOverpassData(BBOX);
  const nb = normalizeBbox(BBOX);
  const parsed = parseOverpassElements(data, { bbox: nb.bbox, center: nb.center });
  assert.equal(parsed.ok, true);
  assert.equal(parsed.buildings.length, 6);
  assert.equal(parsed.projection.type, 'equirectangular-local');
  assert.deepEqual(parsed.projection.origin, nb.center);
  const plan = buildExtrusionPlan(parsed.buildings);
  assert.equal(plan.ok, true);
  assert.equal(plan.buildingCount, 6);
  assert.deepEqual(plan.heightSourceDistribution, { tag: 1, levels: 1, estimated: 3, default: 1 });
  assert.ok(plan.totalFootprintM2 > 0);
  assert.equal(plan.maxHeightM, 18); // 6 levels * 3m
  for (const b of plan.buildings) {
    assert.equal(b.vertexCount, 4);
    assert.ok(b.areaM2 > 0 && b.perimeterM > 0);
    assert.ok(b.bboxM && b.bboxM.maxX > b.bboxM.minX && b.bboxM.maxY > b.bboxM.minY);
    assert.ok(isFinite(b.centroidM.x) && isFinite(b.centroidM.y));
    // centroid inside bbox
    assert.ok(b.centroidM.x >= b.bboxM.minX - 0.01 && b.centroidM.x <= b.bboxM.maxX + 0.01);
    approx(b.areaM2, (b.bboxM.maxX - b.bboxM.minX) * (b.bboxM.maxY - b.bboxM.minY), 1.0, 'rect footprint area = bbox area');
  }
  assert.equal(plan.buildings[0].roofShape, 'gabled'); // roof:shape tag honoured
  assert.equal(plan.buildings[0].heightSource, 'tag');
  assert.equal(plan.buildings[1].heightSource, 'levels');
  assert.equal(plan.buildings[4].heightSource, 'default'); // building:yes
  // sorry-like degenerate element is skipped, not crashed
  const messy = parseOverpassElements({ elements: [
    { type: 'node', id: 1, tags: { building: 'yes' }, lat: 39.91, lon: 116.40 },
    { type: 'way', id: 2, tags: { building: 'house' }, geometry: [{ lat: 39.91, lon: 116.40 }, { lat: 39.91, lon: 116.401 }] },
    null, 'junk',
  ] }, { bbox: nb.bbox, center: nb.center });
  assert.equal(messy.ok, true);
  assert.equal(messy.buildings.length, 0);
  assert.ok(messy.skippedCount >= 3);
});

test('Blender script: bpy runnable shape, white material, ODbL attribution, per-building data', () => {
  const nb = normalizeBbox(BBOX);
  const parsed = parseOverpassElements(syntheticOverpassData(BBOX), { bbox: nb.bbox, center: nb.center });
  const plan = buildExtrusionPlan(parsed.buildings);
  const bl = generateBlenderScript(plan, {});
  assert.equal(bl.ok, true);
  const s = bl.script;
  assert.ok(s.includes('import bpy'));
  assert.ok(s.includes('from_pydata'));
  assert.ok(s.includes('OSMWhiteModel'));
  assert.ok(s.includes('OpenStreetMap') && s.includes('ODbL'), 'attribution comment present');
  assert.ok(s.includes('attribution'));
  assert.ok(s.includes('building-001') && s.includes('"heightSource": "tag"'));
  assert.ok(s.includes('"gabled"'));
  assert.ok(s.includes('blenderRender: false'));
  assert.equal(bl.buildingCount, 6);
  assert.ok(bl.lineCount > 20);
  assert.equal(s.split('\n').filter(Boolean).length >= 20, true);
});

test('synthetic honest degradation: no data labelled synthetic, real data not mislabelled', async () => {
  const synth = await planOsmWhitemodel({ synthetic: true, bbox: BBOX });
  assert.equal(synth.ok, true);
  assert.equal(synth.synthetic, true);
  assert.equal(synth.source, 'synthetic-sample');
  assert.equal(synth.syntheticSampleCount, synth.buildingCount);
  assert.equal(synth.blenderRender, false);
  assert.equal(synth.attribution, ATTRIBUTION);
  assert.ok(synth.note.includes('合成样本'));
  assert.ok(synth.overpassQuery.includes('out geom'));
  assert.equal(synth.buildingCount, 6);
  // no input at all -> still honest synthetic with default demo bbox
  const dflt = await planOsmWhitemodel({});
  assert.equal(dflt.ok, true); assert.equal(dflt.synthetic, true); assert.equal(dflt.defaultBboxUsed, true);
  // provided real data -> synthetic:false
  const real = await planOsmWhitemodel({ bbox: BBOX, osmData: syntheticOverpassData(BBOX) });
  assert.equal(real.ok, true); assert.equal(real.synthetic, false); assert.equal(real.source, 'provided-data');
  // injected fetchFn success -> live source, not synthetic
  const liveOk = await planOsmWhitemodel({ bbox: BBOX, live: true }, { fetchFn: async (url, init) => {
    assert.ok(String(url).includes('overpass'));
    assert.ok(String(init.body).includes('out%20geom') || String(init.body).includes('building'));
    return { ok: true, status: 200, json: async () => syntheticOverpassData(BBOX) };
  } });
  assert.equal(liveOk.ok, true); assert.equal(liveOk.synthetic, false); assert.equal(liveOk.source, 'overpass-live');
  // injected fetchFn failure -> honest synthetic degradation with fetchError, never pretends live
  const liveBad = await planOsmWhitemodel({ bbox: BBOX, live: true }, { fetchFn: async () => { throw new Error('network down'); } });
  assert.equal(liveBad.ok, true); assert.equal(liveBad.synthetic, true); assert.equal(liveBad.source, 'synthetic-sample');
  assert.ok(String(liveBad.fetchError).includes('network down'));
});

test('invalid inputs return ok:false and never throw', async () => {
  const bads = [
    () => normalizeBbox(null), () => normalizeBbox('x'), () => normalizeBbox([]),
    () => normalizeBbox({ minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 }),
    () => normalizeBbox({ minLng: 117, minLat: 39, maxLng: 116, maxLat: 40 }),
    () => normalizeBbox({ minLng: 116, minLat: 40, maxLng: 117, maxLat: 39 }),
    () => normalizeBbox({ minLng: 116, minLat: 39, maxLng: 116, maxLat: 40 }),
    () => buildOverpassQuery({}), () => buildOverpassQuery({ bbox: BBOX, overpassEndpoint: 'ftp://x' }),
    () => parseOverpassElements(null, { bbox: BBOX }), () => parseOverpassElements({ elements: 'no' }, { bbox: BBOX }),
    () => parseOverpassElements(syntheticOverpassData(BBOX), {}),
    () => projectLonLat(NaN, 0, { lng: 116, lat: 39 }),
  ];
  for (const fn of bads) {
    let r; assert.doesNotThrow(() => { r = fn(); });
    assert.equal(r.ok, false, JSON.stringify(r));
    assert.equal(typeof r.error, 'string');
  }
  const asyncBads = [
    () => planOsmWhitemodel('nope'), () => planOsmWhitemodel([]),
    () => planOsmWhitemodel({ bbox: { minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 } }),
    () => planOsmWhitemodel({ bbox: BBOX, floorHeightM: 99 }),
    () => planOsmWhitemodel({ bbox: BBOX, osmData: { nope: 1 } }),
    () => planOsmWhitemodel({ bbox: BBOX, overpassEndpoint: 'javascript:alert(1)' }),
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
  const token = 'test-csrf-token-ae127';
  const payload = { action: 'plan', synthetic: true, bbox: BBOX };
  const results = [];
  for (const factory of [cjsRoute.createMapbOsmWhitemodelRoutes, esmRoute.createMapbOsmWhitemodelRoutes]) {
    assert.equal(typeof factory, 'function');
    const mod = factory({ csrfToken: token });
    assert.ok(mod.MUTATING_PATHS.includes('/api/studio/osm-whitemodel'));
    const server = http.createServer(async (req, res) => {
      const handled = await mod.handleRequest(req, res, new URL(req.url, 'http://127.0.0.1').pathname);
      if (!handled) { res.writeHead(404); res.end('{}'); }
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    try {
      const noCsrf = await postJson(port, '/api/studio/osm-whitemodel', payload, null);
      assert.equal(noCsrf.status, 403); assert.equal(noCsrf.body.ok, false);
      const okRes = await postJson(port, '/api/studio/osm-whitemodel', payload, token);
      assert.equal(okRes.status, 200, JSON.stringify(okRes.body).slice(0, 400));
      assert.equal(okRes.body.ok, true);
      assert.equal(okRes.body.synthetic, true);
      assert.equal(okRes.body.blenderRender, false);
      assert.equal(okRes.body.attribution, ATTRIBUTION);
      results.push(okRes.body);
      const getRes = await getJson(port, '/api/studio/osm-whitemodel');
      assert.equal(getRes.status, 200);
      assert.ok(getRes.body.attribution.includes('ODbL'));
      assert.equal(getRes.body.blenderRender, false);
      assert.deepEqual(getRes.body.heightSources, ['tag', 'levels', 'estimated', 'default']);
      const qp = await postJson(port, '/api/studio/osm-whitemodel', { action: 'query-plan', bbox: BBOX }, token);
      assert.equal(qp.status, 200);
      assert.ok(qp.body.query.includes('out geom'));
      const bad = await postJson(port, '/api/studio/osm-whitemodel', { action: 'plan', bbox: { minLng: 999, minLat: 0, maxLng: 1, maxLat: 1 } }, token);
      assert.equal(bad.status, 400); assert.equal(bad.body.ok, false);
    } finally { await new Promise((r) => server.close(r)); }
  }
  assert.deepEqual(results[0], results[1], 'CJS and ESM-mirror responses must be identical');
});
