# OPTIMIZATION-LOG-R18 — Linux Compatibility Audit & Native AE-Replacement Layer

Built on top of `DSH-Ultimate-3.0.0-phase55-reborn-opt-r17.zip` (`3.0.0-phase55`). All prior archives (`opt-r1` through `opt-r17`) and the original archive remain untouched.

## Summary of Changes (Zero New Creative Presets / Zero Bloat)

### 1. Linux Chromium & Playwright Discovery (`dsh-creative-orchestrator/lib/chromium-discovery.js`)
- Extended env-var override resolution to check `DSH_CHROMIUM_PATH`, `CHROMIUM_PATH`, `CHROME_BIN`, `CHROME_PATH`, and `CHROME`.
- Extended Playwright cache scanning to check `PLAYWRIGHT_BROWSERS_PATH` before `~/.cache/ms-playwright` and `/root/.cache/ms-playwright` (checking both `chrome-linux64/chrome` and `chrome-linux/chrome`).

### 2. Linux CJK Font Fallbacks (Prevent Tofu Boxes `□□□`)
- Added `"Noto Sans CJK SC", "Source Han Sans SC", "WenQuanYi Zen Hei", "Droid Sans Fallback"` to both:
  - `ui/production-dashboard.html` (and byte-synced mirror `dsh-creative-orchestrator/ui/production-dashboard.html`)
  - `ui/preset-showcase.html` (and byte-synced mirror `dsh-creative-orchestrator/ui/preset-showcase.html`)
- Confirmed `remotion-templates/*.js` and `caption-style-presets.js` required no edits, preserving all `round7-template-parity.test.mjs` baseline hashes.

### 3. Shell Scripts, Line Endings & Case-Sensitivity Audit
- Confirmed **0** CRLF files across all `.sh`, `.mjs`, and `.js` files.
- Confirmed all 7 `.sh` scripts pass `bash -n`.
- Confirmed **0** case-mismatched relative imports on Linux ext4.
- Confirmed **0** hardcoded Windows paths (`C:\\`, `AppData`, `path.win32`) in runtime code (excluding Windows/macOS-targeting `scripts/ae-worker-server.mjs`).

### 4. Linux-Native AE-Replacement Capability Layer (`dsh-creative-orchestrator/lib/linux-enhance-bridge.js`)
Added 4 clean, deterministic, zero-hallucination exports:
- `probeLinuxEnhanceTools({ overrides })`: non-destructive PATH/executable probe for `ffmpeg`, `ffprobe`, `blender`, `yt-dlp`, `python3`, `natron` (`NatronRenderer`), `otio` (`otioconvert`), `rife-ncnn-vulkan`, and `realesrgan-ncnn-vulkan`.
- `compileAeFxToFfmpegFilters(fxSpec)`: compiles AE-style stacks (`chromaKey`, `upscale`, `denoise`, `motionBlur`/`tmix`, `glow`/`halation` via `split`+`gblur`+`blend=screen`, `chromaticAberration`/`rgbashift`, `sharpen`/`unsharp`, `filmGrain`/`noise`, `vignette`) into deterministic, runnable FFmpeg filter strings with clamped numeric bounds.
- `evaluateAeExpression(expr, opts)`: pure-JS deterministic evaluator (no `eval()`) for `wiggle`, `overshoot`, `spring`, `loopOut` (`cycle`/`pingpong`), and cubic-bezier `ease`.
- `buildLinuxAeEquivalentPipeline(spec, probe)`: honest capability matrix distinguishing `native-runnable-now` vs `optional-binary-missing`.

### 5. AE → Linux Capability Mapping Table

