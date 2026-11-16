import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { getScore, scheduleScoreStep } from '../src/game/score.js';
import { musicNote, INSTRUMENT_SAMPLE_RATE, MUSIC_LAYER_GAIN, MUSIC_ECHO_SEND, MUSIC_ECHO_FEEDBACK } from '../src/game/music-instruments.js';

// Offline reference mix of the game's actual score and instrument buffers.
// No browser, audio device, package installation, or network is required.
const { values } = parseArgs({ options: {
  act: { type: 'string', default: '1' }, scene: { type: 'string', default: 'battle' },
  loops: { type: 'string', default: '1' }, out: { type: 'string', default: 'outputs/audio/forest-battle-preview.wav' },
} });
const act = Number(values.act);
const loops = Number(values.loops);
const scenes = ['menu', 'explore', 'rest', 'battle', 'elite', 'boss', 'victory', 'defeat'];
if (![1, 2, 3].includes(act) || !Number.isInteger(loops) || loops < 1 || loops > 4 || !scenes.includes(values.scene)) {
  throw new Error('Use --act=1..3, --loops=1..4, and a game scene such as --scene=battle.');
}
const score = getScore({ act, scene: values.scene });
const rate = INSTRUMENT_SAMPLE_RATE;
const loopDuration = score.loopSteps * score.stepDuration;
const seconds = loopDuration * loops + 2;
const frames = Math.ceil(seconds * rate);
const dry = [new Float32Array(frames), new Float32Array(frames)];
const wet = [new Float32Array(frames), new Float32Array(frames)];
let notes = 0;

function voice(instrument, midi, start, duration, volume, pan = 0) {
  const note = musicNote(instrument, midi, duration);
  const data = note.patch.data;
  const offset = Math.round(start * rate);
  const count = Math.min(Math.ceil(note.length * rate), frames - offset);
  const left = Math.cos((pan + 1) * Math.PI / 4);
  const right = Math.sin((pan + 1) * Math.PI / 4);
  const send = ['flute', 'mallet', 'pluck', 'gong', 'cymbal'].includes(instrument);
  for (let i = 0; i < count; i++) {
    const t = i / rate;
    const position = i * note.rate;
    const index = Math.floor(position) % data.length;
    const next = note.patch.loop ? (index + 1) % data.length : Math.min(index + 1, data.length - 1);
    const fraction = position - Math.floor(position);
    let envelope;
    if (t < note.attack) envelope = .0001 + (volume - .0001) * t / note.attack;
    else if (t < note.hold) envelope = volume * (1 + (note.sustain - 1) * (t - note.attack) / (note.hold - note.attack));
    else envelope = volume * note.sustain * (.0001 / (volume * note.sustain)) ** ((t - note.hold) / (note.end - note.hold));
    const value = (data[index] + (data[next] - data[index]) * fraction) * envelope;
    dry[0][offset + i] += value * left;
    dry[1][offset + i] += value * right;
    if (send) { wet[0][offset + i] += value * left; wet[1][offset + i] += value * right; }
  }
  notes++;
}

for (let tick = 0; tick < score.loopSteps * loops; tick++) scheduleScoreStep(voice, score, tick, tick * score.stepDuration);

// The live mix uses a damped dotted-eighth echo. This reference uses a simple
// low-pass approximation; the browser's final compressor is intentionally not
// simulated, so clipping/headroom measurements remain conservative.
const delay = Math.round(score.stepDuration * 3 * rate);
const filter = 1 - Math.exp(-2 * Math.PI * 2200 / rate);
for (let channel = 0; channel < 2; channel++) {
  const echo = new Float32Array(frames);
  let previous = 0;
  for (let i = delay; i < frames; i++) {
    const input = wet[channel][i - delay] * MUSIC_ECHO_SEND + echo[i - delay] * MUSIC_ECHO_FEEDBACK;
    previous += filter * (input - previous);
    echo[i] = previous;
    dry[channel][i] += previous;
  }
}

const wav = Buffer.alloc(44 + frames * 4);
wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 4, 28);
wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(frames * 4, 40);
let peak = 0, energy = 0, clipped = 0;
for (let frame = 0; frame < frames; frame++) {
  const fade = Math.min(1, frame / rate / .85, (frames - frame) / rate / .5);
  for (let channel = 0; channel < 2; channel++) {
    const value = dry[channel][frame] * MUSIC_LAYER_GAIN * .65 * .44 * fade;
    if (!Number.isFinite(value)) throw new Error(`Non-finite sample at frame ${frame}`);
    peak = Math.max(peak, Math.abs(value)); energy += value * value;
    if (Math.abs(value) >= 1) clipped++;
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value)) * 32767), 44 + frame * 4 + channel * 2);
  }
}
if (clipped) throw new Error(`Preview clipped ${clipped} samples; lower the mix before exporting.`);
const path = resolve(values.out);
await mkdir(dirname(path), { recursive: true });
await writeFile(path, wav);
console.log(JSON.stringify({ path, act, scene: values.scene, loopSeconds: +loopDuration.toFixed(2), seconds: +seconds.toFixed(2), notes,
  peakDb: +(20 * Math.log10(peak)).toFixed(2), rmsDb: +(20 * Math.log10(Math.sqrt(energy / frames / 2))).toFixed(2), clipped }, null, 2));
