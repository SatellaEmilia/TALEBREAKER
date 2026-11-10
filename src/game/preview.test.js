import test from 'node:test'
import assert from 'node:assert/strict'
import { createRun, gameReducer } from './engine.js'
import { previewCard, previewPotion, previewEndTurn, STATUS_RULES } from './preview.js'

function fixture(classId = 'hanuman', cardId = 'strike') {
  const state = createRun('forecast', classId)
  state.hand = [{ uid: 'preview-card', id: cardId, upgraded: false }]
  state.enemies[0].hp = 100; state.enemies[0].maxHp = 100
  return state
}
function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}
function bossFixture(floor) {
  const state = createRun('boss-forecast')
  state.routeGraph = null; state.phase = 'map'; state.floor = floor - 1
  state.currentNode = `f${floor - 1}-camp`
  return gameReducer(state, { type: 'CHOOSE_NODE', nodeId: `f${floor}-boss` })
}

test('multi-hit forecast applies Strength, Weak, Vulnerable, and limited Block to actual HP damage', () => {
  const state = fixture('hanuman', 'gale')
  state.statuses.strength = 3; state.statuses.weak = 1
  state.enemies[0].statuses.vulnerable = 1; state.enemies[0].block = 8
  const result = previewCard(state, 0, state.enemies[0].uid)
  // Each hit is floor((4 + 3) × .75 × 1.5) = 7. Eight Block stops 8 of 14.
  assert.equal(result.valid, true); assert.equal(result.damage, 6)
  assert.equal(result.totalBlocked, 8); assert.equal(result.targets[0].afterHp, 94)
  assert.equal(result.targets[0].afterBlock, 0)
  assert.equal(result.energySpent, 1); assert.equal(result.energyGained, 0)
})

test('Hanuman third attack forecasts the separate Energy refund and relic Block', () => {
  const state = fixture()
  state.turnStats.attacks = 2; state.relics.push('copperScale')
  const result = previewCard(state, 0, state.enemies[0].uid)
  assert.equal(result.energySpent, 1); assert.equal(result.energyGained, 1)
  assert.equal(result.block, 5); assert.deepEqual(result.passives, ['hanuman'])
})

test('Rama precision and Prepared Strike are included once, while piercing leaves Block intact', () => {
  const state = fixture('rama', 'reedarrow')
  state.powers.nextAttack = 4; state.statuses.strength = 2
  state.enemies[0].block = 30
  const result = previewCard(state, 0, state.enemies[0].uid)
  assert.equal(result.damage, 13); assert.equal(result.totalBlocked, 0)
  assert.equal(result.targets[0].afterBlock, 30); assert.deepEqual(result.passives, ['rama'])
  const next = gameReducer(state, { type: 'PLAY_CARD', index: 0, target: state.enemies[0].uid })
  next.hand = [{ uid: 'second', id: 'reedarrow', upgraded: false }]
  assert.equal(previewCard(next, 0, next.enemies[0].uid).damage, 6)
})

test('Aphai forecasts first-Skill draw and Dexterity plus first-Skill relic Block', () => {
  const state = fixture('aphai', 'gentlechord')
  state.powers.dexterity = 2; state.relics.push('moonInk')
  const result = previewCard(state, 0)
  assert.equal(result.block, 11); assert.equal(result.drawn, 2)
  assert.deepEqual(result.passives, ['aphai']); assert.deepEqual(result.targets, [])
})

test('Khun Phaen Burn forecast includes first-card passive and attack powers without dealing Burn immediately', () => {
  const state = fixture('phaen', 'emberblade')
  state.powers.burnOnAttack = 3
  const result = previewCard(state, 0, state.enemies[0].uid)
  assert.equal(result.damage, 6); assert.equal(result.targets[0].burn, 7)
  assert.deepEqual(result.passives, ['phaen'])
  const next = gameReducer(state, { type: 'PLAY_CARD', index: 0, target: state.enemies[0].uid })
  assert.equal(previewEndTurn(next).sequence[0].type, 'burn')
  assert.equal(previewEndTurn(next).sequence[0].damage, 7)
})

