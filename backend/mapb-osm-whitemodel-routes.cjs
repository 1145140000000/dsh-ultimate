'use strict';
/**
 * MAP-B (20270102-ae127): OSM whitemodel routes (CJS mirror of lib/osm-whitemodel.js).
 * GET describes the Overpass plan config; POST plans a white model from provided
 * Overpass JSON, an injected/live fetch, or honest synthetic degradation.
 * blenderRender:false always; ODbL attribution always present. No key built in.
 */
const EARTH_R = 6378137;
const PI = Math.PI;

const ATTRIBUTION = '© OpenStreetMap contributors（ODbL 1.0 开放数据）';
const OSM_ATTRIBUTION = ATTRIBUTION;
const DEFAULT_OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
const DEFAULT_FLOOR_HEIGHT_M = 3;
const DEFAULT_HEIGHT_M = 6;
const DEFAULT_DEMO_BBOX = Object.freeze({ minLng: 116.398, minLat: 39.911, maxLng: 116.41, maxLat: 39.919 });

const BUILDING_TYPE_HEIGHT_ESTIMATES = Object.freeze({
  house: 6, detached: 6, bungalow: 4.5, terrace: 7.5, residential: 9,
  apartments: 12, apartment: 12, condominium: 12, dormitory: 9,
  office: 15, commercial: 8, retail: 5, industrial: 7, warehouse: 6,
  factory: 8, school: 7, university: 9, hospital: 14, church: 15,
  hotel: 15, civic: 10, public: 9, train_station: 12, parking: 6,
  garage: 3.5, barn: 5, farm: 5, greenhouse: 4, mosque: 12, synagogue: 10,
  palace: 12, castle: 18, tower: 30, stadium: 20, hospital: 14,
});

function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function fail(error, extra) { return { ok: false, error, ...(extra || {}) }; }
function fmt(n) { return Number(Number(n).toFixed(7)); }
function round(n, d) { const p = 10 ** d; return Math.round(Number(n) * p) / p; }
function validCoord(lng, lat) { return isNum(lng) && isNum(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90; }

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
    return { ok: true, bbox, center: { lng: fmt((bbox.minLng + bbox.maxLng) / 2), lat: fmt((bbox.minLat + bbox.maxLat) / 2) }, system: 'wgs84' };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}

// --- Overpass query plan ----------------------------------------------------
function normalizeOverpassEndpoint(input) {
  if (input === undefined || input === null || input === '') return { ok: true, endpoint: DEFAULT_OVERPASS_ENDPOINT, configured: false };
  if (typeof input !== 'string') return fail('overpassEndpoint must be a string URL');
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, endpoint: DEFAULT_OVERPASS_ENDPOINT, configured: false };
  let u;
  try { u = new URL(trimmed); } catch (e) { return fail('overpassEndpoint is not a valid URL: ' + trimmed); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return fail('overpassEndpoint must use http(s)');
  if (u.username || u.password) return fail('overpassEndpoint must not embed credentials');
  return { ok: true, endpoint: u.href, configured: true };
}

