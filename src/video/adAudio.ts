// Studio-mastered 42-second original soundtrack & motion SFX for shuleni.co.ke.
// Groove: ~90 BPM modern chill-tech / product-launch progression with evolving melody
// across all 7 Acts (never a short static loop), stereo Rhodes, warm ducked pad,
// punchy kick/rim/hat percussion, stereo reverb Convolver, and tactile UI SFX.

import type { AdEdition } from './types';

export const AD_DURATION_SEC = 42.0;
export const AUDIO_SAMPLE_RATE = 48000;

const BPM = 90;
const BEAT = 60 / BPM; // 0.6666667s
const STEP_16 = BEAT / 4; // 0.1666667s

const cachedMasterBuffers: Partial<Record<AdEdition, AudioBuffer>> = {};
const cachedMasterPromises: Partial<Record<AdEdition, Promise<AudioBuffer>>> = {};

function createNoiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  return buf;
}

function createStereoReverbIR(
  ctx: BaseAudioContext,
  durationSec = 1.75,
  decay = 3.2
): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * durationSec);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // Gentle damping low-pass so tail feels warm & airy
      lp = lp * 0.72 + white * 0.28;
      data[i] = lp * env;
    }
  }
  return ir;
}

function createSoftSaturationCurve(drive = 1.5): Float32Array<ArrayBuffer> {
  const n = 256;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  return curve;
}

function connectWithPan(
  ctx: BaseAudioContext,
  src: AudioNode,
  dest: AudioNode,
  pan: number
) {
  if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), 0);
    src.connect(panner);
    panner.connect(dest);
  } else {
    src.connect(dest);
  }
}

// Warm Rhodes / Electric Piano chord voice with subtle tine shimmer
function scheduleRhodesChord(
  ctx: BaseAudioContext,
  dryDest: AudioNode,
  wetDest: AudioNode,
  freqs: number[],
  startTime: number,
  duration: number,
  peakGain: number
) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2200, startTime);
  filter.frequency.exponentialRampToValueAtTime(980, startTime + Math.min(duration, 1.4));

  const chordGain = ctx.createGain();
  chordGain.gain.setValueAtTime(0.0001, startTime);
  chordGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.035);
  chordGain.gain.setValueAtTime(
    peakGain * 0.72,
    Math.max(startTime + 0.05, startTime + duration - 0.35)
  );
  chordGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  filter.connect(chordGain);
  chordGain.connect(dryDest);

  const wetSend = ctx.createGain();
  wetSend.gain.setValueAtTime(0.32, startTime);
  chordGain.connect(wetSend);
  wetSend.connect(wetDest);

  freqs.forEach((f, idx) => {
    const pan = ((idx / Math.max(1, freqs.length - 1)) - 0.5) * 0.45;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const tine = ctx.createOscillator();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(f, startTime);
    osc1.detune.setValueAtTime(-4, startTime);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(f, startTime);
    osc2.detune.setValueAtTime(4, startTime);

    tine.type = 'sine';
    tine.frequency.setValueAtTime(f * 3, startTime);

    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.14 / freqs.length, startTime);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.55 / freqs.length, startTime);

    osc1.connect(voiceGain);
    osc2.connect(voiceGain);
    tine.connect(tineGain);
    tineGain.connect(filter);
    connectWithPan(ctx, voiceGain, filter, pan);

    osc1.start(startTime);
    osc2.start(startTime);
    tine.start(startTime);
    osc1.stop(startTime + duration + 0.04);
    osc2.stop(startTime + duration + 0.04);
    tine.stop(startTime + 0.12);
  });
}

// Expressive stereo glassy pluck / kalimba-bell lead note
function schedulePluckNote(
  ctx: BaseAudioContext,
  dryDest: AudioNode,
  wetDest: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number,
  pan = 0
) {
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const hGain = ctx.createGain();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, startTime);

  hGain.gain.setValueAtTime(0.28, startTime);
  hGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.11);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  harmonic.connect(hGain);
  hGain.connect(gain);

  connectWithPan(ctx, gain, dryDest, pan);

  const wetSend = ctx.createGain();
  wetSend.gain.setValueAtTime(0.36, startTime);
  connectWithPan(ctx, gain, wetSend, -pan * 0.6);
  wetSend.connect(wetDest);

  osc.start(startTime);
  harmonic.start(startTime);
  osc.stop(startTime + duration + 0.03);
  harmonic.stop(startTime + 0.14);
}

// Deep warm sub-pluck bass
function scheduleWarmBass(
  ctx: BaseAudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number
) {
  const sub = ctx.createOscillator();
  const body = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  sub.type = 'sine';
  sub.frequency.setValueAtTime(freq, startTime);

  body.type = 'sawtooth';
  body.frequency.setValueAtTime(freq, startTime);

  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(420, startTime);
  lp.frequency.exponentialRampToValueAtTime(140, startTime + Math.min(duration, 0.35));

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
  gain.gain.setValueAtTime(peakGain * 0.8, Math.max(startTime + 0.02, startTime + duration - 0.08));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.26, startTime);

  sub.connect(gain);
  body.connect(lp);
  lp.connect(bodyGain);
  bodyGain.connect(gain);
  gain.connect(dest);

  sub.start(startTime);
  body.start(startTime);
  sub.stop(startTime + duration + 0.03);
  body.stop(startTime + duration + 0.03);
}

// Punchy warm modern kick drum
function scheduleKick(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  startTime: number,
  peak = 0.56
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(132, startTime);
  osc.frequency.exponentialRampToValueAtTime(46, startTime + 0.068);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.32);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(startTime);
  osc.stop(startTime + 0.35);

  // Subtle transient click
  const click = ctx.createBufferSource();
  click.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1400, startTime);
  const cGain = ctx.createGain();
  cGain.gain.setValueAtTime(peak * 0.18, startTime);
  cGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.018);

  click.connect(bp);
  bp.connect(cGain);
  cGain.connect(dest);
  click.start(startTime);
  click.stop(startTime + 0.025);
}

// Crisp modern layered snap / rim-clap on beats 2 & 4
function scheduleSnapClap(
  ctx: BaseAudioContext,
  dryDest: AudioNode,
  wetDest: AudioNode,
  noiseBuf: AudioBuffer,
  startTime: number,
  peak = 0.22
) {
  // Woody rim body
  const rim = ctx.createOscillator();
  const rimGain = ctx.createGain();
  rim.type = 'triangle';
  rim.frequency.setValueAtTime(410, startTime);
  rim.frequency.exponentialRampToValueAtTime(195, startTime + 0.032);
  rimGain.gain.setValueAtTime(peak * 0.65, startTime);
  rimGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);
  rim.connect(rimGain);
  rimGain.connect(dryDest);
  rim.start(startTime);
  rim.stop(startTime + 0.07);

  // Multi-burst clap texture
  [0, 0.011, 0.021].forEach((offset, idx) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2100 + idx * 350, startTime + offset);
    bp.Q.setValueAtTime(1.1, startTime + offset);

    const g = ctx.createGain();
    const dur = idx === 2 ? 0.14 : 0.035;
    g.gain.setValueAtTime(peak * 0.52, startTime + offset);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + offset + dur);

    src.connect(bp);
    bp.connect(g);
    connectWithPan(ctx, g, dryDest, (idx - 1) * 0.2);

    if (idx === 2) {
      const wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.28, startTime + offset);
      g.connect(wetSend);
      wetSend.connect(wetDest);
    }

    src.start(startTime + offset);
    src.stop(startTime + offset + dur + 0.02);
  });
}

