import { getScore, scheduleScoreStep } from './score.js';

// Original music and sound design. No audio graph exists until a user gesture.
let context = null;
let master = null;
let effectsBus = null;
let musicBus = null;
let duckBus = null;
let compressor = null;
let noiseBuffer = null;
let muted = false;
let unlocked = false;
let paused = false;
let musicVolume = .65;
let sfxVolume = .8;
let effectGain = 1;
let desiredScene = { act: 1, scene: 'menu' };
let music = null;
let scheduler = null;
let unlockPromise = null;
const activeSources = new Set();
const musicLayers = new Set();
const lastPlayed = new Map();

function release(source, nodes, layer = null) {
  const sources = layer ? layer.sources : activeSources;
  sources.add(source);
  layer?.voices.set(source, nodes);
  source.onended = () => {
    sources.delete(source);
    layer?.voices.delete(source);
    for (const node of nodes) {
      try { node.disconnect(); } catch { /* Already disconnected by stop(). */ }
    }
    if (layer?.retired && !sources.size) disposeLayer(layer);
  };
}

function tone(frequency, start, duration, volume = 0.1, options = {}) {
  if (!context || !effectsBus) return;
  volume *= effectGain;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  const attack = Math.min(options.attack ?? 0.008, duration * 0.3);
  oscillator.type = options.wave ?? 'sine';
  oscillator.frequency.setValueAtTime(Math.max(20, frequency), start);
  if (options.endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFrequency), start + duration);
  }
  oscillator.detune.value = options.detune ?? 0;
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), start + attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(effectsBus);
  release(oscillator, [oscillator, envelope]);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function breath(start, duration, volume, frequency, endFrequency = frequency, highpass = false) {
  if (!context || !effectsBus || !noiseBuffer) return;
  volume *= effectGain;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  source.buffer = noiseBuffer;
  filter.type = highpass ? 'highpass' : 'bandpass';
  filter.Q.value = 0.65;
  filter.frequency.setValueAtTime(frequency, start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), start + duration);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.025, duration / 4));
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(effectsBus);
  release(source, [source, filter, envelope]);
  source.start(start);
  source.stop(start + duration + 0.02);
}

function chime(frequency, start, length = 0.7, volume = 0.11) {
  tone(frequency, start, length, volume);
  tone(frequency * 2.01, start, length * 0.42, volume * 0.23);
  tone(frequency * 3.98, start, length * 0.2, volume * 0.06);
}

function gong(frequency, start, length = 1.3, volume = 0.11) {
  tone(frequency, start, length, volume, { attack: 0.012, endFrequency: frequency * 0.98 });
  tone(frequency * 1.51, start, length * 0.72, volume * 0.45, { detune: -4 });
  tone(frequency * 2.13, start, length * 0.48, volume * 0.25, { detune: 3 });
  breath(start, 0.11, volume * 0.3, 1300, 450);
}