| AE Capability | Primary Linux Engine | Fallback Engine | Status Model |
| --- | --- | --- | --- |
| Time-Remap / Optical Flow Slow-Mo | `rife-ncnn-vulkan` | `ffmpeg:minterpolate` | `native-runnable-now` (FFmpeg fallback) |
| Chroma Key / Alpha / Blend Modes | `NatronRenderer` | `ffmpeg:chromakey+alphamerge+blend` | `native-runnable-now` (FFmpeg fallback) |
| Motion Blur / Shutter Angle (180°/360°) | `ffmpeg:tmix+tblend` | `blender:motion_blur` | `native-runnable-now` |
| Glow / Halation / CA / Grain / Vignette / Sharpen | `ffmpeg:gblur+blend+rgbashift+noise+vignette+unsharp` | `chromium:webgl2-glsl` | `native-runnable-now` |
| AI Upscale / Denoise | `realesrgan-ncnn-vulkan` | `ffmpeg:scale=lanczos+hqdn3d` | `native-runnable-now` (FFmpeg fallback) |
| Expressions & Graph Editor | `dsh:evaluateAeExpression` | `chromium:webgl-keyframe-bake` | `native-runnable-now` |
| 3D Camera / PBR / DOF / Lights | `blender` (5.x guarded) | `threejs:webgl-swiftshader` | `native-runnable-now` |
| NLE Interchange (.otio / FCPXML / EDL) | `otioconvert` | `dsh:buildOtioTimelineJson` | `optional-binary-missing` when `otioconvert` absent |

Optional Linux binaries (`natron`, `rife-ncnn-vulkan`, `realesrgan-ncnn-vulkan`, `otioconvert`, `demucs`, `whisperx`) degrade gracefully without crashing.

### 6. Linux Doctor Summary (`dsh-creative-orchestrator/lib/studio-doctor.js`)
- Added `linuxCompat` object (`platform`, `chromiumPath`, `blenderPath`, `cjkFontsDetected`, `optionalLinuxTools`) alongside existing doctor fields.

## Regression Tests Added (`dsh-creative-orchestrator/tests/round18-linux-compat.test.mjs`)
- `R18-1` (`3.45 ms`): Chromium/Playwright `chrome-linux64/chrome` discovery and `CHROMIUM_PATH`/`CHROME_BIN`/`CHROME_PATH` env overrides.
- `R18-2` (`27.55 ms`): all `.sh` scripts use LF line endings and pass `bash -n`.
- `R18-3` (`52.61 ms`): zero case-mismatched relative imports or hardcoded Windows paths in runtime code.
- `R18-4` (`2.53 ms`): `probeLinuxEnhanceTools()` cleanly distinguishes available vs missing optional Linux binaries.
- `R18-5` (`5,206.59 ms`): `studio-doctor.js` exposes `linuxCompat` and both UI HTML files include Linux CJK fallbacks & stay byte-synced.
- `R18-6` (`377.39 ms`): real FFmpeg execution proof of `compileAeFxToFfmpegFilters()` (`tmix` + `gblur` + `rgbashift` + `noise` + `vignette`) producing a valid non-black PNG (`meanLuminance > 15`).
- `R18-7` (`0.67 ms`): deterministic `evaluateAeExpression()` checks for `wiggle`, `overshoot`, `spring`, `loopOut`, and `ease`.
- `R18-8` (`5.78 ms`): `buildLinuxAeEquivalentPipeline()` returns honest `availableNow` booleans matching live probes.

## Verification Results
- `node scripts/verify-release.mjs --check-only`: **PASS** (430 JS/MJS syntax checks, `v3.0.0-phase55`, 3 plugins, 290 manifest tools, 265 live orchestrator tools, UI/theme/config parity & cross-package imports).
- `npm run test:host-sim`: **2 pass / 0 fail / 2 skip** (optional `dsh-aipj-preset`).
- `npm --prefix dsh-svg-motion test`: **71 pass / 0 fail / 0 skip**.
- `npm --prefix dsh-atomstudy test`: **5 pass / 0 fail / 0 skip**.
- `npm --prefix engine/dsh-audio-engine test`: **11 pass / 0 fail / 0 skip**.
- `npm --prefix dsh-creative-orchestrator test` (full suite): **868 pass / 0 fail / 0 skip** (`duration_ms 103762.194357`).
