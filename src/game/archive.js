import { CARDS, CLASSES, DIFFICULTIES, ENEMIES, MAP_NODES, MAX_FLOORS, POTIONS, RELICS, getAct } from './engine.js'
import { generateJourney } from './journey.js'

export const ARCHIVE_KEY = 'wanakhadi.archive.v1'
const LEGACY_HISTORY_KEY = 'wanakhadi.history.v1'
const SHARED_SIGHTINGS_KEY = 'wanakhadi.shared-sightings.v1'
const results = ['victory', 'defeat', 'abandoned']
const roomTypes = ['battle', 'elite', 'boss', 'camp', 'shop', 'event', 'treasure']
const statFields = ['battlesWon', 'cardsPlayed', 'damageDealt', 'goldEarned', 'potionsUsed']
const catalogs = { cards: CARDS, relics: RELICS, potions: POTIONS, enemies: ENEMIES }
const discoveryKeys = [...Object.keys(catalogs), 'events']

const list = value => Array.isArray(value) ? value : []
const count = value => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
const elapsed = value => Number.isFinite(value) && value >= 0 ? Math.floor(value) : null
const id = value => typeof value === 'string' && value.length > 0 && value.length <= 200
const known = (catalog, value) => id(value) && Object.hasOwn(catalog, value)
const union = (...lists) => [...new Set(lists.flat())]
const belongs = (run, archive) => id(run?.runId) && known(CLASSES, run.classId) && !archive.records.some(record => record.id === run.runId)

function cleanStats(stats) {
  return Object.fromEntries([...statFields, 'actsCleared'].map(key => [key, count(stats?.[key])]))
}

function cleanDiscoveries(value) {
  return Object.fromEntries(discoveryKeys.map(key => [key, union(list(value?.[key])).filter(item => key === 'events' ? /^event:[1-3]:[0-2]$/.test(item) : known(catalogs[key], item))]))
}

function mergeDiscoveries(...sources) {
  return Object.fromEntries(discoveryKeys.map(key => [key, union(...sources.map(source => source[key]))]))
}

function addEnemyStats(target, stats, combine = (left, right) => left + right) {
  for (const [enemyId, totals] of Object.entries(stats || {})) {
    if (!known(ENEMIES, enemyId) || !totals) continue
    const prior = target[enemyId] || { encountered: 0, slain: 0 }
    const slain = count(totals.slain)
    target[enemyId] = { encountered: combine(prior.encountered, Math.max(count(totals.encountered), slain)), slain: combine(prior.slain, slain) }
  }
  return target
}

function cleanRooms(rooms) {
  return list(rooms).slice(0, MAX_FLOORS).filter(room => id(room?.id) && roomTypes.includes(room.type) && Number.isInteger(room.floor) && room.floor >= 1 && room.floor <= MAX_FLOORS).map(room => ({
    id: room.id,
    floor: room.floor,
    act: getAct(room.floor).id,
    type: room.type,
    name: typeof room.name === 'string' ? room.name : '',
    nameTh: typeof room.nameTh === 'string' ? room.nameTh : '',
    outcome: ['cleared', 'defeated'].includes(room.outcome) ? room.outcome : 'visited',
  }))
}

function routeRooms(path, nodes, terminal) {
  const nodeById = new Map(nodes.map(node => [node.id, node]))
  return cleanRooms(path.map((roomId, index) => ({
    ...nodeById.get(roomId),
    outcome: index < path.length - 1 || ['victory', 'map', 'reward', 'relic'].includes(terminal) ? 'cleared' : terminal === 'defeat' ? 'defeated' : 'visited',
  })))
}

function recoverRoute(path, seed, result) {
  const nodes = path.some(roomId => /-l\d+-/.test(roomId)) ? generateJourney(seed).nodes : MAP_NODES
  return routeRooms(path, nodes, result)
}

