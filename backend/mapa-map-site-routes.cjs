'use strict';
/**
 * MAP-A (20270102-ae126): map-site routes (CJS mirror of lib/map-site-selection.js).
 * Pure-JS planning only — never fetches tiles, never exports/caches Google meshes.
 * Keys (amapKey/googleMapsKey) are user-supplied config-center fields, returned masked only.
 */
const EARTH_R = 6378137;
const PI = Math.PI;
const EE = 0.00669342162296594323;
const X_PI = (PI * 3000) / 180;

const GOOGLE_3D_TERMS = [
  '仅通过流式预览（streaming preview）截取参考帧，不导出、不缓存、不离线提取 Google 3D 网格（mesh）数据。',
  '参考帧须带 Google 署名（attribution），用途仅限 AI 生图/生视频的构图与地理连贯参考。',
  '成片不得直接使用 Google 网格渲染（final film must not render Google meshes directly）。',
  '无 googleMapsKey 时仅输出截帧计划（plan-only），不得声称已截帧或已接入谷歌 3D。',
];
const MAP_SITE_KEY_FIELDS = [
  { field: 'amapKey', provider: 'amap', label: '高德地图 Key', storage: 'config-center', secret: true, builtin: false },
  { field: 'googleMapsKey', provider: 'googleMaps', label: '谷歌地图 Key', storage: 'config-center', secret: true, builtin: false },
];

function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function fail(error, extra) { return { ok: false, error, ...(extra || {}) }; }
function fmt(n) { return Number(Number(n).toFixed(7)); }
function round(n, d) { const p = 10 ** d; return Math.round(Number(n) * p) / p; }

