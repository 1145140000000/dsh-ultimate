import { buildCursorSdfShaderSnippet } from './cursor-motion-primitives.js'

/**
 * WebGL2 GLSL Optical Post-FX & Linear Color Shader Bundle (`webgl-post-shader.js`).
 *
 * Faster, GPU/SwiftShader-friendly alternative to SVG `<filter>` stacks in
 * `ae-post-fx.js`, inspired by open-source `pmndrs/postprocessing` and
 * `gl-transitions` patterns:
 * - Directional Velocity Motion Blur
 * - Linear-Space Optical Halation Bloom (sRGB -> Linear -> Bloom -> sRGB)
 * - Radial Chromatic Aberration + Film Grain + Vignette
 * - Linear ACES Filmic Tone Mapping + 8-bit Anti-Banding Dither
 */

export const WEBGL_POST_SHADER_IDS = Object.freeze([
  'velocity-motion-blur',
  'optical-halation',
  'chromatic-grain-vignette',
  'linear-aces-tonemap',
])

const FRAG_VELOCITY_MOTION_BLUR = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uVelocity; // normalized UV offset per shutter interval
uniform int uSamples;
in vec2 vUv;
out vec4 fragColor;

void main() {
  int n = clamp(uSamples, 3, 24);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 24; i++) {
    if (i >= n) break;
    float t = (float(i) / float(max(n - 1, 1))) - 0.5;
    vec3 s = texture(uTexture, clamp(vUv + uVelocity * t, 0.0, 1.0)).rgb;
    acc += pow(max(s, 0.0), vec3(2.2)); // accumulate motion blur in linear light
  }
  vec3 lin = acc / float(n);
  fragColor = vec4(pow(clamp(lin, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}
`

const FRAG_OPTICAL_HALATION = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uTexelSize;
uniform float uThreshold;
uniform float uRadius;
uniform float uIntensity;
uniform vec3 uHalationTint;
in vec2 vUv;
out vec4 fragColor;

vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 toSrgb(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }

vec3 sampleBrightLinear(vec2 uv) {
  vec3 c = toLinear(texture(uTexture, clamp(uv, 0.0, 1.0)).rgb);
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return c * smoothstep(uThreshold, 1.0, luma);
}

void main() {
  vec3 base = toLinear(texture(uTexture, vUv).rgb);
  vec2 stepUv = uTexelSize * max(uRadius, 1.0);
  vec3 bloom = sampleBrightLinear(vUv) * 0.22;
  bloom += sampleBrightLinear(vUv + vec2(stepUv.x, 0.0)) * 0.12;
  bloom += sampleBrightLinear(vUv - vec2(stepUv.x, 0.0)) * 0.12;
  bloom += sampleBrightLinear(vUv + vec2(0.0, stepUv.y)) * 0.12;
  bloom += sampleBrightLinear(vUv - vec2(0.0, stepUv.y)) * 0.12;
  bloom += sampleBrightLinear(vUv + stepUv) * 0.075;
  bloom += sampleBrightLinear(vUv - stepUv) * 0.075;
  bloom += sampleBrightLinear(vUv + vec2(stepUv.x, -stepUv.y)) * 0.075;
  bloom += sampleBrightLinear(vUv + vec2(-stepUv.x, stepUv.y)) * 0.075;
  vec3 outLin = base + bloom * uHalationTint * uIntensity;
  fragColor = vec4(toSrgb(outLin), 1.0);
}
`

const FRAG_CHROMATIC_GRAIN_VIGNETTE = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform float uAberration;
uniform float uGrainAmount;
uniform float uVignette;
uniform float uTime;
in vec2 vUv;
out vec4 fragColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 dir = vUv - 0.5;
  float dist = length(dir);
  vec2 shift = dir * uAberration * dist;
  float r = texture(uTexture, clamp(vUv + shift, 0.0, 1.0)).r;
  float g = texture(uTexture, vUv).g;
  float b = texture(uTexture, clamp(vUv - shift, 0.0, 1.0)).b;
  vec3 col = vec3(r, g, b);
  float grain = (hash12(vUv * 1024.0 + uTime * 37.0) - 0.5) * uGrainAmount;
  float vig = 1.0 - smoothstep(0.35, 0.92, dist) * uVignette;
  fragColor = vec4(clamp((col + grain) * vig, 0.0, 1.0), 1.0);
}
`

const FRAG_LINEAR_ACES_TONEMAP = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform float uExposure;
uniform float uDitherAmount;
in vec2 vUv;
out vec4 fragColor;

vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 toSrgb(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }

// ACES Filmic approximation (Krzysztof Narkowicz)
vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

float ditherHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
}

void main() {
  vec3 lin = toLinear(texture(uTexture, vUv).rgb) * max(uExposure, 0.05);
  vec3 mapped = acesFilm(lin);
  vec3 srgb = toSrgb(mapped);
  // Subtle triangular-like dither suppresses 8-bit dark-gradient banding
  srgb += ditherHash(gl_FragCoord.xy) * uDitherAmount;
  fragColor = vec4(clamp(srgb, 0.0, 1.0), 1.0);
}
`

export function buildWebglPostShaderBundle({
  motionBlurSamples = 9,
  halationThreshold = 0.65,
  halationRadius = 6.0,
  halationIntensity = 0.48,
  aberration = 0.008,
  grainAmount = 0.035,
  vignette = 0.32,
  exposure = 1.08,
  ditherAmount = 0.004,
  cursorPulse = null,
} = {}) {
  const extraShaders = cursorPulse
    ? { 'cursor-sdf-pulse': buildWebglCursorPulseShader(typeof cursorPulse === 'object' ? cursorPulse : {}) }
    : {}
  return {
    ok: true,
    version: 'webgl2-glsl-300es',
    colorPipeline: 'srgb-to-linear -> optical-fx -> aces-filmic -> srgb+dither',
    shaders: {
      'velocity-motion-blur': {
        fragmentSource: FRAG_VELOCITY_MOTION_BLUR,
        uniforms: {
          uSamples: Math.max(3, Math.min(24, Math.round(Number(motionBlurSamples) || 9))),
          uVelocity: [0, 0],
        },
      },
      'optical-halation': {
        fragmentSource: FRAG_OPTICAL_HALATION,
        uniforms: {
          uThreshold: Math.max(0, Math.min(1, Number(halationThreshold) || 0.65)),
          uRadius: Math.max(1, Math.min(32, Number(halationRadius) || 6.0)),
          uIntensity: Math.max(0, Math.min(2, Number(halationIntensity) || 0.48)),
          uHalationTint: [1.15, 0.88, 0.82],
        },
      },
      'chromatic-grain-vignette': {
        fragmentSource: FRAG_CHROMATIC_GRAIN_VIGNETTE,
        uniforms: {
          uAberration: Math.max(0, Math.min(0.05, Number(aberration) || 0.008)),
          uGrainAmount: Math.max(0, Math.min(0.25, Number(grainAmount) || 0.035)),
          uVignette: Math.max(0, Math.min(1, Number(vignette) || 0.32)),
          uTime: 0,
        },
      },
      ...extraShaders,
      'linear-aces-tonemap': {
        fragmentSource: FRAG_LINEAR_ACES_TONEMAP,
        uniforms: {
          uExposure: Math.max(0.05, Math.min(4.0, Number(exposure) || 1.08)),
          uDitherAmount: Math.max(0, Math.min(0.02, Number(ditherAmount) || 0.004)),
        },
      },
    },
  }
}

/**
 * Generates an inline `<script>` tag that exposes `window.__DSH_webglPostFx`
 * with the full linear-space WebGL2 shader bundle for Chromium frame renderers.
 */
export function buildWebglPostOverlayScript(options = {}) {
  const bundle = buildWebglPostShaderBundle(options)
  const serialized = JSON.stringify(bundle)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  return `<script data-dsh-webgl-post="1">
window.__DSH_webglPostFx=${serialized};
window.__DSH_webglPostFxSupported=function(){
  try{var c=document.createElement('canvas');return !!c.getContext('webgl2');}catch(e){return false;}
};
</script>`
}


export function buildWebglPostFxProgramSnippet({ bloomThreshold = 0.82, bloomStrength = 0.25 } = {}) {
  const thr = Math.max(0.1, Math.min(2.0, Number(bloomThreshold) || 0.82)).toFixed(3)
  const str = Math.max(0.0, Math.min(2.0, Number(bloomStrength) || 0.25)).toFixed(3)
  return `window.__DSH_runWebglPostFxPass = function(canvas) {
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl) return { ok: false, reason: 'webgl-unavailable' };
  const vsSrc = 'attribute vec2 a_pos; varying vec2 v_uv; void main(){ v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }';
  const fsSrc = 'precision mediump float; varying vec2 v_uv; uniform sampler2D u_tex; void main(){ vec3 c = texture2D(u_tex, v_uv).rgb; float lum = dot(c, vec3(0.2126,0.7152,0.0722)); vec3 bloom = max(c - vec3(${thr}), 0.0) * ${str}; vec3 mapped = (c + bloom) * (2.51 * (c + bloom) + 0.03) / ((c + bloom) * (2.43 * (c + bloom) + 0.59) + 0.14); gl_FragColor = vec4(clamp(mapped, 0.0, 1.0), 1.0); }';
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null; };
  const vs = mk(gl.VERTEX_SHADER, vsSrc), fs = mk(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return { ok: false, reason: 'shader-compile-failed' };
  const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { ok: false, reason: 'program-link-failed' };
  return { ok: true, program: prog, bloomThreshold: ${thr}, bloomStrength: ${str} };
};`
}

/**
 * Builds a uniform-branched deterministic cursor SDF pulse shader entry
 * wired directly into the WebGL2 post-FX bundle.
 */
export function buildWebglCursorPulseShader(options = {}) {
  const spec = buildCursorSdfShaderSnippet(options)
  return {
    mode: spec.mode,
    fragmentSource: spec.glsl,
    uniforms: {
      uDurationSec: spec.durationSec,
      uMaxRadius: spec.maxRadius,
      uRingThickness: spec.ringThickness,
      uBlurPx: spec.blurPx,
      uCenter: [0.5, 0.5],
      uTriggerSec: 0,
      uTimeSec: 0,
    },
  }
}
