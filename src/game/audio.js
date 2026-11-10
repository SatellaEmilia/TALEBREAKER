// Small, asset-free sound palette. Nothing is created until a user gesture calls unlock().
let context = null;
let master = null;
let compressor = null;
let noiseBuffer = null;
let muted = false;
let unlocked = false;
let effectGain = 1;
let ambient = null;
const activeSources = new Set();

function release(source, nodes) {
  activeSources.add(source);
  source.onended = () => {
    activeSources.delete(source);
    for (const node of nodes) {
      try { node.disconnect(); } catch { /* Already disconnected by stop(). */ }
    }
  };
}

function tone(frequency, start, duration, volume = 0.1, options = {}) {
  if (!context || !master) return;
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
  envelope.connect(master);
  release(oscillator, [oscillator, envelope]);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function breath(start, duration, volume, frequency, endFrequency = frequency, highpass = false) {
  if (!context || !master || !noiseBuffer) return;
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
  envelope.connect(master);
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

function stopAmbient() {
  const previous = ambient;
  ambient = null;
  if (!previous) return;
  try {
    const now = previous.context.currentTime;
    previous.bus.gain.cancelScheduledValues(now);
    previous.bus.gain.setTargetAtTime(0, now, .08);
    previous.sources.forEach(source => { try { source.stop(now + .3); } catch {} });
  } catch {
    previous.nodes.forEach(node => { try { node.disconnect(); } catch {} });
  }
}

export const audioManager = {
  async unlock() {
    try {
      if (!context || context.state === 'closed') {
        const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContextClass) return false;
        context = new AudioContextClass();
        master = context.createGain();
        compressor = context.createDynamicsCompressor();
        master.gain.value = muted ? 0 : 0.44;
        compressor.threshold.value = -17;
        compressor.knee.value = 18;
        compressor.ratio.value = 3;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.2;
        master.connect(compressor);
        compressor.connect(context.destination);
        noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
      }
      if (context.state === 'suspended') await context.resume();
      unlocked = context.state === 'running';
      return unlocked;
    } catch {
      // Browsers without audio support should still run the complete game.
      unlocked = false;
      return false;
    }
  },

  setMuted(value) {
    muted = Boolean(value);
    if (context && master && context.state !== 'closed') {
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(muted ? 0 : 0.44, now, 0.025);
    }
    return muted;
  },

  play(type, options = {}) {
    if (muted || !unlocked || !context || context.state !== 'running') return;
    const aliases = { attackheavy: 'heavy', attackHeavy: 'heavy', slash: 'attack', critical: 'crit', skill: 'block' };
    const effect = effects[aliases[type] || type];
    if (!effect || activeSources.size > 110) return;
    effectGain = Math.max(.4, Math.min(1.6, Number(options?.intensity) || 1));
    try {
      const now = context.currentTime + .005;
      effect(now);
      if (Number(options?.combo) > 1) {
        const notes = [587.33, 698.46, 783.99, 880, 1046.5, 1174.66];
        const step = Math.min(notes.length - 1, Math.max(0, Math.floor(options.combo) - 2));
        chime(notes[step], now + .055, .4, .035);
      }
    } finally { effectGain = 1; }
  },

  startAmbient(act = 1) {
    if (!unlocked || !context || context.state !== 'running') return false;
    const index = Math.max(1, Math.min(3, parseInt(act, 10) || 1));
    if (ambient?.act === index && ambient.context === context) return true;
    stopAmbient();
    const ctx = context;
    const bus = ctx.createGain();
    const current = { context: ctx, act: index, bus, nodes: [bus], sources: [] };
    ambient = current;
    const now = ctx.currentTime;
    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(.065, now + 2.4);
    bus.connect(master);
    const bases = { 1: 73.416, 2: 65.406, 3: 87.307 };
    [1, 1.5, 2.002].forEach((ratio, i) => {
      const source = ctx.createOscillator();
      const envelope = ctx.createGain();
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      source.type = 'sine';
      source.frequency.value = bases[index] * ratio;
      source.detune.value = i === 2 ? -3 : 0;
      envelope.gain.value = i === 0 ? .13 : .065;
      lfo.frequency.value = .06 + i * .027;
      depth.gain.value = .025;
      lfo.connect(depth); depth.connect(envelope.gain);
      source.connect(envelope); envelope.connect(bus);
      current.nodes.push(source, envelope, lfo, depth);
      current.sources.push(source, lfo);
      source.start(now); lfo.start(now);
    });
    if (noiseBuffer) {
      const wind = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const envelope = ctx.createGain();
      wind.buffer = noiseBuffer; wind.loop = true;
      filter.type = 'lowpass'; filter.frequency.value = index === 2 ? 420 : 260;
      envelope.gain.value = .045;
      wind.connect(filter); filter.connect(envelope); envelope.connect(bus);
      current.nodes.push(wind, filter, envelope); current.sources.push(wind);
      wind.start(now);
    }
    let remaining = current.sources.length;
    current.sources.forEach(source => {
      source.onended = () => {
        remaining -= 1;
        if (!remaining) current.nodes.forEach(node => { try { node.disconnect(); } catch {} });
      };
    });
    return true;
  },

  stopAmbient,

  stop() {
    stopAmbient();
    unlocked = false;
    for (const source of activeSources) {
      try { source.stop(); } catch { /* A scheduled voice may already have ended. */ }
      try { source.disconnect(); } catch { /* Already disconnected. */ }
    }
    activeSources.clear();
    if (master) master.disconnect();
    if (compressor) compressor.disconnect();
    if (context && context.state !== 'closed') context.close().catch(() => {});
    context = null;
    master = null;
    compressor = null;
    noiseBuffer = null;
  },
};
