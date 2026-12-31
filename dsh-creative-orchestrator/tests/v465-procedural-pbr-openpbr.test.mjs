// DSH v3.0.142 · 程序化 PBR / OpenPBR 测试
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MODEL_NAME, SCHEMA_VERSION, LAYER_ORDER, GENERATOR_CANDIDATES, TEXTURA_PRIMITIVES,
  createOpenPbrSchema, validateSchema, importParams, assertGeneratorAllowed,
  clamp01, hashSeed, seededRandom, deterministicHash, tileableValueNoise,
  heightToNormal, normalToRgb, rgbToNormal, convertNormalConvention,
  validateNormalMap, wrapSeamError, validateSeamless, packORM, unpackORM,
  createTileRegistry, registerTile, getTile, listTiles,
  generateProceduralPbrMaps, buildSpecCard,
} from '../lib/procedural-pbr-openpbr.js';

test('默认 specular roughness 0.3 / ior 1.5,层序正确', () => {
  const s = createOpenPbrSchema();
  assert.equal(s.model, MODEL_NAME);
  assert.equal(s.version, SCHEMA_VERSION);
  assert.equal(s.layers.specular.roughness, 0.3);
  assert.equal(s.layers.specular.ior, 1.5);
  assert.deepEqual(LAYER_ORDER, [
    'base', 'specular', 'transmission', 'subsurface',
    'coat', 'fuzz', 'thin_film', 'emission', 'geometry',
  ]);
  for (const name of LAYER_ORDER) assert.equal(typeof s.layers[name].weight, 'number');
  assert.equal(validateSchema(s).ok, true);
});

test('coat ior 1.6 且带独立法线', () => {
  const s = createOpenPbrSchema();
  assert.equal(s.layers.coat.ior, 1.6);
  assert.deepEqual(s.layers.coat.normal, [0, 0, 1]);
  const bad = createOpenPbrSchema({ layers: { coat: { normal: [0, 0, 2] } } });
  assert.equal(validateSchema(bad).ok, false);
});

test('geometry.opacity 是单 float,数组被拒绝', () => {
  const s = createOpenPbrSchema();
  assert.equal(typeof s.layers.geometry.opacity, 'number');
  const bad = createOpenPbrSchema();
  bad.layers.geometry.opacity = [1, 1, 1];
  const r = validateSchema(bad);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('opacity')));
});

test('缺 model/version 的裸参数被 importParams 拒绝', () => {
  assert.throws(() => importParams({ layers: {} }), /裸参数/);
  assert.throws(() => importParams({ model: MODEL_NAME, layers: {} }), /裸参数/);
  assert.throws(
    () => importParams({ model: 'OtherModel', version: '1', layers: {} }),
    /跨模型/,
  );
  const ok = importParams(createOpenPbrSchema());
  assert.equal(ok.model, MODEL_NAME);
});

test('未知顶层键报错(裸参数)', () => {
  const s = createOpenPbrSchema();
  s.roughness = 0.5;
  const r = validateSchema(s);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('roughness')));
});

test('Depth Pro 权重路径排除,hypbr/textura 通过', () => {
  assert.throws(() => assertGeneratorAllowed('hypbr-depth-pro'), /排除/);
  assert.equal(assertGeneratorAllowed('hypbr').license, 'MIT');
  assert.equal(assertGeneratorAllowed('hypbr').route, 'pure-procedural');
  assert.equal(assertGeneratorAllowed('textura').license, 'Apache-2.0');
  assert.throws(() => assertGeneratorAllowed('nope'), /未知/);
  assert.ok(GENERATOR_CANDIDATES.some((c) => c.allowed === false));
  assert.ok(TEXTURA_PRIMITIVES.length >= 6);
});

test('tileableValueNoise 周期性 wrap 连续', () => {
  const a = tileableValueNoise(0.3, 1.7, { seed: 'x', period: 4 });
  const b = tileableValueNoise(4.3, 5.7, { seed: 'x', period: 4 });
  assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
  assert.ok(a >= 0 && a <= 1);
});

test('heightToNormal 单位长且 validateNormalMap ok(OpenGL +Y)', () => {
  const size = 16;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) height[y * size + x] = (x / (size - 1)) * 0.5;
  }
  const normals = heightToNormal(height, size, size, { strength: 1 });
  for (let i = 0; i < size * size; i++) {
    const len = Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]);
    assert.ok(Math.abs(len - 1) < 1e-6);
  }
  // 高度向右增大 → nx 为负
  assert.ok(normals[3] < 0);
  const rgb = normalToRgb(normals);
  assert.equal(validateNormalMap(rgb, size, size).ok, true);
  const back = rgbToNormal(rgb);
  assert.ok(Math.abs(back[0] - normals[0]) < 1e-6);
});

test('DirectX→OpenGL 翻 G 通道', () => {
  const rgb = new Float32Array([0.5, 0.25, 1, 0.5, 0.75, 1]);
  const out = convertNormalConvention(rgb, 2, 1, 'DirectX', 'OpenGL');
  assert.equal(out[1], 0.75);
  assert.equal(out[4], 0.25);
  assert.equal(out[0], 0.5);
  const same = convertNormalConvention(rgb, 2, 1, 'OpenGL', 'OpenGL');
  assert.deepEqual([...same], [...rgb]);
});

