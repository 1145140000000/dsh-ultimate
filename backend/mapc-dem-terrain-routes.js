'use strict';
/**
 * MAP-C (20270102-ae128): DEM terrain routes (ESM mirror of mapc-dem-terrain-routes.cjs).
 * Re-exports the single CJS implementation so CJS and ESM behaviour is identical
 * by construction. blenderRender:false; Copernicus/ESA + Esri attribution always present.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cjs = require('./mapc-dem-terrain-routes.cjs');

export const ATTRIBUTION = cjs.ATTRIBUTION;
export const DEM_ATTRIBUTION = cjs.DEM_ATTRIBUTION;
export const COPERNICUS_ATTRIBUTION = cjs.COPERNICUS_ATTRIBUTION;
export const SATELLITE_ATTRIBUTION = cjs.SATELLITE_ATTRIBUTION;
export const DEFAULT_SATELLITE_ATTRIBUTION = cjs.DEFAULT_SATELLITE_ATTRIBUTION;
export const DEFAULT_DEMO_BBOX = cjs.DEFAULT_DEMO_BBOX;
export const DEFAULT_SATELLITE_ENDPOINT_TEMPLATE = cjs.DEFAULT_SATELLITE_ENDPOINT_TEMPLATE;
export const DEFAULT_DEM_ENDPOINTS = cjs.DEFAULT_DEM_ENDPOINTS;
export const DEM_TIERS = cjs.DEM_TIERS;
export const MAX_SAMPLING_DIM = cjs.MAX_SAMPLING_DIM;
export const MAX_LISTED_SAMPLE_POINTS = cjs.MAX_LISTED_SAMPLE_POINTS;
export const normalizeBbox = cjs.normalizeBbox;
export const validateBbox = cjs.validateBbox;
export const normalizeResolutionTier = cjs.normalizeResolutionTier;
export const normalizeDemTier = cjs.normalizeDemTier;
export const copernicusTileName = cjs.copernicusTileName;
export const demTileName = cjs.demTileName;
export const copernicusDemTileName = cjs.copernicusDemTileName;
export const normalizeDemEndpoint = cjs.normalizeDemEndpoint;
export const planDemSampling = cjs.planDemSampling;
export const buildDemSamplingPlan = cjs.buildDemSamplingPlan;
export const planCopernicusSampling = cjs.planCopernicusSampling;
export const gridStatistics = cjs.gridStatistics;
export const elevationStatistics = cjs.elevationStatistics;
export const slopeStatistics = cjs.slopeStatistics;
export const computeSlopeStatistics = cjs.computeSlopeStatistics;
export const planDownsampling = cjs.planDownsampling;
export const downsamplingPlan = cjs.downsamplingPlan;
export const downsampleGrid = cjs.downsampleGrid;
export const buildHeightfield = cjs.buildHeightfield;
export const createHeightfield = cjs.createHeightfield;
export const elevationGridToHeightfield = cjs.elevationGridToHeightfield;
export const normalizeSatelliteEndpoint = cjs.normalizeSatelliteEndpoint;
export const lonLatToTileXY = cjs.lonLatToTileXY;
export const planSatelliteTiles = cjs.planSatelliteTiles;
export const buildSatelliteTilePlan = cjs.buildSatelliteTilePlan;
export const planSatelliteImagery = cjs.planSatelliteImagery;
export const syntheticElevationGrid = cjs.syntheticElevationGrid;
export const buildSyntheticElevationGrid = cjs.buildSyntheticElevationGrid;
export const generateBlenderScript = cjs.generateBlenderScript;
export const buildBlenderScript = cjs.buildBlenderScript;
export const generateDemTerrainBlenderScript = cjs.generateDemTerrainBlenderScript;
export const planDemTerrain = cjs.planDemTerrain;
export const buildDemTerrain = cjs.buildDemTerrain;
export const createDemTerrain = cjs.createDemTerrain;
export const createMapcDemTerrainRoutes = cjs.createMapcDemTerrainRoutes;
export default cjs;
