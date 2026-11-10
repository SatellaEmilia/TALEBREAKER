/**
 * A seeded, connected route through three original Thai fantasy realms.
 * Generation has no engine dependency and consumes no combat random numbers.
 * Every edge advances exactly one floor. Rows branch and converge without
 * crossing, and every generated room belongs to a complete route to the end.
 */

const LOCATIONS = [
  [
    ['The Emerald Gate', 'ประตูมรกต'], ['Whispering Woods', 'พนากระซิบ'],
    ['Jade Crossing', 'สะพานนาคา'], ['The Golden Grove', 'สวนสุวรรณ'],
    ['Lotus Hollow', 'หุบเขาบัว'], ['The Hidden Scriptorium', 'หอจารึกลับ'],
    ['Roots of Memory', 'รากแห่งความทรงจำ'], ['The Elder Canopy', 'เรือนยอดพฤกษา'],
    ['Sanctuary of Dawn', 'อาศรมอรุณ'], ['The Heartwood Throne', 'บัลลังก์แก่นพฤกษา'],
  ],
  [
    ['The Silver Shore', 'ชายฝั่งเงิน'], ['The Pearl Causeway', 'ทางมุก'],
    ['The Coral Labyrinth', 'เขาวงกตปะการัง'], ['The Drowned Library', 'หอคัมภีร์จมสมุทร'],
    ['The Sapphire Reef', 'แนวปะการังไพลิน'], ['The Pearl Reliquary', 'หอมณีใต้สมุทร'],
    ['The Storm Passage', 'ช่องแคบพายุ'], ['The Sunken Spires', 'ปราสาทใต้น้ำ'],
    ['The Tidemark Sanctuary', 'อาศรมรอยคลื่น'], ['The Queen’s Abyss', 'ห้วงลึกราชินี'],
  ],
  [
    ['The Gates of Lanka', 'ประตูลงกา'], ['The Ashen Avenue', 'ถนนเถ้าถ่าน'],
    ['The Hall of Mirrors', 'ตำหนักกระจก'], ['The Ember Gardens', 'อุทยานอัคคี'],
    ['The Iron Ramparts', 'กำแพงเหล็ก'], ['The Royal Treasury', 'คลังสมบัติสุวรรณ'],
    ['The Siege of Gold', 'ศึกปราการทอง'], ['The Scarlet Stair', 'บันไดสีชาด'],
    ['The Last Lantern', 'โคมสุดท้าย'], ['The Tenfold Throne', 'บัลลังก์ทศพักตร์'],
  ],
]

const ROOM_TITLES = {
  battle: [
    ['Western Watch', 'ด่านตะวันตก'], ['Reed Watch', 'ด่านกออ้อ'],
    ['Moon Watch', 'ด่านจันทรา'], ['Stone Watch', 'ด่านศิลา'], ['Eastern Watch', 'ด่านตะวันออก'],
  ],
  elite: [
    ['Iron Sentinel', 'ผู้เฝ้าเหล็ก'], ['Jade Sentinel', 'ผู้เฝ้ามรกต'],
    ['Golden Sentinel', 'ผู้เฝ้าสุวรรณ'], ['Obsidian Sentinel', 'ผู้เฝ้าทมิฬ'], ['Scarlet Sentinel', 'ผู้เฝ้าสีชาด'],
  ],
  camp: [
    ['Quiet Lantern', 'โคมสงบ'], ['Woven Shelter', 'เพิงสาน'],
    ['Lotus Rest', 'ศาลาบัว'], ['Stone Shelter', 'เพิงศิลา'], ['Dawn Lantern', 'โคมอรุณ'],
  ],
  shop: [
    ['Silk Merchant', 'พ่อค้าแพรไหม'], ['Copper Stall', 'ร้านทองแดง'],
    ['Lantern Bazaar', 'ตลาดโคม'], ['Pearl Stall', 'ร้านไข่มุก'], ['Wandering Trader', 'พ่อค้าเร่'],
  ],
  event: [
    ['The Sealed Letter', 'จดหมายผนึก'], ['The Wandering Voice', 'เสียงพเนจร'],
    ['The Lost Verse', 'บทกลอนที่หายไป'], ['The Broken Seal', 'ผนึกแตกร้าว'], ['A Light in the Mist', 'แสงกลางหมอก'],
  ],
}

