import assert from 'node:assert/strict'
import test from 'node:test'
import {
  COOP_GUARD_BLOCK, COOP_GUARD_COST, COOP_PRACTICE_ALLY_ID, UNIVERSAL_BOSS_ID, UNIVERSAL_BOSS_MAX_HP,
  coopReducer, createCoopPracticeRun, createCoopRun,
  getCoopTarget, getCoopUniversalBossHits, getCoopView, migrateCoopRun, syncCoopUniversalBoss,
} from './coop.js'
import { ACTS, MAX_FLOORS, awardSharedBattle, createRun, gameReducer, getCard, getIntent } from './engine.js'

const party = [
  { id: 'host', name: 'Som', legendId: 'rama' },
  { id: 'guest', name: 'Noi', legendId: 'phaen' },
]
const start = () => createCoopRun({ seed: 'himmapan-test', players: party })
const submit = (state, player, type, details = {}) => coopReducer(state, player, { type, ...details })
const endRound = state => submit(submit(state, 'host', 'END_TURN'), 'guest', 'END_TURN')

test('both players commit before enemies take one shared turn', () => {
  const initial = start()
  const [enemy] = initial.enemies
  const [host, guest] = initial.players
  assert.equal(getCoopTarget(initial, enemy), 'host')
  assert.notDeepEqual(host.run.deck.map(card => card.id), guest.run.deck.map(card => card.id))
  const waiting = submit(initial, 'guest', 'END_TURN')
  assert.equal(waiting.players[1].ready, true)
  assert.equal(waiting.enemies[0].intentIndex, 0)
  assert.equal(waiting.turn, 1)
  assert.equal(submit(waiting, 'guest', 'END_TURN'), waiting)
  const next = submit(waiting, 'host', 'END_TURN')
  assert.equal(next.turn, 2)
  assert.equal(next.enemies[0].intentIndex, 1)
  assert.equal(next.players[0].run.hp, host.run.hp - getIntent(enemy, host.run.statuses).damage)
  assert.equal(next.players[1].run.hp, guest.run.hp)
  assert.ok(next.players.every(player => !player.ready && player.run.energy === player.run.maxEnergy))
  assert.equal(getCoopTarget(next, next.enemies[0]), 'guest')
  assert.equal(initial.enemies[0].intentIndex, 0)
})

test('cards spend only the actor’s resources and guard can protect a ready ally', () => {
  const initial = start()
  const [host, guest] = initial.players
  const strike = host.run.hand.find(card => card.id === 'strike')
  const target = initial.enemies[0].uid
  assert.equal(submit(initial, 'host', 'PLAY_CARD', { uid: strike.uid }), initial)
  assert.equal(submit(initial, 'stranger', 'PLAY_CARD', { uid: strike.uid, target }), initial)
  const attack = submit(initial, 'host', 'PLAY_CARD', { uid: strike.uid, target })
  assert.ok(attack.enemies[0].hp < initial.enemies[0].hp)
  assert.equal(attack.players[0].run.energy, host.run.energy - getCard(strike).cost)
  assert.equal(attack.players[1], guest)
  assert.equal(submit(attack, 'host', 'PLAY_CARD', { uid: strike.uid, target }), attack)

  const waiting = submit(attack, 'host', 'END_TURN')
  const guarded = submit(waiting, 'guest', 'GUARD_ALLY')
  assert.equal(guarded.players[0].run.block, host.run.block + COOP_GUARD_BLOCK)
  assert.equal(guarded.players[1].run.energy, guest.run.energy - COOP_GUARD_COST)
  assert.equal(submit(guarded, 'guest', 'GUARD_ALLY'), guarded)
  const next = submit(guarded, 'guest', 'END_TURN')
  assert.equal(next.players[0].run.hp, host.run.hp - getIntent(attack.enemies[0], host.run.statuses).damage + COOP_GUARD_BLOCK)
  assert.ok(next.players.every(player => !player.guardUsed))
})

