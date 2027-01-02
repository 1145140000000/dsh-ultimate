
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import {
  GOOGLE_3D_TERMS, MAP_SITE_KEY_FIELDS, maskKey, describeMapKeyConfig,
  wgs84ToGcj02, gcj02ToWgs84, wgs84ToBd09, bd09ToWgs84, isInChina,
  bboxFromCenter, validateBbox, validateMapSite, planGoogleReferenceFrames,
} from '../lib/map-site-selection.js';

const require = createRequire(import.meta.url);
const cjsRoute = require('../../backend/mapa-map-site-routes.cjs');
const esmRoute = require('../../backend/mapa-map-site-routes.js');

function approx(a, b, tol, msg) { assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' ' + a + ' vs ' + b + ' tol=' + tol); }

test('GCJ02 roundtrip error is tiny (Beijing & Shanghai)', () => {
  for (const p of [{ lng: 116.404, lat: 39.915 }, { lng: 121.4737, lat: 31.2304 }, { lng: 113.2644, lat: 23.1291 }]) {
    const g = wgs84ToGcj02(p);
    assert.equal(g.ok, true); assert.equal(g.passthrough, false);
    assert.ok(Math.abs(g.lng - p.lng) > 0.0001, 'GCJ02 offset applied in China');
    const back = gcj02ToWgs84(g);
    assert.equal(back.ok, true);
    approx(back.lng, p.lng, 1e-5, 'lng roundtrip');
    approx(back.lat, p.lat, 1e-5, 'lat roundtrip');
  }
});

test('outside China is passthrough both ways', () => {
  for (const p of [{ lng: -74.006, lat: 40.7128 }, { lng: 139.767, lat: 35.681 }, { lng: 2.3522, lat: 48.8566 }]) {
    assert.equal(isInChina(p.lng, p.lat), false);
    const g = wgs84ToGcj02(p);
    assert.equal(g.ok, true); assert.equal(g.passthrough, true);
    assert.equal(g.lng, p.lng); assert.equal(g.lat, p.lat);
    const w = gcj02ToWgs84(p);
    assert.equal(w.passthrough, true); assert.equal(w.lng, p.lng); assert.equal(w.lat, p.lat);
  }
  assert.equal(isInChina(116.404, 39.915), true);
});

test('BD09 optional roundtrip stays close', () => {
  const p = { lng: 116.404, lat: 39.915 };
  const b = wgs84ToBd09(p);
  assert.equal(b.ok, true); assert.equal(b.system, 'bd09');
  const back = bd09ToWgs84(b);
  assert.equal(back.ok, true);
  approx(back.lng, p.lng, 1e-4, 'bd09 lng roundtrip');
  approx(back.lat, p.lat, 1e-4, 'bd09 lat roundtrip');
});

test('bbox from center: size, area and side lengths', () => {
  const r = bboxFromCenter({ centerLng: 116.404, centerLat: 39.915, widthM: 1000, heightM: 800 });
  assert.equal(r.ok, true);
  assert.ok(r.bbox.minLng < 116.404 && r.bbox.maxLng > 116.404);
  assert.ok(r.bbox.minLat < 39.915 && r.bbox.maxLat > 39.915);
  approx(r.widthM, 1000, 2, 'widthM');
  approx(r.heightM, 800, 2, 'heightM');
  approx(r.areaM2, 800000, 2000, 'areaM2');
  approx(r.sideLengthsM.north, 800, 2, 'north side');
  approx(r.sideLengthsM.west, 1000, 3, 'west side');
  assert.equal(r.inChina, true);
});

