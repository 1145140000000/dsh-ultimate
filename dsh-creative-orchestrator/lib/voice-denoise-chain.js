export const VOICE_DENOISE_VERSION = '3.0.139';

export const ENGINES = Object.freeze({
  deepfilternet: Object.freeze({
    id: 'deepfilternet',
    name: 'DeepFilterNet',
    role: 'default',
    license: 'MIT/Apache-2.0',
    sampleRateHz: 48000,
    cpuRealtime: true,
    dereverb: 'partial'
  }),
  resembleEnhance: Object.freeze({
    id: 'resemble-enhance',
    name: 'Resemble Enhance',
    role: 'optional-full-repair',
    license: 'Apache-2.0',
    sampleRateHz: 44100,
    cpuRealtime: false,
    dereverb: 'full'
  })
});

export const LIMITS = Object.freeze({
  strengthRecommendedMin: 20,
  strengthRecommendedMax: 40,
  dryAt: 65,
  muffledAt: 100,
  noiseFloorWarnDb: -45,
  breathKeepSec: 0.2,
  maxCharsPerSentence: 25,
  voicePeakDb: Object.freeze([-12, -6]),
  bgmDb: Object.freeze([-28, -24]),
  levelDiffDb: Object.freeze([14, 18]),
  airBandKhz: Object.freeze([4, 8]),
  micDistanceCm: Object.freeze([12, 18]),
  micAngleDeg: 45
});

function resolveEngine(engineId) {
  if (engineId === undefined || engineId === 'deepfilternet') {
    return ENGINES.deepfilternet;
  }
  if (engineId === 'resemble-enhance' || engineId === 'resembleEnhance') {
    return ENGINES.resembleEnhance;
  }
  return null;
}

export function planVoiceDenoise(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const errors = [];
  const warnings = [];
  const steps = [];

  const trackType = src.trackType ?? 'voice';
  if (trackType === 'music') {
    errors.push('music track forbidden: voice track only');
  } else if (trackType !== 'voice') {
    errors.push('invalid trackType: expected voice');
  }

  const channels = src.channels ?? 1;
  const monoDownmixRegistered = Boolean(src.monoDownmixRegistered);
  if (!Number.isFinite(channels) || channels < 1) {
    errors.push('invalid channels count');
  } else if (channels > 1 && !monoDownmixRegistered) {
    errors.push('multichannel input requires registered mono downmix');
  }

  const selectedEngine = resolveEngine(src.engine);
  if (!selectedEngine) {
    errors.push('unknown denoise engine');
  }

  const strengthPct = src.strengthPct ?? 30;
  if (!Number.isFinite(strengthPct) || strengthPct < 0 || strengthPct > 100) {
    errors.push('invalid strengthPct: must be finite 0-100');
  } else if (strengthPct >= LIMITS.muffledAt) {
    errors.push('strength 100% sounds muffled; keep within 20-40% to preserve breath');
  } else if (strengthPct >= LIMITS.dryAt) {
    warnings.push('strength >=65% sounds dry; keep within 20-40% to preserve breath');
  } else if (strengthPct > LIMITS.strengthRecommendedMax) {
    warnings.push('strength above recommended 20-40% range');
  } else if (strengthPct < LIMITS.strengthRecommendedMin) {
    warnings.push('strength below recommended 20-40% range');
  }

  if (src.noiseFloorPeakDb !== undefined) {
    if (!Number.isFinite(src.noiseFloorPeakDb)) {
      errors.push('invalid noiseFloorPeakDb');
    } else if (src.noiseFloorPeakDb > LIMITS.noiseFloorWarnDb) {
      warnings.push(
        'noise floor peak > -45 dB: apply physical fix first (dynamic mic or lavalier, mic angled down 45 degrees, 12-18cm from mouth)'
      );
    }
  }

  if (src.micAngleDeg !== undefined) {
    if (!Number.isFinite(src.micAngleDeg)) {
      errors.push('invalid micAngleDeg');
    } else if (src.micAngleDeg !== LIMITS.micAngleDeg) {
      warnings.push('recommended mic angle is 45 degrees downward');
    }
  }

  if (src.micDistanceCm !== undefined) {
    if (!Number.isFinite(src.micDistanceCm)) {
      errors.push('invalid micDistanceCm');
    } else if (
      src.micDistanceCm < LIMITS.micDistanceCm[0] ||
      src.micDistanceCm > LIMITS.micDistanceCm[1]
    ) {
      warnings.push('recommended mic distance is 12-18cm from mouth');
    }
  }

  steps.push('verify voice-only track and registered mono downmix');
  steps.push('pre-check noise floor peak (warn if > -45 dB; prefer physical mic placement fix first)');
  if (selectedEngine) {
    if (selectedEngine.id === 'resemble-enhance') {
      steps.push('apply optional full repair Resemble Enhance (Apache-2.0) at 20-40% strength');
    } else {
      steps.push('apply default DeepFilterNet (MIT/Apache-2.0, 48kHz, CPU realtime, partial dereverb) at 20-40% strength');
    }
  }
  steps.push('verify 4-8kHz breath/air band retained after denoise');
  steps.push('check ~0.2s breath gaps and <=25 chars per sentence');
  steps.push('check voice (-12 to -6 dB), BGM (-28 to -24 dB, 14-18 dB diff), and separate transcription/listening gates');

  return {
    advisoryOnly: true,
    version: VOICE_DENOISE_VERSION,
    ok: errors.length === 0,
    engine: selectedEngine,
    monoDownmixRegistered: channels === 1 ? true : monoDownmixRegistered,
    steps,
    warnings,
    errors
  };
}

