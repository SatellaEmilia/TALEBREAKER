// Original pentatonic themes, written for this game's three regions.
// One step is a sixteenth note; melodies are [step, scale degree, length].
// The forest's 32-bar form lasts 68.57 seconds at the shared field tempo.
const FOREST_MELODY = [
  [[0, 5, 4], [6, 6, 3], [10, 8, 5]],
  [[2, 7, 5], [10, 5, 5]],
  [[0, 4, 6], [10, 3, 3]],
  [[4, 4, 4], [12, 6, 2], [14, 7, 2]],
  [[0, 5, 3], [3, 6, 3], [6, 8, 5], [12, 7, 3]],
  [[0, 6, 5], [8, 4, 6]],
  [[2, 5, 3], [6, 6, 3], [10, 7, 5]],
  [[0, 4, 6], [10, 3, 4]],
  [[0, 5, 3], [3, 6, 3], [6, 8, 5], [12, 7, 3]],
  [[0, 7, 4], [6, 6, 3], [10, 5, 5]],
  [[0, 4, 5], [8, 3, 3], [12, 2, 3]],
  [[0, 3, 8], [12, 4, 3]],
  [[2, 2, 6], [12, 3, 3]],
  [[0, 4, 8]],
  [[4, 3, 5], [12, 2, 3]],
  [[0, 0, 10]],
  [[2, 2, 5], [10, 3, 4]],
  [[0, 4, 6], [10, 5, 4]],
  [[0, 6, 5], [8, 4, 5]],
  [[4, 3, 5], [12, 4, 2], [14, 6, 2]],
  [[0, 5, 3], [3, 6, 3], [6, 8, 5], [12, 7, 3]],
  [[0, 6, 4], [6, 5, 2], [8, 4, 6]],
  [[0, 5, 3], [4, 6, 2], [6, 7, 4], [12, 8, 3]],
  [[0, 7, 5], [8, 4, 6]],
  [[0, 8, 5], [6, 7, 2], [8, 6, 3], [12, 5, 3]],
  [[0, 7, 4], [6, 6, 3], [10, 5, 5]],
  [[0, 4, 5], [6, 3, 2], [8, 2, 3], [12, 4, 3]],
  [[0, 3, 8], [12, 4, 3]],
  [[0, 6, 6], [10, 5, 4]],
  [[2, 4, 5], [10, 3, 4]],
  [[0, 3, 6], [8, 4, 3], [12, 2, 3]],
  [[0, 0, 10], [14, 4, 2]],
];

// Close, low voicings leave the flute and wooden mallets their own space.
const FOREST_CHORDS = {
  d: { bass: -24, pad: [-12, -9, -5], arp: [0, 3, 7, 12] },
  b: { bass: -28, pad: [-12, -9, -4], arp: [-4, 0, 3, 8] },
  f: { bass: -21, pad: [-14, -9, -5], arp: [-2, 3, 7, 10] },
  c: { bass: -26, pad: [-14, -10, -7], arp: [-2, 2, 5, 10] },
  g: { bass: -19, pad: [-12, -7, -4], arp: [-7, -4, 0, 5] },
  a: { bass: -29, pad: [-17, -12, -10], arp: [-5, 0, 2, 7] },
};
const FOREST_HARMONY = 'd d b c d b f c d g b a b f c d g b c a d b f c d g b a b c a d'.split(' ');
const FOREST_FIELD_SCENES = new Set(['explore', 'battle', 'elite', 'boss']);

const THEMES = [
  {
    root: 62, scale: [0, 3, 5, 7, 10], tempo: 0,
    harmony: [0, 0, 3, 3, 4, 3, 1, 0],
    melody: [
      [[0, 4, 3], [4, 5, 3], [8, 7, 5], [14, 6, 2]],
      [[0, 5, 5], [8, 4, 3], [12, 2, 3]],
      [[0, 3, 3], [4, 4, 3], [8, 5, 5], [14, 4, 2]],
      [[0, 2, 6], [8, 3, 3], [12, 4, 3]],
      [[0, 7, 5], [6, 6, 2], [8, 5, 3], [12, 4, 3]],
      [[0, 5, 3], [4, 4, 3], [8, 3, 6]],
      [[0, 2, 3], [4, 3, 3], [8, 4, 3], [12, 2, 3]],
      [[0, 0, 10], [12, 2, 2], [14, 3, 2]],
    ],
  },
  {
    root: 60, scale: [0, 2, 5, 7, 10], tempo: -4,
    harmony: [0, 4, 3, 0, 1, 3, 4, 0],
    melody: [
      [[0, 5, 6], [8, 7, 3], [12, 6, 3]],
      [[0, 4, 5], [6, 3, 2], [8, 2, 6]],
      [[0, 3, 3], [4, 5, 3], [8, 6, 6]],
      [[0, 5, 10], [12, 4, 3]],
      [[0, 6, 5], [6, 7, 2], [8, 9, 6]],
      [[0, 8, 3], [4, 6, 3], [8, 5, 6]],
      [[0, 4, 3], [4, 3, 3], [8, 2, 3], [12, 4, 3]],
      [[0, 5, 12]],
    ],
  },
  {
    root: 65, scale: [0, 3, 5, 7, 10], tempo: 4,
    harmony: [0, 0, 4, 3, 1, 4, 3, 0],
    melody: [
      [[0, 0, 3], [4, 3, 3], [8, 5, 3], [12, 4, 3]],
      [[0, 3, 5], [8, 2, 3], [12, 0, 3]],
      [[0, 4, 3], [4, 5, 3], [8, 7, 5], [14, 6, 2]],
      [[0, 5, 10], [12, 3, 3]],
      [[0, 6, 3], [4, 7, 3], [8, 8, 3], [12, 7, 3]],
      [[0, 5, 5], [8, 4, 3], [12, 3, 3]],
      [[0, 2, 3], [4, 3, 3], [8, 4, 3], [12, 2, 3]],
      [[0, 0, 12]],
    ],
  },
];

