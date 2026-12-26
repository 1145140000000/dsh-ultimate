/**
 * Minimal runnable quickstart check for DSH Ultimate (zero external deps).
 * Usage: node examples/quickstart-check.mjs
 */
import { probeLinuxEnhanceTools, buildLinuxAeEquivalentPipeline } from '../dsh-creative-orchestrator/lib/linux-enhance-bridge.js';
import { listMotionLibraries } from '../dsh-creative-orchestrator/lib/motion-libs.js';
import { snapTimelineToBeats, compileSequenceTimeline } from '../dsh-creative-orchestrator/lib/sequence-composer.js';
import { runPreflightQualityPipeline } from '../dsh-creative-orchestrator/lib/quality-pipeline.js';

const probe = probeLinuxEnhanceTools();
const aePipeline = buildLinuxAeEquivalentPipeline({}, probe);
const motionLibs = listMotionLibraries();

const rawShots = [
  { kind: 'kinetic-type', title: 'INTRO', durationSec: 1.06 },
  { kind: 'split-grid', title: 'BEAT', durationSec: 0.89 },
  { kind: 'wireframe-globe', title: 'OUTRO', durationSec: 1.05 },
];
const beatSnap = snapTimelineToBeats(rawShots, { bpm: 120, beatTimesSec: [1.0, 2.0] }, { toleranceSec: 0.18 });
const timeline = compileSequenceTimeline({
  shots: rawShots,
  fps: 30,
  enforceDiversity: false,
  beatSync: { beatTimesSec: [1.0, 2.0], toleranceSec: 0.18 },
});

const preflight = runPreflightQualityPipeline({
  pipelineMode: 'guided',
  project: {
    has3d: true,
    html: '<html><body style="perspective:1000px"><div style="transform:translateZ(40px)">DSH</div></body></html>',
  },
});

const report = {
  ok: Boolean(aePipeline.ok && beatSnap.ok && timeline.ok && preflight.ok),
  linuxToolsAvailable: `${probe.availableCount}/${probe.totalCount}`,
  aeCapabilitiesAvailableNow: `${aePipeline.summary.availableNow}/${aePipeline.summary.total}`,
  motionLibsInstalledOffline: `${motionLibs.offlineReadyCount}/${motionLibs.totalCount}`,
  threeOfflineReady: motionLibs.threeOfflineReady,
  beatSnap: {
    beatSource: beatSnap.beatSource,
    snappedCount: beatSnap.snappedCount,
    totalDurationSec: beatSnap.totalDurationSec,
  },
  timelineFrames: timeline.totalFrames,
  preflightOk: preflight.ok,
};

console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);