test('wrapSeamError:平铺图 ≈0,非平铺图 >0', () => {
  const size = 8;
  const tileable = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      tileable[y * size + x] = tileableValueNoise(
        (x / (size - 1)) * 4, (y / (size - 1)) * 4, { seed: 's', period: 4 },
      );
    }
  }
  assert.ok(wrapSeamError(tileable, size, size, 1) < 1e-9);
  assert.equal(validateSeamless(tileable, size, size, 1).ok, true);
  const ramp = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) ramp[y * size + x] = x / size;
  }
  assert.ok(wrapSeamError(ramp, size, size, 1) > 0.5);
  assert.equal(validateSeamless(ramp, size, size, 1).ok, false);
});

test('packORM/unpackORM 往返(R=AO G=Roughness B=Metalness)', () => {
  const ao = new Float32Array([0, 0.5, 1, 0.25]);
  const roughness = new Float32Array([0.3, 0.3, 0.3, 0.3]);
  const metalness = new Float32Array([1, 0, 0.5, 0]);
  const packed = packORM({ ao, roughness, metalness }, 2, 2);
  assert.equal(packed.length, 16);
  assert.equal(packed[3], 255);
  const out = unpackORM(packed, 2, 2);
  for (let i = 0; i < 4; i++) {
    assert.ok(Math.abs(out.ao[i] - ao[i]) < 1 / 255);
    assert.ok(Math.abs(out.roughness[i] - roughness[i]) < 1 / 255);
    assert.ok(Math.abs(out.metalness[i] - metalness[i]) < 1 / 255);
  }
  const clamped = packORM(
    { ao: new Float32Array([2]), roughness: new Float32Array([-1]), metalness: new Float32Array([0.5]) },
    1, 1,
  );
  assert.equal(clamped[0], 255);
  assert.equal(clamped[1], 0);
});

test('roughness/metalness 越界被校验报错,clamp01 兜底', () => {
  const bad = createOpenPbrSchema({
    layers: { specular: { roughness: 1.5 }, base: { metalness: -0.2 } },
  });
  const r = validateSchema(bad);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('roughness')));
  assert.ok(r.errors.some((e) => e.includes('metalness')));
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(0.4), 0.4);
});

test('平铺米数登记与非法值抛错', () => {
  const reg = createTileRegistry();
  registerTile(reg, 'wall', 2.5);
  assert.equal(getTile(reg, 'wall').metersPerTile, 2.5);
  assert.equal(getTile(reg, 'missing'), null);
  assert.equal(listTiles(reg).length, 1);
  assert.throws(() => registerTile(reg, 'bad', 0), /metersPerTile/);
  assert.throws(() => registerTile(reg, 'bad', -1), /metersPerTile/);
});

test('种子哈希确定性', () => {
  assert.equal(hashSeed('abc'), hashSeed('abc'));
  assert.notEqual(hashSeed('abc'), hashSeed('abd'));
  const r1 = seededRandom('seed-1');
  const r2 = seededRandom('seed-1');
  assert.deepEqual([r1(), r1(), r1()], [r2(), r2(), r2()]);
  assert.equal(
    deterministicHash({ b: 1, a: [1, 2] }),
    deterministicHash({ a: [1, 2], b: 1 }),
  );
  assert.notEqual(deterministicHash({ a: 1 }), deterministicHash({ a: 2 }));
});

test('generateProceduralPbrMaps 同种子同 hash 且接缝≈0', () => {
  const a = generateProceduralPbrMaps({ size: 32, seed: 'v142' });
  const b = generateProceduralPbrMaps({ size: 32, seed: 'v142' });
  const c = generateProceduralPbrMaps({ size: 32, seed: 'other' });
  assert.equal(a.hash, b.hash);
  assert.notEqual(a.hash, c.hash);
  assert.ok(wrapSeamError(a.baseColor, 32, 32, 3) < 1e-9);
  assert.ok(wrapSeamError(a.roughness, 32, 32, 1) < 1e-9);
  assert.equal(validateNormalMap(a.normalRgb, 32, 32).ok, true);
  assert.equal(a.orm.length, 32 * 32 * 4);
  for (const v of a.roughness) assert.ok(v >= 0 && v <= 1);
  for (const v of a.metalness) assert.ok(v >= 0 && v <= 1);
});

test('buildSpecCard 含模型名/版本/尼特/米数/校验清单', () => {
  const s = createOpenPbrSchema({
    seed: 'card-seed',
    tiling: { metersPerTile: 3 },
    layers: { emission: { weight: 1, luminanceNits: 800 } },
  });
  const card = buildSpecCard(s);
  assert.ok(card.includes(MODEL_NAME));
  assert.ok(card.includes(SCHEMA_VERSION));
  assert.ok(card.includes('800 nits'));
  assert.ok(card.includes('3 m/tile'));
  assert.ok(card.includes('card-seed'));
  assert.ok(card.includes('ORM'));
  assert.ok(card.includes('geometry'));
  assert.throws(() => buildSpecCard({ roughness: 0.3 }), /裸参数/);
});
