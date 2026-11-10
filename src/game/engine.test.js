import test from 'node:test'
import assert from 'node:assert/strict'
import { ACTS, CARDS, CLASSES, ENEMIES, MAP_NODES, MAX_FLOORS, RELICS, createRun, gameReducer, getAct, getAvailableNodes, getCard, getCardPool, getClass, getIntent, migrateRun } from './engine.js'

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

test('thirty stages cross three realms and all three bosses, with real act progression', () => {
  let s = act(winBattle(createRun(22)), 'SKIP_REWARD')
  const bosses = []; let steps = 0
  while (s.phase !== 'victory' && steps++ < 100) {
    if (s.phase === 'map') {
      const choices = getAvailableNodes(s)
      const room = choices.find(n => n.type === 'camp') || choices.find(n => n.type === 'event') || choices[0]
      const before = s.floor
      s = act(s, 'CHOOSE_NODE', { nodeId: room.id })
      assert.equal(s.floor, before + 1)
    } else if (s.phase === 'battle') {
      if (s.floor % 10 === 0) bosses.push(s.enemies[0].id)
      s = winBattle(s)
    } else if (s.phase === 'reward') s = act(s, 'SKIP_REWARD')
    else if (s.phase === 'relic') {
      assert.equal(s.relicChoices.length, 3)
      assert.ok(s.maxHp >= 84); assert.ok(s.maxEnergy >= 4)
      assert.equal(act(s, 'CHOOSE_RELIC', { relicId: 'immortalSpirit' }), s)
      s = act(s, 'CHOOSE_RELIC', { relicId: s.relicChoices[0] })
    } else s = act(s, 'LEAVE')
  }
  assert.deepEqual(bosses, ['rootwarden', 'tidequeen', 'sovereign'])
  assert.equal(s.floor, 30); assert.equal(s.act, 3)
  assert.equal(s.phase, 'victory'); assert.equal(s.path.length, 30)
  assert.equal(s.stats.actsCleared, 3)
  assert.equal(s.lastEffect.type, 'attack'); assert.equal(s.lastEffect.outcome, 'victory')
  assert.equal(act(s, 'END_TURN'), s)
})

test('defeat and restart are terminal-safe', () => {
  let dead = { ...createRun(3), hp: 1, block: 0 }
  dead = act(dead, 'END_TURN')
  assert.equal(dead.phase, 'defeat'); assert.equal(dead.hp, 0)
  assert.equal(act(dead, 'PLAY_CARD', { index: 0 }), dead)
  const fresh = act(dead, 'RESTART', { seed: 9 })
  assert.equal(fresh.phase, 'battle'); assert.equal(fresh.hp, 72)
})

test('campaign content has 30 distinct locations, 150 actual cards, and varied enemy patterns', () => {
  assert.equal(MAX_FLOORS, 30); assert.equal(ACTS.length, 3); assert.equal(Object.keys(CARDS).length, 150)
  assert.ok(Object.keys(ENEMIES).length >= 12)
  assert.equal(new Set(MAP_NODES.map(n => n.floor)).size, 30)
  assert.equal(new Set(MAP_NODES.map(n => n.name.split(' · ')[0])).size, 30)
  assert.deepEqual(MAP_NODES.filter(n => n.type === 'boss').map(n => n.floor), [10, 20, 30])
  assert.equal(getAct(10).id, 1); assert.equal(getAct({ floor: 11 }).id, 2); assert.equal(getAct(30).background, 'lanka.png')
  for (const c of Object.values(CARDS)) {
    assert.ok(c.nameTh && c.descriptionTh && c.upgrade)
    assert.ok(c.damage || c.damagePerBlock || c.block || c.draw || c.strength || c.heal || c.energy || c.weak || c.poison || c.vulnerable || c.nextAttack || c.drawOnAttack || c.blockOnAttack || c.burnOnAttack || c.dexterity)
  }
})