test('bbox direct input validation and metrics', () => {
  const r = validateBbox({ minLng: 116.39, minLat: 39.9, maxLng: 116.42, maxLat: 39.93 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.center, { lng: 116.405, lat: 39.915 });
  assert.ok(r.areaM2 > 8000000 && r.areaM2 < 9000000, 'area=' + r.areaM2);
  assert.equal(validateBbox({ minLng: 117, minLat: 39, maxLng: 116, maxLat: 40 }).ok, false);
  assert.equal(validateBbox({ minLng: 116, minLat: 40, maxLng: 117, maxLat: 39 }).ok, false);
  assert.equal(validateBbox({ minLng: 116, minLat: 39, maxLng: 116, maxLat: 40 }).ok, false);
});

test('validateMapSite: GCJ02 input normalized to same WGS84 bbox, dual coords present', () => {
  const w = validateMapSite({ centerLng: 116.404, centerLat: 39.915, widthM: 1000, heightM: 800, coordSystem: 'wgs84' });
  assert.equal(w.ok, true);
  const g = wgs84ToGcj02({ lng: 116.404, lat: 39.915 });
  const gc = validateMapSite({ centerLng: g.lng, centerLat: g.lat, widthM: 1000, heightM: 800, coordSystem: 'gcj02' });
  assert.equal(gc.ok, true);
  approx(gc.bbox.minLng, w.bbox.minLng, 1e-5, 'gcj-normalized minLng');
  approx(gc.bbox.maxLng, w.bbox.maxLng, 1e-5, 'gcj-normalized maxLng');
  assert.equal(w.coordinates.gcj02.lng, g.lng);
  assert.ok(w.coordinates.bd09 && w.coordinates.bd09.lng !== w.coordinates.wgs84.lng);
  assert.ok(w.corners && w.corners.ne && w.corners.sw);
  assert.ok(w.summary.includes('WGS84'));
  assert.equal(w.keyStatus.googleMapsKey.builtin, false);
  assert.equal(w.keyStatus.amapKey.configured, false);
});

test('google reference frame plan: spline sampling, landmarks, terms', () => {
  const r = planGoogleReferenceFrames({
    cameraTrajectory: [
      { tSec: 0, lng: 116.40, lat: 39.91, altitudeM: 120, headingDeg: 350, pitchDeg: -25, label: 'start' },
      { tSec: 10, lng: 116.41, lat: 39.92, altitudeM: 180, headingDeg: 10, pitchDeg: -15, label: 'end' },
    ],
    durationSec: 10, sampleIntervalSec: 5,
    landmarks: [{ name: 'tower', lng: 116.405, lat: 39.915 }],
  });
  assert.equal(r.ok, true);
  assert.equal(r.status, 'planned-only'); // no key -> honest degradation
  assert.equal(r.degraded, true);
  assert.equal(r.frames.length, 4); // 3 sampled + 1 landmark
  assert.deepEqual(r.frames.map((f) => f.tSec).slice(0, 3), [0, 5, 10]);
  for (const f of r.frames) {
    assert.equal(f.purpose, 'AI构图参考');
    assert.equal(f.capture, 'planned-only');
    assert.equal(f.attribution, 'Google');
    assert.ok(isFinite(f.camera.lng) && isFinite(f.camera.headingDeg));
  }
  // heading unwraps across 360 (350 -> 10 passes through 0/360, not backwards)
  const mid = r.frames[1];
  assert.ok(mid.camera.headingDeg >= 340 || mid.camera.headingDeg <= 20, 'heading mid=' + mid.camera.headingDeg);
  const joined = GOOGLE_3D_TERMS.join(' ');
  assert.ok(joined.includes('不导出') && joined.includes('不缓存'));
  assert.ok(joined.includes('署名'));
  assert.ok(joined.includes('成片不得直接使用 Google 网格渲染'));
  assert.ok(r.note.includes('仅输出截帧计划') || r.note.includes('plan-only'));
});

test('google reference frame plan with user key: ready, key only masked', () => {
  const secret = 'AIzaTESTKEY1234';
  const r = planGoogleReferenceFrames({ googleMapsKey: secret, cameraTrajectory: [{ tSec: 0, lng: 116.40, lat: 39.91 }] });
  assert.equal(r.ok, true);
  assert.equal(r.status, 'ready-to-capture-stream-preview');
  assert.equal(r.degraded, false);
  assert.equal(r.frames[0].capture, 'stream-preview-capture');
  assert.equal(r.keyStatus.googleMapsKey.masked, '********1234');
  assert.ok(!JSON.stringify(r).includes(secret), 'raw key must never echo');
  assert.equal(maskKey('').configured, false);
  assert.equal(maskKey('abc').masked, '********');
  assert.equal(describeMapKeyConfig({ amapKey: 'amapSECRET99' }).amapKey.masked, '********ET99');
  assert.ok(MAP_SITE_KEY_FIELDS.some((f) => f.field === 'amapKey' && f.builtin === false));
  assert.ok(MAP_SITE_KEY_FIELDS.some((f) => f.field === 'googleMapsKey' && f.builtin === false));
});

test('validateMapSite embeds reference plan only when trajectory/landmarks given', () => {
  const base = { centerLng: 116.404, centerLat: 39.915, widthM: 1000, heightM: 800 };
  const noRef = validateMapSite(base);
  assert.equal(noRef.ok, true); assert.equal(noRef.referenceFrames, undefined);
  const withRef = validateMapSite({ ...base, cameraTrajectory: [{ tSec: 0, lng: 116.40, lat: 39.91 }], durationSec: 0 });
  assert.equal(withRef.ok, true);
  assert.ok(Array.isArray(withRef.referenceFrames) && withRef.referenceFrames.length >= 1);
});

test('invalid inputs return ok:false and never throw', () => {
  const bads = [
    () => validateMapSite(null === null ? { centerLng: 999, centerLat: 0, widthM: 10, heightM: 10 } : {}),
    () => validateMapSite({ centerLng: 116, centerLat: 39, widthM: -5, heightM: 10 }),
    () => validateMapSite({ centerLng: 116, centerLat: 39, widthM: 10 }),
    () => validateMapSite({ centerLng: 116, centerLat: 39, widthM: 10, heightM: 10, coordSystem: 'epsg3857' }),
    () => validateMapSite({ bbox: { minLng: 999, minLat: 0, maxLng: 1000, maxLat: 1 } }),
    () => validateMapSite('nope'), () => validateMapSite([]), () => bboxFromCenter({}),
    () => bboxFromCenter({ centerLng: 'x', centerLat: 1, widthM: 1, heightM: 1 }),
    () => bboxFromCenter({ centerLng: 0, centerLat: 90, widthM: 100, heightM: 100 }),
    () => validateBbox(null), () => validateBbox({ minLng: 0, minLat: 0, maxLng: 0, maxLat: 1 }),
    () => wgs84ToGcj02({ lng: NaN, lat: 0 }), () => gcj02ToWgs84(999, 0),
    () => wgs84ToBd09({}), () => bd09ToWgs84('x', 1),
    () => planGoogleReferenceFrames({}), () => planGoogleReferenceFrames({ cameraTrajectory: [] }),
    () => planGoogleReferenceFrames({ cameraTrajectory: [{ lng: 999, lat: 0 }] }),
    () => planGoogleReferenceFrames({ landmarks: [{ name: 'x' }] }),
  ];
  for (const fn of bads) {
    let r; assert.doesNotThrow(() => { r = fn(); });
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

test('CJS and ESM-mirror routes agree; CSRF enforced; GET describes terms+keyFields', async () => {
  const token = 'test-csrf-token-ae126';
  const payload = { action: 'validate', centerLng: 116.404, centerLat: 39.915, widthM: 1000, heightM: 800, cameraTrajectory: [{ tSec: 0, lng: 116.40, lat: 39.91 }] };
  const results = [];
  for (const factory of [cjsRoute.createMapaMapSiteRoutes, esmRoute.createMapaMapSiteRoutes]) {
    assert.equal(typeof factory, 'function');
    const mod = factory({ csrfToken: token });
    assert.ok(mod.MUTATING_PATHS.includes('/api/studio/map-site'));
    const server = http.createServer(async (req, res) => {
      const handled = await mod.handleRequest(req, res, new URL(req.url, 'http://127.0.0.1').pathname);
      if (!handled) { res.writeHead(404); res.end('{}'); }
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    try {
      const noCsrf = await postJson(port, '/api/studio/map-site', payload, null);
      assert.equal(noCsrf.status, 403); assert.equal(noCsrf.body.ok, false);
      const okRes = await postJson(port, '/api/studio/map-site', payload, token);
      assert.equal(okRes.status, 200, JSON.stringify(okRes.body));
      assert.equal(okRes.body.ok, true);
      results.push(okRes.body);
      const getRes = await getJson(port, '/api/studio/map-site');
      assert.equal(getRes.status, 200);
      assert.ok(getRes.body.keyFields.some((f) => f.field === 'amapKey'));
      assert.ok(getRes.body.terms.join(' ').includes('不导出'));
      const bad = await postJson(port, '/api/studio/map-site', { action: 'validate', centerLng: 999, widthM: -1, heightM: 1 }, token);
      assert.equal(bad.status, 400); assert.equal(bad.body.ok, false);
      const conv = await postJson(port, '/api/studio/map-site', { action: 'convert', system: 'gcj02', lng: 116.4102446, lat: 39.9164043 }, token);
      assert.equal(conv.status, 200); approx(conv.body.lng, 116.404, 1e-4, 'convert gcj->wgs');
    } finally { await new Promise((r) => server.close(r)); }
  }
  assert.deepEqual(results[0], results[1], 'CJS and ESM-mirror responses must be identical');
});
