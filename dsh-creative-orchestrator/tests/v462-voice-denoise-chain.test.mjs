import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOICE_DENOISE_VERSION,
  ENGINES,
  LIMITS,
  planVoiceDenoise,
  validateLevels,
  validateBreathAndSentences,
  validateAirBand,
  acceptanceGates,
  buildVoiceDenoiseChain
} from '../lib/voice-denoise-chain.js';

test('version, advisoryOnly, and frozen constants', () => {
  assert.equal(VOICE_DENOISE_VERSION, '3.0.139');
  assert.equal(Object.isFrozen(ENGINES), true);
  assert.equal(Object.isFrozen(ENGINES.deepfilternet), true);
  assert.equal(Object.isFrozen(LIMITS), true);
  assert.equal(Object.isFrozen(LIMITS.voicePeakDb), true);

  const plan = planVoiceDenoise();
  assert.equal(plan.advisoryOnly, true);
  assert.equal(plan.version, '3.0.139');
});

test('default engine facts: DeepFilterNet MIT/Apache, 48kHz, CPU realtime, partial dereverb', () => {
  const plan = planVoiceDenoise({ trackType: 'voice' });
  assert.equal(plan.ok, true);
  assert.equal(plan.engine.id, 'deepfilternet');
  assert.equal(plan.engine.license, 'MIT/Apache-2.0');
  assert.equal(plan.engine.sampleRateHz, 48000);
  assert.equal(plan.engine.cpuRealtime, true);
  assert.equal(plan.engine.dereverb, 'partial');
});

test('optional Resemble Enhance engine uses Apache-2.0 and full dereverb', () => {
  const plan = planVoiceDenoise({ engine: 'resemble-enhance', strengthPct: 30 });
  assert.equal(plan.ok, true);
  assert.equal(plan.engine.id, 'resemble-enhance');
  assert.equal(plan.engine.license, 'Apache-2.0');
  assert.equal(plan.engine.dereverb, 'full');
  assert.ok(plan.steps.some((s) => s.includes('Resemble Enhance')));
});

test('music track input is forbidden', () => {
  const plan = planVoiceDenoise({ trackType: 'music' });
  assert.equal(plan.ok, false);
  assert.ok(plan.errors.some((e) => e.includes('music track forbidden')));
});

test('multichannel input requires registered mono downmix', () => {
  const failPlan = planVoiceDenoise({ channels: 2, monoDownmixRegistered: false });
  assert.equal(failPlan.ok, false);
  assert.ok(failPlan.errors.some((e) => e.includes('mono downmix')));

  const okPlan = planVoiceDenoise({ channels: 2, monoDownmixRegistered: true });
  assert.equal(okPlan.ok, true);
  assert.equal(okPlan.monoDownmixRegistered, true);
});

test('strength 20-40% recommended passes without dry/muffled warnings', () => {
  for (const strengthPct of [20, 30, 40]) {
    const plan = planVoiceDenoise({ strengthPct });
    assert.equal(plan.ok, true);
    assert.equal(plan.warnings.length, 0);
    assert.equal(plan.errors.length, 0);
  }
});

test('strength 65% warns sounds dry', () => {
  const plan = planVoiceDenoise({ strengthPct: 65 });
  assert.equal(plan.ok, true);
  assert.ok(plan.warnings.some((w) => w.includes('dry')));
});

test('strength 100% errors sounds muffled', () => {
  const plan = planVoiceDenoise({ strengthPct: 100 });
  assert.equal(plan.ok, false);
  assert.ok(plan.errors.some((e) => e.includes('muffled')));
});

test('noise floor peak > -45 dB warns physical fix advice (dynamic/lavalier, 45deg, 12-18cm)', () => {
  const plan = planVoiceDenoise({ noiseFloorPeakDb: -40 });
  assert.equal(plan.ok, true);
  const msg = plan.warnings.find((w) => w.includes('-45 dB'));
  assert.ok(msg);
  assert.ok(msg.includes('dynamic mic') && msg.includes('lavalier'));
  assert.ok(msg.includes('45 degrees'));
  assert.ok(msg.includes('12-18cm'));
});

test('air band 4-8kHz validation fails when not retained or ratio < 0.5', () => {
  const failRetained = validateAirBand({ airBandRetained: false, airBandEnergyRatio: 0.8 });
  assert.equal(failRetained.advisoryOnly, true);
  assert.equal(failRetained.ok, false);

  const failRatio = validateAirBand({ airBandRetained: true, airBandEnergyRatio: 0.4 });
  assert.equal(failRatio.ok, false);

  const okAir = validateAirBand({ airBandRetained: true, airBandEnergyRatio: 0.85 });
  assert.equal(okAir.ok, true);
  assert.deepEqual(okAir.bandKhz, [4, 8]);
});

