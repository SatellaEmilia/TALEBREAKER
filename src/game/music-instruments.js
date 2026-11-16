// Original, locally synthesized instruments. These are stylized Thai-fantasy
// timbres, not recordings or a claim to reproduce traditional tuning.
export const INSTRUMENT_SAMPLE_RATE = 24000;
export const MUSIC_LAYER_GAIN = 3.2;
export const MUSIC_ECHO_SEND = .14;
export const MUSIC_ECHO_FEEDBACK = .23;

const TAU = Math.PI * 2;
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
let cachedInstruments;

function noise(seed) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 2147483648 - 1;
  };
}

function sample(seconds, synth, options = {}) {
  const data = new Float32Array(Math.ceil(seconds * INSTRUMENT_SAMPLE_RATE));
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / INSTRUMENT_SAMPLE_RATE;
    const fade = Math.min(1, t / .002, (seconds - t) / .025);
    data[i] = synth(t, i) * fade;
    peak = Math.max(peak, Math.abs(data[i]));
  }
  if (peak) for (let i = 0; i < data.length; i++) data[i] *= .9 / peak;
  return { data, sampleRate: INSTRUMENT_SAMPLE_RATE, root: 74, attack: .003, release: .1, sustain: .8, ...options };
}

function wavetable(partials, options) {
  const data = new Float32Array(4096);
  const total = partials.reduce((sum, amplitude) => sum + Math.abs(amplitude), 0);
  for (let i = 0; i < data.length; i++) {
    data[i] = partials.reduce((sum, amplitude, index) => sum + amplitude * Math.sin(TAU * (index + 1) * i / data.length), 0) / total;
  }
  const frequency = INSTRUMENT_SAMPLE_RATE / data.length;
  return { data, sampleRate: INSTRUMENT_SAMPLE_RATE, root: 69 + 12 * Math.log2(frequency / 440), loop: true, ...options };
}

export function getMusicInstruments() {
  if (cachedInstruments) return cachedInstruments;
  const frequency = hz(74);
  const air = noise(0x4b484c55);
  let lowAir = 0, highAir = 0;
  const flute = sample(4.5, t => {
    const white = air();
    lowAir += .58 * (white - lowAir);
    highAir += .08 * (lowAir - highAir);
    const breath = lowAir - highAir;
    const vibrato = .0025 * Math.min(1, t / .28) * Math.sin(TAU * 5.1 * t);
    const phase = TAU * frequency * t - frequency * vibrato / 5.1;
    const tone = Math.sin(phase) + .17 * Math.sin(phase * 2 + .15) + .11 * Math.sin(phase * 3) + .035 * Math.sin(phase * 5);
    return tone * (1 + .018 * Math.sin(TAU * 3.7 * t)) + breath * (.035 + .08 * Math.exp(-t / .035));
  }, { attack: .045, release: .12, sustain: .86 });

  const mallet = sample(1.65, t => (
    Math.sin(TAU * frequency * t) * Math.exp(-t / .42)
    + .34 * Math.sin(TAU * frequency * 3.99 * t) * Math.exp(-t / .085)
    + .095 * Math.sin(TAU * frequency * 9.78 * t) * Math.exp(-t / .032)
  ), { release: .18, sustain: .95 });

  const pluck = sample(2.4, t => {
    let value = 0;
    for (let harmonic = 1; harmonic <= 7; harmonic++) {
      value += Math.sin(TAU * hz(62) * harmonic * t) * Math.exp(-t * (1.7 + harmonic * .8)) / harmonic ** 1.55;
    }
    return value;
  }, { root: 62, release: .16, sustain: .9 });

  const gong = sample(4.2, t => (
    [1, 1.48, 2.09, 2.65, 3.94].reduce((sum, ratio, index) => sum +
      Math.sin(TAU * hz(38) * ratio * t - .7 * Math.exp(-t / .08)) * Math.exp(-t / (1.1 - index * .17)) / (1 + index * 1.8), 0)
  ), { root: 38, attack: .012, release: .4, sustain: .95 });

  const drumNoise = noise(0x4452554d);
  const kick = sample(.38, t => Math.sin(TAU * (47 * t + 90 * .025 * (1 - Math.exp(-t / .025)))) * Math.exp(-t / .085)
    + drumNoise() * .055 * Math.exp(-t / .008), { unpitched: true, release: .04 });
  const handdrum = sample(.36, t => Math.sin(TAU * (135 * t + 75 * .018 * (1 - Math.exp(-t / .018)))) * Math.exp(-t / .08)
    + .28 * Math.sin(TAU * 320 * t) * Math.exp(-t / .026) + drumNoise() * .13 * Math.exp(-t / .016), { unpitched: true, release: .04 });
  const tom = sample(.4, t => Math.sin(TAU * (92 * t + 95 * .045 * (1 - Math.exp(-t / .045)))) * Math.exp(-t / .095), { unpitched: true, release: .04 });
  const rim = sample(.13, t => (Math.sin(TAU * 940 * t) + .6 * Math.sin(TAU * 1570 * t)) * Math.exp(-t / .013)
    + drumNoise() * .15 * Math.exp(-t / .006), { unpitched: true, release: .025 });
  let previousNoise = 0;
  const shaker = sample(.11, t => {
    const next = drumNoise(); const high = next - previousNoise; previousNoise = next;
    return high * Math.exp(-t / .018);
  }, { unpitched: true, release: .025 });
  const cymbal = sample(.65, t => (
    .5 * Math.sin(TAU * 2630 * t) + .24 * Math.sin(TAU * 4170 * t) + .18 * Math.sin(TAU * 6310 * t)
    + .11 * drumNoise()
  ) * Math.exp(-t / .12), { unpitched: true, release: .08 });
  const snare = sample(.23, t => drumNoise() * Math.exp(-t / .035) + .35 * Math.sin(TAU * 190 * t) * Math.exp(-t / .045), { unpitched: true, release: .035 });

  cachedInstruments = {
    flute, mallet, pluck, gong, kick, handdrum, tom, rim, shaker, cymbal, snare,
    pad: wavetable([1, .12, .16, .025, .035], { attack: .34, release: .4, sustain: .72 }),
    bass: wavetable([1, .22, .07], { attack: .012, release: .09, sustain: .58 }),
  };
  return cachedInstruments;
}

// Shared by live Web Audio and the offline preview, so the preview uses the
// same notes, envelopes, tuning, and instrument data as the game.
export function musicNote(instrument, midi, duration) {
  const patch = getMusicInstruments()[instrument];
  if (!patch) throw new Error(`Unknown music instrument: ${instrument}`);
  const rate = patch.unpitched ? 1 : 2 ** ((midi - patch.root) / 12);
  const attack = Math.min(patch.attack, duration * .3);
  return {
    patch, rate, attack, hold: Math.max(attack, duration * .65), sustain: patch.sustain,
    length: Math.min(duration + patch.release, patch.loop ? Infinity : patch.data.length / patch.sampleRate / rate),
    end: duration + patch.release,
  };
}
