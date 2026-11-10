import test, { afterEach, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { audioManager } from './audio.js'
import { getScore, scheduleScoreStep } from './score.js'

// Observe the real audio manager's public behavior without speakers or a browser.
// The graph records gain routing, while the clock exposes duplicate schedulers
// and lets tests simulate a tab returning after browser timer throttling.
class AudioParamMock {
  constructor(value = 0) { this.value = value; this.events = [] }
  setValueAtTime(value, time) { this.validate(value, time); this.value = value; this.events.push({ method: 'set', value, time }); return this }
  linearRampToValueAtTime(value, time) { this.validate(value, time); this.value = value; this.events.push({ method: 'linear', value, time }); return this }
  exponentialRampToValueAtTime(value, time) { this.validate(value, time); assert.ok(value > 0, 'exponential AudioParam targets must be positive'); this.value = value; this.events.push({ method: 'exponential', value, time }); return this }
  setTargetAtTime(value, time, constant) { this.validate(value, time); assert.ok(Number.isFinite(constant) && constant > 0, 'AudioParam time constants must be finite and positive'); this.value = value; this.events.push({ method: 'target', value, time, constant }); return this }
  cancelScheduledValues(time) { this.events.push({ method: 'cancel', time }); return this }
  cancelAndHoldAtTime(time) { this.events.push({ method: 'hold', time }); return this }
  validate(value, time) {
    assert.ok(Number.isFinite(value), 'AudioParam values must be finite')
    assert.ok(Number.isFinite(time) && time >= 0, 'AudioParam automation time must be finite and nonnegative')
  }
}

class AudioNodeMock {
  constructor(context, kind) {
    this.context = context; this.kind = kind; this.connections = []; this.disconnects = 0
    for (const parameter of ['gain', 'frequency', 'detune', 'Q', 'pan', 'delayTime', 'threshold', 'knee', 'ratio', 'attack', 'release', 'playbackRate']) this[parameter] = new AudioParamMock()
    this.startCalls = []; this.stopCalls = []
    context.nodes.push(this)
  }
  connect(target) { this.connections.push(target); return target }
  disconnect() { this.disconnects += 1; this.connections = [] }
  start(time = this.context.currentTime) { this.startCalls.push(time) }
  stop(time = this.context.currentTime) { this.stopCalls.push(time) }
  setPeriodicWave(wave) { this.wave = wave }
}

let contexts, timers, nextTimer, originals, resumeGate

class AudioContextMock {
  constructor() {
    this.nodes = []; this.currentTime = 0; this.sampleRate = 24000; this.state = 'suspended'
    this.resumeCalls = 0; this.suspendCalls = 0; this.closeCalls = 0
    this.destination = new AudioNodeMock(this, 'destination')
    contexts.push(this)
  }
  createGain() { return new AudioNodeMock(this, 'gain') }
  createDynamicsCompressor() { return new AudioNodeMock(this, 'compressor') }
  createOscillator() { return new AudioNodeMock(this, 'oscillator') }
  createBufferSource() { return new AudioNodeMock(this, 'bufferSource') }
  createBiquadFilter() { return new AudioNodeMock(this, 'filter') }
  createStereoPanner() { return new AudioNodeMock(this, 'panner') }
  createDelay() { return new AudioNodeMock(this, 'delay') }
  createConvolver() { return new AudioNodeMock(this, 'convolver') }
  createWaveShaper() { return new AudioNodeMock(this, 'waveshaper') }
  createBuffer(channels, length, sampleRate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return { duration: length / sampleRate, length, sampleRate, numberOfChannels: channels, getChannelData: channel => data[channel] }
  }
  createPeriodicWave(real, imaginary) { return { real, imaginary } }
  async resume() { this.resumeCalls += 1; if (resumeGate) await resumeGate; this.state = 'running' }
  async suspend() { this.suspendCalls += 1; this.state = 'suspended' }
  async close() { this.closeCalls += 1; this.state = 'closed' }
}

beforeEach(() => {
  contexts = []; timers = new Map(); nextTimer = 1; resumeGate = null
  originals = Object.fromEntries(['AudioContext', 'webkitAudioContext', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
  globalThis.AudioContext = AudioContextMock
  delete globalThis.webkitAudioContext
  for (const type of ['Interval', 'Timeout']) {
    globalThis[`set${type}`] = (callback, delay) => {
      const id = nextTimer++; timers.set(id, { callback, delay, type }); return id
    }
    globalThis[`clear${type}`] = id => timers.delete(id)
  }
  audioManager.setMuted(false)
  audioManager.setVolumes({ music: .65, sfx: .8 })
})

afterEach(async () => {
  await audioManager.stop()
  for (const [name, descriptor] of Object.entries(originals)) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete globalThis[name]
  }
})

const intervals = () => [...timers.values()].filter(timer => timer.type === 'Interval')
const sources = context => context.nodes.filter(node => node.startCalls.length > 0)
const masterFor = context => context.nodes.find(node => node.kind === 'gain' && node.connections.some(target => target.kind === 'compressor'))
const busesFor = context => {
  const master = masterFor(context)
  return context.nodes.filter(node => node.kind === 'gain' && (node.connections.includes(master) || node.connections.some(target => target.kind === 'gain' && target.connections.includes(master))))
}

function tick(seconds = .1) {
  for (const context of contexts) if (context.state === 'running') context.currentTime += seconds
  for (const timer of [...timers.values()]) if (timer.type === 'Interval') timer.callback()
}

test('all regional scores produce valid Web Audio notes through a complete two-phrase loop', () => {
  const scenes = ['menu', 'explore', 'battle', 'elite', 'boss', 'rest', 'victory', 'defeat']
  for (const act of [1, 2, 3]) for (const scene of scenes) {
    const score = getScore({ act, scene })
    assert.ok(Number.isFinite(score.stepDuration) && score.stepDuration > 0)
    let voices = 0
    const voice = (instrument, note, time, duration, volume, pan = 0) => {
      const description = `act ${act}, ${scene}, ${instrument}`
      for (const [name, value] of Object.entries({ note, time, duration, volume, pan })) assert.ok(Number.isFinite(value), `${description}: ${name} must be finite`)
      assert.ok(time >= 0, `${description}: note time must be nonnegative`)
      assert.ok(duration > 0, `${description}: note duration must be positive`)
      assert.ok(volume > 0, `${description}: note gain must be positive`)
      assert.ok(pan >= -1 && pan <= 1, `${description}: pan must fit the stereo range`)
      voices++
    }
    for (let step = 0; step < 256; step++) scheduleScoreStep(voice, score, step, step * score.stepDuration)
    assert.ok(voices > 0, `act ${act}, ${scene}: the phrase contains music`)
  }
})

test('scene and preferences can be set before a gesture without constructing audio', async () => {
  audioManager.setScene({ act: 2, scene: 'battle' })
  audioManager.setVolumes({ music: .3, sfx: .7 })
  audioManager.play('attack')
  assert.equal(contexts.length, 0)
  assert.equal(timers.size, 0)
  assert.equal(await audioManager.unlock(), true)
  assert.equal(contexts.length, 1)
  assert.equal(contexts[0].state, 'running')
  assert.equal(intervals().length, 1)
  assert.ok(sources(contexts[0]).length > 0, 'the cached music scene starts after unlock')
})

test('returning to a tab before its first gesture does not unlock audio', async () => {
  audioManager.setScene({ act: 1, scene: 'menu' })
  await audioManager.pause()
  await audioManager.resume()
  assert.equal(contexts.length, 0)
  assert.equal(timers.size, 0)
})

test('music and effects volumes route through independent buses and accept true silence', async () => {
  audioManager.setVolumes({ music: .25, sfx: .75 })
  audioManager.setScene({ act: 1, scene: 'menu' })
  await audioManager.unlock()
  const context = contexts[0]
  const buses = busesFor(context)
  const music = buses.find(node => node.gain.value === .25)
  const effects = buses.find(node => node.gain.value === .75)
  assert.ok(music, 'music preference reaches its own bus')
  assert.ok(effects, 'effects preference reaches its own bus')
  assert.notEqual(music, effects)
  audioManager.setVolumes({ music: 0, sfx: .4 })
  assert.equal(music.gain.value, 0)
  assert.equal(effects.gain.value, .4)
  assert.equal(intervals().length, 0, 'muting only music also stops its scheduler')
  audioManager.setVolumes({ music: .6, sfx: 0 })
  assert.equal(music.gain.value, .6)
  assert.equal(effects.gain.value, 0)
  assert.equal(intervals().length, 1, 'music can run while effects stay silent')
  const before = sources(context).length
  audioManager.play('attack')
  assert.equal(sources(context).length, before, 'zero SFX preference prevents effect voices')
  assert.equal(masterFor(context).gain.value, .44)
})

test('repeated scene updates and unlocks share one context and one scheduler', async () => {
  audioManager.setScene({ act: 1, scene: 'battle' })
  await audioManager.unlock()
  const context = contexts[0]
  const timersBefore = [...timers.keys()]
  const voicesBefore = sources(context).length
  for (let i = 0; i < 12; i += 1) {
    audioManager.setScene({ act: 1, scene: 'battle' })
    await audioManager.unlock()
  }
  assert.equal(contexts.length, 1)
  assert.equal(intervals().length, 1)
  assert.deepEqual([...timers.keys()], timersBefore)
  assert.equal(sources(context).length, voicesBefore, 'same-scene input does not stack new musical layers')
  tick(.3)
  assert.ok(sources(context).length > voicesBefore, 'scheduler continues the phrase as audio time advances')
})

test('concurrent gesture unlocks share the pending resume and one music scheduler', async () => {
  audioManager.setScene({ act: 2, scene: 'explore' })
  const unlocked = await Promise.all([audioManager.unlock(), audioManager.unlock(), audioManager.unlock()])
  assert.deepEqual(unlocked, [true, true, true])
  assert.equal(contexts.length, 1)
  assert.equal(intervals().length, 1)
})

test('a delayed scheduler skips missed music instead of flooding overdue notes', async () => {
  audioManager.setScene({ act: 3, scene: 'boss' })
  await audioManager.unlock()
  const context = contexts[0]
  const before = sources(context).length
  tick(120)
  const newSources = sources(context).slice(before)
  assert.ok(newSources.length > 0, 'music continues after the delayed timer')
  assert.ok(newSources.length < 80, 'the scheduler only fills its short lookahead window')
  assert.ok(newSources.every(source => source.startCalls.every(time => time >= context.currentTime)), 'new notes are scheduled ahead of the audio clock')
})

test('effects create short-lived voices independently of music volume', async () => {
  audioManager.setVolumes({ music: 0, sfx: .8 })
  await audioManager.unlock()
  const context = contexts[0]
  for (const effect of ['click', 'card', 'attack', 'heavy', 'wind', 'burn', 'heal', 'enemy', 'crit', 'boss', 'act', 'relic', 'draw', 'block', 'endTurn', 'reward', 'victory', 'defeat', 'travel', 'coin', 'purchase', 'rest', 'upgrade', 'potion', 'error', 'chest', 'start']) {
    const before = sources(context).length
    audioManager.play(effect)
    const voices = sources(context).slice(before)
    assert.ok(voices.length > 0, `${effect} creates an audible effect`)
    assert.ok(voices.every(source => source.stopCalls.length > 0), `${effect} voices schedule an end`)
    for (const source of voices) source.onended?.()
    assert.ok(voices.every(source => source.disconnects > 0), `${effect} releases its graph nodes`)
  }
})

test('mute stops music scheduling and suppresses effects; unmute resumes one score', async () => {
  audioManager.setScene({ act: 2, scene: 'battle' })
  await audioManager.unlock()
  const context = contexts[0]
  audioManager.setMuted(true)
  assert.equal(intervals().length, 0)
  const before = sources(context).length
  audioManager.play('heavy')
  tick(2)
  assert.equal(sources(context).length, before)
  assert.equal(masterFor(context).gain.value, 0)
  audioManager.setMuted(false)
  assert.equal(intervals().length, 1)
  assert.equal(masterFor(context).gain.value, .44)
  assert.ok(sources(context).length > before)
})

test('a saved mute preference stays silent through the first unlock', async () => {
  audioManager.setMuted(true)
  audioManager.setScene({ act: 1, scene: 'menu' })
  assert.equal(await audioManager.unlock(), true)
  const context = contexts[0]
  assert.equal(masterFor(context).gain.value, 0)
  assert.equal(sources(context).length, 0)
  assert.equal(intervals().length, 0)
  audioManager.setMuted(false)
  assert.equal(intervals().length, 1)
})

test('pause suspends the audio clock and resume restarts without duplicated scheduling', async () => {
  audioManager.setScene({ act: 3, scene: 'boss' })
  await audioManager.unlock()
  const context = contexts[0]
  await audioManager.pause()
  assert.equal(context.state, 'suspended')
  assert.equal(context.suspendCalls, 1)
  assert.equal(intervals().length, 0)
  const before = sources(context).length
  audioManager.play('attack')
  assert.equal(sources(context).length, before)
  await audioManager.resume()
  assert.equal(context.state, 'running')
  assert.equal(contexts.length, 1)
  assert.equal(intervals().length, 1)
  await audioManager.resume()
  assert.equal(intervals().length, 1)
})

test('a tab hidden while the first unlock is pending remains suspended', async () => {
  let finishResume
  resumeGate = new Promise(resolve => { finishResume = resolve })
  const pending = audioManager.unlock()
  const context = contexts[0]
  assert.equal(context.state, 'suspended')
  await audioManager.pause()
  finishResume()
  assert.equal(await pending, false)
  assert.equal(context.state, 'suspended', 'late resume must respect the newer hidden-tab pause')
  assert.equal(intervals().length, 0)
})

test('changing acts and scenes replaces the layer and stops its scheduled voices', async () => {
  audioManager.setScene({ act: 1, scene: 'battle' })
  await audioManager.unlock()
  const context = contexts[0]
  const previous = sources(context)
  const stopCounts = previous.map(source => source.stopCalls.length)
  audioManager.setScene({ act: 3, scene: 'boss' })
  assert.equal(intervals().length, 1)
  assert.ok(sources(context).length > previous.length, 'new scene builds a fresh musical layer')
  assert.ok(previous.every((source, index) => source.stopCalls.length > stopCounts[index]), 'old voices are explicitly stopped during the crossfade')
})

test('stop cancels scheduling, releases sources, and permits a fresh unlock', async () => {
  audioManager.setScene({ act: 1, scene: 'battle' })
  await audioManager.unlock()
  audioManager.play('attack')
  const context = contexts[0]
  const prior = sources(context)
  await audioManager.stop()
  assert.equal(timers.size, 0)
  assert.equal(context.state, 'closed')
  assert.equal(context.closeCalls, 1)
  assert.ok(prior.every(source => source.stopCalls.some(time => time <= context.currentTime + .5)), 'stop reaches both music and effect voices')
  assert.equal(await audioManager.unlock(), true)
  assert.equal(contexts.length, 2)
  assert.equal(intervals().length, 1)
})

test('missing Web Audio support leaves gameplay calls harmless', async () => {
  delete globalThis.AudioContext
  delete globalThis.webkitAudioContext
  audioManager.setScene({ act: 1, scene: 'battle' })
  assert.equal(await audioManager.unlock(), false)
  assert.doesNotThrow(() => audioManager.play('attack'))
  assert.doesNotThrow(() => audioManager.setMuted(true))
  assert.doesNotThrow(() => audioManager.setVolumes({ music: 0, sfx: 0 }))
  await audioManager.pause()
  await audioManager.resume()
  assert.equal(contexts.length, 0)
  assert.equal(timers.size, 0)
})