function buildOverpassQuery(input) {
  try {
    const inp = isPlainObject(input) ? input : {};
    const nb = normalizeBbox(inp.bbox);
    if (!nb.ok) return nb;
    const ep = normalizeOverpassEndpoint(inp.overpassEndpoint !== undefined ? inp.overpassEndpoint : inp.endpoint);
    if (!ep.ok) return ep;
    const b = nb.bbox;
    const bboxArg = b.minLat + ',' + b.minLng + ',' + b.maxLat + ',' + b.maxLng;
    const timeout = isNum(inp.timeoutSec) && inp.timeoutSec > 0 ? Math.min(120, Math.floor(inp.timeoutSec)) : 25;
    const query = '[out:json][timeout:' + timeout + '];\n(\n  way["building"](' + bboxArg + ');\n  relation["building"](' + bboxArg + ');\n);\nout geom;';
    return { ok: true, query, endpoint: ep.endpoint, endpointConfigured: ep.configured, bbox: b, center: nb.center, attribution: ATTRIBUTION };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const planOverpassQuery = buildOverpassQuery;

// --- projection: lon/lat -> local metres (bbox centre origin, equirectangular)
function projectLonLat(lng, lat, center) {
  if (!validCoord(lng, lat) || !isPlainObject(center) || !validCoord(center.lng, center.lat)) return fail('projectLonLat: invalid lng/lat or center');
  const cosLat = Math.cos((center.lat * PI) / 180);
  return {
    ok: true,
    x: round(((lng - center.lng) * PI / 180) * EARTH_R * cosLat, 2),
    y: round(((lat - center.lat) * PI / 180) * EARTH_R, 2),
  };
}
const lonLatToLocalM = projectLonLat;

// --- height resolution: tag > levels > type estimate > default --------------
function parseNumericTag(v) {
  if (isNum(v)) return v;
  if (typeof v !== 'string') return NaN;
  const m = v.trim().replace(/\s*m$/i, '');
  const n = parseFloat(m);
  return Number.isFinite(n) ? n : NaN;
}
function resolveBuildingHeight(tags, opts) {
  const t = isPlainObject(tags) ? tags : {};
  const o = isPlainObject(opts) ? opts : {};
  const floorHeightM = isNum(o.floorHeightM) ? o.floorHeightM : DEFAULT_FLOOR_HEIGHT_M;
  const h = parseNumericTag(t.height !== undefined ? t.height : t['building:height']);
  if (Number.isFinite(h) && h > 0 && h <= 1000) return { heightM: round(h, 2), heightSource: 'tag', rawHeightTag: t.height !== undefined ? t.height : t['building:height'] };
  const levels = parseNumericTag(t['building:levels']);
  if (Number.isFinite(levels) && levels > 0 && levels <= 200) return { heightM: round(levels * floorHeightM, 2), heightSource: 'levels', levels: round(levels, 2) };
  const type = typeof t.building === 'string' ? t.building.trim().toLowerCase() : '';
  if (type && Object.prototype.hasOwnProperty.call(BUILDING_TYPE_HEIGHT_ESTIMATES, type)) {
    return { heightM: BUILDING_TYPE_HEIGHT_ESTIMATES[type], heightSource: 'estimated', estimatedForType: type };
  }
  return { heightM: DEFAULT_HEIGHT_M, heightSource: 'default' };
}
const parseBuildingHeight = resolveBuildingHeight;

// --- geometry helpers --------------------------------------------------------
function polygonMetrics(pts) {
  // pts: [{x,y}] without duplicated closing point
  let area2 = 0; let cx = 0; let cy = 0; let perimeter = 0;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i]; const q = pts[(i + 1) % n];
    const cross = p.x * q.y - q.x * p.y;
    area2 += cross; cx += (p.x + q.x) * cross; cy += (p.y + q.y) * cross;
    perimeter += Math.hypot(q.x - p.x, q.y - p.y);
    if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y;
  }
  const signedArea = area2 / 2;
  let centroid;
  if (Math.abs(signedArea) > 1e-9) centroid = { x: round(cx / (6 * signedArea), 2), y: round(cy / (6 * signedArea), 2) };
  else {
    let sx = 0, sy = 0; for (const p of pts) { sx += p.x; sy += p.y; }
    centroid = { x: round(sx / n, 2), y: round(sy / n, 2) };
  }
  return {
    areaM2: round(Math.abs(signedArea), 2),
    perimeterM: round(perimeter, 2),
    centroidM: centroid,
    bboxM: { minX: round(minX, 2), minY: round(minY, 2), maxX: round(maxX, 2), maxY: round(maxY, 2) },
  };
}
function cleanRing(lonLatPts) {
  const out = [];
  for (const p of lonLatPts) {
    if (!p || !validCoord(p.lng, p.lat)) continue;
    const last = out[out.length - 1];
    if (last && last.lng === p.lng && last.lat === p.lat) continue;
    out.push(p);
  }
  if (out.length > 1 && out[0].lng === out[out.length - 1].lng && out[0].lat === out[out.length - 1].lat) out.pop();
  return out;
}
function ringFromGeometry(geom) {
  if (!Array.isArray(geom)) return [];
  const pts = [];
  for (const g of geom) {
    if (!isPlainObject(g)) continue;
    const lng = g.lon !== undefined ? g.lon : g.lng;
    const lat = g.lat;
    if (validCoord(lng, lat)) pts.push({ lng, lat });
  }
  return pts;
}

