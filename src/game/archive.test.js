import test from 'node:test'
import assert from 'node:assert/strict'
import { createRun, gameReducer } from './engine.js'
import { createPlayClock, finishArchivedRun, formatPlaytime, getArchiveStats, loadArchive, observeRun, recordSharedSightings, saveArchive } from './archive.js'

function memoryStorage() {
  const data = new Map()
  return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }
}

test('imports the legacy history with a seeded route and keeps unknown legacy playtime out of timed wins', () => {
  const storage = memoryStorage()
  const run = createRun('a-hidden-verse', 'hanuman')
  const legacy = {
    id: run.runId, classId: run.classId, seed: run.seed, endedAt: 10_000, result: 'victory',
    floor: run.floor, hp: run.hp, maxHp: run.maxHp, stats: run.stats,
    deck: run.deck, relics: run.relics, path: run.path,
  }
  storage.setItem('wanakhadi.history.v1', JSON.stringify([legacy, { id: 'broken' }]))

  const archive = loadArchive(storage)
  assert.equal(archive.records.length, 1)
  assert.equal(archive.records[0].elapsedMs, null)
  assert.equal(archive.records[0].gold, null)
  assert.equal(archive.records[0].rooms[0].name, run.routeGraph.nodes[0].name)
  assert.deepEqual(archive.discoveries.relics, ['immortalSpirit'])
  assert.equal(getArchiveStats(archive).overall.fastestWinMs, null)
  assert.equal(getArchiveStats(archive).byCharacter.hanuman.wins, 1)
})

test('retains an interrupted journey, associates each enemy with that run, and records its end once', () => {
  const storage = memoryStorage()
  const run = createRun('archive', 'rama', { difficulty: 'heroic', runId: 'interrupted' })
  const enemy = run.enemies[0]
  const first = observeRun(loadArchive(storage), run, 5000)
  saveArchive(storage, first)
  const resumed = loadArchive(storage)
  assert.equal(resumed.active.elapsedMs, 5000)
  assert.deepEqual(getArchiveStats(resumed).enemyStats[enemy.id], { encountered: 1, slain: 0 })

  const wonFirstBattle = gameReducer({
    ...run, enemies: [{ ...enemy, hp: 1, block: 0 }],
  }, { type: 'PLAY_CARD', index: 0, target: enemy.uid })
  assert.equal(wonFirstBattle.phase, 'reward')
  const finished = finishArchivedRun(resumed, { ...wonFirstBattle, phase: 'victory' }, 'victory', 20_000, 2000)
  const stats = getArchiveStats(finished)
  assert.equal(finished.active, null)
  assert.equal(finished.records[0].elapsedMs, 7000)
  assert.equal(finished.records[0].rooms[0].outcome, 'cleared')
  assert.deepEqual(finished.records[0].potions, run.potions)
  assert.deepEqual(stats.enemyStats[enemy.id], { encountered: 1, slain: 1 })
  assert.equal(stats.overall.runs, 1)
  assert.equal(stats.byCharacter.rama.fastestWinMs, 7000)
  assert.equal(stats.byCharacter.rama.difficultyWins.heroic, 1)
  assert.equal(finishArchivedRun(finished, run, 'victory', 30_000, 6000), finished)
})

test('the bestiary counts a defeated Heartwood Root and excludes one that withers after the boss falls', () => {
  const run = createRun('heartwood')
  const map = { ...run, routeGraph: null, phase: 'map', floor: 9, currentNode: 'f9-camp', path: ['f1-battle', 'f9-camp'] }
  const battle = gameReducer(map, { type: 'CHOOSE_NODE', nodeId: 'f10-boss' })
  const archive = observeRun(loadArchive(), battle)
  const root = battle.enemies.find(enemy => enemy.id === 'rootbud')
  battle.potions[0] = 'thunderPearl'
  const afterPotion = gameReducer(battle, { type: 'USE_POTION', slot: 0, target: root.uid })
  const boss = afterPotion.enemies.find(enemy => enemy.id === 'rootwarden')
  boss.hp = 1
  boss.statuses.poison = 1
  const won = gameReducer(afterPotion, { type: 'END_TURN' })
  assert.deepEqual(won.enemies.filter(enemy => enemy.id === 'rootbud').map(enemy => enemy.hp), [0, 0])

  const stats = getArchiveStats(observeRun(archive, won)).enemyStats
  assert.deepEqual(stats.rootbud, { encountered: 2, slain: 1 })
  assert.deepEqual(stats.rootwarden, { encountered: 1, slain: 1 })
})

