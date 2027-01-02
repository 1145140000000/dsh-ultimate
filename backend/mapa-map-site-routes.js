'use strict';
/**
 * MAP-A (20270102-ae126): map-site routes (ESM mirror of mapa-map-site-routes.cjs).
 * Re-exports the single CJS implementation so CJS and ESM behaviour is byte-for-byte
 * identical by construction. Pure-JS planning only — never fetches tiles, never
 * exports/caches Google meshes; keys are user-supplied and returned masked only.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cjs = require('./mapa-map-site-routes.cjs');

export const GOOGLE_3D_TERMS = cjs.GOOGLE_3D_TERMS;
export const MAP_SITE_KEY_FIELDS = cjs.MAP_SITE_KEY_FIELDS;
export const maskKey = cjs.maskKey;
export const describeMapKeyConfig = cjs.describeMapKeyConfig;
export const isInChina = cjs.isInChina;
export const wgs84ToGcj02 = cjs.wgs84ToGcj02;
export const gcj02ToWgs84 = cjs.gcj02ToWgs84;
export const wgs84ToBd09 = cjs.wgs84ToBd09;
export const bd09ToWgs84 = cjs.bd09ToWgs84;
export const validateBbox = cjs.validateBbox;
export const bboxFromCenter = cjs.bboxFromCenter;
export const bboxMetrics = cjs.bboxMetrics;
export const planGoogleReferenceFrames = cjs.planGoogleReferenceFrames;
export const validateMapSite = cjs.validateMapSite;
export const createMapaMapSiteRoutes = cjs.createMapaMapSiteRoutes;
export default cjs;
