import test from 'node:test'
import assert from 'node:assert/strict'
import { CARDS, createRun, gameReducer, getAvailableNodes, getCard, getIntent } from './engine.js'

const act = (s, type, rest = {}) => gameReducer(s, { type, ...rest })
const injectedCard = (s, id, upgraded = false) => ({ ...s, energy: 3, hand: [{ uid: 'test-card', id, upgraded }] })
const winBattle = s => {
  let next = { ...s, enemies: s.enemies.map(e => ({ ...e, hp: 1, block: 0 })) }
  next = injectedCard(next, 'tempest')
  return act(next, 'PLAY_CARD', { index: 0 })
}

test('seeded runs are deterministic, persistable, and begin with a playable teaching hand', () => {
  const a = createRun('lotus'); const b = createRun('lotus')
  assert.deepEqual(a, b)
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a)
  assert.equal(a.phase, 'battle'); assert.equal(a.hand.length, 5)
  assert.equal(a.deck.length, 10); assert.equal(a.energy, 3)
  assert.deepEqual(a.relics, ['immortalSpirit']); assert.equal(a.block, 3)
  assert.deepEqual(a.hand.map(c => c.id), ['strike', 'guard', 'staff', 'cloudstep', 'strike'])
  assert.ok(Object.values(CARDS).every(c => c.nameTh && c.descriptionTh))
})

test('playing a card pays energy, consumes the card, and does not mutate its input', () => {
  const state = createRun(8); const snapshot = structuredClone(state)
  const next = act(state, 'PLAY_CARD', { index: 0, target: 0 })
  assert.deepEqual(state, snapshot)
  assert.equal(next.energy, 2); assert.equal(next.enemies[0].hp, 18)
  assert.equal(next.hand.length, 4); assert.equal(next.discard.length, 1)
  assert.equal(act({ ...next, energy: 0 }, 'PLAY_CARD', { index: 0 }).energy, 0)
  assert.equal(act(state, 'PLAY_CARD', { index: -1 }), state)
  assert.equal(act(state, 'PLAY_CARD', { index: 0, target: 'missing' }), state)
})

test('Block absorbs enemy damage, resets on the next player turn, and intentions advance', () => {
  let s = createRun(8)
  s = act(s, 'PLAY_CARD', { index: 1 })
  assert.equal(s.block, 8); assert.equal(getIntent(s.enemies[0]).damage, 6)
  s = act(s, 'END_TURN')
  assert.equal(s.hp, 72); assert.equal(s.block, 0)
  assert.equal(s.energy, 3); assert.equal(s.hand.length, 5); assert.equal(s.turn, 2)
  assert.equal(getIntent(s.enemies[0]).type, 'defend')
  s = act(s, 'END_TURN')
  assert.equal(s.enemies[0].block, 7)
  assert.equal(s.hand.length, 5)
  assert.equal(s.drawPile.length + s.discard.length + s.hand.length, 10)
})

test('strength applies to each hit, upgraded card descriptions match effective values, and powers exhaust', () => {
  let s = injectedCard(createRun(1), 'battlecry')
  s = act(s, 'PLAY_CARD', { index: 0 })
  assert.equal(s.statuses.strength, 2); assert.equal(s.exhaust.length, 1)
  s = injectedCard(s, 'gale')
  s = act(s, 'PLAY_CARD', { index: 0 })
  assert.equal(s.enemies[0].hp, 12)
  const upgraded = getCard({ id: 'staff', upgraded: true })
  assert.equal(upgraded.damage, 18); assert.match(upgraded.description, /18/)
})

test('a zero-cost draw card cannot recycle itself while it is resolving', () => {
  let s = injectedCard(createRun(1), 'cloudstep')
  s.drawPile = []; s.discard = []
  s = act(s, 'PLAY_CARD', { index: 0 })
  assert.equal(s.hand.length, 0); assert.equal(s.discard.length, 1)
  assert.equal(s.block, 6)
})

test('an enemy-inflicted debuff lasts its advertised number of player turns', () => {
  let s = createRun(1)
  s.enemies[0].id = 'shadow'; s.enemies[0].intentIndex = 1
  s = act(s, 'END_TURN')
  assert.equal(s.statuses.weak, 2)
  s = act(s, 'END_TURN')
  assert.equal(s.statuses.weak, 1)
  s = act(s, 'END_TURN')
  assert.equal(s.statuses.weak, 0)
})

test('Weak reduces enemy attack; Burn bypasses Block and can end a battle', () => {
  let s = injectedCard(createRun(1), 'lullaby')
  s = act(s, 'PLAY_CARD', { index: 0 })
  assert.equal(getIntent(s.enemies[0]).damage, 4)
  s = act(s, 'END_TURN')
  assert.equal(s.hp, 71); assert.equal(s.enemies[0].statuses.weak, 1)
  s.enemies[0].hp = 3; s.enemies[0].block = 20; s.enemies[0].statuses.poison = 3
  s = act(s, 'END_TURN')
  assert.equal(s.phase, 'reward'); assert.equal(s.hp, 71)
})