// --- Overpass JSON parsing ----------------------------------------------------
function parseOverpassElements(data, opts) {
  try {
    const o = isPlainObject(opts) ? opts : {};
    const nb = o.center && validCoord(o.center.lng, o.center.lat) && o.bbox
      ? { ok: true, center: o.center, bbox: o.bbox }
      : normalizeBbox(o.bbox);
    if (!nb.ok) return nb;
    if (!isPlainObject(data) || !Array.isArray(data.elements)) return fail('Overpass data must be an object with an elements array');
    const center = nb.center;
    const buildings = [];
    let skipped = 0;
    for (const el of data.elements) {
      if (!isPlainObject(el)) { skipped++; continue; }
      const tags = isPlainObject(el.tags) ? el.tags : {};
      const isBuilding = el.type === 'relation' ? (tags.building !== undefined) : (tags.building !== undefined || el.type === 'way');
      if (!isBuilding) { skipped++; continue; }
      let ring = [];
      if (Array.isArray(el.geometry)) ring = ringFromGeometry(el.geometry);
      else if (Array.isArray(el.members)) {
        // relation: use the largest member ring as the footprint outline
        let best = [];
        for (const m of el.members) {
          if (isPlainObject(m) && Array.isArray(m.geometry)) { const r = ringFromGeometry(m.geometry); if (r.length > best.length) best = r; }
        }
        ring = best;
      } else if (el.type === 'node') { skipped++; continue; }
      ring = cleanRing(ring);
      if (ring.length < 3) { skipped++; continue; }
      const local = ring.map((p) => { const pr = projectLonLat(p.lng, p.lat, center); return { x: pr.x, y: pr.y }; });
      const hr = resolveBuildingHeight(tags, o);
      buildings.push({
        osmType: el.type, osmId: el.id !== undefined ? el.id : null,
        buildingType: typeof tags.building === 'string' ? tags.building : null,
        tags,
        footprintLonLat: ring.map((p) => ({ lng: p.lng, lat: p.lat })),
        footprintM: local,
        heightM: hr.heightM, heightSource: hr.heightSource,
        ...(hr.levels !== undefined ? { levels: hr.levels } : {}),
        ...(hr.estimatedForType ? { estimatedForType: hr.estimatedForType } : {}),
        roofShape: typeof tags['roof:shape'] === 'string' && tags['roof:shape'] ? tags['roof:shape'] : 'flat',
      });
    }
    return { ok: true, buildings, skippedCount: skipped, center, projection: { type: 'equirectangular-local', origin: center, earthRadiusM: EARTH_R } };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}

// --- extrusion plan ------------------------------------------------------------
function buildExtrusionPlan(buildings) {
  const list = Array.isArray(buildings) ? buildings : [];
  const out = [];
  const dist = { tag: 0, levels: 0, estimated: 0, default: 0 };
  let total = 0; let maxH = 0;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    const ring = Array.isArray(b.footprintM) ? cleanRing(b.footprintM.map((p) => ({ lng: p.x, lat: p.y }))).map((p, j, arr) => arr[j]) : [];
    const pts = Array.isArray(b.footprintM) ? b.footprintM.filter((p) => isPlainObject(p) && isNum(p.x) && isNum(p.y)) : [];
    // rebuild metrics from footprintM directly (already local metres)
    let usePts = pts;
    if (usePts.length > 1 && usePts[0].x === usePts[usePts.length - 1].x && usePts[0].y === usePts[usePts.length - 1].y) usePts = usePts.slice(0, -1);
    if (usePts.length < 3) continue;
    const m = polygonMetrics(usePts);
    const src = dist[b.heightSource] !== undefined ? b.heightSource : 'default';
    dist[src]++;
    total += m.areaM2;
    if (b.heightM > maxH) maxH = b.heightM;
    out.push({
      index: i,
      id: 'building-' + String(i + 1).padStart(3, '0'),
      osmType: b.osmType || null, osmId: b.osmId !== undefined ? b.osmId : null,
      buildingType: b.buildingType || null,
      footprintM: usePts.map((p) => ({ x: round(p.x, 2), y: round(p.y, 2) })),
      vertexCount: usePts.length,
      areaM2: m.areaM2, perimeterM: m.perimeterM, centroidM: m.centroidM, bboxM: m.bboxM,
      heightM: b.heightM, heightSource: b.heightSource,
      ...(b.levels !== undefined ? { levels: b.levels } : {}),
      ...(b.estimatedForType ? { estimatedForType: b.estimatedForType } : {}),
      roofShape: b.roofShape || 'flat',
    });
  }
  return {
    ok: true,
    buildings: out,
    buildingCount: out.length,
    totalFootprintM2: round(total, 2),
    heightSourceDistribution: dist,
    maxHeightM: out.length ? round(maxH, 2) : 0,
  };
}