// Crisp stereo 16th-note hi-hat / shaker
function scheduleHiHat(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  startTime: number,
  peak: number,
  open = false,
  pan = 0
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(7600, startTime);

  const g = ctx.createGain();
  const dur = open ? 0.16 : 0.045;
  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.linearRampToValueAtTime(peak, startTime + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  src.connect(hp);
  hp.connect(g);
  connectWithPan(ctx, g, dest, pan);

  src.start(startTime);
  src.stop(startTime + dur + 0.015);
}

// Airy filtered transition whoosh leading into each scene change
function scheduleWhoosh(
  ctx: BaseAudioContext,
  dryDest: AudioNode,
  wetDest: AudioNode,
  noiseBuf: AudioBuffer,
  apexTime: number,
  peak = 0.13
) {
  const start = Math.max(0, apexTime - 0.52);
  const dur = 0.72;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.setValueAtTime(1.6, start);
  bp.frequency.setValueAtTime(320, start);
  bp.frequency.exponentialRampToValueAtTime(2800, apexTime);
  bp.frequency.exponentialRampToValueAtTime(520, start + dur);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(peak, apexTime - 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  src.connect(bp);
  bp.connect(g);
  g.connect(dryDest);
  g.connect(wetDest);

  src.start(start);
  src.stop(start + dur + 0.03);
}

// Subtle mechanical/glass UI click (typing "Shuleni" & UI checkmarks)
function scheduleUiPop(
  ctx: BaseAudioContext,
  dryDest: AudioNode,
  wetDest: AudioNode,
  startTime: number,
  fStart: number,
  fEnd: number,
  peak = 0.085,
  pan = 0
) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(fStart, startTime);
  osc.frequency.exponentialRampToValueAtTime(fEnd, startTime + 0.065);

  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.linearRampToValueAtTime(peak, startTime + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.11);

  osc.connect(g);
  connectWithPan(ctx, g, dryDest, pan);
  g.connect(wetDest);

  osc.start(startTime);
  osc.stop(startTime + 0.13);
}

export function renderAdAudioBuffer(
  edition: AdEdition = 'teachers'
): Promise<AudioBuffer> {
  const existing = cachedMasterBuffers[edition];
  if (existing) return Promise.resolve(existing);

  const pending = cachedMasterPromises[edition];
  if (pending) return pending;

  const runner =
    edition === 'teachers'
      ? renderTeacherAudioBufferInternal()
      : edition === 'admins'
        ? renderAdminAudioBufferInternal()
        : renderLearnerAudioBufferInternal();

  const promise = runner.catch((err) => {
    delete cachedMasterPromises[edition];
    throw err;
  });

  cachedMasterPromises[edition] = promise;
  return promise;
}

function normalizeAndClampBuffer(rendered: AudioBuffer): AudioBuffer {
  let peak = 0;
  for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
    const data = rendered.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i]);
      if (v > peak) peak = v;
    }
  }
  if (peak > 0.0001) {
    const scale = Math.min(2.5, 0.86 / peak);
    if (Math.abs(scale - 1) > 0.03) {
      for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
        const data = rendered.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          data[i] *= scale;
        }
      }
    }
  }
  return rendered;
}