const effects = {
  click(t) {
    tone(740, t, 0.07, 0.055, { endFrequency: 620 });
    tone(1480, t, 0.04, 0.014);
  },
  card(t) {
    breath(t, 0.16, 0.095, 600, 2400);
    chime(587.33, t + 0.035, 0.28, 0.065);
    tone(880, t + 0.065, 0.23, 0.025);
  },
  attack(t) {
    breath(t, 0.22, 0.15, 1600, 180);
    tone(170, t + 0.025, 0.28, 0.18, { endFrequency: 48 });
    tone(310, t + 0.025, 0.16, 0.055, { endFrequency: 95, wave: 'triangle' });
  },
  heavy(t) {
    breath(t, .2, .15, 1850, 120);
    tone(118, t + .015, .48, .2, { endFrequency: 32 });
    tone(270, t + .015, .19, .065, { endFrequency: 75, wave: 'triangle' });
    gong(87.31, t + .035, .95, .055);
    breath(t + .03, .42, .07, 450, 95);
  },
  wind(t) {
    breath(t, .38, .12, 330, 2400);
    breath(t + .07, .22, .065, 1800, 480);
    tone(587.33, t + .02, .32, .045, { endFrequency: 1174.66 });
    chime(880, t + .14, .4, .04);
  },
  burn(t) {
    breath(t, .5, .13, 700, 2100);
    breath(t + .045, .33, .1, 1800, 180);
    tone(130.81, t + .03, .35, .11, { endFrequency: 48, wave: 'triangle' });
    [0, .055, .12, .21].forEach((d, i) => tone(1400 + i * 370, t + d, .04, .012));
  },
  heal(t) {
    [392, 523.25, 587.33].forEach((n, i) => chime(n, t + i * .095, .95, .055));
    tone(293.66, t, 1.1, .035, { attack: .15 });
  },
  enemy(t) {
    breath(t, .22, .12, 1200, 140);
    tone(138.59, t + .025, .32, .15, { endFrequency: 42 });
    gong(103.83, t + .035, .65, .055);
  },
  crit(t) {
    effects.heavy(t);
    chime(1174.66, t + .06, .55, .075);
    chime(1567.98, t + .11, .42, .035);
  },
  boss(t) {
    gong(65.41, t, 2.1, .14);
    tone(98, t + .05, 1.3, .075, { attack: .08 });
    breath(t + .05, .75, .075, 500, 100);
    gong(130.81, t + .3, 1.3, .055);
  },
  act(t) {
    gong(146.83, t, 2, .09);
    [293.66, 392, 440, 587.33].forEach((n, i) => chime(n, t + .15 + i * .16, 1.3, .05));
    breath(t + .05, 1, .035, 400, 1400);
  },
  relic(t) {
    gong(392, t, .9, .055);
    [783.99, 1174.66, 1567.98].forEach((n, i) => chime(n, t + .04 + i * .075, .8, .035));
  },
  draw(t) {
    breath(t, .14, .06, 600, 1800);
    chime(698.46, t + .045, .22, .035);
  },
  travel(t) {
    breath(t, .32, .06, 450, 1600);
    [293.66, 440, 587.33].forEach((note, i) => tone(note, t + i * .07, .3, .04, { wave: 'triangle' }));
  },
  coin(t) {
    chime(1567.98, t, .28, .045);
    chime(2093, t + .075, .36, .035);
  },
  purchase(t) {
    effects.coin(t);
    breath(t + .03, .13, .035, 1600, 450);
    chime(783.99, t + .15, .48, .045);
  },
  rest(t) {
    [293.66, 392, 587.33].forEach((note, i) => tone(note, t + i * .15, 1.4, .06, { attack: .12 }));
    breath(t, .7, .025, 800, 220);
  },
  upgrade(t) {
    gong(293.66, t, .85, .065);
    [587.33, 783.99, 1174.66].forEach((note, i) => chime(note, t + .1 + i * .12, .8, .055));
  },
  potion(t) {
    breath(t, .22, .07, 300, 1800);
    [392, 587.33, 783.99].forEach((note, i) => tone(note, t + i * .065, .2, .045, { endFrequency: note * 1.15 }));
  },
  error(t) {
    tone(196, t, .12, .055, { wave: 'triangle', endFrequency: 174.61 });
    tone(146.83, t + .1, .16, .04, { wave: 'triangle' });
  },
  chest(t) {
    breath(t, .3, .09, 380, 1800);
    gong(146.83, t + .04, .8, .07);
    [587.33, 783.99, 1174.66, 1567.98].forEach((note, i) => chime(note, t + .15 + i * .075, .8, .045));
  },
  start(t) {
    gong(146.83, t, 1.3, .08);
    [293.66, 392, 440, 587.33].forEach((note, i) => chime(note, t + .08 + i * .1, .8, .05));
  },
  block(t) {
    gong(392, t, 0.55, 0.08);
    chime(783.99, t + 0.025, 0.6, 0.06);
    tone(1174.66, t + 0.055, 0.35, 0.025);
  },
  endTurn(t) {
    tone(392, t, 0.26, 0.08, { wave: 'triangle' });
    tone(293.66, t + 0.13, 0.42, 0.065, { wave: 'triangle' });
    breath(t, 0.38, 0.04, 900, 300);
  },
  reward(t) {
    [587.33, 783.99, 880].forEach((note, i) => chime(note, t + i * 0.095, 0.75, 0.075));
  },
  victory(t) {
    gong(146.83, t, 2.2, 0.11);
    [293.66, 392, 440, 587.33, 783.99].forEach((note, i) => {
      chime(note, t + 0.12 + i * 0.14, 1.3, 0.075);
    });
    tone(587.33, t + 0.75, 1.65, 0.04, { attack: 0.2 });
    tone(880, t + 0.75, 1.5, 0.025, { attack: 0.2 });
  },
  defeat(t) {
    gong(98, t, 1.7, 0.09);
    [293.66, 261.63, 196].forEach((note, i) => {
      tone(note, t + 0.08 + i * 0.21, 0.95, 0.06, { attack: 0.025 });
    });
    breath(t + 0.1, 0.9, 0.055, 500, 90);
  },
};