function maskKey(key) {
  if (typeof key !== 'string' || !key) return { configured: false, masked: null };
  const tail = key.length >= 4 ? key.slice(-4) : '';
  return { configured: true, masked: tail ? '********' + tail : '********' };
}
function describeMapKeyConfig(input) {
  const src = isPlainObject(input) ? input : {};
  const cfg = isPlainObject(src.config) ? src.config : src;
  const out = {};
  for (const f of MAP_SITE_KEY_FIELDS) {
    const v = cfg[f.field];
    out[f.field] = { ...maskKey(typeof v === 'string' ? v : ''), provider: f.provider, label: f.label, storage: f.storage, builtin: false };
  }
  if (src.hasGoogleMapsKey === true && !out.googleMapsKey.configured) out.googleMapsKey = { configured: true, masked: '********' };
  if (src.hasAmapKey === true && !out.amapKey.configured) out.amapKey = { configured: true, masked: '********' };
  return out;
}
function isInChina(lng, lat) {
  if (!isNum(lng) || !isNum(lat)) return false;
  return !(lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271);
}
function transformLat(x, y) {
  let ret = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
  ret += (20 * Math.sin(y * PI) + 40 * Math.sin(y / 3 * PI)) * 2 / 3;
  ret += (160 * Math.sin(y / 12 * PI) + 320 * Math.sin(y * PI / 30)) * 2 / 3;
  return ret;
}
function transformLng(x, y) {
  let ret = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
  ret += (20 * Math.sin(x * PI) + 40 * Math.sin(x / 3 * PI)) * 2 / 3;
  ret += (150 * Math.sin(x / 12 * PI) + 300 * Math.sin(x / 30 * PI)) * 2 / 3;
  return ret;
}
function delta(lng, lat) {
  let dLat = transformLat(lng - 105, lat - 35);
  let dLng = transformLng(lng - 105, lat - 35);
  const radLat = (lat / 180) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180) / (((EARTH_R * (1 - EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180) / ((EARTH_R / sqrtMagic) * Math.cos(radLat) * PI);
  return { lng: dLng, lat: dLat };
}
function pickLngLat(a, b) {
  if (isPlainObject(a)) {
    const lng = a.lng !== undefined ? a.lng : (a.lon !== undefined ? a.lon : a.longitude);
    const lat = a.lat !== undefined ? a.lat : a.latitude;
    return { lng, lat };
  }
  return { lng: a, lat: b };
}
function validCoord(lng, lat) { return isNum(lng) && isNum(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90; }

function wgs84ToGcj02(a, b) {
  try {
    const { lng, lat } = pickLngLat(a, b);
    if (!validCoord(lng, lat)) return fail('wgs84ToGcj02: lng/lat must be finite numbers in [-180,180]/[-90,90]');
    if (!isInChina(lng, lat)) return { ok: true, lng: fmt(lng), lat: fmt(lat), passthrough: true, system: 'gcj02' };
    const d = delta(lng, lat);
    return { ok: true, lng: fmt(lng + d.lng), lat: fmt(lat + d.lat), passthrough: false, system: 'gcj02' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
function gcj02ToWgs84(a, b) {
  try {
    const { lng, lat } = pickLngLat(a, b);
    if (!validCoord(lng, lat)) return fail('gcj02ToWgs84: lng/lat must be finite numbers in [-180,180]/[-90,90]');
    if (!isInChina(lng, lat)) return { ok: true, lng: fmt(lng), lat: fmt(lat), passthrough: true, system: 'wgs84' };
    let wLng = lng; let wLat = lat;
    for (let i = 0; i < 8; i++) {
      const d = delta(wLng, wLat);
      const nLng = lng - d.lng; const nLat = lat - d.lat;
      if (Math.abs(nLng - wLng) < 1e-9 && Math.abs(nLat - wLat) < 1e-9) { wLng = nLng; wLat = nLat; break; }
      wLng = nLng; wLat = nLat;
    }
    return { ok: true, lng: fmt(wLng), lat: fmt(wLat), passthrough: false, system: 'wgs84' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
function wgs84ToBd09(a, b) {
  try {
    const { lng, lat } = pickLngLat(a, b);
    if (!validCoord(lng, lat)) return fail('wgs84ToBd09: invalid coordinate');
    const g = wgs84ToGcj02(lng, lat); if (!g.ok) return g;
    const x = g.lng; const y = g.lat;
    const z = Math.sqrt(x * x + y * y) + 0.00002 * Math.sin(y * X_PI);
    const theta = Math.atan2(y, x) + 0.000003 * Math.cos(x * X_PI);
    return { ok: true, lng: fmt(z * Math.cos(theta) + 0.0065), lat: fmt(z * Math.sin(theta) + 0.006), passthrough: g.passthrough, system: 'bd09' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
function bd09ToWgs84(a, b) {
  try {
    const { lng, lat } = pickLngLat(a, b);
    if (!validCoord(lng, lat)) return fail('bd09ToWgs84: invalid coordinate');
    const x = lng - 0.0065; const y = lat - 0.006;
    const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * X_PI);
    const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * X_PI);
    const gLng = z * Math.cos(theta); const gLat = z * Math.sin(theta);
    const w = gcj02ToWgs84(gLng, gLat); if (!w.ok) return w;
    return { ok: true, lng: w.lng, lat: w.lat, passthrough: w.passthrough, system: 'wgs84' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
function haversineM(lng1, lat1, lng2, lat2) {
  const rLat1 = (lat1 * PI) / 180; const rLat2 = (lat2 * PI) / 180;
  const dLat = ((lat2 - lat1) * PI) / 180; const dLng = ((lng2 - lng1) * PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.sqrt(h));
}
function bboxMetrics(bbox) {
  const northM = haversineM(bbox.minLng, bbox.minLat, bbox.minLng, bbox.maxLat);
  const southM = haversineM(bbox.maxLng, bbox.minLat, bbox.maxLng, bbox.maxLat);
  const westM = haversineM(bbox.minLng, bbox.minLat, bbox.maxLng, bbox.minLat);
  const eastM = haversineM(bbox.minLng, bbox.maxLat, bbox.maxLng, bbox.maxLat);
  const widthM = round((westM + eastM) / 2, 2);
  const heightM = round((northM + southM) / 2, 2);
  return { widthM, heightM, areaM2: round(widthM * heightM, 2), sideLengthsM: { north: round(northM, 2), south: round(southM, 2), west: round(westM, 2), east: round(eastM, 2) } };
}
function validateBbox(input) {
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
    const m = bboxMetrics(bbox);
    return { ok: true, bbox, center: { lng: fmt((bbox.minLng + bbox.maxLng) / 2), lat: fmt((bbox.minLat + bbox.maxLat) / 2) }, ...m, inChina: isInChina(bbox.minLng, bbox.minLat) || isInChina(bbox.maxLng, bbox.maxLat), system: 'wgs84' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
function bboxFromCenter(input) {
  try {
    if (!isPlainObject(input)) return fail('bboxFromCenter input must be an object');
    const c = isPlainObject(input.center) ? pickLngLat(input.center) : { lng: input.centerLng !== undefined ? input.centerLng : input.lng, lat: input.centerLat !== undefined ? input.centerLat : input.lat };
    const widthM = input.widthM !== undefined ? input.widthM : input.width;
    const heightM = input.heightM !== undefined ? input.heightM : input.height;
    if (!validCoord(c.lng, c.lat)) return fail('center lng/lat must be finite numbers in [-180,180]/[-90,90]');
    if (!isNum(widthM) || widthM <= 0 || widthM > 200000) return fail('widthM must be a positive finite number <= 200000');
    if (!isNum(heightM) || heightM <= 0 || heightM > 200000) return fail('heightM must be a positive finite number <= 200000');
    const latRad = (c.lat * PI) / 180;
    const halfLatDeg = ((heightM / 2) / EARTH_R) * (180 / PI);
    const cosLat = Math.cos(latRad);
    if (Math.abs(cosLat) < 1e-6) return fail('center latitude too close to a pole to derive lng span');
    const halfLngDeg = ((widthM / 2) / (EARTH_R * cosLat)) * (180 / PI);
    const bbox = { minLng: fmt(c.lng - halfLngDeg), minLat: fmt(c.lat - halfLatDeg), maxLng: fmt(c.lng + halfLngDeg), maxLat: fmt(c.lat + halfLatDeg) };
    if (bbox.minLng < -180 || bbox.maxLng > 180 || bbox.minLat < -90 || bbox.maxLat > 90) return fail('derived bbox exceeds valid lng/lat ranges (selection crosses pole/antimeridian)');
    const m = bboxMetrics(bbox);
    return { ok: true, bbox, center: { lng: fmt(c.lng), lat: fmt(c.lat) }, requestedWidthM: widthM, requestedHeightM: heightM, ...m, inChina: isInChina(c.lng, c.lat), system: 'wgs84' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
function numField(o, names, dflt) { for (const n of names) if (isNum(o[n])) return o[n]; return dflt; }
function normKeyframe(k, i) {
  if (!isPlainObject(k)) return null;
  const p = isPlainObject(k.position) ? k.position : k;
  const lng = numField(p, ['lng', 'lon', 'longitude'], NaN);
  const lat = numField(p, ['lat', 'latitude'], NaN);
  if (!validCoord(lng, lat)) return null;
  return {
    idx: i, tSec: numField(k, ['tSec', 'timeSec', 't', 'time'], i),
    lng, lat,
    altitudeM: numField(k, ['altitudeM', 'altM', 'heightM', 'altitude', 'alt'], 100),
    headingDeg: numField(k, ['headingDeg', 'yawDeg', 'heading', 'yaw'], 0),
    pitchDeg: numField(k, ['pitchDeg', 'pitch'], -20),
    rollDeg: numField(k, ['rollDeg', 'roll'], 0),
    label: typeof k.label === 'string' ? k.label : (typeof k.name === 'string' ? k.name : null),
    landmark: typeof k.landmark === 'string' ? k.landmark : null,
  };
}
function catmull(p0, p1, p2, p3, u) {
  const u2 = u * u; const u3 = u2 * u;
  return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 2 * p1 + p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}
function sampleTrajectory(keys, times) {
  const sorted = [...keys].sort((a, b) => a.tSec - b.tSec);
  for (let i = 1; i < sorted.length; i++) {
    let h = sorted[i].headingDeg; const prev = sorted[i - 1].headingDeg;
    while (h - prev > 180) h -= 360; while (h - prev < -180) h += 360;
    sorted[i] = { ...sorted[i], headingDeg: h };
  }
  return times.map((t) => {
    if (t <= sorted[0].tSec) return { ...sorted[0], tSec: t };
    if (t >= sorted[sorted.length - 1].tSec) return { ...sorted[sorted.length - 1], tSec: t };
    let i = 0; while (i < sorted.length - 2 && sorted[i + 1].tSec < t) i++;
    const p1 = sorted[i]; const p2 = sorted[i + 1];
    const span = p2.tSec - p1.tSec || 1; const u = (t - p1.tSec) / span;
    const p0 = sorted[Math.max(0, i - 1)]; const p3 = sorted[Math.min(sorted.length - 1, i + 2)];
    const norm = (v) => ((v % 360) + 360) % 360;
    return {
      ...p1, tSec: t,
      lng: catmull(p0.lng, p1.lng, p2.lng, p3.lng, u),
      lat: catmull(p0.lat, p1.lat, p2.lat, p3.lat, u),
      altitudeM: catmull(p0.altitudeM, p1.altitudeM, p2.altitudeM, p3.altitudeM, u),
      headingDeg: norm(catmull(p0.headingDeg, p1.headingDeg, p2.headingDeg, p3.headingDeg, u)),
      pitchDeg: catmull(p0.pitchDeg, p1.pitchDeg, p2.pitchDeg, p3.pitchDeg, u),
      rollDeg: catmull(p0.rollDeg, p1.rollDeg, p2.rollDeg, p3.rollDeg, u),
    };
  });
}
function planGoogleReferenceFrames(input) {
  try {
    const inp = isPlainObject(input) ? input : {};
    const keyStatus = describeMapKeyConfig(inp);
    const configured = keyStatus.googleMapsKey.configured === true;
    const rawKeys = inp.cameraTrajectory !== undefined ? inp.cameraTrajectory : (inp.keyframes !== undefined ? inp.keyframes : (inp.trajectory !== undefined ? inp.trajectory : (inp.frames !== undefined ? inp.frames : null)));
    const landmarks = Array.isArray(inp.landmarks) ? inp.landmarks : [];
    let samples = [];
    if (Array.isArray(rawKeys) && rawKeys.length) {
      const keys = rawKeys.map(normKeyframe).filter(Boolean);
      if (keys.length !== rawKeys.length || keys.length === 0) return fail('cameraTrajectory/keyframes entries must each have valid lng/lat and finite numeric pose fields');
      const durationSec = numField(inp, ['durationSec', 'duration'], NaN);
      const intervalSec = numField(inp, ['sampleIntervalSec', 'intervalSec'], NaN);
      if (isNum(durationSec) && isNum(intervalSec) && durationSec > 0 && intervalSec > 0) {
        const times = []; for (let t = keys[0].tSec; t <= keys[0].tSec + durationSec + 1e-9; t += intervalSec) times.push(round(t, 3));
        samples = sampleTrajectory(keys, times);
      } else {
        samples = [...keys].sort((a, b) => a.tSec - b.tSec);
      }
    }
    const frames = [];
    let n = 0;
    for (const s of samples) {
      n++;
      frames.push({
        id: 'ref-' + String(n).padStart(3, '0'), tSec: round(s.tSec, 3), purpose: 'AI构图参考',
        camera: { lng: fmt(s.lng), lat: fmt(s.lat), altitudeM: round(s.altitudeM, 2), headingDeg: round(((s.headingDeg % 360) + 360) % 360, 2), pitchDeg: round(s.pitchDeg, 2), rollDeg: round(s.rollDeg, 2) },
        ...(s.label ? { label: s.label } : {}), ...(s.landmark ? { landmark: s.landmark } : {}),
        capture: configured ? 'stream-preview-capture' : 'planned-only',
        attribution: 'Google', terms: GOOGLE_3D_TERMS,
      });
    }
    for (const lm of landmarks) {
      if (!isPlainObject(lm)) continue;
      const p = isPlainObject(lm.position) ? lm.position : lm;
      const lng = numField(p, ['lng', 'lon', 'longitude'], NaN); const lat = numField(p, ['lat', 'latitude'], NaN);
      if (!validCoord(lng, lat)) return fail('landmarks entries must have valid lng/lat');
      n++;
      frames.push({
        id: 'ref-' + String(n).padStart(3, '0'), tSec: isNum(lm.tSec) ? lm.tSec : round(n - 1, 3), purpose: 'AI构图参考',
        camera: { lng: fmt(lng), lat: fmt(lat), altitudeM: isNum(lm.altitudeM) ? lm.altitudeM : 100, headingDeg: isNum(lm.headingDeg) ? lm.headingDeg : 0, pitchDeg: isNum(lm.pitchDeg) ? lm.pitchDeg : -20, rollDeg: 0 },
        landmark: typeof lm.name === 'string' ? lm.name : (typeof lm.landmark === 'string' ? lm.landmark : 'landmark'),
        capture: configured ? 'stream-preview-capture' : 'planned-only',
        attribution: 'Google', terms: GOOGLE_3D_TERMS,
      });
    }
    if (frames.length === 0) return fail('cameraTrajectory/keyframes or landmarks must provide at least one pose');
    return {
      ok: true, engine: 'pure-js', status: configured ? 'ready-to-capture-stream-preview' : 'planned-only',
      degraded: !configured,
      note: configured
        ? '已配置 googleMapsKey（仅脱敏显示）：可按计划在流式预览中逐帧截取 AI 构图参考帧；不导出不缓存网格，成片不直接用谷歌网格渲染。'
        : '未配置 googleMapsKey：仅输出截帧计划（plan-only），未截帧、未接入谷歌 3D。配置用户自备 key 后可按计划流式截帧。',
      frames, frameCount: frames.length, terms: GOOGLE_3D_TERMS, keyStatus,
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
function validateMapSite(input) {
  try {
    const inp = input === undefined ? {} : input;
    if (!isPlainObject(inp)) return fail('input must be an object（地图选址入参须为对象）');
    const system = typeof inp.coordSystem === 'string' ? inp.coordSystem.toLowerCase() : 'wgs84';
    if (!['wgs84', 'gcj02', 'bd09'].includes(system)) return fail('coordSystem must be wgs84|gcj02|bd09');
    const toWgs = (lng, lat) => {
      if (system === 'gcj02') return gcj02ToWgs84(lng, lat);
      if (system === 'bd09') return bd09ToWgs84(lng, lat);
      return { ok: true, lng, lat };
    };
    let sel;
    if (isPlainObject(inp.bbox)) {
      const a = toWgs(inp.bbox.minLng, inp.bbox.minLat); const b = toWgs(inp.bbox.maxLng, inp.bbox.maxLat);
      if (!a.ok) return a; if (!b.ok) return b;
      sel = validateBbox({ minLng: a.lng, minLat: a.lat, maxLng: b.lng, maxLat: b.lat });
    } else {
      const cRaw = isPlainObject(inp.center) ? pickLngLat(inp.center) : { lng: inp.centerLng !== undefined ? inp.centerLng : inp.lng, lat: inp.centerLat !== undefined ? inp.centerLat : inp.lat };
      if (!validCoord(cRaw.lng, cRaw.lat)) return fail('centerLng/centerLat (or bbox) must be provided as finite coordinates');
      const c = toWgs(cRaw.lng, cRaw.lat); if (!c.ok) return c;
      sel = bboxFromCenter({ centerLng: c.lng, centerLat: c.lat, widthM: inp.widthM !== undefined ? inp.widthM : inp.width, heightM: inp.heightM !== undefined ? inp.heightM : inp.height });
    }
    if (!sel.ok) return sel;
    const cl = sel.center;
    const gcj = wgs84ToGcj02(cl.lng, cl.lat);
    const bd = wgs84ToBd09(cl.lng, cl.lat);
    const corners = {
      sw: { lng: sel.bbox.minLng, lat: sel.bbox.minLat }, se: { lng: sel.bbox.maxLng, lat: sel.bbox.minLat },
      ne: { lng: sel.bbox.maxLng, lat: sel.bbox.maxLat }, nw: { lng: sel.bbox.minLng, lat: sel.bbox.maxLat },
    };
    let refPlan = null;
    const wantsRef = inp.cameraTrajectory !== undefined || inp.keyframes !== undefined || inp.trajectory !== undefined || inp.frames !== undefined || inp.landmarks !== undefined || inp.durationSec !== undefined;
    if (wantsRef) {
      refPlan = planGoogleReferenceFrames(inp);
      if (!refPlan.ok) return refPlan;
    }
    const keyStatus = describeMapKeyConfig(inp);
    return {
      ok: true, engine: 'pure-js', system: 'wgs84', inputCoordSystem: system,
      bbox: sel.bbox, center: cl,
      coordinates: {
        wgs84: { lng: cl.lng, lat: cl.lat },
        gcj02: gcj.ok ? { lng: gcj.lng, lat: gcj.lat } : null,
        bd09: bd.ok ? { lng: bd.lng, lat: bd.lat } : null,
      },
      corners, areaM2: sel.areaM2, widthM: sel.widthM, heightM: sel.heightM, sideLengthsM: sel.sideLengthsM,
      inChina: sel.inChina, keyStatus, requiresKey: { amap: !keyStatus.amapKey.configured, googleMaps: !keyStatus.googleMapsKey.configured },
      ...(refPlan ? { referenceFrames: refPlan.frames, googleReferencePlan: refPlan } : {}),
      terms: GOOGLE_3D_TERMS, keyFields: MAP_SITE_KEY_FIELDS,
      summary: '地图选址（WGS84）：bbox=' + JSON.stringify(sel.bbox) + '，面积约' + sel.areaM2 + '㎡（边长宽' + sel.widthM + 'm×高' + sel.heightM + 'm），中心=WGS84(' + cl.lng + ',' + cl.lat + ')。谷歌参考帧仅流式预览截帧作AI构图参考、不导出不缓存网格、成片不直接用谷歌网格渲染；无key时仅出计划。',
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}

function sendJson(res, status, payload) { const b = JSON.stringify(payload); res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(b); }
function readJsonBody(req, maxBytes = 1024 * 1024) { return new Promise((resolve, reject) => { const chunks = []; let total = 0; req.on('data', (c) => { total += c.length; if (total > maxBytes) { reject(Object.assign(new Error('Request body too large'), { status: 413 })); req.destroy(); return; } chunks.push(c); }); req.on('end', () => { const raw = Buffer.concat(chunks).toString('utf8').trim(); if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch (_e) { reject(Object.assign(new Error('Invalid JSON body'), { status: 400 })); } }); req.on('error', (err) => reject(err)); }); }

function createMapaMapSiteRoutes(options = {}) {
  const crypto = require('node:crypto');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;
  function checkCsrf(req) { if (verifyCsrf) return Boolean(verifyCsrf(req)); const provided = String(req.headers['x-dsh-csrf-token'] || ''); if (!csrfToken || !provided) return false; const a = Buffer.from(provided); const b = Buffer.from(csrfToken); if (a.length !== b.length) return false; return crypto.timingSafeEqual(a, b); }
  const mutatingPaths = ['/api/studio/map-site'];
  async function handleRequest(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();
    if (pathname !== '/api/studio/map-site') return false;
    if (method === 'GET') { return sendJson(res, 200, { ok: true, engine: 'pure-js', actions: ['validate', 'reference-frames', 'convert'], keyFields: MAP_SITE_KEY_FIELDS, terms: GOOGLE_3D_TERMS, keyStatus: describeMapKeyConfig(options.config || {}) }), true; }
    if (method === 'POST') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      let result;
      const action = body && body.action;
      if (action === 'validate' || action === undefined) result = validateMapSite(body);
      else if (action === 'reference-frames' || action === 'plan') result = planGoogleReferenceFrames(body);
      else if (action === 'convert') {
        const sys = String(body.system || body.coordSystem || 'wgs84').toLowerCase();
        const c = pickLngLat(body);
        if (!validCoord(c.lng, c.lat)) result = fail('convert: lng/lat must be finite numbers in [-180,180]/[-90,90]');
        else if (sys === 'gcj02') result = gcj02ToWgs84(c);
        else if (sys === 'bd09') result = bd09ToWgs84(c);
        else result = { ok: true, lng: fmt(c.lng), lat: fmt(c.lat), passthrough: !isInChina(c.lng, c.lat), system: 'wgs84', gcj02: wgs84ToGcj02(c), bd09: wgs84ToBd09(c) };
      } else result = { ok: false, error: 'unknown action: ' + String(action) + ' (expected validate|reference-frames|convert)' };
      return sendJson(res, result.ok ? 200 : 400, result), true;
    }
    return false;
  }
  return { name: 'mapa-map-site', MUTATING_PATHS: mutatingPaths, mutatingPaths, handleRequest };
}
module.exports = { GOOGLE_3D_TERMS, MAP_SITE_KEY_FIELDS, maskKey, describeMapKeyConfig, isInChina, wgs84ToGcj02, gcj02ToWgs84, wgs84ToBd09, bd09ToWgs84, validateBbox, bboxFromCenter, bboxMetrics, planGoogleReferenceFrames, validateMapSite, createMapaMapSiteRoutes };
