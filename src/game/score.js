// Original pentatonic themes, written for this game's three regions.
// One step is a sixteenth note; melodies are [step, scale degree, length].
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
  return { ...mood, ...theme, scene, stepDuration: 60 / (mood.bpm + theme.tempo) / 4 };
}

function midi(score, degree) {
  const octave = Math.floor(degree / score.scale.length);
  const index = ((degree % score.scale.length) + score.scale.length) % score.scale.length;
  return score.root + score.scale[index] + octave * 12;
}

// Called by an AudioContext-clock lookahead scheduler, never by an animation frame.
export function scheduleScoreStep(voice, score, tick, time) {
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
