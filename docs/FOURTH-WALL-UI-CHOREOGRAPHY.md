# Fourth-Wall UI Choreography (`v3.0.64`)

This guide documents the deterministic fourth-wall UI interaction narrative stack integrated into `dsh-ultimate` (`"type": "module"` ESM).

## 1. Six-Phase State Machine (`lib/fourth-wall-ui-motion.js`)
| Phase | Range | Behavior |
|---|---|---|
| `setup` | `0.00–0.14` | Cursor rests near corner; frame stays undisturbed. |
| `peek` | `0.14–0.30` | Cursor enters viewport and begins breaching the inner canvas. |
| `grab` | `0.30–0.44` | Cursor aligns with target, presses down (`pressing: true`), subtle compression. |
| `reposition` | `0.44–0.72` | Cursor drags target across the stage (`dragging: true`) with tilt & lift. |
| `settle` | `0.72–0.88` | Damped spring settle back to target slot. |
| `release` | `0.88–1.00` | Cursor exits cleanly; `breachRatio` returns to `0`. |

## 2. Tactile UI Micro-SFX (`lib/ui-micro-sfx.js`)
Zero-dependency 16-bit mono PCM WAV generator supporting:
- `hover-tick`
- `click-pop`
- `drag-whoosh`
- `snap-thud`
- `release-chime`

Use `deriveMicroSfxCuesFromTimeline(durationSec)` to align cues directly to phase transitions.

## 3. Opt-In `stage-scaffold.js` Integration
Fourth-wall integration is **disabled by default** (`fourthWall: false`) so existing render contracts remain unchanged. When enabled via `{ fourthWall: true }`:
1. `buildInlineFourthWallScript({ durationSec })` injects `window.__DSH_FOURTH_WALL__`.
2. `window.renderFrame(t)` evaluates the current phase and returns `fourthWall` alongside camera/physics/grade telemetry.
