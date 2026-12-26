# R7.10.8 — Subtitle Layout Geometry QA

## Delivered
- Added `analyzeSubtitleLayoutCollisions()` for subtitle cues with explicitly supplied normalized `x/y/width/height` boxes.
- Detects only pairs whose time intervals and normalized rectangles overlap beyond a configurable area ratio.
- Integrates geometry evidence and review-level `SUBTITLE_BOX_COLLISION` findings into the media quality report.
- Adds approval-gated repair-plan mapping; no subtitle edits or media changes are executed.
- Missing/invalid geometry remains a coverage gap. This does not claim OCR, face/object avoidance, or semantic visual understanding.
- Orchestrator package version: 2.0.14.

## Validation
- Focused quality-report tests include temporal and geometric collision cases.
