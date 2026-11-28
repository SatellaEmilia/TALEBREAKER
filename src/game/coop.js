import {
  ENEMIES, MAX_FLOORS, UNIVERSAL_BOSS_ID, UNIVERSAL_BOSS_MAX_HP, awardSharedBattle, createRun,
  createUniversalBoss, gameReducer, getAct, getCard, getClass, getPartyTargetIndex, resolvePartyEnemyTurn,
  restorePartyActReward,
} from './engine.js'
import { generateJourney } from './journey.js'

const ACT_ROOMS = ['battle', 'battle', 'elite', 'camp', 'battle', 'battle', 'battle', 'elite', 'camp', 'boss']
const BATTLE_ACTIONS = new Set(['PLAY_CARD', 'END_TURN', 'USE_POTION', 'DISCARD_POTION', 'GUARD_ALLY'])
const ROOM_ACTIONS = {
  reward: new Set(['CHOOSE_REWARD', 'SKIP_REWARD', 'USE_POTION', 'DISCARD_POTION']),
  relic: new Set(['CHOOSE_RELIC', 'USE_POTION', 'DISCARD_POTION']),
  camp: new Set(['CAMP_HEAL', 'CAMP_UPGRADE', 'LEAVE', 'USE_POTION', 'DISCARD_POTION']),
}
export const COOP_GUARD_COST = 1
export const COOP_GUARD_BLOCK = 5
export const UNIVERSAL_BOSS_FLOOR = MAX_FLOORS
export { UNIVERSAL_BOSS_ID, UNIVERSAL_BOSS_MAX_HP }
export const COOP_PRACTICE_ALLY_ID = 'practice-ally'

function universalBossLocation() {
  const { name, nameTh } = ENEMIES[UNIVERSAL_BOSS_ID]
  return { name, nameTh, type: 'boss' }
}

function makeExpedition(routeGraph, existingNodes = []) {
  const nodes = Array.from({ length: MAX_FLOORS }, (_, index) => {
    if (existingNodes[index]) return { ...existingNodes[index], next: [] }
    const floor = index + 1
    const type = ACT_ROOMS[index % ACT_ROOMS.length]
    const row = routeGraph.nodes.filter(node => node.floor === floor)
    const destination = row.find(node => node.type === type) || row[0]
    return { ...destination, id: `coop-${floor}-${type}`, type, next: [], ...(floor === UNIVERSAL_BOSS_FLOOR && universalBossLocation()) }
  })
  for (let index = 0; index < nodes.length - 1; index++) nodes[index].next.push(nodes[index + 1].id)
  return { ...routeGraph, nodes }
}

function separateBattle(runs) {
  const enemies = runs[0].enemies.map((enemy, index) => {
    const partnerEnemy = runs[1].enemies[index]
    const statuses = {
      ...enemy.statuses,
      weak: Math.max(enemy.statuses.weak, partnerEnemy.statuses.weak),
      poison: Math.max(enemy.statuses.poison, partnerEnemy.statuses.poison),
    }
    return { ...enemy, statuses }
  })
  return { enemies, runs: runs.map(stripBoard) }
}

function stripBoard(run) { return { ...run, enemies: [] } }

export function createCoopRun({ seed, players, difficulty = 'standard' }) {
  if (!Array.isArray(players) || players.length !== 2 || players.some(player => !player?.id) || players[0].id === players[1].id) {
    throw new Error('A co-op expedition needs two distinct players.')
  }
  const runs = players.map((player, index) => createRun(`${seed}:${index + 1}`, player.legendId, { difficulty, partyFloors: MAX_FLOORS }))
  const routeGraph = makeExpedition(runs[0].routeGraph)
  const startingNodeId = routeGraph.nodes[0].id
  const battle = separateBattle(runs)
  return {
    seed, phase: 'battle', turn: 1, floor: 1, maxFloors: MAX_FLOORS, enemies: battle.enemies,
    players: players.map((player, index) => ({
      id: player.id, name: player.name, legendId: getClass(battle.runs[index]).id, ready: false, guardUsed: false,
      run: { ...battle.runs[index], routeGraph, currentNode: startingNodeId, path: [startingNodeId] },
    })),
  }
}