function smooth(param, value, duration = .04) {
  if (!context || context.state === 'closed') return;
  const now = context.currentTime;
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
  else { param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); }
  param.setTargetAtTime(value, now, duration);
}

function disposeLayer(layer) {
  for (const [source, nodes] of layer.voices) {
    try { source.stop(); } catch { /* Already ended. */ }
    for (const node of nodes) { try { node.disconnect(); } catch { /* Already released. */ } }
  }
  layer.voices.clear();
  layer.sources.clear();
  for (const node of layer.nodes) { try { node.disconnect(); } catch { /* Already released. */ } }
  musicLayers.delete(layer);
}

function stopMusic(fade = .45) {
  if (scheduler !== null) { clearInterval(scheduler); scheduler = null; }
  const previous = music;
  music = null;
  if (!previous) return;
  previous.retired = true;
  smooth(previous.bus.gain, 0, Math.max(.01, fade / 4));
  for (const source of previous.sources) {
    try { source.stop(previous.context.currentTime + fade); } catch { /* Already ended. */ }
  }
  if (!previous.sources.size || fade === 0) disposeLayer(previous);
}

function musicVoice(layer, instrument, midi, start, duration, volume, pan = 0) {
  const ctx = layer.context;
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const percussion = ['snare', 'shaker'].includes(instrument);
  const source = percussion ? ctx.createBufferSource() : ctx.createOscillator();
  const envelope = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const panner = ctx.createStereoPanner();
  const nodes = [source, envelope, filter, panner];
  let attack = .004;
  filter.type = 'lowpass';
  filter.frequency.value = 3600;
  filter.Q.value = .5;
  panner.pan.value = pan;

  if (percussion) {
    source.buffer = noiseBuffer;
    filter.type = instrument === 'shaker' ? 'highpass' : 'bandpass';
    filter.frequency.value = instrument === 'shaker' ? 6500 : 1500;
  } else {
    source.type = instrument === 'bass' || instrument === 'pad' ? 'triangle' : 'sine';
    source.frequency.setValueAtTime(frequency, start);
    if (instrument === 'pad') { attack = .45; filter.frequency.value = 650; }
    if (instrument === 'bass') { attack = .012; filter.frequency.value = 450; }
    if (instrument === 'kick' || instrument === 'tom') {
      source.frequency.setValueAtTime(instrument === 'kick' ? 145 : 210, start);
      source.frequency.exponentialRampToValueAtTime(instrument === 'kick' ? 43 : 82, start + duration);
    }
    if (instrument === 'gong') source.frequency.exponentialRampToValueAtTime(frequency * .99, start + duration);
    if (instrument === 'flute') {
      attack = Math.min(.09, duration / 4);
      const vibrato = ctx.createOscillator();
      const depth = ctx.createGain();
      vibrato.frequency.value = 4.8;
      depth.gain.setValueAtTime(0, start);
      depth.gain.linearRampToValueAtTime(7, start + Math.min(.25, duration / 2));
      vibrato.connect(depth); depth.connect(source.detune);
      release(vibrato, [vibrato, depth], layer);
      vibrato.start(start); vibrato.stop(start + duration + .08);
      filter.frequency.value = 2400;
    }
  }

  envelope.gain.setValueAtTime(.0001, start);
  envelope.gain.exponentialRampToValueAtTime(Math.max(.0001, volume), start + attack);
  if (instrument === 'pad' || instrument === 'flute') {
    envelope.gain.linearRampToValueAtTime(volume * .7, start + Math.max(attack, duration * .65));
  }
  envelope.gain.exponentialRampToValueAtTime(.0001, start + duration + .06);
  source.connect(filter); filter.connect(envelope); envelope.connect(panner);
  panner.connect(layer.bus);
  if (['mallet', 'flute', 'gong'].includes(instrument)) panner.connect(layer.send);
  release(source, nodes, layer);
  source.start(start);
  source.stop(start + duration + .09);

  // A short, inharmonic overtone gives the mallets a wooden bell attack.
  if (instrument === 'mallet' || instrument === 'gong') {
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    overtone.frequency.value = frequency * (instrument === 'gong' ? 2.13 : 3.99);
    gain.gain.setValueAtTime(volume * .23, start);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration * .35);
    overtone.connect(gain); gain.connect(layer.bus);
    release(overtone, [overtone, gain], layer);
    overtone.start(start); overtone.stop(start + duration * .35 + .02);
  }
}