// --- Blender script generation --------------------------------------------------
function generateBlenderScript(extrusionPlan, opts) {
  const o = isPlainObject(opts) ? opts : {};
  const buildings = extrusionPlan && Array.isArray(extrusionPlan.buildings) ? extrusionPlan.buildings : [];
  const lines = [];
  lines.push('# MAP-B OSM building white model (ae127) — generated bpy script, pure planning output');
  lines.push('# Data: OpenStreetMap contributors, ODbL 1.0 — attribution: ' + ATTRIBUTION);
  lines.push('# blenderRender: false — this script has NOT been executed/rendered by this plugin; run it in Blender to build the white model.');
  lines.push('# Local metres: origin at bbox centre, equirectangular projection. Roof shapes are recorded per object; caps are flat unless noted.');
  lines.push('import bpy');
  lines.push('');
  lines.push('bpy.ops.object.select_all(action="SELECT")');
  lines.push('bpy.ops.object.delete(use_global=False)');
  lines.push('');
  lines.push('# White-model material (no textures)');
  lines.push('mat = bpy.data.materials.new(name="OSMWhiteModel")');
  lines.push('mat.use_nodes = True');
  lines.push('bsdf = mat.node_tree.nodes.get("Principled BSDF")');
  lines.push('bsdf.inputs["Base Color"].default_value = (0.85, 0.85, 0.85, 1.0)');
  lines.push('bsdf.inputs["Roughness"].default_value = 0.9');
  lines.push('');
  lines.push('BUILDINGS = [');
  for (const b of buildings) {
    const pts = b.footprintM.map((p) => '[' + p.x + ', ' + p.y + ']').join(', ');
    lines.push('    {"id": ' + JSON.stringify(b.id) + ', "footprint": [' + pts + '], "height": ' + b.heightM + ', "heightSource": ' + JSON.stringify(b.heightSource) + ', "roofShape": ' + JSON.stringify(b.roofShape || 'flat') + ', "buildingType": ' + JSON.stringify(b.buildingType || null) + '},');
  }
  lines.push(']');
  lines.push('');
  lines.push('for b in BUILDINGS:');
  lines.push('    fp = b["footprint"]');
  lines.push('    h = float(b["height"])');
  lines.push('    verts = [(x, y, 0.0) for x, y in fp] + [(x, y, h) for x, y in fp]');
  lines.push('    n = len(fp)');
  lines.push('    faces = []');
  lines.push('    for i in range(n):');
  lines.push('        j = (i + 1) % n');
  lines.push('        faces.append((i, j, n + j, n + i))');
  lines.push('    faces.append(tuple(range(n, 2 * n)))');
  lines.push('    faces.append(tuple(reversed(range(n))))');
  lines.push('    mesh = bpy.data.meshes.new(b["id"] + "Mesh")');
  lines.push('    mesh.from_pydata(verts, [], faces)');
  lines.push('    mesh.update()');
  lines.push('    obj = bpy.data.objects.new(b["id"], mesh)');
  lines.push('    bpy.context.collection.objects.link(obj)');
  lines.push('    obj.data.materials.append(mat)');
  lines.push('    obj["heightSource"] = b["heightSource"]');
  lines.push('    obj["roofShape"] = b["roofShape"]');
  lines.push('    obj["buildingType"] = b["buildingType"]');
  lines.push('    obj["attribution"] = "' + ATTRIBUTION.replace(/"/g, '') + '"');
  lines.push('');
  lines.push('# End MAP-B white model: ' + buildings.length + ' buildings. Attribution required: ' + ATTRIBUTION);
  const script = lines.join('\n') + '\n';
  return { ok: true, script, lineCount: lines.length, buildingCount: buildings.length, attribution: ATTRIBUTION };
}
const buildBlenderScript = generateBlenderScript;

// --- synthetic sample (honest degradation, never presented as real OSM data) ----
function syntheticOverpassData(bbox) {
  const b = bbox;
  const at = (fx, fy) => ({ minLng: fmt(b.minLng + (b.maxLng - b.minLng) * fx), minLat: fmt(b.minLat + (b.maxLat - b.minLat) * fy) });
  const rect = (x0, y0, x1, y1) => {
    const a = at(x0, y0); const c = at(x1, y1);
    return [
      { lat: a.minLat, lon: a.minLng }, { lat: a.minLat, lon: c.minLng },
      { lat: c.minLat, lon: c.minLng }, { lat: c.minLat, lon: a.minLng },
      { lat: a.minLat, lon: a.minLng },
    ];
  };
  return {
    version: 0.6, generator: 'synthetic-sample (not real OSM data)',
    elements: [
      { type: 'way', id: 900001, tags: { building: 'house', height: '9.5', 'roof:shape': 'gabled' }, geometry: rect(0.05, 0.08, 0.22, 0.28) },
      { type: 'way', id: 900002, tags: { building: 'apartments', 'building:levels': '6' }, geometry: rect(0.35, 0.10, 0.58, 0.34) },
      { type: 'way', id: 900003, tags: { building: 'office' }, geometry: rect(0.65, 0.12, 0.88, 0.38) },
      { type: 'way', id: 900004, tags: { building: 'industrial', 'roof:shape': 'flat' }, geometry: rect(0.10, 0.55, 0.36, 0.82) },
      { type: 'way', id: 900005, tags: { building: 'yes' }, geometry: rect(0.50, 0.55, 0.68, 0.78) },
      { type: 'way', id: 900006, tags: { building: 'church' }, geometry: rect(0.75, 0.60, 0.90, 0.85) },
    ],
  };
}
const buildSyntheticOverpassData = syntheticOverpassData;

// --- combined entry ---------------------------------------------------------------
async function fetchOverpass(fetchFn, endpoint, query) {
  const body = 'data=' + encodeURIComponent(query);
  const res = await fetchFn(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'DSH-FilmWorks-MAPB/3.2.1 (OSM white model planning)' },
    body,
  });
  if (!res) throw new Error('empty fetch response');
  if (typeof res === 'object' && 'json' in res) {
    if (res.ok === false) throw new Error('Overpass HTTP ' + (res.status !== undefined ? res.status : 'error'));
    return res.json();
  }
  return res;
}