export function createCoopPracticeRun({ seed, player, floor }) {
  if (!Number.isInteger(floor) || floor < 1 || floor > MAX_FLOORS) throw new Error('Choose a stage from 1 to 30.')
  const ally = { id: COOP_PRACTICE_ALLY_ID, name: 'Practice Ally', legendId: player.legendId === 'hanuman' ? 'aphai' : 'hanuman' }
  const practice = { ...createCoopRun({ seed, players: [player, ally] }), practice: true }
  if (floor === 1) return progressPracticeAlly(practice)

  const priorFloor = floor - 1
  const path = practice.players[0].run.routeGraph.nodes.slice(0, priorFloor).map(node => node.id)
  const players = practice.players.map(player => {
    const run = player.run
    return {
      ...player,
      run: {
        ...run, phase: 'map', floor: priorFloor, currentNode: path.at(-1), path,
        block: 0, hand: [], drawPile: [], discard: [], exhaust: [],
        stats: { ...run.stats, actsCleared: Math.floor(priorFloor / ACT_ROOMS.length) },
      },
    }
  })
  return progressPracticeAlly(advanceRoom({ ...practice, floor: priorFloor, players }))
}

/** Keep the room's existing board and decks when extending an early one-act save. */
export function migrateCoopRun(state) {
  if (!state || state.maxFloors !== ACT_ROOMS.length) return state
  const legacyRoute = state.players[0].run.routeGraph
  const routeGraph = makeExpedition(generateJourney(legacyRoute.seed), legacyRoute.nodes)
  const restored = {
    ...state,
    maxFloors: MAX_FLOORS,
    players: state.players.map(player => ({ ...player, run: { ...player.run, routeGraph, partyFloors: MAX_FLOORS } })),
  }
  if (restored.phase !== 'victory') return restored
  // Legacy winners already claimed their battle reward. Grant only the missing act rewards.
  return settleClearedRoom(restored, restored.players.map(player => restorePartyActReward(player.run)))
}

export function getCoopTarget(state, enemy) {
  if (enemy.id === UNIVERSAL_BOSS_ID) return null
  const enemyIndex = state.enemies.findIndex(candidate => candidate.uid === enemy.uid && candidate.hp > 0)
  if (enemyIndex < 0) return null
  const playerIndex = getPartyTargetIndex(state.players.map(player => player.run), enemyIndex, state.turn)
  return state.players[playerIndex]?.id || null
}

function replacePlayer(players, index, changes) {
  return players.map((player, playerIndex) => playerIndex === index ? { ...player, ...changes } : player)
}

function advanceRoom(state) {
  const floor = state.floor + 1
  const nodeId = state.players[0].run.routeGraph.nodes[floor - 1].id
  const entered = state.players.map(player => gameReducer(player.run, { type: 'CHOOSE_NODE', nodeId }))
  const phase = entered[0].phase
  const room = phase === 'battle' ? separateBattle(entered) : { enemies: [], runs: entered }
  const boss = room.enemies.find(enemy => enemy.id === UNIVERSAL_BOSS_ID)
  const universalBossBurn = boss ? entered.flatMap((run, index) => {
    const damage = run.enemies[0].statuses.poison
    return damage > 0 ? [{ playerId: state.players[index].id, damage }] : []
  }) : null
  if (universalBossBurn) boss.statuses.poison = universalBossBurn.reduce((total, source) => total + source.damage, 0)
  return {
    ...state, phase, floor, turn: phase === 'battle' ? 1 : state.turn, enemies: room.enemies,
    ...(universalBossBurn && { universalBossBurn }),
    players: state.players.map((player, index) => ({ ...player, ready: false, guardUsed: false, run: room.runs[index] })),
  }
}

function settleClearedRoom(state, runs) {
  const phase = runs.find(run => run.phase !== 'map')?.phase || 'map'
  const room = {
    ...state,
    phase,
    players: state.players.map((player, index) => {
      const run = runs[index]
      return { ...player, ready: run.phase === 'map' || run.phase === 'victory', guardUsed: false, run }
    }),
  }
  return phase === 'map' ? advanceRoom(room) : room
}

function resolveBattleOutcome(state) {
  if (state.players.every(player => player.run.hp <= 0)) {
    return { ...state, phase: 'defeat', players: state.players.map(player => ({ ...player, ready: true, run: { ...player.run, phase: 'defeat' } })) }
  }
  if (state.enemies.some(enemy => enemy.hp > 0)) return state
  return settleClearedRoom(state, state.players.map(({ run }) => run.phase === 'battle' ? awardSharedBattle(run) : run))
}

function getUniversalBoss(state) {
  return state.floor === UNIVERSAL_BOSS_FLOOR ? state.enemies.find(enemy => enemy.id === UNIVERSAL_BOSS_ID) : undefined
}

