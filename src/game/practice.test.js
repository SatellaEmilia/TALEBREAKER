import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX_FLOORS, createRun, gameReducer, getAct, getAvailableNodes } from './engine.js'
import { getConnectedNodes } from './journey.js'
import { createSoloPracticeRun } from './practice.js'

test('solo practice enters each stage on a legal route and prefers combat rooms', () => {
  for (const seed of [1, 42, 527, 'practice route']) {
    for (let floor = 1; floor <= MAX_FLOORS; floor++) {
      const run = createSoloPracticeRun({ seed, classId: 'aphai', floor, difficulty: 'standard' })
      assert.equal(run.classId, 'aphai')
      assert.equal(run.hp, run.maxHp)
      assert.equal(run.floor, floor)
      assert.equal(run.path.length, floor)

      let previous = null
      for (const [index, id] of run.path.entries()) {
        const reached = getConnectedNodes(run.routeGraph, previous).find(node => node.id === id)
        assert.ok(reached, `stage ${floor}, disconnected room ${id}`)
        assert.equal(reached.floor, index + 1)
        previous = id
      }
      assert.equal(run.currentNode, previous)

      const rooms = run.routeGraph.nodes.filter(node => node.floor === floor)
      const chosenRoom = rooms.find(node => node.type === 'battle') || rooms.find(node => node.type === 'elite') || rooms[0]
      assert.equal(run.currentNode, chosenRoom.id)
      const inBattle = ['battle', 'elite', 'boss'].includes(chosenRoom.type)
      assert.equal(run.phase, inBattle ? 'battle' : chosenRoom.type)
      assert.equal(run.enemies.length > 0, inBattle)
      const clearedActs = getAct(floor).id - 1
      assert.equal(run.stats.actsCleared, clearedActs)
      assert.equal(run.maxEnergy, 3 + clearedActs)
      assert.equal(run.stats.battlesWon, 0)
    }
  }
})

test('solo practice preserves the normal first room and the original bosses', () => {
  const options = { seed: 'solo bosses', classId: 'rama', difficulty: 'standard' }
  assert.deepEqual(createSoloPracticeRun({ ...options, floor: 1 }), createRun(options.seed, options.classId, options))
  for (const [floor, enemyId] of [[10, 'rootwarden'], [20, 'tidequeen'], [30, 'sovereign']]) {
    const run = createSoloPracticeRun({ ...options, floor })
    assert.equal(run.enemies[0].id, enemyId)
    assert.deepEqual(run, createSoloPracticeRun({ ...options, floor }))
  }

  const camp = createSoloPracticeRun({ ...options, floor: 29 })
  const map = gameReducer(camp, { type: 'CAMP_HEAL' })
  const [finalRoom] = getAvailableNodes(map)
  const boss = gameReducer(map, { type: 'CHOOSE_NODE', nodeId: finalRoom.id })
  assert.equal(boss.floor, 30)
  assert.equal(boss.enemies[0].id, 'sovereign')
})

test('solo practice rejects invalid stages', () => {
  for (const floor of [undefined, null, -1, 0, 2.5, 31, '30']) {
    assert.throws(() => createSoloPracticeRun({ floor }), RangeError)
  }
})