function startMusic() {
  if (!unlocked || paused || muted || musicVolume === 0 || !context || context.state !== 'running') return false;
  const key = `${desiredScene.act}:${desiredScene.scene}`;
  if (music?.key === key) return true;
  stopMusic();
  const ctx = context;
  const score = getScore(desiredScene);
  const bus = ctx.createGain();
  const send = ctx.createGain();
  const delay = ctx.createDelay(2);
  const feedback = ctx.createGain();
  const echoFilter = ctx.createBiquadFilter();
  const layer = { key, context: ctx, score, bus, send, nodes: [bus, send, delay, feedback, echoFilter], sources: new Set(), voices: new Map(), tick: 0, nextTime: ctx.currentTime + .04, retired: false };
  music = layer;
  musicLayers.add(layer);
  bus.gain.setValueAtTime(0, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(1.8, ctx.currentTime + .85);
  bus.connect(musicBus);
  send.gain.value = .22;
  delay.delayTime.value = score.stepDuration * 3;
  feedback.gain.value = .28;
  echoFilter.type = 'lowpass'; echoFilter.frequency.value = 2200;
  send.connect(delay); delay.connect(echoFilter); echoFilter.connect(bus);
  echoFilter.connect(feedback); feedback.connect(delay);

  const schedule = () => {
    if (music !== layer || ctx.state !== 'running' || paused) return;
    // If the browser throttled a timer, continue now without firing missed notes.
    if (layer.nextTime < ctx.currentTime - .1) layer.nextTime = ctx.currentTime + .025;
    while (layer.nextTime < ctx.currentTime + .3) {
      scheduleScoreStep((...args) => musicVoice(layer, ...args), score, layer.tick, layer.nextTime);
      layer.tick = (layer.tick + 1) % 256;
      layer.nextTime += score.stepDuration;
    }
  };
  schedule();
  scheduler = setInterval(schedule, 100);
  return true;
}

function normalizeVolume(value, previous) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : previous;
}

const validScenes = new Set(['menu', 'explore', 'battle', 'elite', 'boss', 'rest', 'victory', 'defeat']);

