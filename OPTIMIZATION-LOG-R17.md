# OPTIMIZATION-LOG-R17 — Maintenance Hygiene, Animation Integrity & Remote Worker Hardening

Built on top of `DSH-Ultimate-3.0.0-phase55-reborn-opt-r16.zip` (`3.0.0-phase55`). All prior archives (`opt-r1` through `opt-r16`) and the original archive remain untouched.

## Summary of Changes (Zero New Creative Presets / Zero Bloat)

### 1. Security & Reliability Hardening (`scripts/ae-worker-server.mjs`)
- Added bounded JSON body parser `readJsonBody(req, maxBytes = 64 MiB)` returning `413` on oversize payloads and `400` on invalid/non-object JSON (replacing unbounded `for await` buffering).
- Added and exported `isSafeJobId(jobId)` (`^[a-zA-Z0-9._-]+$`, max 128 chars, rejects `..`) and enforced `jobDir.startsWith(resolvedWorkRoot + sep)` to block path traversal.
- Fixed nested signed-packet `jobId` extraction (`body.packet?.packet?.jobId ?? body.packet?.jobId ?? ...`) — previously `signRemotePacket()` wrapped `{ packet, signature }`, so `body.packet.jobId` was always `undefined` and silently fell back to a timestamp.
- Added `compName` argument-injection validation (rejects leading `-` or control characters with `400 invalid-comp-name`).
- Switched routing to `new URL(req.url || '/', 'http://127.0.0.1').pathname`, guarded `sendJson` with `res.headersSent`, returned actual bound port via `server.address()?.port`, and switched CLI entrypoint check to cross-platform `pathToFileURL(resolve(process.argv[1])).href`.

### 2. Modularity & Size Budget (`dsh-creative-orchestrator/index.js`)
- Extracted 22 post-processing, remote AE/Colab dispatch, Linux open-source VFX bridges, audio sources, and final mastering tool registrations into `dsh-creative-orchestrator/lib/registrars/post-and-pipeline-tools.js` (`export function registerPostAndPipelineTools({ ... })` single-line signature matching `phase42-registrar-closure-and-audio-sources.test.mjs`).
- **`dsh-creative-orchestrator/index.js` size**:
  - Before: **`116,737` bytes**
  - After: **`105,504` bytes** (`-11,233` bytes — comfortably below `108,000` B and `14,496` B below the `120,000` B Phase 31 cap).
- Zero tool names, schemas, return shapes, or registration order changed (still 265 live orchestrator tools, 290 manifest tools).

### 3. New Regression Tests (`dsh-creative-orchestrator/tests/round17-hygiene-and-animations.test.mjs`)
- **`R17-1`** (`4.15 ms`): parses `ui/preset-showcase.html` CSS, confirms every `animation` / `animation-name` reference resolves to a real `@keyframes` rule (0 broken references), and confirms non-`:hover` default animations across all 4 tabs.
- **`R17-2`** (`4,079.60 ms`): confirms `scripts/ae-worker-server.mjs` rejects `../escape`, `a/b`, empty, and `..` jobIds (`400 invalid-job-id`) and `-injected` `compName` (`400 invalid-comp-name`).
- **`R17-3`** (`3,837.90 ms`): runs `auditVideoFileFrames()` on a synthetic 14s multi-defect lavfi MP4 (0–4s motion, 4–6s black, 6–9s motion, 9–14s near-static bars w/ subtle noise), confirming `coverageRatio >= 0.9` and detection of **both** `blackIntervals` and `nearStaticIntervals`.
- **`R17-4`** (`0.90 ms`): asserts `index.js < 108,000` bytes and single-line `registerPostAndPipelineTools({ ... })` signature.

## Verification Results
- `node scripts/verify-release.mjs --check-only`: **PASS** (429 JS/MJS syntax checks, `v3.0.0-phase55`, 3 plugins, 290 manifest tools, 265 live orchestrator tools, UI/theme/config parity & cross-package import checks).
- `npm run test:host-sim`: **2 pass / 0 fail / 2 skip** (optional `dsh-aipj-preset`).
- `npm --prefix dsh-svg-motion test`: **71 pass / 0 fail / 0 skip**.
- `npm --prefix dsh-atomstudy test`: **5 pass / 0 fail / 0 skip**.
- `npm --prefix engine/dsh-audio-engine test`: **11 pass / 0 fail / 0 skip**.
- `npm --prefix dsh-creative-orchestrator test` (full suite): **860 pass / 0 fail / 0 skip** (`duration_ms 102752.72432`).