test('keeps global and per-legend streaks distinct and merges concurrent completed journeys', () => {
  const storage = memoryStorage()
  const blank = loadArchive(storage)
  const a = createRun('same-seed', 'aphai', { runId: 'first' })
  const b = createRun('same-seed', 'hanuman', { runId: 'second' })
  const c = createRun('same-seed', 'aphai', { runId: 'third' })

  saveArchive(storage, finishArchivedRun(blank, a, 'victory', 1000, 3000))
  saveArchive(storage, finishArchivedRun(blank, b, 'defeat', 2000, 5000))
  saveArchive(storage, finishArchivedRun(blank, c, 'victory', 3000, 2000))
  const { overall, byCharacter } = getArchiveStats(loadArchive(storage))
  assert.equal(overall.runs, 3)
  assert.equal(overall.playtimeMs, 10_000)
  assert.equal(overall.losses, 1)
  assert.equal(overall.currentStreak, 1)
  assert.equal(overall.bestStreak, 1)
  assert.equal(byCharacter.aphai.currentStreak, 2)
  assert.equal(byCharacter.aphai.bestStreak, 2)
  assert.equal(byCharacter.aphai.fastestWinMs, 2000)
})

test('a stale tab cannot reset the running clock or replace a previously recorded outcome', () => {
  const storage = memoryStorage()
  const run = createRun(1, 'hanuman', { runId: 'same-run' })
  const blank = loadArchive(storage)
  const stale = observeRun(blank, run, 1000)
  saveArchive(storage, observeRun(blank, run, 12_000))
  const observed = saveArchive(storage, stale)
  assert.equal(observed.active.elapsedMs, 12_000)

  saveArchive(storage, finishArchivedRun(observed, run, 'victory', 20_000))
  const latest = saveArchive(storage, finishArchivedRun(stale, run, 'abandoned', 25_000))
  assert.equal(latest.records.length, 1)
  assert.equal(latest.records[0].result, 'victory')
  assert.equal(latest.records[0].elapsedMs, 12_000)
})

test('co-op sightings reveal enemies without updating solo combat statistics', () => {
  const storage = memoryStorage()
  const archive = loadArchive(storage)
  assert.deepEqual(recordSharedSightings(storage, ['sangthong', 'sangthong', 'unknown']), ['sangthong'])
  const saved = saveArchive(storage, archive)
  assert.deepEqual(saved.discoveries.enemies, ['sangthong'])
  assert.deepEqual(loadArchive(storage).sharedSightings, ['sangthong'])
  assert.deepEqual(getArchiveStats(saved).enemyStats, {})
})

test('the play clock accrues only while running and formats recorded durations', () => {
  let now = 0
  const clock = createPlayClock(() => now)
  assert.equal(clock.take(), 0)
  clock.start()
  now = 1250
  assert.equal(clock.take(), 1250)
  clock.start()
  now = 4500
  assert.equal(clock.pause(), 3250)
  now = 10_000
  assert.equal(clock.pause(), 0)
  clock.start()
  now = 13_000
  assert.equal(clock.take(), 3000)
  assert.equal(formatPlaytime(null), '—')
  assert.equal(formatPlaytime(5000), '0:05')
  assert.equal(formatPlaytime(3723000), '1:02:03')
})
