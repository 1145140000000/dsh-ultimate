# Phase 53 — Structural Closeout

## Scope
This phase closes the guided-mode registration bypass and adds a render-boundary source audit without introducing a new rendering engine or another metadata gate.

## Changes
- Guided is now the default runtime mode unless `DSH_PIPELINE_MODE=studio` (or explicit `pipelineMode: "studio"`) is selected.
- In Guided, this package physically registers only its local core tools from `GUIDED_CORE_TOOLS`; `atomstudy_moodreel_distill` is owned and registered by the builtin atomstudy module (`modules/atomstudy`) and is explicitly delegated rather than duplicated.
- The Guided registration surface does not expose compact dynamic tool discovery/invocation meta-tools. Studio retains the existing full/compact behavior.
- `render-executor` audits source strings found in the actual segment/project payload (HTML, GLSL, shader and code fields) immediately before invoking the renderer. High-severity source patterns fail closed in Guided; Studio emits audit evidence but does not block.
- `chromium-webgl-renderer` repeats the audit against the final HTML string produced by `htmlFor()` immediately before `Page.setDocumentContent`, catching generated/bundled HTML that was not present in the original project metadata.
- The builtin atomstudy module (`modules/atomstudy`) now follows the same mode policy: Guided physically registers only `atomstudy_moodreel_distill`; Studio restores its complete tool set. This closes the ninth-tool ownership gap.
- Audit findings are emitted as `source-audit` events and identify the source path and heuristic rule.
- Added focused regression tests and exported the source audit helper.

## Important limitation
This is a source-level heuristic audit, not a pixel-level visual proof. It cannot reliably detect CSS generated at runtime, shader code assembled dynamically, or anti-patterns that are visually equivalent but syntactically different. Pixel coverage/black-frame checks require inspecting actual rendered frames and are not claimed as complete in this phase.

## Verification
- `node --check` on all modified runtime modules.
- Focused Phase53 + Chromium renderer tests: 13/13 passed.
- `tests/apply.test.mjs`: 11/11 passed (Studio compatibility and legacy full/compact inventory).
- A full-suite run completed 92 reported test cases with no reported assertion failures but did not terminate within the 300-second harness limit because of lingering process handles; it is therefore not marked as a clean full-suite pass.
- No real DeepSeek Harness host registration test is claimed by this source package test run.
- No real DeepSeek Harness host registration test is claimed by this source package test run.
