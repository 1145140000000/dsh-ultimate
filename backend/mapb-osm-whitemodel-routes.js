'use strict';
/**
 * MAP-B (20270102-ae127): OSM whitemodel routes (ESM mirror of mapb-osm-whitemodel-routes.cjs).
 * Re-exports the single CJS implementation so CJS and ESM behaviour is identical
 * by construction. blenderRender:false; ODbL attribution always present.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cjs = require('./mapb-osm-whitemodel-routes.cjs');

export const ATTRIBUTION = cjs.ATTRIBUTION;
export const OSM_ATTRIBUTION = cjs.OSM_ATTRIBUTION;
export const DEFAULT_OVERPASS_ENDPOINT = cjs.DEFAULT_OVERPASS_ENDPOINT;
export const DEFAULT_FLOOR_HEIGHT_M = cjs.DEFAULT_FLOOR_HEIGHT_M;
export const DEFAULT_HEIGHT_M = cjs.DEFAULT_HEIGHT_M;
export const DEFAULT_DEMO_BBOX = cjs.DEFAULT_DEMO_BBOX;
export const BUILDING_TYPE_HEIGHT_ESTIMATES = cjs.BUILDING_TYPE_HEIGHT_ESTIMATES;
export const normalizeBbox = cjs.normalizeBbox;
export const normalizeOverpassEndpoint = cjs.normalizeOverpassEndpoint;
export const buildOverpassQuery = cjs.buildOverpassQuery;
export const planOverpassQuery = cjs.planOverpassQuery;
export const projectLonLat = cjs.projectLonLat;
export const lonLatToLocalM = cjs.lonLatToLocalM;
export const resolveBuildingHeight = cjs.resolveBuildingHeight;
export const parseBuildingHeight = cjs.parseBuildingHeight;
export const parseOverpassElements = cjs.parseOverpassElements;
export const buildExtrusionPlan = cjs.buildExtrusionPlan;
export const generateBlenderScript = cjs.generateBlenderScript;
export const buildBlenderScript = cjs.buildBlenderScript;
export const syntheticOverpassData = cjs.syntheticOverpassData;
export const buildSyntheticOverpassData = cjs.buildSyntheticOverpassData;
export const planOsmWhitemodel = cjs.planOsmWhitemodel;
export const buildOsmWhitemodel = cjs.buildOsmWhitemodel;
export const createOsmWhitemodel = cjs.createOsmWhitemodel;
export const planOsmWhiteModel = cjs.planOsmWhiteModel;
export const createMapbOsmWhitemodelRoutes = cjs.createMapbOsmWhitemodelRoutes;
export default cjs;