const MOODS = {
  menu: { bpm: 78, energy: 0, leadVolume: .85, padVolume: .8 },
  explore: { bpm: 88, energy: 1, leadVolume: .85, padVolume: .8 },
  rest: { bpm: 68, energy: 0, leadVolume: .65, padVolume: 1 },
  battle: { bpm: 112, energy: 2, leadVolume: .9, padVolume: .55 },
  elite: { bpm: 122, energy: 3, leadVolume: 1, padVolume: .55 },
  boss: { bpm: 132, energy: 4, leadVolume: 1, padVolume: .65 },
  victory: { bpm: 92, energy: 1, leadVolume: .8, padVolume: .8 },
  defeat: { bpm: 60, energy: 0, leadVolume: .45, padVolume: .65 },
};

export function getScore({ act, scene }) {
  const theme = THEMES[act - 1] || THEMES[0];
  const mood = MOODS[scene] || MOODS.explore;
  const forest = theme === THEMES[0];
  const field = forest && FOREST_FIELD_SCENES.has(scene);
  const bpm = field ? 112 : mood.bpm + theme.tempo;
  return { ...mood, ...theme, scene, bpm, forest, transport: field ? 'forest-field' : null,
    loopSteps: forest ? 512 : 256, stepDuration: 60 / bpm / 4 };
}

function midi(score, degree) {
  const octave = Math.floor(degree / score.scale.length);
  const index = ((degree % score.scale.length) + score.scale.length) % score.scale.length;
  return score.root + score.scale[index] + octave * 12;
}

// Called by an AudioContext-clock lookahead scheduler, never by an animation frame.
export function scheduleScoreStep(voice, score, tick, time) {
  if (score.forest) { scheduleForestStep(voice, score, tick, time); return; }
  const step = tick % 16;
  const bar = Math.floor(tick / 16);
  const phrase = bar % 8;
  const variation = Math.floor(bar / 8) % 2;
  const root = score.harmony[phrase];
  const beat = score.stepDuration;
  const energy = score.energy;

  if (step === 0) {
    const chord = [root - 10, root - 6, root - 3];
    chord.forEach((degree, i) => voice('pad', midi(score, degree), time, beat * 17, .035 * score.padVolume, (i - 1) * .45));
    voice('bass', midi(score, root - 10), time, beat * (energy > 1 ? 3 : 10), .15);
    if (energy >= 3 && phrase % 4 === 0) voice('gong', midi(score, root - 10), time, beat * 12, .08);
  }

  if (energy > 1 && [6, 8, 14].includes(step)) {
    voice('bass', midi(score, root - 10 + (step === 14 ? 3 : 0)), time, beat * 2, .105);
  }

  const arpeggioSteps = energy > 1 ? [0, 2, 4, 6, 8, 10, 12, 14] : [2, 6, 10, 14];
  const arpIndex = arpeggioSteps.indexOf(step);
  if (arpIndex >= 0 && score.scene !== 'defeat') {
    const degrees = [0, 3, 5, 4, 2, 5, 3, 4];
    const degree = root + degrees[(arpIndex + variation * 2) % degrees.length];
    voice('mallet', midi(score, degree), time, beat * 3.6, energy > 1 ? .074 : .055, arpIndex % 2 ? .4 : -.4);
  }

  for (const [onset, degree, length] of score.melody[phrase]) {
    if (step !== onset || (score.scene === 'defeat' && onset > 0)) continue;
    // A second phrase adds an answering octave, then returns to the main theme.
    const shift = variation && phrase >= 4 && score.scene !== 'rest' ? 5 : 0;
    const note = midi(score, degree + shift - (score.scene === 'defeat' ? 5 : 0));
    voice('flute', note, time, beat * length * .9, .1 * score.leadVolume, -.12);
    if (energy >= 3) voice('mallet', note - 12, time + beat * .06, beat * 2.7, .06, .2);
  }

  if (energy > 0) {
    if (step === 0 || (energy > 1 && step === 8) || (energy >= 3 && step === 10)) {
      voice('kick', 0, time, .23, energy > 1 ? .22 : .1);
    }
    if (energy > 1 && (step === 4 || step === 12)) voice('snare', 0, time, .14, .085);
    if (energy >= 3 ? step % 2 === 0 : step % 4 === 2) voice('shaker', 0, time, .075, step % 4 === 2 ? .035 : .02, .35);
    if (energy === 4 && phrase % 2 === 1 && step >= 13) voice('tom', 0, time, .16, .12 - (step % 2) * .035);
  }
}