test('a surviving ally can act alone and revive their teammate by winning', () => {
  const initial = start()
  initial.players[0].run.hp = 1
  const knockedOut = endRound(initial)
  assert.equal(knockedOut.players[0].run.hp, 0)
  assert.equal(knockedOut.phase, 'battle')
  assert.equal(submit(knockedOut, 'host', 'END_TURN'), knockedOut)
  assert.equal(getCoopTarget(knockedOut, knockedOut.enemies[0]), 'guest')
  const advancing = submit(knockedOut, 'guest', 'END_TURN')
  assert.equal(advancing.turn, 3)
  assert.equal(getCoopTarget(advancing, advancing.enemies[0]), 'guest')
  advancing.enemies[0].hp = 1
  advancing.enemies[0].statuses.poison = 1
  const reward = submit(advancing, 'guest', 'END_TURN')
  assert.equal(reward.phase, 'reward')
  assert.equal(reward.enemies[0].hp, 0)
  assert.equal(reward.players[0].run.hp, Math.ceil(initial.players[0].run.maxHp / 4))
  assert.ok(reward.players.every(player => player.run.rewardCards.length === 3))
  assert.ok(reward.players.every(player => player.run.stats.battlesWon === 1))
})

test('the second knockout defeats the party and leaves no active actions', () => {
  const state = start()
  state.players.forEach(player => { player.run.hp = 1 })
  state.enemies.push({ ...structuredClone(state.enemies[0]), uid: 'second-enemy' })
  const defeated = endRound(state)
  assert.equal(defeated.phase, 'defeat')
  assert.ok(defeated.players.every(player => player.run.hp === 0 && player.run.phase === 'defeat'))
  assert.equal(submit(defeated, 'guest', 'END_TURN'), defeated)
})

function clearUsingBurn(state) {
  const enemies = state.enemies.map(enemy => ({ ...enemy, hp: 1, statuses: { ...enemy.statuses, poison: 1 } }))
  return endRound({ ...state, enemies })
}

function reachUniversalBoss() {
  let state = start()
  while (state.floor < MAX_FLOORS) {
    if (state.phase === 'battle') state = clearUsingBurn(state)
    if (state.phase === 'relic') {
      for (const { id, run } of state.players) state = submit(state, id, 'CHOOSE_RELIC', { relicId: run.relicChoices[0] })
    } else {
      const action = state.phase === 'reward' ? 'SKIP_REWARD' : 'LEAVE'
      state = submit(submit(state, 'host', action), 'guest', action)
    }
  }
  return state
}

test('independent rewards, camps, and relic choices advance through all three bosses', () => {
  let state = start()
  let restCount = 0
  let battleCount = 0
  const bosses = new Map([[10, 'rootwarden'], [20, 'tidequeen'], [30, UNIVERSAL_BOSS_ID]])
  const seenLocations = new Set()
  for (let floor = 1; floor <= MAX_FLOORS; floor++) {
    assert.equal(state.floor, floor)
    const view = getCoopView(state, 'host')
    const act = ACTS.find(act => floor >= act.startFloor && floor <= act.endFloor)
    assert.equal(view.act, act.id)
    assert.equal(view.location.background, act.background)
    assert.ok(view.location.nameTh)
    seenLocations.add(view.location.name)
    if (state.phase === 'camp') {
      restCount += 1
      const card = state.players[0].run.deck.find(card => !card.upgraded)
      state = submit(state, 'host', 'CAMP_UPGRADE', { uid: card.uid })
      assert.equal(state.phase, 'camp')
      assert.ok(state.players[0].run.deck.find(owned => owned.uid === card.uid).upgraded)
      state = submit(state, 'guest', 'CAMP_HEAL')
      continue
    }
    battleCount += 1
    assert.equal(state.phase, 'battle')
    const bossId = bosses.get(floor)
    if (bossId) {
      const [boss] = state.enemies
      assert.equal(boss.id, bossId)
      if (floor === MAX_FLOORS) {
        assert.equal(boss.hp, UNIVERSAL_BOSS_MAX_HP)
        state = syncCoopUniversalBoss(state, 0)
        break
      }
      assert.equal(boss.boss.phase, 1)
      const hp = state.players.map(player => player.run.maxHp)
      state = clearUsingBurn(state)

      assert.equal(state.phase, 'relic')
      assert.deepEqual(state.players.map(player => player.run.maxHp), hp.map(hp => hp + 12))
      const [host, guest] = state.players
      const hostView = getCoopView(state, 'host')
      assert.deepEqual(hostView.players[0].run.relicChoices, host.run.relicChoices)
      assert.deepEqual(hostView.players[1].run.relicChoices, [])
      state = submit(state, 'host', 'CHOOSE_RELIC', { relicId: host.run.relicChoices[0] })
      assert.equal(state.players[0].ready, true)
      assert.equal(state.players[1], guest)
      assert.equal(state.floor, floor)
      state = JSON.parse(JSON.stringify(state))
      state = submit(state, 'guest', 'CHOOSE_RELIC', { relicId: guest.run.relicChoices[0] })
      assert.equal(state.phase, 'battle')
      assert.ok(state.players.every(player => player.run.energy >= 3 + act.id))
      continue
    }
    state = clearUsingBurn(state)
    assert.equal(state.phase, 'reward')
    const [host, guest] = state.players
    const cardId = host.run.rewardCards[0]
    state = submit(state, 'host', 'CHOOSE_REWARD', { cardId })
    const added = state.players[0].run.deck.at(-1)
    assert.equal(added.id, cardId)
    assert.equal(added.upgraded, host.run.rewardUpgraded)
    assert.equal(state.players[1], guest)
    assert.equal(state.floor, floor)
    state = submit(state, 'guest', 'SKIP_REWARD')
    state = JSON.parse(JSON.stringify(state))
  }
  assert.equal(restCount, 6)
  assert.equal(battleCount, 24)
  assert.equal(seenLocations.size, MAX_FLOORS)
  assert.equal(state.phase, 'victory')
  assert.ok(state.players.every(player => player.run.stats.battlesWon === 24 && player.run.stats.actsCleared === 3))
})