const DESCRIPTIONS = {
  battle: ['Defeat an enemy formation. Earn gold and a new technique.', 'ฝ่ากองกำลังศัตรู รับทองและวิชาใหม่'],
  elite: ['Challenge a powerful guardian for extra gold and an upgraded technique.', 'ท้าประลองผู้พิทักษ์ชั้นสูง รับทองเพิ่มและวิชาที่อัปเกรดแล้ว'],
  camp: ['Rest to recover HP, or refine a technique before the next trial.', 'พักฟื้นพลังชีวิต หรือขัดเกลาวิชาก่อนด่านถัดไป'],
  shop: ['Meet a travelling merchant. Spend gold to strengthen your deck.', 'พบพ่อค้าระหว่างทาง ใช้ทองเสริมพลังให้สำรับ'],
  event: ['An untold story waits here. Your choice will shape the journey.', 'เรื่องราวที่ยังไม่ถูกเล่ารออยู่ การเลือกของเจ้าจะเปลี่ยนการเดินทาง'],
  treasure: ['Open an ancient treasure chest and claim its blessing.', 'เปิดหีบสมบัติโบราณและรับพรที่เก็บซ่อนอยู่'],
  boss: ['Defeat the ruler of this realm and open the way ahead.', 'ปราบผู้ครองอาณาจักรเพื่อเปิดทางสู่บทต่อไป'],
}

function seedNumber(seed) {
  if (typeof seed === 'number') return (Number.isFinite(seed) ? seed : 1) >>> 0 || 1
  let value = 2166136261
  for (const character of String(seed ?? 1)) value = Math.imul(value ^ character.charCodeAt(0), 16777619)
  return value >>> 0 || 1
}

function randomSource(seed) {
  let value = seed
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    return value / 4294967296
  }
}

function pick(values, random) { return values[Math.floor(random() * values.length)] }

function lanesFor(localFloor, random) {
  if ([1, 6, 9, 10].includes(localFloor)) return [2]
  const count = [3, 4, 7].includes(localFloor) || random() < .5 ? 4 : 3
  if (count === 3) return random() < .5 ? [0, 2, 4] : [1, 2, 3]
  const omitted = Math.floor(random() * 5)
  return [0, 1, 2, 3, 4].filter(lane => lane !== omitted)
}

function link(source, destination) {
  if (source.children.includes(destination)) return
  source.children.push(destination)
  destination.parents.push(source)
}

function nearest(values, lane) {
  const distance = Math.min(...values.map(node => Math.abs(node.lane - lane)))
  return values.filter(node => Math.abs(node.lane - lane) === distance)
}

function crosses(source, destination, row) {
  return row.some(other => other !== source && other.children.some(child =>
    (source.lane < other.lane && destination.lane > child.lane) ||
    (source.lane > other.lane && destination.lane < child.lane),
  ))
}

function connectRows(previous, next, random) {
  if (previous.length === 1) { next.forEach(node => link(previous[0], node)); return }
  if (next.length === 1) { previous.forEach(node => link(node, next[0])); return }

  // Nearest-neighbour scaffolding gives every room an exit and an entrance.
  for (const node of previous) link(node, pick(nearest(next, node.lane), random))
  for (const node of next) {
    if (!node.parents.length) link(pick(nearest(previous, node.lane), random), node)
  }

  // Extra local links create real decisions without opening the entire row.
  // An ordering check preserves the visual separation of neighbouring trails.
  const addBranch = node => {
    if (node.children.length >= 2) return false
    const options = next.filter(destination =>
      !node.children.includes(destination) && Math.abs(destination.lane - node.lane) <= 1 && !crosses(node, destination, previous),
    )
    if (!options.length) return false
    link(node, pick(options, random))
    return true
  }
  for (const node of previous) if (random() < .45) addBranch(node)
  if (!previous.some(node => node.children.length > 1)) {
    const offset = Math.floor(random() * previous.length)
    for (let index = 0; index < previous.length; index++) {
      if (addBranch(previous[(index + offset) % previous.length])) break
    }
  }
  for (const node of previous) node.children.sort((a, b) => a.lane - b.lane)
}

