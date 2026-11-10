import test from 'node:test'
import assert from 'node:assert/strict'
import { generateJourney, getConnectedNodes } from './journey.js'

test('journeys are deterministic, serializable, and reproducible from their stored seed', () => {
  for (const seed of [1, 0, -23, 4294967295, 'lotus', 'รามเกียรติ์']) {
    const graph = generateJourney(seed)
    assert.deepEqual(graph, generateJourney(seed))
    assert.deepEqual(graph, generateJourney(graph.seed))
    assert.deepEqual(graph, JSON.parse(JSON.stringify(graph)))
    assert.equal(graph.version, 1)
  }
})

test('different seeds change trails and room types', () => {
  const topology = new Set(); const roomTypes = new Set()
  for (let seed = 1; seed <= 60; seed++) {
    const graph = generateJourney(seed)
    topology.add(JSON.stringify(graph.nodes.map(node => [node.floor, node.lane, node.next])))
    roomTypes.add(JSON.stringify(graph.nodes.map(node => [node.floor, node.lane, node.type])))
  }
  assert.equal(topology.size, 60)
  assert.equal(roomTypes.size, 60)
})

test('500 seeded journeys have no orphan rooms, dead ends, floor skips, or missing bosses', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const graph = generateJourney(seed)
    const byId = new Map(graph.nodes.map(node => [node.id, node]))
    assert.equal(byId.size, graph.nodes.length, `unique IDs for seed ${seed}`)
    assert.ok(graph.nodes.length >= 75 && graph.nodes.length <= 84)
    const incoming = new Map(graph.nodes.map(node => [node.id, []]))
    const rows = Array.from({ length: 30 }, (_, index) => graph.nodes.filter(node => node.floor === index + 1))

    for (const node of graph.nodes) {
      assert.match(node.id, new RegExp(`^f${node.floor}-l${node.lane}-${node.type}$`))
      assert.equal(node.act, Math.ceil(node.floor / 10))
      assert.ok(Number.isInteger(node.lane) && node.lane >= 0 && node.lane <= 4)
      assert.ok(node.name && node.nameTh && node.description && node.descriptionTh)
      assert.equal(new Set(node.next).size, node.next.length)
      assert.ok(node.floor === 30 ? node.next.length === 0 : node.next.length > 0)
      for (const id of node.next) {
        const destination = byId.get(id)
        assert.ok(destination, `valid destination ${id}`)
        assert.equal(destination.floor, node.floor + 1)
        incoming.get(id).push(node)
      }
    }

    for (let floor = 1; floor <= 30; floor++) {
      const row = rows[floor - 1]
      const localFloor = (floor - 1) % 10 + 1
      assert.equal(new Set(row.map(node => node.lane)).size, row.length)
      if ([1, 6, 9, 10].includes(localFloor)) {
        assert.equal(row.length, 1)
        assert.equal(row[0].lane, 2)
        assert.equal(row[0].type, { 1: 'battle', 6: 'treasure', 9: 'camp', 10: 'boss' }[localFloor])
      } else assert.ok(row.length === 3 || row.length === 4)
      if ([5, 8].includes(localFloor)) assert.ok(row.every(node => ['battle', 'elite'].includes(node.type)))
      if (localFloor === 2) assert.ok(row.some(node => node.type === 'event') && row.some(node => node.type === 'battle'))
      if (localFloor === 3) assert.ok(row.some(node => node.type === 'shop'))
      for (const node of row) assert.ok(floor === 1 ? incoming.get(node.id).length === 0 : incoming.get(node.id).length > 0)
    }

    // Reachability from the entrance proves no invisible side rooms exist.
    const reachable = new Set()
    const visit = id => {
      if (reachable.has(id)) return
      reachable.add(id)
      byId.get(id).next.forEach(visit)
    }
    visit(rows[0][0].id)
    assert.equal(reachable.size, graph.nodes.length)

    // Reverse reachability proves every choice can still finish the journey.
    const canFinish = new Set([rows[29][0].id])
    for (let floor = 29; floor >= 1; floor--) {
      for (const node of rows[floor - 1]) {
        assert.ok(node.next.every(id => canFinish.has(id)), `all exits can finish: seed ${seed}, ${node.id}`)
        canFinish.add(node.id)
      }
    }
    assert.equal(canFinish.size, graph.nodes.length)
    for (const floor of [10, 20]) {
      const next = getConnectedNodes(graph, rows[floor - 1][0].id)
      assert.equal(next.length, 1)
      assert.equal(next[0].floor, floor + 1)
      assert.equal(next[0].type, 'battle')
    }
  }
})

test('500 seeded journeys use local noncrossing links and prevent consecutive service rooms', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const graph = generateJourney(seed)
    const rows = Array.from({ length: 30 }, (_, index) => graph.nodes.filter(node => node.floor === index + 1))
    for (const node of graph.nodes) {
      const destinations = getConnectedNodes(graph, node.id)
      for (const destination of destinations) {
        assert.ok(!(['camp', 'shop'].includes(node.type) && ['camp', 'shop'].includes(destination.type)))
      }
    }
    for (let index = 0; index < 29; index++) {
      const row = rows[index]; const nextRow = rows[index + 1]
      if (row.length === 1 || nextRow.length === 1) continue
      const edges = row.flatMap(node => getConnectedNodes(graph, node.id).map(next => ({ source: node, destination: next })))
      for (const node of row) assert.ok(node.next.length <= 2 && node.next.length < nextRow.length)
      for (const edge of edges) {
        assert.ok(Math.abs(edge.source.lane - edge.destination.lane) <= 1)
        for (const other of edges) {
          if (edge.source.lane < other.source.lane) assert.ok(edge.destination.lane <= other.destination.lane)
        }
      }
    }
  }
})

test('connected-node lookup exposes only legal exits and safely handles missing IDs', () => {
  const graph = generateJourney('paths')
  const entry = getConnectedNodes(graph, null)
  assert.equal(entry.length, 1)
  assert.equal(entry[0].floor, 1)
  assert.deepEqual(getConnectedNodes(graph, entry[0].id).map(node => node.id), entry[0].next)
  assert.deepEqual(getConnectedNodes(graph, entry[0]), getConnectedNodes(graph, entry[0].id))
  assert.deepEqual(getConnectedNodes(graph, 'f2-not-a-room'), [])
  assert.deepEqual(getConnectedNodes(null, null), [])
  assert.deepEqual(getConnectedNodes({ nodes: null }, null), [])
  const final = graph.nodes.find(node => node.floor === 30)
  assert.deepEqual(getConnectedNodes(graph, final.id), [])
})