test('Room 30 credits each strike, including 1 HP, and knocks out the whole party after their first turn', () => {
  const initial = syncCoopUniversalBoss(reachUniversalBoss(), 50)
  const [boss] = initial.enemies
  assert.equal(boss.nameTh, 'สังข์ทอง')
  assert.equal(boss.maxHp, UNIVERSAL_BOSS_MAX_HP)
  assert.equal(getCoopView(initial, 'host').location.name, 'สังข์ทอง')
  assert.equal(getIntent(boss).targetsParty, true)
  assert.equal(getCoopTarget(initial, boss), null)
  boss.block = 3
  initial.players[0].run.hand = [{ uid: 'test-gale', id: 'gale' }]
  initial.players[0].run.turnStats.ramaPrecisionUsed = true
  const acted = submit(initial, 'host', 'PLAY_CARD', { uid: 'test-gale', target: boss.uid })
  assert.equal(acted.enemies[0].hp, 45)
  assert.deepEqual(getCoopUniversalBossHits(initial, acted), [
    { playerId: 'host', playerName: 'Som', damage: 1 },
    { playerId: 'host', playerName: 'Som', damage: 4 },
  ])

  const waiting = submit(acted, 'host', 'END_TURN')
  assert.equal(waiting.phase, 'battle')
  const localHealth = waiting.players.map(player => player.run.hp)
  waiting.players[1].run.block = 1000
  const defeated = submit(waiting, 'guest', 'END_TURN')
  assert.equal(defeated.phase, 'defeat')
  assert.deepEqual(defeated.players.map(player => player.run.hp), [0, 0])
  assert.deepEqual(defeated.players.map(player => player.run.lastEffect.amount), localHealth)
  assert.deepEqual(getCoopUniversalBossHits(waiting, defeated), [{ playerId: 'guest', playerName: 'Noi', damage: 2 }])
  const watching = syncCoopUniversalBoss(defeated, 0)
  assert.equal(watching.enemies[0].hp, 0)
  assert.equal(watching.phase, 'defeat')
})

test('Burn damages the universal boss before it strikes and credits each source up to its remaining HP', () => {
  const initial = syncCoopUniversalBoss(reachUniversalBoss(), 7)
  const target = initial.enemies[0].uid
  initial.enemies[0].statuses.poison = 0
  initial.universalBossBurn = []
  for (const { run } of initial.players) run.potions[0] = 'emberOil'
  const hostPrepared = submit(initial, 'host', 'USE_POTION', { slot: 0, target })
  assert.deepEqual(getCoopUniversalBossHits(initial, hostPrepared), [])
  const bothPrepared = submit(hostPrepared, 'guest', 'USE_POTION', { slot: 0, target })
  assert.deepEqual(getCoopUniversalBossHits(hostPrepared, bothPrepared), [])
  const waiting = submit(bothPrepared, 'host', 'END_TURN')
  const won = submit(waiting, 'guest', 'END_TURN')
  assert.equal(won.phase, 'victory')
  assert.equal(won.enemies[0].hp, 0)
  assert.deepEqual(getCoopUniversalBossHits(waiting, won), [
    { playerId: 'host', playerName: 'Som', damage: 6 },
    { playerId: 'guest', playerName: 'Noi', damage: 1 },
  ])
  assert.deepEqual(won.players.map(({ run }, index) => run.stats.damageDealt - initial.players[index].run.stats.damageDealt), [6, 1])
})