function cleanRecord(record) {
  if (!id(record?.id) || !known(CLASSES, record.classId) || !results.includes(record.result) || !Array.isArray(record.deck)) return null
  const path = list(record.path).filter(id).slice(0, MAX_FLOORS)
  const seed = typeof record.seed === 'string' || Number.isFinite(record.seed) ? record.seed : null
  const endedAt = new Date(record.endedAt ?? 0).getTime()
  return {
    id: record.id,
    classId: record.classId,
    seed,
    difficulty: known(DIFFICULTIES, record.difficulty) ? record.difficulty : 'standard',
    result: record.result,
    endedAt: Number.isFinite(endedAt) && endedAt > 0 ? endedAt : null,
    elapsedMs: elapsed(record.elapsedMs),
    floor: Math.min(MAX_FLOORS, count(record.floor)),
    hp: count(record.hp),
    maxHp: count(record.maxHp),
    gold: Number.isFinite(record.gold) ? count(record.gold) : null,
    stats: cleanStats(record.stats),
    deck: record.deck.flatMap(card => id(card?.id) ? [{ id: card.id, upgraded: Boolean(card.upgraded) }] : []),
    relics: union(list(record.relics)).filter(relic => known(RELICS, relic)),
    potions: Array.isArray(record.potions) ? record.potions.map(potion => known(POTIONS, potion) ? potion : null) : [],
    path,
    rooms: Array.isArray(record.rooms) ? cleanRooms(record.rooms) : recoverRoute(path, seed, record.result),
    enemyStats: addEnemyStats({}, record.enemyStats),
  }
}

function sortRecords(records) {
  return [...new Map(records.map(record => [record.id, record])).values()].sort((a, b) => (b.endedAt || 0) - (a.endedAt || 0))
}

function enemySnapshots(enemies, roomId, ledger) {
  return Object.fromEntries(list(enemies).flatMap(enemy => known(ENEMIES, enemy?.id) && enemy.uid != null
    ? [[`${roomId}:${enemy.uid}`, { id: enemy.id, slain: ledger?.[enemy.uid]?.slain ?? (enemy.hp <= 0) }]]
    : []))
}

function mergeEncounters(previous, next) {
  const encounters = { ...previous }
  for (const [key, enemy] of Object.entries(next)) {
    if (key.includes(':') && known(ENEMIES, enemy?.id)) encounters[key] = { id: enemy.id, slain: Boolean(enemy.slain || encounters[key]?.slain) }
  }
  return encounters
}

function getEnemyStats(encounters, engineStats) {
  const stats = {}
  for (const enemy of Object.values(encounters)) {
    const prior = stats[enemy.id] || { encountered: 0, slain: 0 }
    stats[enemy.id] = { encountered: prior.encountered + 1, slain: prior.slain + Number(enemy.slain) }
  }
  return addEnemyStats(stats, engineStats, Math.max)
}

function eventId(floor) {
  return `event:${getAct(floor).id}:${Math.floor((floor % 10) / 2) % 3}`
}

function discoveriesFromRun(run) {
  return cleanDiscoveries({
    cards: [
      ...list(run.deck).map(card => card?.id),
      ...list(run.rewardCards),
      ...list(run.shopItems).map(item => item?.cardId),
      run.event?.rewardCard,
    ],
    relics: [...list(run.relics), ...list(run.discoveries?.relics)],
    potions: [...list(run.potions), ...list(run.discoveries?.potions)],
    enemies: Object.keys(run.enemyStats || {}),
    events: list(run.rooms).filter(room => room.type === 'event').map(room => eventId(room.floor)),
  })
}

function cleanActive(active) {
  if (!id(active?.id) || !known(CLASSES, active.classId)) return null
  const encounters = mergeEncounters({}, active.encounters || {})
  return {
    id: active.id,
    classId: active.classId,
    floor: Math.min(MAX_FLOORS, count(active.floor)),
    elapsedMs: elapsed(active.elapsedMs),
    stats: cleanStats(active.stats),
    rooms: cleanRooms(active.rooms),
    encounters,
    enemyStats: getEnemyStats(encounters, active.enemyStats),
  }
}