test('breath gaps ~0.2s and <=25 chars per sentence', () => {
  const ok = validateBreathAndSentences({
    sentences: ['今天我们聊聊口播降噪的核心原则。'],
    breathGapsSec: [0.2, 0.25]
  });
  assert.equal(ok.advisoryOnly, true);
  assert.equal(ok.ok, true);
  assert.equal(ok.warnings.length, 0);

  const shortGap = validateBreathAndSentences({
    sentences: ['简短一句'],
    breathGapsSec: [0.1]
  });
  assert.equal(shortGap.ok, true);
  assert.ok(shortGap.warnings.some((w) => w.includes('0.2s')));

  const zeroGapAndLong = validateBreathAndSentences({
    sentences: ['这是一句超过二十五个汉字的超级无敌啰嗦口播测试文本用来触发报错'],
    breathGapsSec: [0]
  });
  assert.equal(zeroGapAndLong.ok, false);
  assert.equal(zeroGapAndLong.errors.length, 2);
});

test('voice -12..-6 dB, bgm -28..-24 dB, diff 14-18 dB validation', () => {
  const ok = validateLevels({
    voicePeakDb: -9,
    bgmDb: -25,
    bgmHasLyrics: false,
    bgmStrongDrums: false
  });
  assert.equal(ok.advisoryOnly, true);
  assert.equal(ok.ok, true);
  assert.equal(ok.diffDb, 16);

  const badDiff = validateLevels({
    voicePeakDb: -6,
    bgmDb: -28
  });
  assert.equal(badDiff.diffDb, 22);
  assert.equal(badDiff.ok, false);
});

test('BGM with lyrics or strong drum beats is forbidden', () => {
  const withLyrics = validateLevels({
    voicePeakDb: -9,
    bgmDb: -25,
    bgmHasLyrics: true,
    bgmStrongDrums: false
  });
  assert.equal(withLyrics.ok, false);
  assert.ok(withLyrics.errors.some((e) => e.includes('lyrics')));

  const withDrums = validateLevels({
    voicePeakDb: -9,
    bgmDb: -25,
    bgmHasLyrics: false,
    bgmStrongDrums: true
  });
  assert.equal(withDrums.ok, false);
  assert.ok(withDrums.errors.some((e) => e.includes('drum')));
});

test('transcription and listening acceptance gates are independent and both required', () => {
  const onlyTranscription = acceptanceGates({
    transcription: { passed: true },
    listening: { passed: false }
  });
  assert.equal(onlyTranscription.advisoryOnly, true);
  assert.equal(onlyTranscription.separate, true);
  assert.equal(onlyTranscription.transcription.passed, true);
  assert.equal(onlyTranscription.listening.passed, false);
  assert.equal(onlyTranscription.ok, false);

  const onlyListening = acceptanceGates({
    transcription: { passed: false },
    listening: { passed: true }
  });
  assert.equal(onlyListening.transcription.passed, false);
  assert.equal(onlyListening.listening.passed, true);
  assert.equal(onlyListening.ok, false);

  const both = acceptanceGates({
    transcription: { passed: true },
    listening: { passed: true }
  });
  assert.equal(both.ok, true);
});

test('combined buildVoiceDenoiseChain succeeds for valid chain and handles NaN gracefully', () => {
  const okChain = buildVoiceDenoiseChain({
    trackType: 'voice',
    channels: 1,
    strengthPct: 30,
    noiseFloorPeakDb: -52,
    micAngleDeg: 45,
    micDistanceCm: 15,
    voicePeakDb: -9,
    bgmDb: -25,
    bgmHasLyrics: false,
    bgmStrongDrums: false,
    sentences: ['保留自然气口，控制语速。'],
    breathGapsSec: [0.2],
    airBandRetained: true,
    airBandEnergyRatio: 0.85,
    transcription: { passed: true },
    listening: { passed: true }
  });
  assert.equal(okChain.advisoryOnly, true);
  assert.equal(okChain.version, '3.0.139');
  assert.equal(okChain.ok, true);

  const nanChain = buildVoiceDenoiseChain({
    strengthPct: Number.NaN,
    noiseFloorPeakDb: Number.NaN,
    voicePeakDb: Number.NaN,
    bgmDb: Number.NaN,
    breathGapsSec: [Number.NaN],
    airBandEnergyRatio: Number.NaN
  });
  assert.equal(nanChain.advisoryOnly, true);
  assert.equal(nanChain.ok, false);
  assert.ok(nanChain.plan.errors.length > 0);
  assert.ok(nanChain.levels.errors.length > 0);
  assert.ok(nanChain.breath.errors.length > 0);
  assert.ok(nanChain.air.errors.length > 0);
});