test('an in-progress Room 30 adopts the shared boss while the solo campaign keeps its final encounter', () => {
  const oldRoom = reachUniversalBoss()
  oldRoom.enemies[0] = { ...oldRoom.enemies[0], id: 'sovereign', hp: 150, maxHp: 450 }
  const migrated = syncCoopUniversalBoss(oldRoom, 99)
  assert.equal(migrated.enemies[0].id, UNIVERSAL_BOSS_ID)
  assert.equal(migrated.enemies[0].hp, 99)
  assert.equal(migrated.enemies[0].uid, oldRoom.enemies[0].uid)
  assert.equal(migrated.players, oldRoom.players)
  assert.equal(syncCoopUniversalBoss(migrated, 99), migrated)

  const solo = createRun('solo-boss')
  const final = solo.routeGraph.nodes.find(node => node.floor === MAX_FLOORS)
  const previous = solo.routeGraph.nodes.find(node => node.next.includes(final.id))
  const soloAtBoss = gameReducer({ ...solo, floor: previous.floor, currentNode: previous.id, phase: 'map' }, { type: 'CHOOSE_NODE', nodeId: final.id })
  assert.equal(soloAtBoss.enemies[0].id, 'sovereign')
})

const practiceAt = floor => createCoopPracticeRun({ seed: 'admin-practice-test', player: party[0], floor })

test('practice starts at any requested stage with a fresh class deck and a ready ally', () => {
  for (let floor = 1; floor <= MAX_FLOORS; floor++) {
    const state = practiceAt(floor)
    const view = getCoopView(state, 'host')
    assert.equal(view.floor, floor)
    assert.equal(view.practice, true)
    assert.equal(state.players[1].id, COOP_PRACTICE_ALLY_ID)
    assert.equal(state.players[1].ready, true)
    assert.deepEqual(state.players[0].run.deck, start().players[0].run.deck)
    assert.equal(state.players[0].run.path.length, floor)
    if (state.phase === 'battle') {
      assert.equal(state.players[0].run.energy, 3 + Math.floor((floor - 1) / 10))
      assert.ok(state.enemies.length > 0)
    } else {
      assert.equal(state.phase, 'camp')
      assert.deepEqual(state.players[0].run.hand, [])
      assert.deepEqual(state.enemies, [])
    }
  }
  for (const invalid of [0, 31, 2.5, '30']) assert.throws(() => practiceAt(invalid))
  assert.equal(getCoopView(start(), 'host').practice, false)
})

test('one tester can clear, advance, and lose rooms with the practice ally', () => {
  const rest = practiceAt(9)
  const boss = submit(rest, 'host', 'CAMP_HEAL')
  assert.equal(boss.floor, 10)
  assert.equal(boss.enemies[0].id, 'rootwarden')
  assert.equal(submit(boss, COOP_PRACTICE_ALLY_ID, 'END_TURN'), boss)
  for (const enemy of boss.enemies) {
    enemy.hp = 1
    enemy.statuses.poison = 1
  }
  const reward = submit(boss, 'host', 'END_TURN')
  assert.equal(reward.phase, 'relic')
  assert.ok(reward.players[1].ready)
  const next = submit(reward, 'host', 'CHOOSE_RELIC', { relicId: reward.players[0].run.relicChoices[0] })
  assert.equal(next.floor, 11)
  assert.ok(next.players[1].ready)

  const fragile = practiceAt(1)
  fragile.players[0].run.hp = 1
  fragile.players[0].run.block = 0
  assert.equal(submit(fragile, 'host', 'END_TURN').phase, 'defeat')
})

test('practice boss damage is local and shared HP updates have no effect', () => {
  const state = practiceAt(30)
  assert.equal(state.enemies[0].hp, UNIVERSAL_BOSS_MAX_HP)
  assert.equal(syncCoopUniversalBoss(state, 0), state)
  const attack = state.players[0].run.hand.find(instance => getCard(instance).type === 'attack')
  const damaged = submit(state, 'host', 'PLAY_CARD', { uid: attack.uid, target: state.enemies[0].uid })
  assert.ok(damaged.enemies[0].hp < UNIVERSAL_BOSS_MAX_HP)
  assert.deepEqual(getCoopUniversalBossHits(state, damaged), [])
  const defeated = submit(damaged, 'host', 'END_TURN')
  assert.equal(defeated.phase, 'defeat')
  assert.equal(defeated.enemies[0].hp, damaged.enemies[0].hp)
})