async function renderLearnerAudioBufferInternal(): Promise<AudioBuffer> {
  if (cachedMasterBuffers.learners) return cachedMasterBuffers.learners;

  const totalFrames = Math.ceil(AD_DURATION_SEC * AUDIO_SAMPLE_RATE);
  const offline = new OfflineAudioContext(2, totalFrames, AUDIO_SAMPLE_RATE);

  const noiseBuf = createNoiseBuffer(offline, 2.0);
  const reverbIR = createStereoReverbIR(offline, 1.8, 3.0);

  // Mastering Chain: Soft saturation -> Mastering Compressor -> Master Out
  const masterOut = offline.createGain();
  masterOut.gain.setValueAtTime(0.88, 0);
  masterOut.gain.setValueAtTime(0.88, 40.5);
  masterOut.gain.linearRampToValueAtTime(0.0001, 41.95);
  masterOut.connect(offline.destination);

  const comp = offline.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-11, 0);
  comp.knee.setValueAtTime(14, 0);
  comp.ratio.setValueAtTime(2.8, 0);
  comp.attack.setValueAtTime(0.008, 0);
  comp.release.setValueAtTime(0.18, 0);
  comp.connect(masterOut);

  const shaper = offline.createWaveShaper();
  shaper.curve = createSoftSaturationCurve(1.35);
  shaper.connect(comp);

  // Separate ducking music bus (so kick stays punchy while pads breathe!)
  const padMusicBus = offline.createGain();
  padMusicBus.gain.setValueAtTime(1.0, 0);
  padMusicBus.connect(shaper);

  const drumBus = offline.createGain();
  drumBus.gain.setValueAtTime(1.0, 0);
  drumBus.connect(shaper);

  const convolver = offline.createConvolver();
  convolver.buffer = reverbIR;
  const wetBus = offline.createGain();
  wetBus.gain.setValueAtTime(0.38, 0);
  convolver.connect(wetBus);
  wetBus.connect(padMusicBus);

  // =========================================================================
  // 1. EVOLVING 42-SECOND HARMONIC PROGRESSION (~90 BPM, Key of C Major / A Minor)
  // Designed to flow continuously across all 7 Acts without repeating a short loop
  // =========================================================================
  const harmonicTimeline: {
    t: number;
    dur: number;
    bass: number;
    chords: number[];
  }[] = [
    // Act 1 (0.0–6.0s): Warm inviting intro (Fmaj9 -> G6 -> Em7 -> Am9)
    { t: 0.0, dur: 1.5, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { t: 1.5, dur: 1.5, bass: 98.0, chords: [196.0, 246.94, 293.66, 329.63, 392.0] },
    { t: 3.0, dur: 1.5, bass: 82.41, chords: [164.81, 246.94, 293.66, 392.0] },
    { t: 4.5, dur: 1.5, bass: 110.0, chords: [220.0, 261.63, 329.63, 392.0, 493.88] },

    // Act 2 (6.0–12.5s): Curiosity -> Tension -> +38% Lift (Dm9 -> Fmaj7 -> Gsus4 -> Cmaj9)
    { t: 6.0, dur: 1.5, bass: 73.42, chords: [146.83, 220.0, 261.63, 329.63] },
    { t: 7.5, dur: 1.2, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63] },
    { t: 8.7, dur: 1.9, bass: 98.0, chords: [196.0, 261.63, 293.66, 392.0, 493.88] },
    { t: 10.6, dur: 1.9, bass: 130.81, chords: [261.63, 329.63, 392.0, 493.88] },

    // Act 3 (12.5–18.0s): Shuleni Learning! Drop (Fmaj9 -> G6 -> Am9 -> Em7)
    { t: 12.5, dur: 1.4, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { t: 13.9, dur: 1.4, bass: 98.0, chords: [196.0, 246.94, 293.66, 329.63, 392.0] },
    { t: 15.3, dur: 1.35, bass: 110.0, chords: [220.0, 261.63, 329.63, 392.0, 493.88] },
    { t: 16.65, dur: 1.35, bass: 82.41, chords: [164.81, 246.94, 293.66, 392.0] },

    // Act 4 (18.0–24.5s): Past Papers & Marking Schemes (Cmaj9 -> G/B -> Am7 -> Fmaj9)
    { t: 18.0, dur: 1.65, bass: 130.81, chords: [261.63, 329.63, 392.0, 493.88] },
    { t: 19.65, dur: 1.6, bass: 123.47, chords: [246.94, 293.66, 392.0, 493.88] },
    { t: 21.25, dur: 1.65, bass: 110.0, chords: [220.0, 261.63, 329.63, 392.0] },
    { t: 22.9, dur: 1.6, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },

    // Act 5 (24.5–30.5s): Notes & Offline Study Breakdown -> Build (Dm9 -> Em7 -> Fmaj9 -> G11)
    { t: 24.5, dur: 1.5, bass: 73.42, chords: [146.83, 220.0, 261.63, 329.63] },
    { t: 26.0, dur: 1.5, bass: 82.41, chords: [164.81, 246.94, 293.66, 392.0] },
    { t: 27.5, dur: 1.5, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { t: 29.0, dur: 1.5, bass: 98.0, chords: [196.0, 261.63, 293.66, 349.23, 440.0] },

    // Act 6 (30.5–36.5s): Peak All Levels & Share Groove (Am9 -> Fmaj9 -> Cmaj9 -> G6)
    { t: 30.5, dur: 1.5, bass: 110.0, chords: [220.0, 261.63, 329.63, 392.0, 493.88] },
    { t: 32.0, dur: 1.5, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { t: 33.5, dur: 1.5, bass: 130.81, chords: [261.63, 329.63, 392.0, 493.88] },
    { t: 35.0, dur: 1.5, bass: 98.0, chords: [196.0, 246.94, 293.66, 329.63, 392.0] },

    // Act 7 (36.5–42.0s): Google Search Finale Resolution (Fmaj9 -> G6 -> Cmaj9 sustain)
    { t: 36.5, dur: 1.35, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { t: 37.85, dur: 1.35, bass: 98.0, chords: [196.0, 246.94, 293.66, 392.0] },
    { t: 39.2, dur: 2.8, bass: 130.81, chords: [261.63, 329.63, 392.0, 493.88, 587.33] },
  ];

  harmonicTimeline.forEach((blk) => {
    scheduleRhodesChord(
      offline,
      padMusicBus,
      convolver,
      blk.chords,
      blk.t,
      blk.dur,
      0.24
    );

    // Syncopated 90 BPM bass groove per chord block
    if (blk.t >= 2.8 && blk.t < 39.5) {
      scheduleWarmBass(offline, drumBus, blk.bass, blk.t, 0.55, 0.34);
      if (blk.dur >= 1.35) {
        scheduleWarmBass(
          offline,
          drumBus,
          blk.bass,
          blk.t + STEP_16 * 3,
          0.3,
          0.26
        );
        scheduleWarmBass(
          offline,
          drumBus,
          blk.bass * 1.5,
          blk.t + BEAT * 1.25,
          0.28,
          0.2
        );
      }
    } else if (blk.t >= 39.2) {
      // Sustained warm root pedal on finale resolution
      scheduleWarmBass(offline, drumBus, blk.bass, blk.t, 2.5, 0.36);
    }
  });

  // =========================================================================
  // 2. EVOLVING 42-SECOND MELODIC PLUCK PHRASES (Distinct motif per Act)
  // =========================================================================
  const melodyEvents: [number, number, number, number][] = [
    // Act 1: Gentle spacious inquiry motif
    [0.33, 659.25, 0.5, -0.2],
    [0.67, 783.99, 0.5, 0.15],
    [1.0, 880.0, 0.7, -0.15],
    [1.83, 783.99, 0.5, 0.2],
    [2.33, 659.25, 0.6, -0.15],
    [3.33, 587.33, 0.5, 0.15],
    [3.83, 659.25, 0.6, -0.1],
    [4.67, 783.99, 0.9, 0.2],

    // Act 2: Skill Check -> rising optimism on +38% boost (8.7s)
    [6.17, 523.25, 0.45, -0.2],
    [6.67, 587.33, 0.45, 0.2],
    [7.17, 659.25, 0.55, -0.15],
    [7.83, 698.46, 0.45, 0.15],
    [8.7, 783.99, 0.75, -0.25],
    [8.88, 987.77, 0.75, 0.25],
    [9.1, 1046.5, 1.1, 0],
    [10.6, 880.0, 0.6, -0.2],
    [11.2, 783.99, 0.7, 0.2],

    // Act 3: Shuleni Learning! signature uplifting hook
    [12.5, 1046.5, 0.7, 0],
    [12.83, 880.0, 0.45, -0.25],
    [13.17, 783.99, 0.45, 0.25],
    [13.5, 659.25, 0.55, -0.15],
    [13.9, 783.99, 0.65, 0.2],
    [14.4, 880.0, 0.65, -0.2],
    [15.3, 1046.5, 0.75, 0.15],
    [15.8, 987.77, 0.5, -0.2],
    [16.3, 880.0, 0.5, 0.2],
    [16.65, 783.99, 0.9, 0],

    // Act 4: Flowing arpeggiated past-paper pulse
    [18.0, 659.25, 0.45, -0.3],
    [18.33, 783.99, 0.45, 0.3],
    [18.67, 1046.5, 0.55, -0.2],
    [19.17, 987.77, 0.45, 0.2],
    [19.65, 783.99, 0.55, -0.25],
    [20.15, 880.0, 0.55, 0.25],
    [21.25, 1046.5, 0.65, -0.15],
    [21.75, 1174.66, 0.55, 0.2],
    [22.25, 1046.5, 0.55, -0.2],
    [22.9, 880.0, 0.75, 0.15],
    [23.5, 783.99, 0.65, -0.15],

    // Act 5: Crystal breakdown arpeggio -> upward build
    [24.67, 587.33, 0.6, -0.25],
    [25.17, 659.25, 0.6, 0.25],
    [25.67, 783.99, 0.6, -0.15],
    [26.17, 880.0, 0.6, 0.15],
    [27.5, 783.99, 0.5, -0.25],
    [28.0, 880.0, 0.5, 0.25],
    [28.5, 987.77, 0.55, -0.2],
    [29.0, 1046.5, 0.65, 0.2],
    [29.67, 1174.66, 0.65, 0],

    // Act 6: Peak energetic joyful counter-melody
    [30.5, 1318.51, 0.55, 0.25],
    [30.83, 1174.66, 0.45, -0.25],
    [31.17, 1046.5, 0.55, 0.2],
    [32.0, 880.0, 0.5, -0.2],
    [32.33, 1046.5, 0.5, 0.2],
    [32.83, 1174.66, 0.55, -0.15],
    [33.5, 1318.51, 0.65, 0.2],
    [34.0, 1046.5, 0.5, -0.2],
    [34.5, 987.77, 0.55, 0.2],
    [35.0, 1174.66, 0.6, -0.15],
    [35.67, 1318.51, 0.75, 0.15],

    // Act 7: Google Search celebratory cadence
    [36.5, 1046.5, 0.7, -0.2],
    [37.85, 1174.66, 0.7, 0.2],
    [39.2, 1318.51, 1.3, 0],
    [39.38, 1046.5, 1.2, -0.25],
    [39.56, 1567.98, 1.6, 0.25],
  ];

  melodyEvents.forEach(([t, freq, dur, pan]) => {
    schedulePluckNote(offline, padMusicBus, convolver, freq, t, dur, 0.145, pan);
  });

  // =========================================================================
  // 3. DYNAMIC 90 BPM GROOVE & SIDECHAIN DUCKING ACROSS THE 7 ACTS
  // =========================================================================
  for (let t = 0; t < 39.2; t += STEP_16) {
    const step = Math.round(t / STEP_16);
    const barStep = step % 16; // 16 sixteenth-notes per bar (~2.667s)

    const isAct1Intro = t < 3.0;
    const isBreakdown = t >= 24.5 && t < 26.8;
    const isPeak = (t >= 12.5 && t < 24.5) || (t >= 30.5 && t < 36.5);

    // Crisp stereo 16th-note shaker/hats throughout (gentle in intro & breakdown)
    if (step % 2 === 0 || isPeak) {
      const hatPeak = isAct1Intro
        ? 0.024
        : isBreakdown
          ? 0.022
          : barStep % 4 === 2
            ? 0.068
            : barStep % 2 === 0
              ? 0.042
              : 0.024;
      const pan = (step % 2 === 0 ? -1 : 1) * 0.24;
      scheduleHiHat(
        offline,
        drumBus,
        noiseBuf,
        t,
        hatPeak,
        isPeak && barStep === 14,
        pan
      );
    }

    // Modern syncopated kick pattern starting after initial 3s intro build
    const isKickHit =
      t >= 3.0 &&
      !isBreakdown &&
      (barStep === 0 || barStep === 6 || barStep === 10 || (isPeak && barStep === 14));
    if (isKickHit) {
      scheduleKick(offline, drumBus, noiseBuf, t, isPeak ? 0.58 : 0.48);
      // Gentle sidechain pump on padMusicBus (stays shorter than one 16th-note so ramps never collide)
      padMusicBus.gain.setValueAtTime(0.76, t);
      padMusicBus.gain.linearRampToValueAtTime(1.0, Math.min(t + 0.145, AD_DURATION_SEC));
    }

    // Snap / rim-clap on beats 2 and 4 (barStep 4 and 12)
    if (t >= 6.0 && !isBreakdown && (barStep === 4 || barStep === 12)) {
      scheduleSnapClap(
        offline,
        drumBus,
        convolver,
        noiseBuf,
        t,
        isPeak ? 0.24 : 0.17
      );
    }
  }

  // Final warm downbeat kick on Act 7 resolution (39.2s)
  scheduleKick(offline, drumBus, noiseBuf, 39.2, 0.54);

  // =========================================================================
  // 4. TACTILE VIDEO-SYNCED SOUND DESIGN (Transitions, Boost, Typing, Tap)
  // =========================================================================
  // Airy transition whooshes synced to Act camera glides
  [6.0, 12.5, 18.0, 24.5, 30.5, 36.5].forEach((boundary) => {
    scheduleWhoosh(offline, padMusicBus, convolver, noiseBuf, boundary, 0.11);
  });

  // Act 1: 3 learner nodes appearing (1.1, 1.5, 1.9s)
  [1.1, 1.5, 1.9].forEach((t, i) => {
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      t,
      540 + i * 80,
      860 + i * 110,
      0.08,
      (i - 1) * 0.35
    );
  });

  // Act 2: +38% Mathematics boost sparkle at 8.7s
  scheduleUiPop(offline, padMusicBus, convolver, 8.7, 680, 1320, 0.11, 0);

  // Act 4: Past papers saved offline checkmarks
  [19.75, 20.55, 21.15].forEach((t, i) => {
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      t,
      620 + i * 70,
      1040 + i * 90,
      0.075,
      0.2
    );
  });

  // Act 6: WhatsApp share & study partner reply
  scheduleUiPop(offline, padMusicBus, convolver, 32.4, 520, 880, 0.085, 0.25);
  scheduleUiPop(offline, padMusicBus, convolver, 33.7, 660, 1080, 0.085, -0.25);

  // Act 7: Crisp typing clicks synced to "S-h-u-l-e-n-i" inside Google Search bar (36.8–37.65s)
  for (let k = 0; k < 7; k++) {
    const kt = 36.82 + k * 0.118;
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      kt,
      1150 + (k % 3) * 90,
      780,
      0.048,
      (k - 3) * 0.08
    );
  }

  // Act 7: Google SERP result reveal + teal link tap pulse
  scheduleUiPop(offline, padMusicBus, convolver, 37.55, 620, 1240, 0.095, 0);
  scheduleUiPop(offline, padMusicBus, convolver, 39.3, 740, 1380, 0.1, 0);

  const rendered = normalizeAndClampBuffer(await offline.startRendering());
  cachedMasterBuffers.learners = rendered;
  return rendered;
}