export const audioManager = {
  async unlock() {
    if (paused) return false;
    if (unlocked && context?.state === 'running') { startMusic(); return true; }
    if (unlockPromise) return unlockPromise;
    const pending = (async () => {
      try {
        if (!context || context.state === 'closed') {
          const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!AudioContextClass) return false;
          context = new AudioContextClass();
          master = context.createGain();
          musicBus = context.createGain();
          effectsBus = context.createGain();
          duckBus = context.createGain();
          compressor = context.createDynamicsCompressor();
          master.gain.value = muted ? 0 : .44;
          musicBus.gain.value = musicVolume;
          effectsBus.gain.value = sfxVolume;
          duckBus.gain.value = 1;
          compressor.threshold.value = -17;
          compressor.knee.value = 18;
          compressor.ratio.value = 3;
          compressor.attack.value = .003;
          compressor.release.value = .2;
          musicBus.connect(duckBus); duckBus.connect(master); effectsBus.connect(master);
          master.connect(compressor); compressor.connect(context.destination);
          noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
          const samples = noiseBuffer.getChannelData(0);
          for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        }
        const current = context;
        if (current.state === 'suspended' || current.state === 'interrupted') await current.resume();
        if (current !== context) return false;
        if (paused) {
          if (current.state === 'running') await current.suspend();
          return false;
        }
        unlocked = current.state === 'running';
        if (unlocked) startMusic();
        return unlocked;
      } catch {
        // Audio support or autoplay restrictions must never interrupt a run.
        unlocked = false;
        return false;
      }
    })();
    unlockPromise = pending;
    try { return await pending; } finally { if (unlockPromise === pending) unlockPromise = null; }
  },

  setScene({ act = desiredScene.act, scene = desiredScene.scene } = {}) {
    desiredScene = { act: Math.max(1, Math.min(3, parseInt(act, 10) || 1)), scene: validScenes.has(scene) ? scene : 'explore' };
    return startMusic();
  },

  setVolumes({ music: nextMusic, sfx: nextSfx } = {}) {
    musicVolume = normalizeVolume(nextMusic, musicVolume);
    sfxVolume = normalizeVolume(nextSfx, sfxVolume);
    if (musicBus) smooth(musicBus.gain, musicVolume);
    if (effectsBus) smooth(effectsBus.gain, sfxVolume);
    if (musicVolume === 0) stopMusic(); else startMusic();
  },

  setMuted(value) {
    muted = Boolean(value);
    if (master) smooth(master.gain, muted || paused ? 0 : .44, .025);
    if (muted) stopMusic(); else startMusic();
    return muted;
  },

  play(type, options = {}) {
    if (muted || paused || sfxVolume === 0 || !unlocked || !context || context.state !== 'running') return;
    const aliases = { attackheavy: 'heavy', attackHeavy: 'heavy', slash: 'attack', critical: 'crit', skill: 'block' };
    const name = aliases[type] || type;
    const effect = effects[name];
    if (!effect || activeSources.size > 110) return;
    const now = context.currentTime + .005;
    // Rapid double clicks should not build up harsh overlapping UI sounds.
    const cooldown = ['click', 'card', 'error'].includes(name) ? .055 : .025;
    if (now - (lastPlayed.get(name) ?? -Infinity) < cooldown) return;
    lastPlayed.set(name, now);
    effectGain = Math.max(.4, Math.min(1.6, Number(options?.intensity) || 1));
    try {
      effect(now);
      if (Number(options?.combo) > 1) {
        const notes = [587.33, 698.46, 783.99, 880, 1046.5, 1174.66];
        const step = Math.min(notes.length - 1, Math.max(0, Math.floor(options.combo) - 2));
        chime(notes[step], now + .055, .4, .035);
      }
      // Leave room for important hits and fanfares without changing player volume.
      if (['attack', 'enemy', 'wind', 'burn', 'block', 'heal', 'heavy', 'crit', 'boss', 'victory', 'defeat', 'act', 'start'].includes(name) && duckBus) {
        const gain = duckBus.gain;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(gain.value, now);
        gain.linearRampToValueAtTime(.48, now + .025);
        gain.setTargetAtTime(1, now + (['victory', 'defeat', 'act'].includes(name) ? 1.4 : .3), .3);
      }
    } catch {
      // A suspended/closed audio device must not break a card action.
    } finally { effectGain = 1; }
  },

  pause() {
    paused = true;
    stopMusic(.08);
    if (master) smooth(master.gain, 0, .015);
    for (const source of activeSources) { try { source.stop(); } catch { /* Already ended. */ } }
    activeSources.clear();
    if (context && context.state === 'running') context.suspend().catch(() => {});
  },

  async resume() {
    paused = false;
    // Returning to a tab isn't the first gesture required by browser autoplay.
    if (!unlocked || !context) return false;
    const resumed = await this.unlock();
    if (resumed && master) smooth(master.gain, muted ? 0 : .44);
    return resumed;
  },

  // Compatibility for callers that only know about regional ambience.
  startAmbient(act = 1) { return this.setScene({ act, scene: 'explore' }); },
  stopAmbient() { stopMusic(); },

  stop() {
    stopMusic(0);
    unlocked = false;
    paused = false;
    unlockPromise = null;
    lastPlayed.clear();
    for (const layer of musicLayers) {
      for (const source of layer.sources) { try { source.stop(); } catch { /* Already ended. */ } }
      disposeLayer(layer);
    }
    for (const source of activeSources) {
      try { source.stop(); source.disconnect(); } catch { /* Already ended. */ }
    }
    activeSources.clear();
    for (const node of [master, musicBus, effectsBus, duckBus, compressor]) { try { node?.disconnect(); } catch { /* Already disconnected. */ } }
    if (context && context.state !== 'closed') context.close().catch(() => {});
    context = null;
    master = null;
    effectsBus = null;
    musicBus = null;
    duckBus = null;
    compressor = null;
    noiseBuffer = null;
  },
};