test('Phisuea forecasts Block-scaled damage before on-attack Block and retains protection after enemies', () => {
  const state = fixture('phisuea', 'tidalcrush')
  state.block = 20; state.powers.blockOnAttack = 4; state.relics.push('tideShell')
  const result = previewCard(state, 0, state.enemies[0].uid)
  assert.equal(result.damage, 20); assert.equal(result.block, 4)
  const end = previewEndTurn(state)
  assert.equal(end.damage, 0); assert.equal(end.blocked, 6); assert.equal(end.blockAfter, 9)
})

test('all-target forecast caps lethal damage per enemy and reports no debuff on defeated targets', () => {
  const state = fixture('hanuman', 'meteorshower')
  state.enemies[0].hp = 3; state.enemies[0].block = 2
  const second = structuredClone(state.enemies[0])
  second.uid = 'second-enemy'; second.hp = 100; second.block = 6
  state.enemies.push(second)
  const result = previewCard(state, 0)
  assert.equal(result.targets.length, 2); assert.equal(result.damage, 7)
  assert.equal(result.totalBlocked, 8)
  assert.equal(result.targets[0].damage, 3); assert.equal(result.targets[0].defeated, true)
  assert.equal(result.targets[0].burn, 0); assert.equal(result.targets[1].burn, 2)
})

test('lifesteal forecasts actual capped healing and power cards report persistent gains', () => {
  const state = fixture('phaen', 'spiritfang')
  state.hp = state.maxHp - 3; state.relics.push('ashCharm')
  const result = previewCard(state, 0, state.enemies[0].uid)
  assert.equal(result.damage, 14); assert.equal(result.heal, 3); assert.equal(result.block, 3)
  state.hand[0].id = 'blackbladevow'
  assert.deepEqual(previewCard(state, 0).powers, [{ id: 'nextAttack', amount: 8 }, { id: 'strength', amount: 3 }])
})

test('victory healing and Block cleanup are not mistaken for card healing or negative Block', () => {
  const state = fixture('hanuman', 'tidecut')
  state.enemies[0].hp = 1; state.hp = state.maxHp - 10
  state.relics.push('lotusHeart')
  const result = previewCard(state, 0, state.enemies[0].uid)
  assert.equal(result.damage, 1); assert.equal(result.heal, 0)
  assert.equal(result.block, 4); assert.equal(result.outcome, 'reward')
})

test('potion forecasts use fixed damage, actual Block absorption, debuffs, and potion relic effects', () => {
  const state = fixture()
  state.potions = ['thunderPearl', 'emberOil', 'lotusDraught']
  state.relics.push('sapphireCup'); state.statuses.strength = 20
  state.enemies[0].statuses.vulnerable = 2; state.enemies[0].block = 5
  const result = previewPotion(state, 0, state.enemies[0].uid)
  assert.equal(result.damage, 13); assert.equal(result.totalBlocked, 5)
  assert.equal(result.block, 4); assert.equal(result.energySpent, 0)
  assert.equal(previewPotion(state, 1, state.enemies[0].uid).targets[0].burn, 6)
  assert.equal(previewPotion(state, 2).valid, false)
  state.hp -= 4; state.phase = 'map'
  assert.equal(previewPotion(state, 2).heal, 4)
  assert.equal(previewPotion(state, 0, state.enemies[0].uid).valid, false)
})

test('end-turn forecast lets lethal Burn cancel an attack and predicts actual vulnerable multi-hit damage', () => {
  const state = fixture()
  state.enemies[0].hp = 3; state.enemies[0].statuses.poison = 3
  state.block = 0
  const lethalBurn = previewEndTurn(state)
  assert.equal(lethalBurn.damage, 0); assert.equal(lethalBurn.outcome, 'reward')
  assert.equal(lethalBurn.sequence.length, 1); assert.equal(lethalBurn.sequence[0].damage, 3)
  state.enemies[0].statuses.poison = 0; state.enemies[0].hp = 100
  state.statuses.vulnerable = 1; state.block = 4
  const result = previewEndTurn(state)
  assert.equal(result.damage, 5); assert.equal(result.blocked, 4)
  assert.equal(result.hpAfter, state.hp - 5)
})