// Crisp 96 BPM D Major / B Minor studio soundtrack for Teachers (Materials & Management)
async function renderTeacherAudioBufferInternal(): Promise<AudioBuffer> {
  if (cachedMasterBuffers.teachers) return cachedMasterBuffers.teachers;

  const edBpm = 96;
  const edBeat = 60 / edBpm; // 0.625s
  const edStep16 = edBeat / 4; // 0.15625s

  const totalFrames = Math.ceil(AD_DURATION_SEC * AUDIO_SAMPLE_RATE);
  const offline = new OfflineAudioContext(2, totalFrames, AUDIO_SAMPLE_RATE);

  const noiseBuf = createNoiseBuffer(offline, 2.0);
  const reverbIR = createStereoReverbIR(offline, 1.55, 3.2);

  const masterOut = offline.createGain();
  masterOut.gain.setValueAtTime(0.88, 0);
  masterOut.gain.setValueAtTime(0.88, 40.6);
  masterOut.gain.linearRampToValueAtTime(0.0001, 41.95);
  masterOut.connect(offline.destination);

  const comp = offline.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-10.5, 0);
  comp.knee.setValueAtTime(12, 0);
  comp.ratio.setValueAtTime(3.0, 0);
  comp.attack.setValueAtTime(0.006, 0);
  comp.release.setValueAtTime(0.16, 0);
  comp.connect(masterOut);

  const shaper = offline.createWaveShaper();
  shaper.curve = createSoftSaturationCurve(1.4);
  shaper.connect(comp);

  const padMusicBus = offline.createGain();
  padMusicBus.gain.setValueAtTime(1.0, 0);
  padMusicBus.connect(shaper);

  const drumBus = offline.createGain();
  drumBus.gain.setValueAtTime(1.0, 0);
  drumBus.connect(shaper);

  const convolver = offline.createConvolver();
  convolver.buffer = reverbIR;
  const wetBus = offline.createGain();
  wetBus.gain.setValueAtTime(0.34, 0);
  convolver.connect(wetBus);
  wetBus.connect(padMusicBus);

  // D Major / B Minor evolving 42s harmonic arc (distinct from Students C Major score)
  const harmonicTimeline: {
    t: number;
    dur: number;
    bass: number;
    chords: number[];
  }[] = [
    // Act 1 (0.0–6.0s): Focused morning opening (Bm9 -> Gmaj9 -> Dmaj9 -> A6)
    { t: 0.0, dur: 1.5, bass: 123.47, chords: [246.94, 293.66, 369.99, 440.0, 554.37] },
    { t: 1.5, dur: 1.5, bass: 98.0, chords: [196.0, 246.94, 293.66, 369.99, 440.0] },
    { t: 3.0, dur: 1.5, bass: 73.42, chords: [146.83, 220.0, 277.18, 329.63, 369.99] },
    { t: 4.5, dur: 1.5, bass: 110.0, chords: [220.0, 277.18, 329.63, 369.99] },

    // Act 2 (6.0–12.5s): Exam Builder momentum (Gmaj9 -> A6 -> F#m7 -> Bm9)
    { t: 6.0, dur: 1.6, bass: 98.0, chords: [196.0, 246.94, 293.66, 369.99, 440.0] },
    { t: 7.6, dur: 1.6, bass: 110.0, chords: [220.0, 277.18, 329.63, 369.99] },
    { t: 9.2, dur: 1.65, bass: 92.5, chords: [185.0, 220.0, 277.18, 329.63] },
    { t: 10.85, dur: 1.65, bass: 123.47, chords: [246.94, 293.66, 369.99, 440.0] },

    // Act 3 (12.5–18.0s): Class Mastery Drop (Dmaj9 -> A/C# -> Bm7 -> Gmaj9)
    { t: 12.5, dur: 1.38, bass: 73.42, chords: [146.83, 220.0, 277.18, 329.63, 369.99] },
    { t: 13.88, dur: 1.38, bass: 138.59, chords: [220.0, 277.18, 329.63, 440.0] },
    { t: 15.26, dur: 1.37, bass: 123.47, chords: [246.94, 293.66, 369.99, 440.0] },
    { t: 16.63, dur: 1.37, bass: 98.0, chords: [196.0, 246.94, 293.66, 369.99] },

    // Act 4 (18.0–24.5s): Admin Command Center executive drive (Em9 -> Gmaj7 -> A11 -> Dmaj9)
    { t: 18.0, dur: 1.6, bass: 82.41, chords: [164.81, 246.94, 293.66, 369.99] },
    { t: 19.6, dur: 1.6, bass: 98.0, chords: [196.0, 246.94, 293.66, 369.99] },
    { t: 21.2, dur: 1.65, bass: 110.0, chords: [220.0, 293.66, 329.63, 392.0, 440.0] },
    { t: 22.85, dur: 1.65, bass: 73.42, chords: [146.83, 220.0, 277.18, 369.99] },

    // Act 5 (24.5–30.5s): Calm Parent Briefings bridge (Bm9 -> Em7 -> Gmaj9 -> Asus4)
    { t: 24.5, dur: 1.5, bass: 123.47, chords: [246.94, 293.66, 369.99, 440.0] },
    { t: 26.0, dur: 1.5, bass: 82.41, chords: [164.81, 246.94, 293.66, 392.0] },
    { t: 27.5, dur: 1.5, bass: 98.0, chords: [196.0, 246.94, 293.66, 369.99, 440.0] },
    { t: 29.0, dur: 1.5, bass: 110.0, chords: [220.0, 293.66, 329.63, 440.0] },

    // Act 6 (30.5–36.5s): Peak 500+ Teachers groove (Dmaj9 -> Gmaj9 -> Bm9 -> A6)
    { t: 30.5, dur: 1.5, bass: 73.42, chords: [146.83, 220.0, 277.18, 329.63, 369.99] },
    { t: 32.0, dur: 1.5, bass: 98.0, chords: [196.0, 246.94, 293.66, 369.99, 440.0] },
    { t: 33.5, dur: 1.5, bass: 123.47, chords: [246.94, 293.66, 369.99, 440.0, 554.37] },
    { t: 35.0, dur: 1.5, bass: 110.0, chords: [220.0, 277.18, 329.63, 369.99, 440.0] },

    // Act 7 (36.5–42.0s): Google Spotlight resolution (Gmaj9 -> A6 -> Dmaj9 sustain)
    { t: 36.5, dur: 1.35, bass: 98.0, chords: [196.0, 246.94, 293.66, 369.99, 440.0] },
    { t: 37.85, dur: 1.35, bass: 110.0, chords: [220.0, 277.18, 329.63, 440.0] },
    { t: 39.2, dur: 2.8, bass: 73.42, chords: [146.83, 220.0, 277.18, 369.99, 587.33] },
  ];

  harmonicTimeline.forEach((blk) => {
    scheduleRhodesChord(
      offline,
      padMusicBus,
      convolver,
      blk.chords,
      blk.t,
      blk.dur,
      0.24
    );

    if (blk.t >= 2.5 && blk.t < 39.2) {
      scheduleWarmBass(offline, drumBus, blk.bass, blk.t, 0.45, 0.35);
      if (blk.dur >= 1.3) {
        scheduleWarmBass(
          offline,
          drumBus,
          blk.bass * 1.5,
          blk.t + edStep16 * 3,
          0.28,
          0.24
        );
        scheduleWarmBass(
          offline,
          drumBus,
          blk.bass,
          blk.t + edBeat * 1.5,
          0.32,
          0.26
        );
      }
    } else if (blk.t >= 39.2) {
      scheduleWarmBass(offline, drumBus, blk.bass, blk.t, 2.5, 0.38);
    }
  });

  // Crisp D-Major / B-Minor marimba-bell executive motif across all 7 Acts
  const motif: [number, number, number, number][] = [
    // Act 1
    [0.31, 739.99, 0.45, -0.22],
    [0.62, 880.0, 0.45, 0.2],
    [0.94, 1174.66, 0.65, -0.15],
    [1.87, 987.77, 0.45, 0.22],
    [2.5, 880.0, 0.55, -0.15],
    [3.44, 739.99, 0.5, 0.2],
    [4.06, 880.0, 0.55, -0.1],
    [4.69, 1108.73, 0.75, 0.18],

    // Act 2: Rubric Builder clicks + lift
    [6.15, 587.33, 0.45, -0.2],
    [6.75, 739.99, 0.45, 0.2],
    [7.6, 880.0, 0.5, -0.25],
    [8.6, 987.77, 0.55, 0.25],
    [9.6, 1174.66, 0.7, 0],
    [10.85, 1108.73, 0.6, -0.2],
    [11.6, 987.77, 0.65, 0.2],

    // Act 3: Remedial Boost Peak
    [12.5, 1174.66, 0.65, 0],
    [12.95, 1108.73, 0.45, -0.25],
    [13.4, 880.0, 0.45, 0.25],
    [13.88, 987.77, 0.55, -0.15],
    [15.26, 1174.66, 0.7, 0.2],
    [15.65, 1479.98, 0.8, -0.2],
    [16.63, 1318.51, 0.75, 0.15],

    // Act 4: Admin Control arpeggio
    [18.0, 739.99, 0.45, -0.3],
    [18.4, 880.0, 0.45, 0.3],
    [18.8, 1174.66, 0.55, -0.2],
    [19.6, 987.77, 0.5, 0.2],
    [20.2, 1174.66, 0.55, -0.2],
    [21.2, 1318.51, 0.65, 0.2],
    [22.0, 1479.98, 0.6, -0.15],
    [22.85, 1174.66, 0.75, 0.15],

    // Act 5: Calm Parent Briefings
    [24.6, 739.99, 0.6, -0.25],
    [25.25, 880.0, 0.6, 0.25],
    [26.0, 987.77, 0.6, -0.15],
    [26.75, 1174.66, 0.65, 0.15],
    [27.8, 987.77, 0.55, -0.2],
    [28.5, 1108.73, 0.55, 0.2],
    [29.2, 1318.51, 0.7, 0],

    // Act 6: Trusted by 500+ Teachers Peak
    [30.5, 1479.98, 0.55, 0.25],
    [30.9, 1318.51, 0.45, -0.25],
    [31.3, 1174.66, 0.55, 0.2],
    [32.0, 987.77, 0.5, -0.2],
    [32.5, 1174.66, 0.55, 0.2],
    [33.5, 1479.98, 0.65, -0.2],
    [34.2, 1318.51, 0.55, 0.2],
    [35.0, 1174.66, 0.65, -0.15],
    [35.6, 1479.98, 0.75, 0.15],

    // Act 7: Google Finale Celebration
    [36.5, 1174.66, 0.7, -0.2],
    [37.85, 1318.51, 0.7, 0.2],
    [39.2, 1479.98, 1.35, 0],
    [39.38, 1174.66, 1.25, -0.25],
    [39.56, 1760.0, 1.6, 0.25],
  ];

  motif.forEach(([t, freq, dur, pan]) => {
    schedulePluckNote(offline, padMusicBus, convolver, freq, t, dur, 0.15, pan);
  });

  // 96 BPM Percussion Groove + Sidechain Pump
  for (let t = 0; t < 39.2; t += edStep16) {
    const step = Math.round(t / edStep16);
    const barStep = step % 16;

    const isIntro = t < 2.5;
    const isBridge = t >= 24.5 && t < 26.8;
    const isPeak = (t >= 12.5 && t < 24.5) || (t >= 30.5 && t < 36.5);

    if (step % 2 === 0 || isPeak) {
      const hatPeak = isIntro
        ? 0.025
        : isBridge
          ? 0.02
          : barStep % 4 === 2
            ? 0.07
            : barStep % 2 === 0
              ? 0.044
              : 0.024;
      scheduleHiHat(
        offline,
        drumBus,
        noiseBuf,
        t,
        hatPeak,
        isPeak && barStep === 14,
        (step % 2 === 0 ? -1 : 1) * 0.26
      );
    }

    const isKickHit =
      t >= 2.5 &&
      !isBridge &&
      (barStep === 0 || barStep === 6 || barStep === 10 || (isPeak && barStep === 14));
    if (isKickHit) {
      scheduleKick(offline, drumBus, noiseBuf, t, isPeak ? 0.6 : 0.5);
      padMusicBus.gain.setValueAtTime(0.75, t);
      padMusicBus.gain.linearRampToValueAtTime(1.0, Math.min(t + 0.135, AD_DURATION_SEC));
    }

    if (t >= 5.0 && !isBridge && (barStep === 4 || barStep === 12)) {
      scheduleSnapClap(
        offline,
        drumBus,
        convolver,
        noiseBuf,
        t,
        isPeak ? 0.25 : 0.18
      );
    }
  }

  scheduleKick(offline, drumBus, noiseBuf, 39.2, 0.56);

  // Video-Synced Educator Sound Effects
  [6.0, 12.5, 18.0, 24.5, 30.5, 36.5].forEach((boundary) => {
    scheduleWhoosh(offline, padMusicBus, convolver, noiseBuf, boundary, 0.115);
  });

  // Act 2: Rubric checkmark pops (7.6, 8.6, 9.6s)
  [7.6, 8.6, 9.6].forEach((t, i) => {
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      t,
      580 + i * 90,
      960 + i * 110,
      0.085,
      (i - 1) * 0.25
    );
  });

  // Act 3: Remedial pack lift chime (15.2s)
  scheduleUiPop(offline, padMusicBus, convolver, 15.2, 720, 1440, 0.11, 0);

  // Act 5: Parent briefing send confirmation pops
  [25.6, 26.9, 28.2].forEach((t, i) => {
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      t,
      620 + i * 70,
      1060 + i * 80,
      0.075,
      0.2
    );
  });

  // Act 7: Crisp typing clicks for "S-h-u-l-e-n-i" in Google Search bar
  for (let k = 0; k < 7; k++) {
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      36.82 + k * 0.118,
      1180 + (k % 3) * 90,
      800,
      0.05,
      (k - 3) * 0.08
    );
  }
  scheduleUiPop(offline, padMusicBus, convolver, 37.55, 640, 1280, 0.095, 0);
  scheduleUiPop(offline, padMusicBus, convolver, 39.3, 760, 1420, 0.105, 0);

  const rendered = normalizeAndClampBuffer(await offline.startRendering());
  cachedMasterBuffers.teachers = rendered;
  return rendered;
}