/** Apply the global HP to a room's own battle without changing its prior result. */
export function syncCoopUniversalBoss(saved, hp) {
  const state = migrateCoopRun(saved)
  if (state?.floor !== UNIVERSAL_BOSS_FLOOR || state.practice || state.phase === 'victory') return state
  const existing = getUniversalBoss(state)
  if (!existing && state.phase !== 'battle') return state
  if (existing?.hp === hp && (hp > 0 || state.phase !== 'battle')) return state
  const boss = existing || createUniversalBoss(state.enemies[0].uid)
  const updated = { ...state, enemies: [{ ...boss, hp }] }
  return hp === 0 && state.phase === 'battle' ? resolveBattleOutcome(updated) : updated
}

function bossHit(player, damage) {
  return { playerId: player.id, playerName: player.name, damage }
}

function universalBossBurnHits(state, damage) {
  const hits = []
  for (const source of state.universalBossBurn || []) {
    if (damage <= 0) break
    const player = state.players.find(member => member.id === source.playerId)
    const dealt = Math.min(damage, source.damage)
    hits.push(bossHit(player, dealt))
    damage -= dealt
  }
  return hits
}

/** Read server-validated HP damage from an action, including actual damage per strike. */
export function getCoopUniversalBossHits(before, next) {
  const boss = getUniversalBoss(before)
  const updated = getUniversalBoss(next)
  if (before.practice || before.phase !== 'battle' || !boss || !updated || updated.hp >= boss.hp) return []
  for (const player of next.players) {
    const effect = player.run.lastEffect
    const priorEffect = before.players.find(member => member.id === player.id).run.lastEffect
    if (!effect || effect.id === priorEffect?.id || !['attack', 'potion'].includes(effect.type)) continue
    const target = effect.targets.find(target => target.uid === boss.uid && target.amount > 0)
    if (target) return (target.hitAmounts || [target.amount]).map(damage => bossHit(player, damage))
  }
  return universalBossBurnHits(before, boss.hp - updated.hp)
}

function endPlayerTurn(state, playerIndex) {
  const players = replacePlayer(state.players, playerIndex, { ready: true })
  if (players.some(player => !player.ready && player.run.hp > 0)) return { ...state, players }
  const nextUid = Math.max(...players.map(player => player.run.nextUid))
  const round = resolvePartyEnemyTurn(players.map(player => ({ ...player.run, nextUid })), state.enemies)
  const boss = getUniversalBoss(state)
  if (boss && round.enemies[0].hp < boss.hp) {
    const damage = boss.hp - round.enemies[0].hp
    const boardIndex = players.findIndex(player => player.run.hp > 0)
    round.runs[boardIndex].stats.damageDealt -= damage
    for (const hit of universalBossBurnHits(state, damage)) {
      round.runs[players.findIndex(player => player.id === hit.playerId)].stats.damageDealt += hit.damage
    }
  }
  const updated = resolveBattleOutcome({
    ...state, enemies: round.enemies,
    players: players.map((player, index) => ({
      ...player, ready: round.runs[index].hp <= 0, guardUsed: false, run: stripBoard(round.runs[index]),
    })),
  })
  return updated.phase === 'battle' ? { ...updated, turn: updated.turn + 1 } : updated
}

function guardAlly(state, playerIndex) {
  const player = state.players[playerIndex]
  const ally = state.players[1 - playerIndex]
  if (player.guardUsed || player.run.energy < COOP_GUARD_COST || ally.run.hp <= 0) return state
  const players = replacePlayer(state.players, playerIndex, {
    guardUsed: true, run: { ...player.run, energy: player.run.energy - COOP_GUARD_COST },
  })
  return { ...state, players: replacePlayer(players, 1 - playerIndex, { run: { ...ally.run, block: ally.run.block + COOP_GUARD_BLOCK } }) }
}