test('new multi-effect cards and all-enemy debuffs resolve their actual advertised mechanics', () => {
  let s = injectedCard(createRun(1), 'tidecut')
  s = act(s, 'PLAY_CARD', { index: 0 })
  assert.equal(s.enemies[0].hp, 17); assert.equal(s.block, 7)
  s.enemies.push({ ...structuredClone(s.enemies[0]), uid: 'another-enemy' })
  s = act(injectedCard(s, 'nagasong'), 'PLAY_CARD', { index: 0 })
  assert.ok(s.enemies.every(e => e.statuses.weak === 2))
  s = act(injectedCard(s, 'vayuform'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.energy, 3); assert.ok(s.exhaust.some(c => c.id === 'vayuform'))
})

test('relics have real start-of-battle, per-turn, victory, and immediate effects', () => {
  let base = act(winBattle(createRun(1)), 'SKIP_REWARD')
  base.relics.push('sunEmber', 'windBell', 'moonMirror', 'nagaPearl')
  let s = act(base, 'CHOOSE_NODE', { nodeId: 'f2-battle' })
  assert.equal(s.statuses.strength, 2); assert.equal(s.hand.length, 6); assert.equal(s.block, 6)
  assert.ok(s.enemies.every(e => e.statuses.weak === 2))
  s = act(s, 'END_TURN')
  assert.equal(s.hand.length, 6); assert.equal(s.block, 3)
  let relicState = { ...base, phase: 'relic', floor: 10, act: 1, hp: 30, relicChoices: ['lotusHeart', 'solarCrown', 'goldenKinnari'], stats: { ...base.stats, actsCleared: 1 } }
  s = act(relicState, 'CHOOSE_RELIC', { relicId: 'lotusHeart' })
  assert.equal(s.maxHp, 90); assert.equal(s.hp, 48)
  s = { ...s, phase: 'battle', floor: 11, act: 2, currentNode: 'f11-battle' }
  s = winBattle(s)
  assert.equal(s.hp, 52)
  const rich = winBattle({ ...createRun(1), relics: ['immortalSpirit', 'goldenKinnari'] })
  assert.equal(rich.gold, 125)
  const energized = act(relicState, 'CHOOSE_RELIC', { relicId: 'solarCrown' })
  assert.equal(energized.maxEnergy, 5)
})

test('enemy turn sequence records ordered burn, healing, attacks, and absorbed damage', () => {
  let s = createRun(1)
  const clone = structuredClone(s.enemies[0])
  s.enemies[0] = { ...clone, id: 'siren', hp: 20, maxHp: 38, intentIndex: 1 }
  s.enemies.push({ ...clone, uid: 'second-enemy', statuses: { ...clone.statuses, poison: 2 } })
  s = act(s, 'END_TURN')
  assert.deepEqual(s.lastEffect.sequence.map(step => step.type), ['burn', 'heal', 'attack'])
  assert.equal(s.lastEffect.sequence[1].heal, 8)
  assert.equal(s.lastEffect.sequence[2].damage, 3); assert.equal(s.lastEffect.sequence[2].blocked, 3)
  assert.equal(s.lastEffect.targets[0].amount, 3); assert.equal(s.lastEffect.blocked, 3)
})

test('player Vulnerable remains active for the next enemy attack then expires', () => {
  let s = createRun(1)
  s.enemies[0].id = 'thornling'; s.enemies[0].intentIndex = 0
  s = act(s, 'END_TURN')
  assert.equal(s.statuses.vulnerable, 1)
  s = act(s, 'END_TURN')
  assert.equal(s.hp, 60); assert.equal(s.statuses.vulnerable, 0)
})

test('elite rewards are permanently upgraded and invalid floor skips are rejected', () => {
  let s = act(winBattle(createRun(1)), 'SKIP_REWARD')
  assert.equal(act(s, 'CHOOSE_NODE', { nodeId: 'f30-boss' }), s)
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f2-event' }); s = act(s, 'LEAVE')
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f3-elite' }); s = winBattle(s)
  assert.equal(s.rewardUpgraded, true)
  s = act(s, 'CHOOSE_REWARD', { cardId: s.rewardCards[0] })
  assert.equal(s.deck.at(-1).upgraded, true)
})

test('valid v3 saves and unfinished legacy saves normalize without losing owned resources', () => {
  const s = createRun(12)
  const restored = migrateRun(JSON.parse(JSON.stringify(s)))
  assert.equal(restored.version, 3); assert.deepEqual(restored.deck, s.deck)
  assert.deepEqual(restored.hand, s.hand); assert.deepEqual(restored.enemies, s.enemies)
  assert.equal(restored.gold, s.gold); assert.equal(restored.hp, s.hp)
  const old = { ...structuredClone(s), version: 1 }; delete old.relics; delete old.stats.actsCleared
  const upgraded = migrateRun(old)
  assert.equal(upgraded.version, 3); assert.equal(upgraded.classId, 'hanuman'); assert.deepEqual(upgraded.deck, s.deck)
  assert.deepEqual(upgraded.relics, ['immortalSpirit'])
  assert.equal(migrateRun(upgraded).floor, 1)
})

test('completed seven-floor v1 runs continue from floor7 with deck, health, gold, and history intact', () => {
  const old = { ...createRun(2), version: 1, phase: 'victory', floor: 7, currentNode: 'f7-boss', path: ['f1-battle', 'f2-shop', 'f3-camp', 'f4-event', 'f5-camp', 'f6-camp', 'f7-boss'], hp: 31, gold: 247 }
  const savedDeck = structuredClone(old.deck)
  const s = migrateRun(old)
  assert.equal(s.phase, 'map'); assert.equal(s.floor, 7); assert.equal(s.hp, 31); assert.equal(s.gold, 247)
  assert.deepEqual(s.deck, savedDeck); assert.deepEqual(s.path, old.path)
  assert.ok(getAvailableNodes(s).every(n => n.floor === 8)); assert.match(s.log.at(-1), /continues/)
})

test('malformed saves return null rather than reaching React with invalid state', () => {
  const base = createRun(1)
  for (const broken of [null, {}, [], { ...base, version: 5 }, { ...base, hp: -1 }, { ...base, floor: 31 }, { ...base, phase: 'missing' }, { ...base, deck: [{ id: '__proto__' }] }, { ...base, hand: [{ id: 'missing' }] }, { ...base, enemies: [{ id: 'missing', hp: 4, maxHp: 5 }] }, { ...base, hand: [] }, { ...base, deck: [base.deck[0], base.deck[0]] }]) assert.equal(migrateRun(broken), null)
  const safe = migrateRun({ ...base, statuses: null, log: {}, stats: null, relics: [null, '__proto__', 'immortalSpirit'] })
  assert.ok(safe); assert.equal(safe.statuses.strength, 0); assert.deepEqual(safe.relics, ['immortalSpirit'])
})

test('five heroes start with their own health, signature cards, relic, metadata, and isolated catalogue', () => {
  assert.equal(Object.keys(CLASSES).length, 5)
  assert.equal(getClass('unknown').id, 'hanuman')
  assert.equal(CARDS.strike.classId, 'neutral'); assert.equal(CARDS.guard.classId, 'neutral')
  for (const hero of Object.values(CLASSES)) {
    const s = createRun(16, hero.id)
    assert.equal(getClass(s).id, hero.id); assert.equal(s.version, 3)
    assert.equal(s.hp, hero.hp); assert.equal(s.maxHp, hero.hp)
    assert.deepEqual(s.deck.map(c => c.id), hero.starter)
    assert.deepEqual(s.relics, [hero.startingRelic])
    assert.ok(hero.nameTh && hero.titleTh && hero.descriptionTh && hero.passiveTh && hero.color && hero.art)
    const pool = getCardPool(s)
    assert.equal(pool.length, hero.id === 'hanuman' ? 30 : 32)
    assert.ok(pool.every(id => ['neutral', hero.id].includes(CARDS[id].classId)))
    assert.ok(hero.starter.every(id => pool.includes(id)))
    assert.equal(new Set(pool.map(id => CARDS[id].artIndex)).size >= 30, true)
    assert.ok(hero.starter.slice(-2).every(id => s.hand.some(c => c.id === id)))
  }
  assert.equal(new Set(Object.values(CARDS).map(c => c.name)).size, 150)
})

test('class rewards, shops, and event grants never cross into another hero’s techniques', () => {
  for (const hero of Object.values(CLASSES)) {
    let s = winBattle(createRun(5, hero.id))
    assert.ok(s.rewardCards.every(id => CARDS[id].classId === hero.id))
    const newCard = s.rewardCards[0]
    s = act(s, 'CHOOSE_REWARD', { cardId: newCard })
    assert.equal(s.deck.at(-1).id, newCard)
    const map = structuredClone(s)
    s = act(s, 'CHOOSE_NODE', { nodeId: 'f2-shop' })
    assert.ok(s.shopItems.every(item => CARDS[item.cardId].classId === hero.id))
    s = act(map, 'CHOOSE_NODE', { nodeId: 'f2-event' })
    const gift = s.event.rewardCard
    assert.equal(CARDS[gift].classId, hero.id)
    s = act(s, 'EVENT_CHOICE', { choiceId: 'wisdom' })
    assert.equal(s.deck.at(-1).id, gift)
    assert.ok(s.deck.every(c => getCardPool(s).includes(c.id)))
  }
})

test('Hanuman grants Energy on the third attack once per turn and resets its counter', () => {
  let s = createRun(1, 'hanuman')
  s.enemies[0].hp = 100; s.enemies[0].maxHp = 100
  s.hand = [0, 1, 2, 3].map(i => ({ uid: `strike-${i}`, id: 'strike', upgraded: false }))
  for (let i = 0; i < 3; i++) s = act(s, 'PLAY_CARD', { index: 0 })
  assert.equal(s.energy, 1); assert.equal(s.turnStats.attacks, 3); assert.equal(s.turnStats.hanumanEnergyGranted, true)
  s = act(s, 'PLAY_CARD', { index: 0 })
  assert.equal(s.energy, 0); assert.equal(s.turnStats.attacks, 4)
  s = act(s, 'END_TURN')
  assert.equal(s.turnStats.attacks, 0); assert.equal(s.turnStats.hanumanEnergyGranted, false)
})

test('Phra Ram’s precision affects every hit of only the first attack card each turn', () => {
  let s = act(injectedCard(createRun(1, 'rama'), 'silkstring'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.enemies[0].hp, 10); assert.equal(s.lastEffect.amount, 14)
  assert.equal(s.turnStats.ramaPrecisionUsed, true)
  s = act(injectedCard(s, 'strike'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.enemies[0].hp, 4)
  s = act(s, 'END_TURN')
  assert.equal(s.turnStats.ramaPrecisionUsed, false)
})

test('Phra Aphai Mani’s first Skill adds one draw; Powers do not spend the passive', () => {
  let s = act(injectedCard(createRun(1, 'aphai'), 'steadyrhythm'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.turnStats.aphaiEchoUsed, false)
  s = act(injectedCard(s, 'guard'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.lastEffect.drawn, 1); assert.equal(s.turnStats.aphaiEchoUsed, true)
  s = act(injectedCard(s, 'guard'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.lastEffect.drawn, 0)
  s = act(s, 'END_TURN')
  assert.equal(s.turnStats.aphaiEchoUsed, false)
})

test('Khun Phaen adds Burn once per turn across all targets, including Burn from a power', () => {
  let s = createRun(1, 'phaen')
  s.enemies.push({ ...structuredClone(s.enemies[0]), uid: 'other-yaksha' })
  s = act(injectedCard(s, 'flamealphabet'), 'PLAY_CARD', { index: 0 })
  assert.ok(s.enemies.every(e => e.statuses.poison === 5))
  assert.equal(s.turnStats.phaenEmberUsed, true)
  s = act(injectedCard(s, 'flamealphabet'), 'PLAY_CARD', { index: 0 })
  assert.ok(s.enemies.every(e => e.statuses.poison === 8))
  let powered = act(injectedCard(createRun(1, 'phaen'), 'emberpact'), 'PLAY_CARD', { index: 0 })
  assert.equal(powered.turnStats.phaenEmberUsed, false)
  powered = act(injectedCard(powered, 'gale'), 'PLAY_CARD', { index: 0 })
  assert.equal(powered.enemies[0].statuses.poison, 4)
  assert.equal(powered.powers.burnOnAttack, 2)
})

test('Nang Phisuea Samut retains at most six Block only after enemy damage is resolved', () => {
  let s = createRun(1, 'phisuea')
  s.block = 20
  s = act(s, 'END_TURN')
  assert.equal(s.hp, 86); assert.equal(s.block, 6)
  let pierced = createRun(1, 'phisuea'); pierced.block = 4
  pierced = act(pierced, 'END_TURN')
  assert.equal(pierced.hp, 84); assert.equal(pierced.block, 0)
})

test('Retain preserves unplayed cards, Ethereal exhausts them, and played Ethereal cards discard normally', () => {
  let s = createRun(1)
  s.hand = [{ uid: 'keep', id: 'highcanopy', upgraded: false }, { uid: 'fade', id: 'pearlpause', upgraded: false }, { uid: 'normal', id: 'guard', upgraded: false }]
  s = act(s, 'END_TURN')
  assert.ok(s.hand.some(c => c.uid === 'keep'))
  assert.ok(s.exhaust.some(c => c.uid === 'fade')); assert.ok(s.discard.some(c => c.uid === 'normal'))
  const played = act(injectedCard(createRun(1), 'pearlpause'), 'PLAY_CARD', { index: 0 })
  assert.equal(played.discard[0].id, 'pearlpause'); assert.equal(played.exhaust.length, 0)
})

test('Innate cards enter the opening hand at the next battle without duplicating instances', () => {
  let s = act(winBattle(createRun(1, 'rama')), 'SKIP_REWARD')
  s.deck.push({ uid: `c${s.nextUid++}`, id: 'royalcanopy', upgraded: false })
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f2-battle' })
  assert.equal(s.hand.length, 5); assert.ok(s.hand.some(c => c.id === 'royalcanopy'))
  assert.equal(new Set([...s.hand, ...s.drawPile].map(c => c.uid)).size, s.deck.length)
})

test('armor-piercing attacks preserve Block and lifesteal heals only actual HP damage', () => {
  let s = createRun(1); s.enemies[0].block = 12
  s = act(injectedCard(s, 'glimmerpiercer'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.enemies[0].hp, 9); assert.equal(s.enemies[0].block, 12); assert.equal(s.lastEffect.blocked, 0)
  let drain = createRun(1, 'phisuea'); drain.hp = 40; drain.enemies[0].block = 4
  drain = act(injectedCard(drain, 'deepwaterbite'), 'PLAY_CARD', { index: 0 })
  assert.equal(drain.lastEffect.amount, 5); assert.equal(drain.hp, 42); assert.equal(drain.lastEffect.heal, 2)
})

test('Block-scaled attacks work without a base damage field and round fractional scaling down', () => {
  let s = createRun(1, 'phisuea'); s.block = 12
  s = act(injectedCard(s, 'tidalcrush'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.enemies[0].hp, 12); assert.equal(s.block, 12); assert.equal(s.lastEffect.type, 'attack')
  let mixed = createRun(1, 'phisuea'); mixed.block = 11
  mixed = act(injectedCard(mixed, 'pearlcrusher'), 'PLAY_CARD', { index: 0 })
  assert.equal(mixed.lastEffect.amount, 17)
  const upgraded = getCard({ id: 'tidalcrush', upgraded: true })
  assert.equal(upgraded.damagePerBlock, 1.5); assert.match(upgraded.description, /1.5/)
})

test('conditional damage requires an existing Burn or Weak status', () => {
  let burned = createRun(1, 'phaen'); burned.enemies[0].statuses.poison = 2
  burned = act(injectedCard(burned, 'smokedagger'), 'PLAY_CARD', { index: 0 })
  assert.equal(burned.lastEffect.amount, 14)
  let weak = createRun(1, 'aphai'); weak.enemies[0].statuses.weak = 1
  weak = act(injectedCard(weak, 'echoingreed'), 'PLAY_CARD', { index: 0 })
  assert.equal(weak.lastEffect.amount, 13)
  const plain = act(injectedCard(createRun(1, 'aphai'), 'echoingreed'), 'PLAY_CARD', { index: 0 })
  assert.equal(plain.lastEffect.amount, 7)
})

test('next-attack bonuses cover the whole next card then expire; combat powers trigger once per attack card', () => {
  let s = act(injectedCard(createRun(1), 'quietfletching'), 'PLAY_CARD', { index: 0 })
  s = act(injectedCard(s, 'gale'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.lastEffect.amount, 18); assert.equal(s.powers.nextAttack, 0)
  let power = act(injectedCard(createRun(1), 'carvedquiver'), 'PLAY_CARD', { index: 0 })
  power = act(injectedCard(power, 'forestdiscipline'), 'PLAY_CARD', { index: 0 })
  power = act(injectedCard(power, 'gale'), 'PLAY_CARD', { index: 0 })
  assert.equal(power.lastEffect.drawn, 1); assert.equal(power.lastEffect.block, 2); assert.equal(power.block, 5)
  assert.equal(getCard({ id: 'carvedquiver', upgraded: true }).cost, 0)
})

test('Dexterity improves later direct card Block, and all combat powers reset between fights', () => {
  let s = act(injectedCard(createRun(1, 'phisuea'), 'scalememory'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.block, 3); assert.equal(s.powers.dexterity, 2)
  s = act(injectedCard(s, 'guard'), 'PLAY_CARD', { index: 0 })
  assert.equal(s.lastEffect.block, 7); assert.equal(s.block, 10)
  s = act(winBattle(s), 'SKIP_REWARD')
  s = act(s, 'CHOOSE_NODE', { nodeId: 'f2-battle' })
  assert.ok(Object.values(s.powers).every(value => value === 0))
})

test('v3 saves preserve hero identity, powers, counters, and resource ownership; v2 defaults to Hanuman', () => {
  for (const hero of Object.values(CLASSES)) {
    const s = createRun(10, hero.id)
    s.powers.dexterity = 2; s.powers.nextAttack = 5; s.turnStats.attacks = 2; s.turnStats.ramaPrecisionUsed = true
    const restored = migrateRun(JSON.parse(JSON.stringify(s)))
    assert.ok(restored); assert.equal(restored.classId, hero.id)
    assert.deepEqual(restored.powers, s.powers); assert.deepEqual(restored.turnStats, s.turnStats)
    assert.deepEqual(restored.deck, s.deck); assert.deepEqual(restored.relics, s.relics)
    assert.equal(act(s, 'RESTART', { seed: 7 }).classId, hero.id)
    assert.equal(act(s, 'RESTART', { seed: 7, classId: 'rama' }).classId, 'rama')
  }
  const old = { ...createRun(1), version: 2 }; delete old.classId; delete old.powers; delete old.turnStats
  const migrated = migrateRun(old)
  assert.equal(migrated.version, 3); assert.equal(migrated.classId, 'hanuman')
  assert.deepEqual(migrated.deck, old.deck); assert.ok(Object.values(migrated.powers).every(n => n === 0))
  const invalid = createRun(1, 'rama'); invalid.deck[0].id = 'emberblade'
  assert.equal(migrateRun(invalid), null)
})

// Play full campaigns using only public actions and unmodified health/decks.
// This catches encounters, card combinations, and save states missed by small fixtures.
const cardRank = id => {
  const preferred = { battlecry: 100, royalmandate: 95, thousand: 90, garuda: 85, staff: 80, moonblade: 80, diamondfist: 75, flame: 72, serpentvenom: 70, meteorshower: 68, leap: 65, aegis: 60, moonprayer: 55, tidecut: 50, renewal: 45 }[id]
  if (preferred) return preferred
  const c = CARDS[id]
  return 30 + (c.damage || 0) * (c.hits || 1) + (c.poison || 0) * 2 + (c.block || 0) * .7 + (c.strength || 0) * 10 + (c.dexterity || 0) * 8 + (c.drawOnAttack || 0) * 25 + (c.blockOnAttack || 0) * 12 + (c.burnOnAttack || 0) * 15 + (c.damagePerBlock || 0) * 25 + (c.draw || 0) * 3 - c.cost * 4
}
function playCampaign(seed, aggressive = false, classId = 'hanuman') {
  let s = createRun(seed, classId); let steps = 0
  while (!['victory', 'defeat'].includes(s.phase) && steps++ < 2000) {
    if (steps % 7 === 0) {
      const restored = migrateRun(JSON.parse(JSON.stringify(s)))
      assert.ok(restored, `Valid ${s.phase} save must restore on stage ${s.floor}`)
      s = restored
    }
    if (s.phase === 'battle') {
      let plays = 0
      while (s.phase === 'battle' && plays++ < 50) {
        const living = s.enemies.filter(e => e.hp > 0)
        const target = living.reduce((a, b) => a.hp < b.hp ? a : b)
        const danger = living.reduce((sum, e) => { const intent = getIntent(e); return sum + intent.damage * intent.hits }, 0)
        const needed = Math.max(0, danger - s.block)
        const options = s.hand.map((owned, index) => ({ ...getCard(owned), index })).filter(c => c.cost <= s.energy).map(c => ({ ...c,
          score: ((c.damage || 0) + Math.floor((c.damagePerBlock || 0) * s.block) + (target.statuses.poison ? c.bonusVsBurn || 0 : 0) + (target.statuses.weak ? c.bonusVsWeak || 0 : 0)) * (c.hits || 1) * (c.target === 'all' ? living.length : 1) + (c.poison || 0) * 2 + (c.strength || 0) * (s.turn < 4 ? 7 : 3) + Math.min(c.block || 0, needed) * .9 + (c.weak || 0) * (danger ? 3 : 1) + (c.vulnerable || 0) * 2 + (c.energy || 0) * 6 + (c.draw || 0) * 3 + Math.min(c.heal || 0, s.maxHp - s.hp) * 1.4 + (c.dexterity || 0) * 5 + (c.drawOnAttack || 0) * 16 + (c.blockOnAttack || 0) * 8 + (c.burnOnAttack || 0) * 10 + (c.nextAttack || 0) * 1.1,
        })).sort((a, b) => b.score - a.score)
        if (!options.length) break
        const next = act(s, 'PLAY_CARD', { index: options[0].index, target: target.uid })
        assert.notEqual(next, s, 'An affordable card with a live target must resolve')
        s = next
      }
      assert.ok(plays < 50, 'Card play must terminate without free draw loops')
      if (s.phase === 'battle') s = act(s, 'END_TURN')
    } else if (s.phase === 'reward') {
      const best = s.rewardCards.slice().sort((a, b) => cardRank(b) - cardRank(a))[0]
      s = s.deck.length < 17 || cardRank(best) > 75 ? act(s, 'CHOOSE_REWARD', { cardId: best }) : act(s, 'SKIP_REWARD')
    } else if (s.phase === 'map') {
      const nodes = getAvailableNodes(s)
      const priority = aggressive && s.hp > s.maxHp * .6 ? ['battle', 'elite', 'camp', 'event', 'shop', 'boss'] : ['camp', 'event', 'shop', 'battle', 'elite', 'boss']
      const choice = priority.map(type => nodes.find(n => n.type === type)).find(Boolean)
      s = act(s, 'CHOOSE_NODE', { nodeId: choice.id })
    } else if (s.phase === 'camp') {
      const upgrade = s.deck.filter(c => !c.upgraded).sort((a, b) => cardRank(b.id) - cardRank(a.id))[0]
      s = s.hp < s.maxHp * .7 || !upgrade ? act(s, 'CAMP_HEAL') : act(s, 'CAMP_UPGRADE', { cardUid: upgrade.uid })
    } else if (s.phase === 'event') s = act(s, 'EVENT_CHOICE', { choiceId: s.hp < s.maxHp - 15 ? 'vitality' : s.deck.length < 15 ? 'wisdom' : 'fortune' })
    else if (s.phase === 'relic') {
      const order = ['solarCrown', 'sunEmber', 'windBell', 'nagaPearl', 'lotusHeart', 'moonMirror', 'goldenKinnari']
      s = act(s, 'CHOOSE_RELIC', { relicId: s.relicChoices.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] })
    } else if (s.phase === 'shop') {
      const best = s.shopItems.filter(c => !c.sold && c.price <= s.gold && cardRank(c.cardId) >= 70 && s.deck.length < 17).sort((a, b) => cardRank(b.cardId) - cardRank(a.cardId))[0]
      s = best ? act(s, 'BUY_CARD', { cardId: best.cardId }) : act(s, 'LEAVE')
    } else assert.fail(`Unexpected phase ${s.phase}`)
    assert.ok(s.hp >= 0 && s.hp <= s.maxHp && s.energy >= 0 && s.gold >= 0)
  }
  assert.ok(steps < 2000, 'Campaign must reach a terminal state')
  return s
}

test('100 seeded full campaigns and 20 aggressive routes resolve real combat and survive repeated save reloads', t => {
  let wins = 0; let winningHp = 0; let aggressiveWins = 0
  for (let seed = 1; seed <= 100; seed++) {
    const s = playCampaign(seed)
    assert.ok(['victory', 'defeat'].includes(s.phase))
    if (s.phase === 'victory') { wins += 1; winningHp += s.hp; assert.equal(s.path.length, 30); assert.ok(s.stats.battlesWon >= 12) }
  }
  for (let seed = 1; seed <= 20; seed++) if (playCampaign(seed, true).phase === 'victory') aggressiveWins += 1
  assert.ok(wins >= 40, 'A reasonable strategy must be able to complete a substantial share of seeds')
  assert.ok(aggressiveWins >= 2, 'Fighting routes must remain viable')
  t.diagnostic(`Balanced routes: ${wins}/100 wins, average ${Math.round(winningHp / Math.max(1, wins))} HP remaining. Aggressive routes: ${aggressiveWins}/20 wins.`)
})

test('all five playable classes can complete sampled campaigns with only their own techniques', t => {
  for (const hero of Object.values(CLASSES)) {
    let wins = 0; let hp = 0
    for (let seed = 1; seed <= 20; seed++) {
      const s = playCampaign(seed, false, hero.id)
      assert.equal(s.classId, hero.id)
      assert.ok(s.deck.every(c => getCardPool(s).includes(c.id)))
      assert.ok(s.relics.every(id => !RELICS[id].starting || RELICS[id].classId === hero.id))
      if (s.phase === 'victory') { wins += 1; hp += s.hp }
    }
    assert.ok(wins >= 8, `${hero.name} must have a viable thirty-stage strategy`)
    t.diagnostic(`${hero.name}: ${wins}/20 wins; average ${Math.round(hp / Math.max(1, wins))} HP remaining.`)
  }
})