async function planOsmWhitemodel(input, deps) {
  try {
    const inp = input === undefined ? {} : input;
    if (!isPlainObject(inp)) return fail('input must be an object（OSM 白模入参须为对象）');
    const dep = isPlainObject(deps) ? deps : {};
    const floorHeightM = inp.floorHeightM !== undefined ? inp.floorHeightM : (isNum(inp.floorHeight) ? inp.floorHeight : DEFAULT_FLOOR_HEIGHT_M);
    if (!isNum(floorHeightM) || floorHeightM < 1.5 || floorHeightM > 6) return fail('floorHeightM must be a finite number in [1.5, 6]');
    let bbox = null; let center = null; let defaultBboxUsed = false;
    if (inp.bbox !== undefined && inp.bbox !== null) {
      const nb = normalizeBbox(inp.bbox);
      if (!nb.ok) return nb;
      bbox = nb.bbox; center = nb.center;
    } else {
      bbox = { ...DEFAULT_DEMO_BBOX }; center = { lng: fmt((bbox.minLng + bbox.maxLng) / 2), lat: fmt((bbox.minLat + bbox.maxLat) / 2) }; defaultBboxUsed = true;
    }
    const q = buildOverpassQuery({ bbox, overpassEndpoint: inp.overpassEndpoint !== undefined ? inp.overpassEndpoint : inp.endpoint, timeoutSec: inp.timeoutSec });
    if (!q.ok) return q;
    let data = null; let synthetic = false; let source = null; let fetchError = null;
    const provided = inp.osmData !== undefined ? inp.osmData : (inp.overpassData !== undefined ? inp.overpassData : (inp.data !== undefined ? inp.data : null));
    if (provided !== null) {
      if (!isPlainObject(provided) || !Array.isArray(provided.elements)) return fail('osmData/overpassData must be an Overpass JSON object with an elements array');
      data = provided; source = 'provided-data';
    } else if (inp.synthetic === true || inp.useSynthetic === true) {
      data = syntheticOverpassData(bbox); synthetic = true; source = 'synthetic-sample';
    } else {
      const fetchFn = typeof dep.fetchFn === 'function' ? dep.fetchFn : (inp.live === true ? (typeof fetch === 'function' ? fetch : null) : null);
      if (fetchFn) {
        try {
          data = await fetchOverpass(fetchFn, q.endpoint, q.query);
          if (!isPlainObject(data) || !Array.isArray(data.elements)) throw new Error('Overpass response is not JSON with an elements array');
          source = 'overpass-live';
        } catch (e) {
          fetchError = e instanceof Error ? e.message : String(e);
          data = syntheticOverpassData(bbox); synthetic = true; source = 'synthetic-sample';
        }
      } else {
        data = syntheticOverpassData(bbox); synthetic = true; source = 'synthetic-sample';
        fetchError = inp.live === true ? 'no fetch implementation available' : 'no OSM data provided and no live fetch requested; honest synthetic degradation';
      }
    }
    const parsed = parseOverpassElements(data, { bbox, center, floorHeightM });
    if (!parsed.ok) return parsed;
    const plan = buildExtrusionPlan(parsed.buildings);
    const blender = generateBlenderScript(plan, {});
    return {
      ok: true, engine: 'pure-js',
      synthetic, source,
      ...(synthetic ? { syntheticSampleCount: parsed.buildings.length } : {}),
      ...(fetchError ? { fetchError } : {}),
      degraded: synthetic,
      note: synthetic
        ? '合成样本降级：未取得真实 OSM 数据（原因见 fetchError），以下建筑为确定性合成样本（synthetic:true），不得当作真实地图数据；真实模式可注入 fetchFn 或传入 osmData。'
        : '使用真实/提供的 OSM 数据解析（source=' + source + '）。',
      attribution: ATTRIBUTION,
      endpoint: q.endpoint, endpointConfigured: q.endpointConfigured,
      overpassQuery: q.query,
      bbox, center, ...(defaultBboxUsed ? { defaultBboxUsed: true } : {}),
      projection: parsed.projection,
      floorHeightM, defaultHeightM: DEFAULT_HEIGHT_M,
      buildings: plan.buildings,
      buildingCount: plan.buildingCount,
      totalFootprintM2: plan.totalFootprintM2,
      heightSourceDistribution: plan.heightSourceDistribution,
      maxHeightM: plan.maxHeightM,
      skippedElementCount: parsed.skippedCount,
      blenderScript: blender.script,
      blenderScriptLineCount: blender.lineCount,
      scriptLineCount: blender.lineCount,
      blenderRender: false,
      summary: 'OSM 建筑白模（' + (synthetic ? '合成样本 synthetic' : '真实数据') + '）：' + plan.buildingCount + ' 栋，总占地 ' + plan.totalFootprintM2 + '㎡，高度来源分布 ' + JSON.stringify(plan.heightSourceDistribution) + '，Blender 脚本 ' + blender.lineCount + ' 行（blenderRender:false，未真渲染）。数据 ' + ATTRIBUTION + '。',
    };
  } catch (e) { return fail(e instanceof Error ? e.message : String(e)); }
}
const buildOsmWhitemodel = planOsmWhitemodel;
const createOsmWhitemodel = planOsmWhitemodel;
const planOsmWhiteModel = planOsmWhitemodel;

