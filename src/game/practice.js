import { MAX_FLOORS, createRun, gameReducer, getAct } from './engine.js'

/** Start a fresh solo expedition at a real room in the seeded campaign. */
export function createSoloPracticeRun({ seed, classId, floor, difficulty }) {
  if (!Number.isInteger(floor) || floor < 1 || floor > MAX_FLOORS) {
    throw new RangeError('Choose a stage from 1 to 30.')
  }

  const run = createRun(seed, classId, { difficulty, chooseBoon: floor > 1 })
  if (floor === 1) return run

  const { nodes } = run.routeGraph
  const rooms = nodes.filter(node => node.floor === floor)
  const destination = rooms.find(room => room.type === 'battle') || rooms.find(room => room.type === 'elite') || rooms[0]
  const path = []
  // Each generated room has an incoming trail from the previous floor.
  for (let room = destination; room.floor > 1;) {
    room = nodes.find(node => node.next.includes(room.id))
    path.unshift(room.id)
  }

  const actsCleared = getAct(floor).id - 1
  return gameReducer({
    ...run,
    phase: 'map',
    floor: floor - 1,
    currentNode: path.at(-1),
    path,
    energy: run.energy + actsCleared,
    maxEnergy: run.maxEnergy + actsCleared,
    stats: { ...run.stats, actsCleared },
  }, { type: 'CHOOSE_NODE', nodeId: destination.id })
}
