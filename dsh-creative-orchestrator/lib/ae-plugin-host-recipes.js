/**
 * AE Paid-Plugin Host Bridge Recipes & Honest JSX Probe Skeleton (`v3.0.61`).
 *
 * Independently authored structural descriptors mapping common desktop After
 * Effects paid-plugin workflows to:
 *   1. Deterministic zero-dependency browser fallbacks in `dsh-ultimate`.
 *   2. Safe ExtendScript (`app.effects`) availability probe JSX skeletons that
 *      never pretend missing plugins are installed or fake rendered output.
 */

export const AE_PLUGIN_HOST_RECIPES = Object.freeze({
  'element-3d': Object.freeze({
    id: 'element-3d',
    category: '3D Geometry & Array Compositing',
    displayName: 'Element 3D Pipeline',
    matchNameHints: Object.freeze(['VIDEOCOPILOT 3DArray', 'VIDEOCOPILOT Element']),
    typicalShots: Object.freeze([
      'Beveled 3D logo/prop reveals',
      'Orbiting circular strip/card arrays',
      'Depth-sorted extruded typography transitions',
    ]),
    browserFallback: Object.freeze({
      modules: Object.freeze(['camera-3d-rig.js', 'cutout-secondary-physics.js']),
      primaryApi: 'computeCircularRingArray',
      notes: 'Uses true perspective depth projection with dual-layer anti-z-fighting ring arrays and real cutout PNG sprites.',
    }),
    requiresPrivateUi: true,
    uiFallbackChain: Object.freeze(['jsx-probe', 'preset-template', 'manual-checklist']),
  }),
  'trapcode-suite': Object.freeze({
    id: 'trapcode-suite',
    category: 'Particles, Trails & Volumetric Ribbons',
    displayName: 'Trapcode Suite Pipeline',
    matchNameHints: Object.freeze(['tc Particular', 'tc Form', 'tc Mir', 'tc Starglow', 'tc EchoSpace']),
    typicalShots: Object.freeze([
      'Depth-cued bokeh dust & speed lines',
      'Stepped trail arrays & kinetic streaks',
      'Audio-reactive particle grids',
    ]),
    browserFallback: Object.freeze({
      modules: Object.freeze(['secondary-fx-layer.js', 'motion-continuity-engine.js']),
      primaryApi: 'evaluateEchoTrailSamples',
      notes: 'Deterministic seeded bokeh/speed-line canvas layer paired with front-composited stepped echo trail samples.',
    }),
    requiresPrivateUi: true,
    uiFallbackChain: Object.freeze(['jsx-probe', 'preset-template', 'manual-checklist']),
  }),
  'stardust-nodes': Object.freeze({
    id: 'stardust-nodes',
    category: 'Modular Node-Based 3D Particles',
    displayName: 'Stardust Node Pipeline',
    matchNameHints: Object.freeze(['Superluminal Stardust', 'Stardust']),
    typicalShots: Object.freeze([
      'Path-aligned particle ribbons & spline emitters',
      'Multi-branch foreground/ground particle compositing',
      'Flowing energy arcs along curved paths',
    ]),
    browserFallback: Object.freeze({
      modules: Object.freeze(['svg-morph-accents.js', 'secondary-fx-layer.js']),
      primaryApi: 'evaluateSvgMorphAccent',
      notes: 'Animated cubic Bezier flow arcs (`bezierFlowArcs`) with beat-synced dashOffset and deterministic motes.',
    }),
    requiresPrivateUi: true,
    uiFallbackChain: Object.freeze(['jsx-probe', 'preset-template', 'manual-checklist']),
  }),
  'newton-physics': Object.freeze({
    id: 'newton-physics',
    category: '2D Rigid-Body Dynamics & Stacking',
    displayName: 'Newton / Rigid-Body Physics Pipeline',
    matchNameHints: Object.freeze(['Newton', 'PhysicDesk', 'Physic3D']),
    typicalShots: Object.freeze([
      'Falling typography & stacked icon drops',
      'Damped bounce settle on impact beats',
      'Stepped cel-animation cutout motion',
    ]),
    browserFallback: Object.freeze({
      modules: Object.freeze(['cutout-secondary-physics.js']),
      primaryApi: 'evaluateCutoutSecondaryPhysics',
      notes: 'Volume-preserving squash/stretch, velocity tilt, follow-through sway, and optional `steppedFps` time quantization (no rigid-body inter-object collision).',
    }),
    requiresPrivateUi: true,
    uiFallbackChain: Object.freeze(['jsx-probe', 'preset-template', 'manual-checklist']),
  }),
  'realflow-sim': Object.freeze({
    id: 'realflow-sim',
    category: 'Fluid & Splash Mesh Simulation',
    displayName: 'RealFlow Fluid Pipeline',
    matchNameHints: Object.freeze(['RealFlow', 'RF_Mesh']),
    typicalShots: Object.freeze([
      'Liquid splash reveals & spiral water wraps',
      'Organic expanding shockwave/burn transitions',
      'High-contrast liquid impact frames',
    ]),
    browserFallback: Object.freeze({
      modules: Object.freeze(['transition-masks-and-paths.js', 'color-grade-curve.js']),
      primaryApi: 'evaluateTransitionMask',
      notes: 'Procedural `rough-ring-burn` and `radio-wave-pulse` mask wipes with `bw-impact-flash` monochrome spikes (stylized approximation, not 3D fluid mesh simulation).',
    }),
    requiresPrivateUi: true,
    uiFallbackChain: Object.freeze(['jsx-probe', 'preset-template', 'manual-checklist']),
  }),
})