function sendJson(res, status, payload) { const b = JSON.stringify(payload); res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(b); }
function readJsonBody(req, maxBytes = 1024 * 1024) { return new Promise((resolve, reject) => { const chunks = []; let total = 0; req.on('data', (c) => { total += c.length; if (total > maxBytes) { reject(Object.assign(new Error('Request body too large'), { status: 413 })); req.destroy(); return; } chunks.push(c); }); req.on('end', () => { const raw = Buffer.concat(chunks).toString('utf8').trim(); if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch (_e) { reject(Object.assign(new Error('Invalid JSON body'), { status: 400 })); } }); req.on('error', (err) => reject(err)); }); }

function createMapbOsmWhitemodelRoutes(options = {}) {
  const crypto = require('node:crypto');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;
  const fetchFn = typeof options.fetchFn === 'function' ? options.fetchFn : null;
  function checkCsrf(req) { if (verifyCsrf) return Boolean(verifyCsrf(req)); const provided = String(req.headers['x-dsh-csrf-token'] || ''); if (!csrfToken || !provided) return false; const a = Buffer.from(provided); const b = Buffer.from(csrfToken); if (a.length !== b.length) return false; return crypto.timingSafeEqual(a, b); }
  const mutatingPaths = ['/api/studio/osm-whitemodel'];
  async function handleRequest(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();
    if (pathname !== '/api/studio/osm-whitemodel') return false;
    if (method === 'GET') {
      const ep = normalizeOverpassEndpoint(options.overpassEndpoint);
      return sendJson(res, 200, { ok: true, engine: 'pure-js', actions: ['plan', 'query-plan', 'parse'], attribution: ATTRIBUTION, defaultEndpoint: DEFAULT_OVERPASS_ENDPOINT, endpoint: ep.ok ? ep.endpoint : DEFAULT_OVERPASS_ENDPOINT, endpointConfigured: ep.ok ? ep.configured : false, heightSources: ['tag', 'levels', 'estimated', 'default'], blenderRender: false, typeHeightEstimates: BUILDING_TYPE_HEIGHT_ESTIMATES }), true;
    }
    if (method === 'POST') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const action = body && body.action;
      let result;
      if (action === 'query-plan' || action === 'plan-query') result = buildOverpassQuery(body);
      else if (action === 'parse') {
        const nb = body && body.bbox ? normalizeBbox(body.bbox) : normalizeBbox(DEFAULT_DEMO_BBOX);
        if (!nb.ok) result = nb;
        else {
          const parsed = parseOverpassElements(body.osmData || body.overpassData || body.data, { bbox: nb.bbox, center: nb.center, floorHeightM: body.floorHeightM });
          if (!parsed.ok) result = parsed;
          else { const plan = buildExtrusionPlan(parsed.buildings); const blender = generateBlenderScript(plan, {}); result = { ok: true, engine: 'pure-js', synthetic: false, source: 'provided-data', attribution: ATTRIBUTION, bbox: nb.bbox, center: nb.center, buildings: plan.buildings, buildingCount: plan.buildingCount, totalFootprintM2: plan.totalFootprintM2, heightSourceDistribution: plan.heightSourceDistribution, blenderScript: blender.script, scriptLineCount: blender.lineCount, blenderRender: false }; }
        }
      } else if (action === undefined || action === 'plan' || action === 'whitemodel' || action === 'generate') {
        result = await planOsmWhitemodel(body, fetchFn ? { fetchFn } : {});
      } else result = { ok: false, error: 'unknown action: ' + String(action) + ' (expected plan|query-plan|parse)' };
      return sendJson(res, result.ok ? 200 : 400, result), true;
    }
    return false;
  }
  return { name: 'mapb-osm-whitemodel', MUTATING_PATHS: mutatingPaths, mutatingPaths, handleRequest };
}
module.exports = { ATTRIBUTION, OSM_ATTRIBUTION, DEFAULT_OVERPASS_ENDPOINT, DEFAULT_FLOOR_HEIGHT_M, DEFAULT_HEIGHT_M, DEFAULT_DEMO_BBOX, BUILDING_TYPE_HEIGHT_ESTIMATES, normalizeBbox, normalizeOverpassEndpoint, buildOverpassQuery, planOverpassQuery, projectLonLat, lonLatToLocalM, resolveBuildingHeight, parseBuildingHeight, parseOverpassElements, buildExtrusionPlan, generateBlenderScript, buildBlenderScript, syntheticOverpassData, buildSyntheticOverpassData, planOsmWhitemodel, buildOsmWhitemodel, createOsmWhitemodel, planOsmWhiteModel, createMapbOsmWhitemodelRoutes };
