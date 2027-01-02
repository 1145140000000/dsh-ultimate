'use strict';
/**
 * MAP-D (20270102-ae129): optional map sources routes (ESM mirror of mapd-optional-sources-routes.cjs).
 * Re-exports the single CJS implementation so CJS and ESM behaviour is identical by construction.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cjs = require('./mapd-optional-sources-routes.cjs');

export const OPEN_MAINLINE_FALLBACK = cjs.OPEN_MAINLINE_FALLBACK;
export const FALLBACK_OPEN_DATA = cjs.FALLBACK_OPEN_DATA;
export const PRICE_SOURCE_NOTE = cjs.PRICE_SOURCE_NOTE;
export const OPTIONAL_SOURCES = cjs.OPTIONAL_SOURCES;
export const OPTIONAL_SOURCE_IDS = cjs.OPTIONAL_SOURCE_IDS;
export const getOptionalSource = cjs.getOptionalSource;
export const normalizeBbox = cjs.normalizeBbox;
export const validateBbox = cjs.validateBbox;
export const termsChecklist = cjs.termsChecklist;
export const describeOptionalSources = cjs.describeOptionalSources;
export const listOptionalSources = cjs.listOptionalSources;
export const planQuotaEstimate = cjs.planQuotaEstimate;
export const estimateQuota = cjs.estimateQuota;
export const quotaEstimate = cjs.quotaEstimate;
export const planElevationSampling = cjs.planElevationSampling;
export const planGoogleElevationSampling = cjs.planGoogleElevationSampling;
export const elevationSamplingPlan = cjs.elevationSamplingPlan;
export const planOptionalSourceRequest = cjs.planOptionalSourceRequest;
export const planRequest = cjs.planRequest;
export const buildOptionalSourceRequestPlan = cjs.buildOptionalSourceRequestPlan;
export const planMapOptionalSources = cjs.planMapOptionalSources;
export const validateMapOptionalSources = cjs.validateMapOptionalSources;
export const createMapdOptionalSourcesRoutes = cjs.createMapdOptionalSourcesRoutes;
export default cjs;
