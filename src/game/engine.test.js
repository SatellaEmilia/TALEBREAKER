import test from 'node:test'
import assert from 'node:assert/strict'
import { ACTS, CARDS, ENEMIES, MAP_NODES, MAX_FLOORS, RELICS, createRun, gameReducer, getAct, getAvailableNodes, getCard, getIntent, migrateRun } from './engine.js'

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

test('campaign content has 30 distinct locations, 30 actual cards, and varied enemy patterns', () => {
  assert.equal(MAX_FLOORS, 30); assert.equal(ACTS.length, 3); assert.equal(Object.keys(CARDS).length, 30)
  assert.ok(Object.keys(ENEMIES).length >= 12)
  assert.equal(new Set(MAP_NODES.map(n => n.floor)).size, 30)
  assert.equal(new Set(MAP_NODES.map(n => n.name.split(' · ')[0])).size, 30)
  assert.deepEqual(MAP_NODES.filter(n => n.type === 'boss').map(n => n.floor), [10, 20, 30])
  assert.equal(getAct(10).id, 1); assert.equal(getAct({ floor: 11 }).id, 2); assert.equal(getAct(30).background, 'lanka.png')
  for (const c of Object.values(CARDS)) {
    assert.ok(c.nameTh && c.descriptionTh && c.upgrade)
    assert.ok(c.damage || c.block || c.draw || c.strength || c.heal || c.energy || c.weak || c.poison)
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

test('valid v2 saves and unfinished v1 saves normalize without losing owned resources', () => {
  const s = createRun(12)
  const restored = migrateRun(JSON.parse(JSON.stringify(s)))
  assert.equal(restored.version, 2); assert.deepEqual(restored.deck, s.deck)
  assert.deepEqual(restored.hand, s.hand); assert.deepEqual(restored.enemies, s.enemies)
  assert.equal(restored.gold, s.gold); assert.equal(restored.hp, s.hp)
  const old = { ...structuredClone(s), version: 1 }; delete old.relics; delete old.stats.actsCleared
  const upgraded = migrateRun(old)
  assert.equal(upgraded.version, 2); assert.deepEqual(upgraded.deck, s.deck)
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

// Play full campaigns using only public actions and unmodified health/decks.
// This catches encounters, card combinations, and save states missed by small fixtures.
const cardRank = id => ({ battlecry: 100, royalmandate: 95, thousand: 90, garuda: 85, staff: 80, moonblade: 80, diamondfist: 75, flame: 72, serpentvenom: 70, meteorshower: 68, leap: 65, aegis: 60, moonprayer: 55, tidecut: 50, renewal: 45 }[id] || 35)
function playCampaign(seed, aggressive = false) {
  let s = createRun(seed); let steps = 0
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
          score: (c.damage || 0) * (c.hits || 1) * (c.target === 'all' ? living.length : 1) + (c.poison || 0) * 2 + (c.strength || 0) * (s.turn < 4 ? 7 : 3) + Math.min(c.block || 0, needed) * .9 + (c.weak || 0) * (danger ? 3 : 1) + (c.vulnerable || 0) * 2 + (c.energy || 0) * 6 + (c.draw || 0) * 3 + Math.min(c.heal || 0, s.maxHp - s.hp) * 1.4,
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