export const AE_PLUGIN_HOST_IDS = Object.freeze(Object.keys(AE_PLUGIN_HOST_RECIPES))

export function listAePluginHostRecipes() {
  return AE_PLUGIN_HOST_IDS.map((id) => resolveAePluginHostRecipe(id))
}

export function resolveAePluginHostRecipe(recipeId) {
  if (typeof recipeId !== 'string' || !Object.prototype.hasOwnProperty.call(AE_PLUGIN_HOST_RECIPES, recipeId)) {
    throw new Error(`invalid AE plugin host recipe: ${String(recipeId)} (allowed: ${AE_PLUGIN_HOST_IDS.join(', ')})`)
  }
  const src = AE_PLUGIN_HOST_RECIPES[recipeId]
  return {
    ...src,
    matchNameHints: [...src.matchNameHints],
    typicalShots: [...src.typicalShots],
    uiFallbackChain: [...src.uiFallbackChain],
    browserFallback: {
      ...src.browserFallback,
      modules: [...src.browserFallback.modules],
    },
  }
}

/**
 * Generates a safe, read-only After Effects ExtendScript (JSX) probe skeleton
 * that enumerates `app.effects`, reports whether each plugin hint is present,
 * and outputs honest fallback module hints when a paid plugin is missing.
 */
export function buildAePluginProbeJsx(recipeIds = AE_PLUGIN_HOST_IDS) {
  const list = Array.isArray(recipeIds) && recipeIds.length > 0 ? recipeIds : AE_PLUGIN_HOST_IDS
  const targets = list.map((id) => {
    const r = resolveAePluginHostRecipe(id)
    return {
      id: r.id,
      displayName: r.displayName,
      matchNameHints: r.matchNameHints,
      fallbackModules: r.browserFallback.modules,
      fallbackApi: r.browserFallback.primaryApi,
    }
  })
  const safeTargets = JSON.stringify(targets, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `// DSH-Ultimate AE Paid-Plugin Host Probe Skeleton (read-only, honest fallback)
// Safe to run via File > Scripts > Run Script File... inside Adobe After Effects.
(function () {
  var TARGETS = ${safeTargets};
  var installed = {};
  if (typeof app !== "undefined" && app && app.effects) {
    for (var i = 0; i < app.effects.length; i++) {
      var fx = app.effects[i];
      if (fx && fx.matchName) installed[String(fx.matchName)] = true;
      if (fx && fx.displayName) installed[String(fx.displayName)] = true;
    }
  }
  var report = [];
  for (var t = 0; t < TARGETS.length; t++) {
    var item = TARGETS[t];
    var matched = [];
    for (var h = 0; h < item.matchNameHints.length; h++) {
      var hint = item.matchNameHints[h];
      if (Object.prototype.hasOwnProperty.call(installed, hint)) matched.push(hint);
    }
    var available = matched.length > 0;
    report.push({
      id: item.id,
      displayName: item.displayName,
      available: available,
      matchedHints: matched,
      action: available ? "use-host-plugin" : "fallback-to-browser-zero-dep",
      fallbackModules: item.fallbackModules,
      fallbackApi: item.fallbackApi
    });
  }
  return report;
})();
`
}
