# OPTIMIZATION-LOG-R19

Round 19 rebuilds `ui/preset-showcase.html` (and byte-identical mirror `dsh-creative-orchestrator/ui/preset-showcase.html`) so every single preset preview runs a **bespoke, domain-accurate live animation** derived directly from the real catalogs (`dsh-svg-motion/presets/styles.json`, `dsh-svg-motion/presets/rhythm.json`, `dsh-svg-motion/transitions.js`, and `dsh-creative-orchestrator/lib/ae-smooth-transitions.js`) — replacing R16's generic shared loops.

## Summary of Changes

- **26 unique style archetypes (`STYLE_ARCHETYPES`)**: Every style `00`–`25` renders its own distinct DOM/SVG/CSS motion motif using real palette and mood from `styles.json`.
- **22 unique transition variants (`TRANSITION_VARIANTS`)**: All 13 catalog transitions (`A`–`M`) and all 9 `AE_SMOOTH_TRANSITIONS` render distinct, effect-matched preview animations.
- **7 data-driven rhythm previews**: Playheads, pulse rings, beat markers, and `cinema-trailer-95` color-world shifts are driven directly by real `rhythm.json` BPM / `cutsPerMin` / `beatSec` / `avgShotSec`.
- **Live stage / UI kit demos**: `Hypercut2DStage` (`sd-hyper`), `Staggered3DStage` (`sd-3d-stack`), `EditorialCardStage` (`sd-bento`), `ChatDramaStage` (`sd-chat`), `behindSubject`, staggered `matrix-tile`, and shimmering `think-accordion` with live ticking timer.
- **CSS integrity & offline parity**: 41 `@keyframes` rules (`r19*`), 41 referenced, 0 unresolved; zero external CDNs; Linux CJK font fallback (`Noto Sans CJK SC`) and `prefers-reduced-motion: reduce` preserved; mirrors byte-identical.
- **Tests updated/added**:
  - Updated legacy R16/R17 selector & keyframe marker assertions in `dsh-creative-orchestrator/tests/round16-deploy-polish.test.mjs` (`R16-5`) and `dsh-creative-orchestrator/tests/round17-hygiene-and-animations.test.mjs` (`R17-1`).
  - Added `dsh-creative-orchestrator/tests/round19-showcase-unique-animations.test.mjs` (`R19-1`–`R19-5`).

## Style Archetype Mapping (26/26 Unique)

| Style ID | Archetype Key |
| --- | --- |
| `editorial-natural` | `editorial-rule` |
| `flat-science` | `science-capsules` |
| `math-motion` | `math-orbit-dft` |
| `keynote-min` | `keynote-beam` |
| `whiteboard` | `whiteboard-draw` |
| `cyber-glitch` | `cyber-glitch-rgb` |
| `ink-landscape` | `ink-wash-seal` |
| `data-viz` | `data-bar-race` |
| `pixel-8bit` | `pixel-grid` |
| `code-screen` | `code-scroll` |
| `clay-3d` | `clay-orb` |
| `vertical-short` | `phone-frame` |
| `pop-comic` | `comic-halftone` |
| `memphis` | `memphis-shapes` |
| `swiss-poster` | `swiss-grid` |
| `neon-brick` | `neon-glow` |
| `film-doc` | `film-grain` |
| `blueprint` | `blueprint-cad` |
| `radial-spectrum` | `radial-eq` |
| `glass-gradient` | `aurora-glass` |
| `white-cutout-mv` | `cutout-zdepth` |
| `acid-gothic-editorial` | `acid-orbital-hud` |
| `frame-portal-museum` | `museum-portal` |
| `cyber-astrolabe-gothic` | `astrolabe-wheel` |
| `pastel-scrapbook-amv` | `scrapbook-tape` |
| `noir-magenta-lyric` | `noir-slit` |

## Transition Variant Mapping (22/22 Unique)

| Transition ID | Source | Variant Key |
| --- | --- | --- |
| `A` | Catalog (`transitions.js`) | `cat-a-stroke` |
| `B` | Catalog (`transitions.js`) | `cat-b-morph` |
| `C` | Catalog (`transitions.js`) | `cat-c-focus` |
| `D` | Catalog (`transitions.js`) | `cat-d-refute` |
| `E` | Catalog (`transitions.js`) | `cat-e-lightwipe` |
| `F` | Catalog (`transitions.js`) | `cat-f-audiobridge` |
| `G` | Catalog (`transitions.js`) | `cat-g-afterimage` |
| `H` | Catalog (`transitions.js`) | `cat-h-constellation` |
| `I` | Catalog (`transitions.js`) | `cat-i-haloring` |
| `J` | Catalog (`transitions.js`) | `cat-j-squashline` |
| `K` | Catalog (`transitions.js`) | `cat-k-anchor` |
| `L` | Catalog (`transitions.js`) | `cat-l-contour` |
| `M` | Catalog (`transitions.js`) | `cat-m-mosaic` |
| `ae3dCameraWhip` | `ae-smooth-transitions.js` | `ae-whip-3d` |
| `aeFilmstripRoll` | `ae-smooth-transitions.js` | `ae-filmstrip` |
| `aeSplineFlowFollow` | `ae-smooth-transitions.js` | `ae-spline-orb` |
| `aePerspectivePortal` | `ae-smooth-transitions.js` | `ae-portal-3d` |
| `aeMotionSliceDrift` | `ae-smooth-transitions.js` | `ae-slice-drift` |
| `aeDepthParallaxRack` | `ae-smooth-transitions.js` | `ae-rack-focus` |
| `aeAnchorMatchCut` | `ae-smooth-transitions.js` | `ae-anchor-lock` |
| `aeContourLineToMask` | `ae-smooth-transitions.js` | `ae-contour-mask` |
| `aeMosaicBlockShatter` | `ae-smooth-transitions.js` | `ae-mosaic-shatter` |

## Verification

- `node scripts/verify-release.mjs --check-only`: **PASS** (431 JS/MJS files, 3 plugins / 290 tools, live registration 265 tools, UI parity passed for `production-dashboard.html` and `preset-showcase.html`).
- `round10-preset-showcase.test.mjs`: **3/3 pass**.
- `round17-hygiene-and-animations.test.mjs`: **4/4 pass**.
- `round19-showcase-unique-animations.test.mjs`: **5/5 pass** (299.94 ms).
- Full suite `npm --prefix dsh-creative-orchestrator test`: **872/873 pass** (`duration_ms 116766.19`); the single failure (`R16-5` asserting pre-R19 keyframe names) was updated to R19's `r19*` keyframes and re-verified via `round16-deploy-polish.test.mjs`: **5/5 pass** (12.12 s).