function legacySave(state) {
  const legacy = structuredClone(state)
  legacy.maxFloors = 10
  for (const { run } of legacy.players) {
    run.partyFloors = 10
    run.routeGraph.nodes = run.routeGraph.nodes.slice(0, 10)
    run.routeGraph.nodes.at(-1).next = []
  }
  return JSON.parse(JSON.stringify(legacy))
}

test('an in-progress one-act room keeps the current board, readiness, and room identity', () => {
  const inProgress = submit(start(), 'host', 'END_TURN')
  const legacy = legacySave(inProgress)
  assert.equal(submit(legacy, 'host', 'END_TURN'), legacy)
  const migrated = migrateCoopRun(legacy)
  assert.equal(migrateCoopRun(migrated), migrated)
  assert.equal(migrated.maxFloors, MAX_FLOORS)
  assert.equal(getCoopView(legacy, 'host').maxFloors, MAX_FLOORS)
  assert.equal(migrated.enemies, legacy.enemies)
  assert.equal(migrated.players[0].ready, true)
  assert.equal(migrated.players[0].run.currentNode, legacy.players[0].run.currentNode)
  assert.equal(migrated.players[0].run.hand, legacy.players[0].run.hand)
  const next = submit(legacy, 'guest', 'END_TURN')
  assert.equal(next.turn, 2)
  assert.equal(next.enemies[0].intentIndex, 1)
  assert.equal(next.players[0].run.routeGraph.nodes.length, MAX_FLOORS)
})

test('a completed Himmapan room offers the missing act relic without repeating battle rewards', () => {
  let state = start()
  while (state.floor < 10) {
    if (state.phase === 'battle') state = clearUsingBurn(state)
    const action = state.phase === 'reward' ? 'SKIP_REWARD' : 'LEAVE'
    state = submit(submit(state, 'host', action), 'guest', action)
  }
  const legacy = legacySave(state)
  legacy.phase = 'victory'
  legacy.enemies.forEach(enemy => { enemy.hp = 0 })
  legacy.players.forEach(player => { player.run = awardSharedBattle(player.run); player.ready = true })
  const original = legacy.players.map(player => player.run)
  const view = getCoopView(legacy, 'host')
  assert.equal(view.phase, 'relic')
  assert.equal(view.floor, 10)
  assert.equal(view.act, 1)
  assert.deepEqual(view.players.map(player => player.run.maxHp), original.map(run => run.maxHp + 12))
  assert.equal(view.players[0].run.relicChoices.length, 3)
  assert.equal(legacy.phase, 'victory')

  const hostChoice = view.players[0].run.relicChoices[0]
  state = submit(legacy, 'host', 'CHOOSE_RELIC', { relicId: hostChoice })
  assert.equal(state.phase, 'relic')
  assert.ok(state.players[0].run.relics.includes(hostChoice))
  assert.deepEqual(state.players.map(player => player.run.stats), original.map(run => run.stats))
  assert.deepEqual(state.players.map(player => player.run.gold), original.map(run => run.gold))
  assert.deepEqual(state.players.map(player => player.run.potions), original.map(run => run.potions))
  assert.deepEqual(state.players.map(player => player.run.deck), original.map(run => run.deck))
  state = submit(state, 'guest', 'CHOOSE_RELIC', { relicId: state.players[1].run.relicChoices[0] })
  assert.equal(state.floor, 11)
  assert.equal(state.phase, 'battle')
  assert.equal(getCoopView(state, 'guest').location.background, 'sea.png')
})

test('public snapshots keep draw order and partner card identities private', () => {
  const state = start()
  const view = getCoopView(state, 'host')
  assert.deepEqual(view.players[0].run.hand, state.players[0].run.hand)
  assert.deepEqual(view.players[1].run.hand, [])
  assert.deepEqual(view.players[1].run.deck, [])
  assert.equal(view.players[1].run.handCount, state.players[1].run.hand.length)
  assert.equal(view.players[1].run.drawCount, state.players[1].run.drawPile.length)
  assert.equal(Object.hasOwn(view, 'seed'), false)
  for (const player of view.players) {
    assert.equal(Object.hasOwn(player.run, 'drawPile'), false)
    assert.equal(Object.hasOwn(player.run, 'routeGraph'), false)
    assert.equal(Object.hasOwn(player.run, 'rng'), false)
  }
  assert.equal(getCoopTarget(view, view.enemies[0]), 'host')
})