test('rewards add exactly one card and route choices cannot skip floors', () => {
  let s = winBattle(createRun(3))
  assert.equal(s.phase, 'reward'); assert.equal(s.rewardCards.length, 3)
  assert.equal(new Set(s.rewardCards).size, 3); assert.equal(s.gold, 105)
  const chosen = s.rewardCards[0]
  s = act(s, 'CHOOSE_REWARD', { cardId: chosen })
  assert.equal(s.deck.length, 11); assert.equal(s.deck.at(-1).id, chosen)
  assert.equal(s.phase, 'map')
  assert.ok(getAvailableNodes(s).every(n => n.floor === 2))
  assert.equal(act(s, 'CHOOSE_NODE', { nodeId: 'f7-boss' }), s)
})

test('shop charges once, event choice resolves once, and camps upgrade permanently', () => {
  let s = act(winBattle(createRun(3)), 'SKIP_REWARD')
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f2-shop' })
  const item = s.shopItems[0]; const gold = s.gold
  s = act(s, 'BUY_CARD', { cardId: item.cardId })
  assert.equal(s.gold, gold - item.price); assert.equal(s.deck.length, 11)
  assert.equal(act(s, 'BUY_CARD', { cardId: item.cardId }), s)
  s = act(s, 'LEAVE'); s = act(s, 'CHOOSE_NODE', { nodeId: 'f3-camp' })
  const uid = s.deck.find(c => c.id === 'staff').uid
  s = act(s, 'CAMP_UPGRADE', { cardUid: uid })
  assert.equal(s.phase, 'map'); assert.equal(s.deck.find(c => c.uid === uid).upgraded, true)
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f4-event' })
  const prior = s.gold
  s = act(s, 'EVENT_CHOICE', { choiceId: 'fortune' })
  assert.equal(s.gold, prior + 35); assert.equal(s.phase, 'map')
  assert.equal(act(s, 'EVENT_CHOICE', { choiceId: 'fortune' }), s)
})

test('camp healing uses rounded 30%, caps at maximum HP, and resolves once', () => {
  let s = act(winBattle(createRun(1)), 'SKIP_REWARD')
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f2-event' })
  s = act(s, 'LEAVE'); s = act(s, 'CHOOSE_NODE', { nodeId: 'f3-camp' })
  s.hp = 30
  const healed = act(s, 'CAMP_HEAL')
  assert.equal(healed.hp, 52); assert.equal(healed.phase, 'map')
  assert.equal(act(healed, 'CAMP_HEAL'), healed)
  assert.equal(act({ ...s, hp: 70 }, 'CAMP_HEAL').hp, 72)
})

test('all-target attacks expose actual HP damage per enemy after Block', () => {
  let s = createRun(1)
  s.enemies.push({ ...structuredClone(s.enemies[0]), uid: 'second-enemy', block: 4 })
  s = injectedCard(s, 'tempest')
  s = act(s, 'PLAY_CARD', { index: 0 })
  assert.equal(s.lastEffect.amount, 16)
  assert.deepEqual(s.lastEffect.targets, [{ uid: s.enemies[0].uid, amount: 10 }, { uid: 'second-enemy', amount: 6 }])
})

test('starting relic grants Block at every battle, and combat Strength resets', () => {
  let s = act(winBattle(createRun(1)), 'SKIP_REWARD')
  s.statuses.strength = 8
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f2-battle' })
  assert.equal(s.block, 3); assert.equal(s.statuses.strength, 0)
})

test('a full seven-floor route reaches boss victory; defeat and restart are terminal-safe', () => {
  let s = act(winBattle(createRun(22)), 'SKIP_REWARD')
  for (const room of ['f2-event', 'f3-camp', 'f4-event', 'f5-camp', 'f6-camp']) {
    s = act(s, 'CHOOSE_NODE', { nodeId: room })
    s = act(s, 'LEAVE')
  }
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f7-boss' })
  assert.equal(s.floor, 7); assert.equal(s.enemies[0].id, 'sovereign')
  s = winBattle(s)
  assert.equal(s.phase, 'victory'); assert.equal(s.path.length, 7)
  assert.equal(act(s, 'END_TURN'), s)
  let dead = { ...createRun(3), hp: 1, block: 0 }
  dead = act(dead, 'END_TURN')
  assert.equal(dead.phase, 'defeat'); assert.equal(dead.hp, 0)
  assert.equal(act(dead, 'PLAY_CARD', { index: 0 }), dead)
  const fresh = act(dead, 'RESTART', { seed: 9 })
  assert.equal(fresh.phase, 'battle'); assert.equal(fresh.hp, 72)
})