function chooseType(node, random) {
  const localFloor = (node.floor - 1) % 10 + 1
  if (localFloor === 1) return 'battle'
  if (localFloor === 6) return 'treasure'
  if (localFloor === 9) return 'camp'
  if (localFloor === 10) return 'boss'
  // These two combat rows ensure that every route faces at least four fights
  // per realm, even when all optional mysteries and services are chosen.
  if (localFloor === 5 || localFloor === 8) return random() < .72 ? 'battle' : 'elite'
  if (localFloor === 2) return random() < .58 ? 'battle' : 'event'
  const servicesAllowed = !node.parents.some(parent => parent.type === 'camp' || parent.type === 'shop')
  const choices = localFloor === 3
    ? ['battle', 'battle', 'event', 'event', 'elite', 'shop', 'shop']
    : ['battle', 'battle', 'battle', 'event', 'event', 'elite', 'shop', 'camp']
  return pick(servicesAllowed ? choices : choices.filter(type => type !== 'shop' && type !== 'camp'), random)
}

/** Generate a JSON-serializable campaign; the returned seed reproduces it. */
export function generateJourney(seed = 1) {
  const normalizedSeed = seedNumber(seed)
  const random = randomSource(normalizedSeed)
  const rows = Array.from({ length: 30 }, (_, index) => {
    const floor = index + 1
    return lanesFor((index % 10) + 1, random).map(lane => ({ floor, lane, parents: [], children: [], type: null }))
  })
  for (let index = 0; index < rows.length - 1; index++) connectRows(rows[index], rows[index + 1], random)

  for (const row of rows) {
    for (const node of row) node.type = chooseType(node, random)
    const localFloor = (row[0].floor - 1) % 10 + 1
    // Every realm offers a visible early mystery and a merchant, but the
    // connected routes determine which of those rooms the player can reach.
    if (localFloor === 2) {
      if (!row.some(node => node.type === 'event')) pick(row, random).type = 'event'
      if (!row.some(node => node.type === 'battle')) pick(row, random).type = 'battle'
    }
    if (localFloor === 3 && !row.some(node => node.type === 'shop')) pick(row, random).type = 'shop'
    for (const node of row) node.id = `f${node.floor}-l${node.lane}-${node.type}`
  }

  const nodes = rows.flatMap(row => row.map(node => {
    const act = Math.floor((node.floor - 1) / 10) + 1
    const localFloor = (node.floor - 1) % 10
    const [location, locationTh] = LOCATIONS[act - 1][localFloor]
    const title = row.length > 1 ? ROOM_TITLES[node.type]?.[node.lane] : null
    const description = node.floor === 30
      ? ['Face the Tenfold King. Write the final page of your legend.', 'เผชิญราชาทศพักตร์ จารึกหน้าสุดท้ายของตำนาน']
      : DESCRIPTIONS[node.type]
    return {
      id: node.id, floor: node.floor, act, lane: node.lane, type: node.type,
      name: title ? `${location} · ${title[0]}` : location,
      nameTh: title ? `${locationTh} · ${title[1]}` : locationTh,
      description: description[0], descriptionTh: description[1],
      next: node.children.map(child => child.id),
    }
  }))
  return { version: 1, seed: normalizedSeed, nodes }
}

/** Null means the campaign entrance; an unknown node never unlocks a row. */
export function getConnectedNodes(graph, currentNode) {
  if (!graph || !Array.isArray(graph.nodes)) return []
  if (!currentNode) return graph.nodes.filter(node => node.floor === 1)
  const id = typeof currentNode === 'string' ? currentNode : currentNode.id
  const node = graph.nodes.find(candidate => candidate.id === id)
  if (!node || !Array.isArray(node.next)) return []
  const byId = new Map(graph.nodes.map(candidate => [candidate.id, candidate]))
  return node.next.map(next => byId.get(next)).filter(Boolean)
}