// Crisp 98 BPM F Major / D Minor executive soundtrack for School Administrators & Super Admins
async function renderAdminAudioBufferInternal(): Promise<AudioBuffer> {
  if (cachedMasterBuffers.admins) return cachedMasterBuffers.admins;

  const adBpm = 98;
  const adBeat = 60 / adBpm; // ~0.6122s
  const adStep16 = adBeat / 4;

  const totalFrames = Math.ceil(AD_DURATION_SEC * AUDIO_SAMPLE_RATE);
  const offline = new OfflineAudioContext(2, totalFrames, AUDIO_SAMPLE_RATE);

  const noiseBuf = createNoiseBuffer(offline, 2.0);
  const reverbIR = createStereoReverbIR(offline, 1.45, 3.4);

  const masterOut = offline.createGain();
  masterOut.gain.setValueAtTime(0.88, 0);
  masterOut.gain.setValueAtTime(0.88, 40.6);
  masterOut.gain.linearRampToValueAtTime(0.0001, 41.95);
  masterOut.connect(offline.destination);

  const comp = offline.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-10.5, 0);
  comp.knee.setValueAtTime(12, 0);
  comp.ratio.setValueAtTime(3.0, 0);
  comp.attack.setValueAtTime(0.005, 0);
  comp.release.setValueAtTime(0.15, 0);
  comp.connect(masterOut);

  const shaper = offline.createWaveShaper();
  shaper.curve = createSoftSaturationCurve(1.35);
  shaper.connect(comp);

  const padMusicBus = offline.createGain();
  padMusicBus.gain.setValueAtTime(1.0, 0);
  padMusicBus.connect(shaper);

  const drumBus = offline.createGain();
  drumBus.gain.setValueAtTime(1.0, 0);
  drumBus.connect(shaper);

  const convolver = offline.createConvolver();
  convolver.buffer = reverbIR;
  const wetBus = offline.createGain();
  wetBus.gain.setValueAtTime(0.3, 0);
  convolver.connect(wetBus);
  wetBus.connect(padMusicBus);

  // F Major / D Minor calm executive progression across all 7 Acts (0–42s)
  const harmonicTimeline: {
    t: number;
    dur: number;
    bass: number;
    chords: number[];
  }[] = [
    // Act 1 (0–6.0s): Calm Command Desk opening (Dm9 -> Bbmaj9 -> Fmaj9 -> C6)
    { t: 0.0, dur: 1.5, bass: 73.42, chords: [146.83, 220.0, 261.63, 329.63, 349.23] },
    { t: 1.5, dur: 1.5, bass: 116.54, chords: [233.08, 293.66, 349.23, 440.0] },
    { t: 3.0, dur: 1.5, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { t: 4.5, dur: 1.5, bass: 130.81, chords: [196.0, 261.63, 329.63, 440.0] },

    // Act 2 (6.0–12.5s): Live Fee Collection & M-Pesa Sync (Bbmaj9 -> C6 -> Am7 -> Dm9)
    { t: 6.0, dur: 1.6, bass: 116.54, chords: [233.08, 293.66, 349.23, 440.0] },
    { t: 7.6, dur: 1.6, bass: 130.81, chords: [196.0, 261.63, 329.63, 440.0] },
    { t: 9.2, dur: 1.65, bass: 110.0, chords: [220.0, 261.63, 329.63, 392.0] },
    { t: 10.85, dur: 1.65, bass: 73.42, chords: [146.83, 220.0, 261.63, 329.63] },

    // Act 3 (12.5–18.0s): Staff & Timetable Zero-Conflict Control (Fmaj9 -> C/E -> Dm7 -> Bbmaj9)
    { t: 12.5, dur: 1.38, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { t: 13.88, dur: 1.38, bass: 82.41, chords: [196.0, 261.63, 329.63, 392.0] },
    { t: 15.26, dur: 1.37, bass: 73.42, chords: [146.83, 220.0, 261.63, 349.23] },
    { t: 16.63, dur: 1.37, bass: 116.54, chords: [233.08, 293.66, 349.23, 440.0] },

    // Act 4 (18.0–24.5s): Enrollment & Attendance Pulse (Gm9 -> Bbmaj7 -> C11 -> Fmaj9)
    { t: 18.0, dur: 1.6, bass: 98.0, chords: [196.0, 233.08, 293.66, 349.23, 440.0] },
    { t: 19.6, dur: 1.6, bass: 116.54, chords: [233.08, 293.66, 349.23, 440.0] },
    { t: 21.2, dur: 1.65, bass: 130.81, chords: [233.08, 293.66, 349.23, 392.0] },
    { t: 22.85, dur: 1.65, bass: 87.31, chords: [174.61, 220.0, 261.63, 349.23, 392.0] },

    // Act 5 (24.5–30.5s): Calm Parent Briefings Bridge (Dm9 -> Gm7 -> Bbmaj9 -> Csus4)
    { t: 24.5, dur: 1.5, bass: 73.42, chords: [146.83, 220.0, 261.63, 349.23] },
    { t: 26.0, dur: 1.5, bass: 98.0, chords: [196.0, 233.08, 293.66, 349.23] },
    { t: 27.5, dur: 1.5, bass: 116.54, chords: [233.08, 293.66, 349.23, 440.0] },
    { t: 29.0, dur: 1.5, bass: 130.81, chords: [196.0, 261.63, 349.23, 392.0] },

    // Act 6 (30.5–36.5s): Super Admin Campus Peak (Fmaj9 -> Bbmaj9 -> Dm9 -> C6)
    { t: 30.5, dur: 1.5, bass: 87.31, chords: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { t: 32.0, dur: 1.5, bass: 116.54, chords: [233.08, 293.66, 349.23, 440.0] },
    { t: 33.5, dur: 1.5, bass: 73.42, chords: [146.83, 220.0, 261.63, 329.63, 392.0] },
    { t: 35.0, dur: 1.5, bass: 130.81, chords: [196.0, 261.63, 329.63, 440.0] },

    // Act 7 (36.5–42.0s): Google Spotlight Resolution (Bbmaj9 -> C6 -> Fmaj9)
    { t: 36.5, dur: 1.35, bass: 116.54, chords: [233.08, 293.66, 349.23, 440.0] },
    { t: 37.85, dur: 1.35, bass: 130.81, chords: [196.0, 261.63, 329.63, 440.0] },
    { t: 39.2, dur: 2.8, bass: 87.31, chords: [174.61, 220.0, 261.63, 349.23, 523.25] },
  ];

  harmonicTimeline.forEach((blk) => {
    scheduleRhodesChord(
      offline,
      padMusicBus,
      convolver,
      blk.chords,
      blk.t,
      blk.dur,
      0.24
    );

    if (blk.t >= 2.2 && blk.t < 39.2) {
      scheduleWarmBass(offline, drumBus, blk.bass, blk.t, 0.44, 0.34);
      if (blk.dur >= 1.3) {
        scheduleWarmBass(
          offline,
          drumBus,
          blk.bass * 1.5,
          blk.t + adStep16 * 3,
          0.28,
          0.22
        );
        scheduleWarmBass(
          offline,
          drumBus,
          blk.bass,
          blk.t + adBeat * 1.5,
          0.32,
          0.25
        );
      }
    } else if (blk.t >= 39.2) {
      scheduleWarmBass(offline, drumBus, blk.bass, blk.t, 2.5, 0.38);
    }
  });

  // Crisp F-Major / D-Minor melodic marimba motif
  const motif: [number, number, number, number][] = [
    [0.3, 698.46, 0.45, -0.2],
    [0.62, 880.0, 0.45, 0.2],
    [0.95, 1046.5, 0.65, -0.15],
    [1.85, 932.33, 0.45, 0.22],
    [2.5, 880.0, 0.55, -0.15],
    [3.42, 698.46, 0.5, 0.2],
    [4.05, 880.0, 0.55, -0.1],
    [4.7, 1046.5, 0.75, 0.18],

    [6.15, 587.33, 0.45, -0.2],
    [6.75, 698.46, 0.45, 0.2],
    [7.6, 880.0, 0.5, -0.25],
    [8.6, 932.33, 0.55, 0.25],
    [9.6, 1046.5, 0.7, 0],
    [10.85, 987.77, 0.6, -0.2],
    [11.6, 880.0, 0.65, 0.2],

    [12.5, 1046.5, 0.65, 0],
    [12.95, 932.33, 0.45, -0.25],
    [13.4, 880.0, 0.45, 0.25],
    [13.88, 932.33, 0.55, -0.15],
    [15.26, 1046.5, 0.7, 0.2],
    [15.65, 1396.91, 0.8, -0.2],
    [16.63, 1174.66, 0.75, 0.15],

    [18.0, 698.46, 0.45, -0.3],
    [18.4, 880.0, 0.45, 0.3],
    [18.8, 1046.5, 0.55, -0.2],
    [19.6, 932.33, 0.5, 0.2],
    [20.2, 1046.5, 0.55, -0.2],
    [21.2, 1174.66, 0.65, 0.2],
    [22.0, 1396.91, 0.6, -0.15],
    [22.85, 1046.5, 0.75, 0.15],

    [24.6, 698.46, 0.6, -0.25],
    [25.25, 880.0, 0.6, 0.25],
    [26.0, 932.33, 0.6, -0.15],
    [26.75, 1046.5, 0.65, 0.15],
    [27.8, 932.33, 0.55, -0.2],
    [28.5, 1046.5, 0.55, 0.2],
    [29.2, 1174.66, 0.7, 0],

    [30.5, 1396.91, 0.55, 0.25],
    [30.9, 1174.66, 0.45, -0.25],
    [31.3, 1046.5, 0.55, 0.2],
    [32.0, 932.33, 0.5, -0.2],
    [32.5, 1046.5, 0.55, 0.2],
    [33.5, 1396.91, 0.65, -0.2],
    [34.2, 1174.66, 0.55, 0.2],
    [35.0, 1046.5, 0.65, -0.15],
    [35.6, 1396.91, 0.75, 0.15],

    [36.5, 1046.5, 0.7, -0.2],
    [37.85, 1174.66, 0.7, 0.2],
    [39.2, 1396.91, 1.35, 0],
    [39.38, 1046.5, 1.25, -0.25],
    [39.56, 1760.0, 1.6, 0.25],
  ];

  motif.forEach(([t, freq, dur, pan]) => {
    schedulePluckNote(offline, padMusicBus, convolver, freq, t, dur, 0.15, pan);
  });

  // 98 BPM Percussion Groove + Sidechain Pump
  for (let t = 0; t < 39.2; t += adStep16) {
    const step = Math.round(t / adStep16);
    const barStep = step % 16;

    const isIntro = t < 2.2;
    const isBridge = t >= 24.5 && t < 26.8;
    const isPeak = (t >= 12.5 && t < 24.5) || (t >= 30.5 && t < 36.5);

    if (step % 2 === 0 || isPeak) {
      const hatPeak = isIntro
        ? 0.024
        : isBridge
          ? 0.02
          : barStep % 4 === 2
            ? 0.068
            : barStep % 2 === 0
              ? 0.042
              : 0.022;
      scheduleHiHat(
        offline,
        drumBus,
        noiseBuf,
        t,
        hatPeak,
        isPeak && barStep === 14,
        (step % 2 === 0 ? -1 : 1) * 0.24
      );
    }

    const isKickHit =
      t >= 2.2 &&
      !isBridge &&
      (barStep === 0 || barStep === 6 || barStep === 10 || (isPeak && barStep === 14));
    if (isKickHit) {
      scheduleKick(offline, drumBus, noiseBuf, t, isPeak ? 0.58 : 0.48);
      padMusicBus.gain.setValueAtTime(0.76, t);
      padMusicBus.gain.linearRampToValueAtTime(1.0, Math.min(t + 0.13, AD_DURATION_SEC));
    }

    if (t >= 4.8 && !isBridge && (barStep === 4 || barStep === 12)) {
      scheduleSnapClap(
        offline,
        drumBus,
        convolver,
        noiseBuf,
        t,
        isPeak ? 0.24 : 0.18
      );
    }
  }

  scheduleKick(offline, drumBus, noiseBuf, 39.2, 0.54);

  // Act boundary transitions
  [6.0, 12.5, 18.0, 24.5, 30.5, 36.5].forEach((boundary) => {
    scheduleWhoosh(offline, padMusicBus, convolver, noiseBuf, boundary, 0.11);
  });

  // Act 2: M-Pesa fee sync ticks
  [7.4, 8.7, 10.0].forEach((t, i) => {
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      t,
      620 + i * 95,
      1020 + i * 115,
      0.085,
      (i - 1) * 0.22
    );
  });

  // Act 3: Zero-conflict timetable checkmark chime
  scheduleUiPop(offline, padMusicBus, convolver, 15.1, 740, 1480, 0.11, 0);

  // Act 5: Calm Parent & Guardian briefing sends
  [25.6, 26.9, 28.2].forEach((t, i) => {
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      t,
      600 + i * 75,
      1040 + i * 85,
      0.075,
      0.2
    );
  });

  // Act 7: Crisp typing clicks for "Shuleni" in Google Search bar
  for (let k = 0; k < 7; k++) {
    scheduleUiPop(
      offline,
      padMusicBus,
      convolver,
      36.82 + k * 0.118,
      1180 + (k % 3) * 90,
      800,
      0.05,
      (k - 3) * 0.08
    );
  }
  scheduleUiPop(offline, padMusicBus, convolver, 37.55, 640, 1280, 0.095, 0);
  scheduleUiPop(offline, padMusicBus, convolver, 39.3, 760, 1420, 0.105, 0);

  const rendered = normalizeAndClampBuffer(await offline.startRendering());
  cachedMasterBuffers.admins = rendered;
  return rendered;
}

// Encode rendered AudioBuffer into a 16-bit stereo PCM WAV Blob for rock-solid <audio> fallback playback
export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const blockAlign = numChannels * 2;
  const dataBytes = numFrames * blockAlign;
  const wav = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(wav);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(
        offset,
        sample < 0 ? Math.round(sample * 0x8000) : Math.round(sample * 0x7fff),
        true
      );
      offset += 2;
    }
  }

  return new Blob([wav], { type: 'audio/wav' });
}