function scheduleForestStep(voice, score, tick, time) {
  const step = tick % 16;
  const bar = Math.floor(tick / 16) % 32;
  const intro = bar < 4;
  const bridge = bar >= 12 && bar < 20;
  const returnTheme = bar >= 20 && bar < 28;
  const chord = FOREST_CHORDS[FOREST_HARMONY[bar]];
  const beat = score.stepDuration;
  const quiet = score.energy < 2;
  const ending = score.scene === 'defeat';
  const intensity = bridge ? .65 : intro ? .8 : 1;
  const note = (instrument, offset, length, gain, pan = 0, delay = 0) =>
    voice(instrument, score.root + offset, time + delay, length * beat, gain, pan);

  if (step === 0) {
    chord.pad.forEach((offset, index) => note('pad', offset, 15.2, .028 * score.padVolume, (index - 1) * .38));
    note('bass', chord.bass, quiet || bridge ? 11 : 3, quiet ? .12 : .17);
    if (score.energy >= 3 && [0, 4, 20, 28].includes(bar)) note('gong', -24, 15, .06, -.05);
  }
  if (!quiet && !bridge && [6, 8, 14].includes(step)) {
    const offset = chord.bass + (step === 14 && bar % 2 === 1 ? 7 : 0);
    note('bass', offset, 2.3, step === 8 ? .12 : .085, 0, step % 4 ? .006 : 0);
  } else if (bridge && !quiet && step === 8) note('bass', chord.bass + 12, 4, .065);

  const pattern = quiet || bridge || intro ? [2, 6, 10, 14] : [0, 3, 6, 8, 11, 14];
  const index = pattern.indexOf(step);
  if (index >= 0 && !ending) {
    const offset = chord.arp[(index + (bar % 2 ? 2 : 0)) % chord.arp.length];
    const accent = step % 4 === 2 ? 1 : .78;
    note('mallet', offset, 3.1, (quiet ? .057 : .068) * intensity * accent, index % 2 ? .33 : -.33, index % 2 ? .009 : 0);
  }

  for (const [onset, degree, length] of FOREST_MELODY[bar]) {
    if (step !== onset || (ending && onset > 2)) continue;
    const shift = ending || score.scene === 'rest' ? -5 : 0;
    const value = midi(score, degree + shift);
    voice('flute', value, time, beat * length * .93, .16 * score.leadVolume * (bridge ? .85 : 1), -.08);
    if (score.energy >= 3 && !bridge) voice('pluck', value - 12, time + .012, beat * length, .045, .22);
  }

  // A new answering line enters on the return, in gaps around the main hook.
  if (returnTheme && !quiet && [2, 10, 15].includes(step)) {
    note('pluck', chord.arp[step === 2 ? 1 : step === 10 ? 2 : 0] - 12, 4, .045, .3);
  }

  if (score.energy === 0) return;
  const percussion = (instrument, gain, pan = 0, length = .2) => voice(instrument, 0, time, length, gain * intensity, pan);
  if (step === 0 || (!quiet && !intro && !bridge && step === 8)) percussion('kick', quiet ? .085 : .17);
  if (quiet || intro || bridge) {
    if (step === 8 || (!quiet && step === 14)) percussion('handdrum', quiet ? .045 : .075, -.18);
  } else {
    if ([4, 12].includes(step)) percussion('rim', .055, -.2, .1);
    if ([6, 10, 15].includes(step)) percussion('handdrum', step === 10 ? .095 : .065, .17);
  }
  if (step % 4 === 2 && (!bridge || step === 6)) percussion('shaker', .026, .36, .07);
  if (step === 12 && bar % 2 === 1) percussion('cymbal', quiet ? .019 : .031, -.25, .36);
  if (score.energy >= 3 && !bridge && [1, 9, 13].includes(step)) percussion('shaker', .017, -.33, .055);
  if (!quiet && [3, 19, 27, 31].includes(bar) && [13, 15].includes(step)) percussion('tom', .075, step === 13 ? -.25 : .25);
}