function read(storage, key) {
  try { return JSON.parse(storage?.getItem(key) || 'null') } catch { return null }
}

function normalizeArchive(value, legacy, shared) {
  const records = sortRecords([...list(legacy), ...list(value?.records)].map(cleanRecord).filter(Boolean))
  const active = cleanActive(value?.active)
  const sharedSightings = union(list(value?.sharedSightings), list(shared)).filter(enemyId => known(ENEMIES, enemyId))
  const knownRuns = active ? [...records, active] : records
  const discoveries = mergeDiscoveries(cleanDiscoveries(value?.discoveries), cleanDiscoveries({ enemies: sharedSightings }), ...knownRuns.map(discoveriesFromRun))
  return { records, discoveries, active: records.some(record => record.id === active?.id) ? null : active, sharedSightings }
}

export function loadArchive(storage) {
  return normalizeArchive(read(storage, ARCHIVE_KEY), read(storage, LEGACY_HISTORY_KEY), read(storage, SHARED_SIGHTINGS_KEY))
}

export function recordSharedSightings(storage, enemyIds) {
  const previous = list(read(storage, SHARED_SIGHTINGS_KEY))
  const sightings = union(previous, list(enemyIds)).filter(enemyId => known(ENEMIES, enemyId))
  if (sightings.length !== previous.length) {
    try { storage?.setItem(SHARED_SIGHTINGS_KEY, JSON.stringify(sightings)) } catch { /* In-memory play remains available. */ }
  }
  return sightings
}

export function saveArchive(storage, archive) {
  // Merge existing completed records and discoveries so a second tab cannot
  // erase a finished journey or lose access to the entries it revealed.
  const stored = read(storage, ARCHIVE_KEY)
  const records = sortRecords([...archive.records, ...list(stored?.records).map(cleanRecord).filter(Boolean)])
  let active = records.some(record => record.id === archive.active?.id) ? null : archive.active
  if (active && active.id === stored?.active?.id) {
    const earlier = cleanActive(stored.active)
    if (earlier) {
      const encounters = mergeEncounters(earlier.encounters, active.encounters)
      const enemyStats = getEnemyStats(encounters, addEnemyStats(earlier.enemyStats, active.enemyStats, Math.max))
      const elapsedMs = earlier.elapsedMs == null && active.elapsedMs == null ? null : Math.max(earlier.elapsedMs || 0, active.elapsedMs || 0)
      active = { ...active, encounters, enemyStats, elapsedMs }
    }
  }
  const sharedSightings = union(archive.sharedSightings, list(read(storage, SHARED_SIGHTINGS_KEY))).filter(enemyId => known(ENEMIES, enemyId))
  const discoveries = mergeDiscoveries(cleanDiscoveries(stored?.discoveries), archive.discoveries, cleanDiscoveries({ enemies: sharedSightings }))
  const next = { records, discoveries, active, sharedSightings }
  try { storage?.setItem(ARCHIVE_KEY, JSON.stringify(next)) } catch { /* Keep the in-memory archive when browser storage is unavailable. */ }
  return next
}

export function observeRun(archive, run, elapsedMs = 0) {
  if (!belongs(run, archive)) return archive
  const previous = archive.active?.id === run.runId ? archive.active : null
  const path = list(run.path).filter(id).slice(0, MAX_FLOORS)
  const rooms = routeRooms(path, run.routeGraph?.nodes || MAP_NODES, run.phase)
  const snapshots = enemySnapshots(run.enemies, run.currentNode, run.enemyLedger)
  const encounters = mergeEncounters(previous?.encounters, snapshots)
  const enemyStats = getEnemyStats(encounters, addEnemyStats({ ...previous?.enemyStats }, run.enemyStats, Math.max))
  const trackedElapsed = elapsed(elapsedMs) || 0
  const active = {
    id: run.runId,
    classId: run.classId,
    floor: Math.min(MAX_FLOORS, count(run.floor)),
    elapsedMs: trackedElapsed ? (previous?.elapsedMs || 0) + trackedElapsed : previous?.elapsedMs ?? null,
    stats: cleanStats(run.stats),
    rooms,
    encounters,
    enemyStats,
  }
  const discoveries = mergeDiscoveries(archive.discoveries, discoveriesFromRun({ ...run, rooms, enemyStats }))
  return { ...archive, active, discoveries }
}