test('invalid previews are honest no-ops and single-target previews never silently choose another enemy', () => {
  const state = fixture()
  assert.equal(previewCard(state, 0).valid, false)
  assert.equal(previewCard(state, 0, 'missing').valid, false)
  assert.equal(previewCard(state, 0, 0).valid, false)
  assert.equal(previewCard(state, -1, state.enemies[0].uid).valid, false)
  state.energy = 0
  assert.equal(previewCard(state, 0, state.enemies[0].uid).reason, 'not-enough-energy')
  state.potions = ['emberOil', null, null]
  assert.equal(previewPotion(state, 0).valid, false)
  assert.equal(previewPotion(state, 1).valid, false)
  state.phase = 'defeat'
  assert.equal(previewEndTurn(state).valid, false)
})

test('forecasts are deterministic and deeply immutable, including RNG-consuming draw shuffles and rewards', () => {
  const state = fixture('aphai', 'gentlechord')
  state.discard = structuredClone(state.drawPile); state.drawPile = []
  state.potions = ['memoryTea', null, null]
  const original = structuredClone(state); deepFreeze(state)
  const result = previewCard(state, 0)
  assert.deepEqual(previewCard(state, 0), result)
  assert.equal(previewPotion(state, 0).valid, true)
  assert.equal(previewEndTurn(state).valid, true)
  assert.deepEqual(state, original)
  const killing = fixture(); killing.enemies[0].hp = 1
  const snapshot = structuredClone(killing); deepFreeze(killing)
  assert.equal(previewCard(killing, 0, killing.enemies[0].uid).outcome, 'reward')
  assert.deepEqual(killing, snapshot)
})

test('status rule explanations cover live combat statuses and card keywords in both languages', () => {
  for (const id of ['strength', 'weak', 'vulnerable', 'poison', 'block', 'nextAttack', 'drawOnAttack', 'blockOnAttack', 'burnOnAttack', 'dexterity', 'retain', 'innate', 'ethereal', 'exhaust']) {
    const entry = STATUS_RULES[id]
    assert.equal(entry.id, id)
    for (const field of ['name', 'nameTh', 'description', 'descriptionTh', 'duration', 'durationTh']) assert.ok(entry[field]?.length > 0)
  }
  assert.match(STATUS_RULES.block.descriptionTh, /เกราะ/)
})

test('crossing Rootwarden phase two warns of regrowth and keeps old-root AoE damage honest', () => {
  const state = bossFixture(10)
  assert.equal(state.enemies.length, 3)
  state.enemies[0].hp = 51
  state.hand = [{ uid: 'aoe', id: 'meteorshower', upgraded: false }]
  const result = previewCard(state, 0)
  assert.equal(result.damage, 30)
  assert.equal(result.targets[0].afterHp, 41)
  assert.ok(result.targets.slice(1).every(target => target.damage === 10 && target.afterHp === 0 && target.defeated))
  assert.equal(result.warnings[0].id, 'root-regrowth')
  assert.match(result.warnings[0].description, /both roots regrow/)
  assert.equal(state.enemies[0].boss.phase, 1)
})

test('Tide Queen forecasts the current tide’s real card Block modifier without modifying potion Block', () => {
  const state = bossFixture(20)
  state.hand = [{ uid: 'guard-preview', id: 'guard', upgraded: false }]
  state.potions[0] = 'jadeWard'
  assert.equal(previewCard(state, 0).block, 3)
  assert.equal(previewPotion(state, 0).block, 14)
  state.enemies[0].boss.tide = 'low'
  assert.equal(previewCard(state, 0).block, 7)
  state.enemies[0].boss.phase = 2; state.enemies[0].boss.tide = 'high'
  assert.equal(previewCard(state, 0).block, 2)
})

test('end-turn forecast applies root Burn deaths before calculating the charged boss slam', () => {
  const state = bossFixture(10)
  state.block = 0; state.enemies[0].boss.phaseTurn = 1
  for (const root of state.enemies.slice(1)) { root.hp = 1; root.statuses.poison = 1 }
  const result = previewEndTurn(state)
  assert.equal(result.damage, 0)
  assert.equal(result.hpAfter, state.hp)
  assert.equal(result.sequence.filter(step => step.type === 'burn').length, 2)
  assert.equal(state.enemies[0].boss.rootsAlive, 2)
})