export function validateLevels(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const errors = [];
  const warnings = [];
  const { voicePeakDb, bgmDb, bgmHasLyrics, bgmStrongDrums } = src;

  if (!Number.isFinite(voicePeakDb)) {
    errors.push('invalid voicePeakDb');
  } else if (voicePeakDb < LIMITS.voicePeakDb[0] || voicePeakDb > LIMITS.voicePeakDb[1]) {
    errors.push('voicePeakDb must be within -12 to -6 dB');
  }

  let diffDb = null;
  if (bgmDb !== undefined && bgmDb !== null) {
    if (!Number.isFinite(bgmDb)) {
      errors.push('invalid bgmDb');
    } else {
      if (bgmDb < LIMITS.bgmDb[0] || bgmDb > LIMITS.bgmDb[1]) {
        errors.push('bgmDb must be within -28 to -24 dB');
      }
      if (Number.isFinite(voicePeakDb)) {
        diffDb = voicePeakDb - bgmDb;
        if (diffDb < LIMITS.levelDiffDb[0] || diffDb > LIMITS.levelDiffDb[1]) {
          errors.push('voice-to-BGM level difference must be 14-18 dB');
        }
      }
    }
  }

  if (bgmHasLyrics) {
    errors.push('BGM with lyrics is forbidden');
  }
  if (bgmStrongDrums) {
    errors.push('BGM with strong drum beats is forbidden');
  }

  return {
    advisoryOnly: true,
    ok: errors.length === 0,
    diffDb,
    warnings,
    errors
  };
}

export function validateBreathAndSentences({ sentences = [], breathGapsSec = [] } = {}) {
  const errors = [];
  const warnings = [];
  let maxChars = 0;

  if (!Array.isArray(sentences)) {
    errors.push('sentences must be an array');
  } else {
    for (let i = 0; i < sentences.length; i += 1) {
      const s = sentences[i];
      if (typeof s !== 'string') {
        errors.push(`sentence[${i}] must be a string`);
      } else {
        const len = Array.from(s.trim()).length;
        if (len > maxChars) {
          maxChars = len;
        }
        if (len > LIMITS.maxCharsPerSentence) {
          errors.push(`sentence[${i}] exceeds 25 chars limit (${len})`);
        }
      }
    }
  }

  if (!Array.isArray(breathGapsSec)) {
    errors.push('breathGapsSec must be an array');
  } else {
    for (let i = 0; i < breathGapsSec.length; i += 1) {
      const gap = breathGapsSec[i];
      if (!Number.isFinite(gap) || gap < 0) {
        errors.push(`breathGapsSec[${i}] is invalid`);
      } else if (gap === 0) {
        errors.push(`breathGapsSec[${i}] is 0s; keep ~0.2s breath gap`);
      } else if (gap < LIMITS.breathKeepSec) {
        warnings.push(`breathGapsSec[${i}] (${gap}s) is below ~0.2s breath gap`);
      }
    }
  }

  return {
    advisoryOnly: true,
    ok: errors.length === 0,
    maxChars,
    warnings,
    errors
  };
}

export function validateAirBand({ airBandRetained, airBandEnergyRatio } = {}) {
  const errors = [];
  const warnings = [];

  if (airBandRetained === false) {
    errors.push('4-8kHz breath/air band not retained after denoise');
  }

  if (airBandEnergyRatio !== undefined) {
    if (!Number.isFinite(airBandEnergyRatio) || airBandEnergyRatio < 0) {
      errors.push('invalid airBandEnergyRatio');
    } else if (airBandEnergyRatio < 0.5) {
      errors.push('4-8kHz air band energy ratio below 0.5');
    } else if (airBandEnergyRatio < 0.7) {
      warnings.push('4-8kHz air band energy slightly attenuated');
    }
  }

  if (airBandRetained === undefined && airBandEnergyRatio === undefined) {
    warnings.push('4-8kHz air band retention not verified');
  }

  return {
    advisoryOnly: true,
    ok: errors.length === 0,
    bandKhz: LIMITS.airBandKhz,
    warnings,
    errors
  };
}

export function acceptanceGates({ transcription, listening } = {}) {
  const transcriptionPassed = Boolean(
    transcription && (transcription === true || transcription.passed === true)
  );
  const listeningPassed = Boolean(
    listening && (listening === true || listening.passed === true)
  );

  return {
    advisoryOnly: true,
    separate: true,
    transcription: {
      gate: 'transcription-chain',
      passed: transcriptionPassed
    },
    listening: {
      gate: 'listening-chain',
      passed: listeningPassed
    },
    ok: transcriptionPassed && listeningPassed
  };
}

export function buildVoiceDenoiseChain(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const plan = planVoiceDenoise(src.plan ?? src);
  const levels = validateLevels(src.levels ?? src);
  const breath = validateBreathAndSentences(src.breath ?? src);
  const air = validateAirBand(src.air ?? src);
  const gates = acceptanceGates(src.gates ?? src);

  return {
    advisoryOnly: true,
    version: VOICE_DENOISE_VERSION,
    ok: plan.ok && levels.ok && breath.ok && air.ok && gates.ok,
    plan,
    levels,
    breath,
    air,
    gates
  };
}
