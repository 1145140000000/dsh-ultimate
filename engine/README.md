# Audio engine companion package

`dsh-audio-engine/` is the standalone CommonJS audio-engine track preserved in this consolidated source release. It remains independently testable and dependency-free.

The canonical DSH Cordis integration is `../dsh-creative-orchestrator/`: its versioned audio project model, locked persistence, edit history, analyzer, effect/automation renderer, preview and stem tools are the supported plugin-facing path. The standalone engine is retained as a separately testable reference/adapter package; it is **not** silently imported into the Cordis plugin, and the two project schemas are not claimed to be wire-compatible.

Run the companion package tests from this directory:

```sh
cd dsh-audio-engine && npm test
```