export function finishArchivedRun(archive, run, result = run?.phase, endedAt = Date.now(), elapsedMs = 0) {
  if (!results.includes(result) || !belongs(run, archive)) return archive
  const observed = observeRun(archive, run, elapsedMs)
  const { active } = observed
  const record = cleanRecord({ ...run, ...active, result, endedAt })
  if (!record) return archive
  return { ...observed, active: null, records: sortRecords([record, ...observed.records]) }
}

function emptyStats() {
  return {
    runs: 0, wins: 0, losses: 0, abandoned: 0, playtimeMs: 0, fastestWinMs: null,
    currentStreak: 0, bestStreak: 0, furthestFloor: 0, actsCleared: 0,
    ...Object.fromEntries(statFields.map(key => [key, 0])),
    totalSlain: 0, eventsEncountered: 0,
    difficultyWins: Object.fromEntries(Object.keys(DIFFICULTIES).map(key => [key, 0])),
  }
}

function accumulate(stats, run) {
  stats.runs += 1
  stats.playtimeMs += count(run.elapsedMs)
  stats.furthestFloor = Math.max(stats.furthestFloor, run.floor)
  stats.actsCleared = Math.max(stats.actsCleared, count(run.stats?.actsCleared))
  stats.totalSlain += Object.values(run.enemyStats).reduce((sum, enemy) => sum + enemy.slain, 0)
  stats.eventsEncountered += run.rooms.filter(room => room.type === 'event').length
  for (const field of statFields) stats[field] += count(run.stats?.[field])

  if (run.result === 'victory') {
    stats.wins += 1
    stats.difficultyWins[run.difficulty] += 1
    stats.currentStreak += 1
    stats.bestStreak = Math.max(stats.currentStreak, stats.bestStreak)
    if (run.elapsedMs != null) stats.fastestWinMs = Math.min(stats.fastestWinMs ?? Infinity, run.elapsedMs)
  } else if (run.result) {
    stats[run.result === 'defeat' ? 'losses' : 'abandoned'] += 1
    stats.currentStreak = 0
  }
}

export function getArchiveStats(archive) {
  const overall = emptyStats()
  const byCharacter = Object.fromEntries(Object.keys(CLASSES).map(classId => [classId, emptyStats()]))
  const enemyStats = {}
  const runs = [...archive.records].reverse()
  if (archive.active) runs.push(archive.active)
  for (const run of runs) {
    accumulate(overall, run)
    accumulate(byCharacter[run.classId], run)
    addEnemyStats(enemyStats, run.enemyStats)
  }
  overall.discovered = Object.fromEntries(discoveryKeys.map(key => [key, archive.discoveries[key].length]))
  return { overall, byCharacter, enemyStats }
}

export function createPlayClock(now = () => performance.now()) {
  let started = null
  function take() {
    if (started == null) return 0
    const time = now()
    const ms = Math.max(0, time - started)
    started = time
    return ms
  }
  return {
    start() { if (started == null) started = now() },
    take,
    pause() { const ms = take(); started = null; return ms },
  }
}

export function formatPlaytime(value) {
  if (elapsed(value) == null) return '—'
  const seconds = Math.floor(value / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const remainder = String(seconds % 60).padStart(2, '0')
  return hours ? `${hours}:${String(minutes % 60).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`
}