function playBattleAction(state, playerIndex, action) {
  const player = state.players[playerIndex]
  if (!BATTLE_ACTIONS.has(action.type) || player.run.hp <= 0) return state
  if (action.type === 'END_TURN') return endPlayerTurn(state, playerIndex)
  if (action.type === 'GUARD_ALLY') return guardAlly(state, playerIndex)
  if (action.target != null && typeof action.target !== 'string') return state
  let engineAction = action
  if (action.type === 'PLAY_CARD') {
    const index = player.run.hand.findIndex(card => card.uid === action.uid)
    if (index === -1 || (getCard(player.run.hand[index]).target === 'enemy' && !action.target)) return state
    engineAction = { type: 'PLAY_CARD', index, target: action.target }
  }
  const withBoard = { ...player.run, enemies: state.enemies, nextUid: Math.max(...state.players.map(member => member.run.nextUid)) }
  const run = gameReducer(withBoard, engineAction)
  if (run === withBoard) return state
  const updated = { ...state, enemies: run.enemies, players: replacePlayer(state.players, playerIndex, { run: stripBoard(run) }) }
  const boss = getUniversalBoss(state)
  if (boss) {
    const damage = run.enemies[0].statuses.poison - boss.statuses.poison
    if (damage > 0) updated.universalBossBurn = [...(state.universalBossBurn || []), { playerId: player.id, damage }]
  }
  return resolveBattleOutcome(updated)
}

function reduceCoopRun(state, playerId, action) {
  const playerIndex = state.players.findIndex(player => player.id === playerId)
  const player = state.players[playerIndex]
  if (!player || player.ready) return state
  if (state.phase === 'battle') return playBattleAction(state, playerIndex, action)
  if (!ROOM_ACTIONS[state.phase]?.has(action.type)) return state
  if (action.type === 'CAMP_UPGRADE' && typeof action.uid !== 'string') return state
  const engineAction = action.type === 'CAMP_UPGRADE' ? { type: 'CAMP_UPGRADE', cardUid: action.uid } : action
  const run = gameReducer(player.run, engineAction)
  if (run === player.run) return state
  const players = replacePlayer(state.players, playerIndex, { run, ready: run.phase === 'map' })
  const updated = { ...state, players }
  return players.every(member => member.ready) ? advanceRoom(updated) : updated
}

function progressPracticeAlly(state) {
  if (!state.practice) return state
  const [tester, ally] = state.players
  if (state.phase === 'battle' && tester.run.hp <= 0) {
    const players = replacePlayer(state.players, 1, { run: { ...ally.run, hp: 0 } })
    return resolveBattleOutcome({ ...state, players })
  }
  if (ally.ready) return state
  switch (state.phase) {
    case 'battle': return reduceCoopRun(state, ally.id, { type: 'END_TURN' })
    case 'reward': return reduceCoopRun(state, ally.id, { type: 'SKIP_REWARD' })
    case 'relic': return reduceCoopRun(state, ally.id, { type: 'CHOOSE_RELIC', relicId: ally.run.relicChoices[0] })
    case 'camp': return reduceCoopRun(state, ally.id, { type: 'CAMP_HEAL' })
    default: return state
  }
}

export function coopReducer(state, playerId, action) {
  if (!state || !action || typeof action.type !== 'string') return state
  const migrated = migrateCoopRun(state)
  if (migrated.practice && migrated.players[0].id !== playerId) return state
  const next = reduceCoopRun(migrated, playerId, action)
  return next === migrated ? state : progressPracticeAlly(next)
}

/** A room response includes both legends' public details and only the viewer's cards in hand. */
export function getCoopView(saved, playerId) {
  if (!saved) return null
  const state = migrateCoopRun(saved)
  const { phase, floor, maxFloors, turn, enemies } = state
  const act = getAct(floor)
  const { name, nameTh, type } = getUniversalBoss(state) ? universalBossLocation() : state.players[0].run.routeGraph.nodes[floor - 1]
  return {
    phase, floor, maxFloors, turn, enemies, act: act.id, practice: state.practice === true,
    location: { name, nameTh, type, background: act.background },
    players: state.players.map(player => {
      const { run } = player
      const owned = player.id === playerId
      return {
        ...player,
        run: {
          classId: run.classId, phase: run.phase, hp: run.hp, maxHp: run.maxHp, block: run.block,
          energy: run.energy, maxEnergy: run.maxEnergy, statuses: run.statuses, powers: run.powers,
          relics: run.relics, potions: run.potions, hand: owned ? run.hand : [], deck: owned ? run.deck : [],
          handCount: run.hand.length, deckCount: run.deck.length, drawCount: run.drawPile.length,
          discardCount: run.discard.length, exhaustCount: run.exhaust.length,
          rewardCards: owned ? run.rewardCards : [], rewardUpgraded: run.rewardUpgraded,
          relicChoices: owned ? run.relicChoices : [],
          stats: run.stats, lastEffect: run.lastEffect,
        },
      }
    }),
  }
}
