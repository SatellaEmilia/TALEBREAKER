/**
 * Immutable, JSON-serializable deck-building rules. Cards in deck/piles are
 * instances: { uid, id, upgraded }. Definitions live in CARDS; getCard resolves
 * upgrade values. An enemy target is its array index or uid. No timers or DOM.
 */

const card = (id, name, nameTh, type, cost, description, descriptionTh, values = {}) => ({
  id, name, nameTh, type, cost, description, descriptionTh,
  rarity: 'common', target: type === 'attack' ? 'enemy' : 'self', ...values,
})

export const CARDS = Object.freeze({
  strike: card('strike', 'Wind Strike', 'หมัดวายุ', 'attack', 1, 'Deal 6 damage.', 'สร้างความเสียหาย 6 หน่วย', { damage: 6, upgrade: { damage: 9 }, icon: 'sword', art: 'strike' }),
  guard: card('guard', 'Sacred Guard', 'พิทักษ์กาย', 'skill', 1, 'Gain 5 Block.', 'ได้รับเกราะ 5 หน่วย', { block: 5, upgrade: { block: 8 }, icon: 'shield', art: 'guard' }),
  cloudstep: card('cloudstep', 'Cloud Step', 'เหยียบเมฆา', 'skill', 0, 'Gain 3 Block. Draw 1 card.', 'ได้รับเกราะ 3 หน่วย จั่วไพ่ 1 ใบ', { block: 3, draw: 1, upgrade: { block: 5 }, icon: 'wind', art: 'cloudstep' }),
  staff: card('staff', 'Celestial Staff', 'คทาทิพย์', 'attack', 2, 'Deal 13 damage.', 'สร้างความเสียหาย 13 หน่วย', { damage: 13, upgrade: { damage: 18 }, rarity: 'uncommon', icon: 'sword', art: 'staff' }),
  gale: card('gale', 'Twin Gales', 'ทวิพายุ', 'attack', 1, 'Deal 4 damage twice.', 'สร้างความเสียหาย 4 หน่วย 2 ครั้ง', { damage: 4, hits: 2, upgrade: { damage: 6 }, icon: 'wind', art: 'strike' }),
  tempest: card('tempest', 'Sky Tempest', 'พายุสวรรค์', 'attack', 2, 'Deal 10 damage to ALL enemies.', 'สร้างความเสียหาย 10 หน่วยแก่ศัตรูทั้งหมด', { damage: 10, target: 'all', upgrade: { damage: 14 }, rarity: 'rare', icon: 'wind', art: 'cloudstep' }),
  battlecry: card('battlecry', 'Warrior’s Vow', 'สัตย์วานร', 'power', 1, 'Gain 2 Strength for this battle. Exhaust.', 'ได้รับพลังโจมตี 2 หน่วยตลอดการต่อสู้ ใช้แล้วพักไพ่', { strength: 2, exhaust: true, upgrade: { strength: 3 }, rarity: 'uncommon', icon: 'flame', art: 'staff' }),
  lullaby: card('lullaby', 'Enchanted Melody', 'มนต์ขลุ่ย', 'skill', 1, 'Apply 2 Weak. Draw 1 card.', 'ทำให้ศัตรูอ่อนแรง 2 เทิร์น จั่วไพ่ 1 ใบ', { weak: 2, draw: 1, target: 'enemy', upgrade: { weak: 3, draw: 2 }, icon: 'music', art: 'lullaby' }),
  flame: card('flame', 'Sacred Flame', 'อัคคีทิพย์', 'attack', 1, 'Deal 7 damage. Apply 3 Burn.', 'สร้างความเสียหาย 7 หน่วย เผาไหม้ 3 หน่วย', { damage: 7, poison: 3, upgrade: { damage: 10, poison: 4 }, rarity: 'uncommon', icon: 'flame', art: 'flame' }),
  aegis: card('aegis', 'Lotus Aegis', 'เกราะบัวแก้ว', 'skill', 2, 'Gain 14 Block.', 'ได้รับเกราะ 14 หน่วย', { block: 14, upgrade: { block: 20 }, rarity: 'uncommon', icon: 'shield', art: 'guard' }),
  blessing: card('blessing', 'Gift of the Sun', 'พรสุริยา', 'skill', 0, 'Gain 1 Energy. Exhaust.', 'ได้รับพลังงาน 1 หน่วย ใช้แล้วพักไพ่', { energy: 1, exhaust: true, upgrade: { energy: 2 }, rarity: 'rare', icon: 'sun', art: 'flame' }),
  leap: card('leap', 'Heavenly Leap', 'ทะยานฟ้า', 'skill', 1, 'Gain 6 Block. Draw 2 cards.', 'ได้รับเกราะ 6 หน่วย จั่วไพ่ 2 ใบ', { block: 6, draw: 2, upgrade: { block: 9 }, rarity: 'uncommon', icon: 'wind', art: 'cloudstep' }),
  renewal: card('renewal', 'Forest Remedy', 'โอสถพนา', 'skill', 1, 'Restore 5 HP. Exhaust.', 'ฟื้นฟูพลังชีวิต 5 หน่วย ใช้แล้วพักไพ่', { heal: 5, exhaust: true, upgrade: { heal: 8 }, rarity: 'uncommon', icon: 'heart', art: 'guard' }),
  thousand: card('thousand', 'Thousand Hands', 'พันกรวานร', 'attack', 2, 'Deal 5 damage three times.', 'สร้างความเสียหาย 5 หน่วย 3 ครั้ง', { damage: 5, hits: 3, upgrade: { damage: 7 }, rarity: 'rare', icon: 'sword', art: 'staff' }),
  moonblade: card('moonblade', 'Crescent Fang', 'เขี้ยวจันทรา', 'attack', 1, 'Deal 8 damage. Apply 2 Vulnerable.', 'สร้างความเสียหาย 8 หน่วย ศัตรูเปราะบาง 2 เทิร์น', { damage: 8, vulnerable: 2, upgrade: { damage: 11, vulnerable: 3 }, rarity: 'uncommon', icon: 'moon', art: 'strike' }),
})

export function getCard(instance) {
  const definition = CARDS[typeof instance === 'string' ? instance : instance?.id]
  if (!definition) return null
  const upgraded = Boolean(instance?.upgraded)
  const resolved = { ...definition, ...(upgraded ? definition.upgrade : {}), upgraded }
  if (upgraded) {
    resolved.name += ' +'
    resolved.nameTh += ' +'
    // Descriptions are regenerated from values, so upgraded cards remain honest.
    const en = []; const th = []
    if (resolved.damage) {
      en.push(`Deal ${resolved.damage} damage${resolved.hits ? ` ${resolved.hits} times` : ''}${resolved.target === 'all' ? ' to ALL enemies' : ''}.`)
      th.push(`สร้างความเสียหาย ${resolved.damage} หน่วย${resolved.hits ? ` ${resolved.hits} ครั้ง` : ''}${resolved.target === 'all' ? 'แก่ศัตรูทั้งหมด' : ''}`)
    }
    if (resolved.block) { en.push(`Gain ${resolved.block} Block.`); th.push(`ได้รับเกราะ ${resolved.block} หน่วย`) }
    if (resolved.strength) { en.push(`Gain ${resolved.strength} Strength for this battle.`); th.push(`ได้รับพลังโจมตี ${resolved.strength} หน่วยตลอดการต่อสู้`) }
    if (resolved.weak) { en.push(`Apply ${resolved.weak} Weak.`); th.push(`ทำให้ศัตรูอ่อนแรง ${resolved.weak} เทิร์น`) }
    if (resolved.vulnerable) { en.push(`Apply ${resolved.vulnerable} Vulnerable.`); th.push(`ศัตรูเปราะบาง ${resolved.vulnerable} เทิร์น`) }
    if (resolved.poison) { en.push(`Apply ${resolved.poison} Burn.`); th.push(`เผาไหม้ ${resolved.poison} หน่วย`) }
    if (resolved.draw) { en.push(`Draw ${resolved.draw} card${resolved.draw > 1 ? 's' : ''}.`); th.push(`จั่วไพ่ ${resolved.draw} ใบ`) }
    if (resolved.energy) { en.push(`Gain ${resolved.energy} Energy.`); th.push(`ได้รับพลังงาน ${resolved.energy} หน่วย`) }
    if (resolved.heal) { en.push(`Restore ${resolved.heal} HP.`); th.push(`ฟื้นฟูพลังชีวิต ${resolved.heal} หน่วย`) }
    if (resolved.exhaust) { en.push('Exhaust.'); th.push('ใช้แล้วพักไพ่') }
    resolved.description = en.join(' '); resolved.descriptionTh = th.join(' ')
  }
  return resolved
}

export const ENEMIES = Object.freeze({
  rakshasa: { id: 'rakshasa', name: 'Forest Yaksha', nameTh: 'ยักษ์พิทักษ์พนา', hp: 24, art: 'yaksha', pattern: [{ type: 'attack', damage: 6 }, { type: 'defend', block: 7 }, { type: 'attack', damage: 9 }] },
  shadow: { id: 'shadow', name: 'Shadow Wraith', nameTh: 'เงามายา', hp: 23, art: 'wraith', pattern: [{ type: 'attack', damage: 5 }, { type: 'debuff', weak: 2 }, { type: 'attack', damage: 9 }] },
  naga: { id: 'naga', name: 'Jade Naga', nameTh: 'นาคามรกต', hp: 34, art: 'naga', pattern: [{ type: 'defend', block: 9 }, { type: 'attack', damage: 11 }, { type: 'attack', damage: 8 }] },
  guardian: { id: 'guardian', name: 'Obsidian Guardian', nameTh: 'ยักษ์ศิลา', hp: 58, art: 'yaksha', pattern: [{ type: 'attack', damage: 10 }, { type: 'buff', strength: 2, block: 8 }, { type: 'attack', damage: 14 }] },
  sovereign: { id: 'sovereign', name: 'The Tenfold King', nameTh: 'ราชาทศพักตร์', hp: 108, art: 'boss', pattern: [{ type: 'attack', damage: 13 }, { type: 'buff', strength: 3, block: 10 }, { type: 'attack', damage: 8, hits: 2 }, { type: 'debuff', weak: 2, damage: 6 }] },
})

const node = (floor, type, name, nameTh, description, descriptionTh) => ({ id: `f${floor}-${type}`, floor, type, name, nameTh, description, descriptionTh })
export const MAP_NODES = Object.freeze([
  node(1, 'battle', 'The Emerald Gate', 'ประตูมรกต', 'A guardian bars your path.', 'ผู้พิทักษ์ขวางทางอยู่'),
  node(2, 'battle', 'Whispering Woods', 'พนากระซิบ', 'Defeat a shadow and claim a new card.', 'ปราบเงามายาและรับไพ่ใหม่'),
  node(2, 'event', 'The Lost Manuscript', 'คัมภีร์ที่สาบสูญ', 'A mysterious page holds a choice.', 'หน้าคัมภีร์ปริศนารอให้เลือก'),
  node(2, 'shop', 'Moonlit Bazaar', 'ตลาดจันทรา', 'Spend gold to strengthen your deck.', 'ใช้ทองเสริมพลังให้สำรับ'),
  node(3, 'battle', 'Jade Crossing', 'สะพานนาคา', 'A jade naga guards the crossing.', 'นาคามรกตเฝ้าสะพาน'),
  node(3, 'elite', 'The Stone Sentinel', 'ผู้เฝ้าศิลา', 'A stronger guardian. Greater rewards.', 'ผู้พิทักษ์ทรงพลังและรางวัลที่มากขึ้น'),
  node(3, 'camp', 'Sanctuary of Stars', 'อาศรมดารา', 'Rest or permanently upgrade a card.', 'พักฟื้นหรืออัปเกรดไพ่ถาวร'),
  node(4, 'event', 'The Golden Grove', 'สวนสุวรรณ', 'Choose a blessing from the forest.', 'เลือกพรจากพงไพร'),
  node(4, 'battle', 'Twin Shadows', 'เงาคู่', 'Two foes stand between you and the summit.', 'ศัตรูสองตนขวางเส้นทาง'),
  node(4, 'shop', 'Wandering Merchant', 'พ่อค้าเร่', 'Rare techniques await.', 'วิชาหายากรออยู่'),
  node(5, 'elite', 'Obsidian Ascent', 'ทางขึ้นทมิฬ', 'Face an empowered stone guardian.', 'เผชิญยักษ์ศิลาที่แข็งแกร่งขึ้น'),
  node(5, 'battle', 'The Last Watch', 'ด่านสุดท้าย', 'A naga and wraith guard the palace.', 'นาคาและเงามายาเฝ้าวัง'),
  node(5, 'camp', 'Lotus Retreat', 'ศาลาบัว', 'Prepare for the final climb.', 'เตรียมพร้อมก่อนขึ้นยอดเขา'),
  node(6, 'camp', 'A Breath Before Dawn', 'พักก่อนรุ่งสาง', 'Recover or refine your strongest card.', 'ฟื้นพลังหรืออัปเกรดไพ่ที่ทรงพลังที่สุด'),
  node(6, 'event', 'A Celestial Gift', 'ของขวัญจากฟ้า', 'One last boon before the throne.', 'พรสุดท้ายก่อนถึงบัลลังก์'),
  node(6, 'shop', 'The Final Bazaar', 'ตลาดสุดท้าย', 'Spend your remaining gold wisely.', 'เลือกใช้ทองที่เหลือ'),
  node(7, 'boss', 'The Tenfold Throne', 'บัลลังก์ทศพักตร์', 'Overcome the Tenfold King.', 'พิชิตราชาทศพักตร์'),
])

const emptyStatuses = () => ({ strength: 0, weak: 0, vulnerable: 0, poison: 0 })
const rewardPool = Object.keys(CARDS).filter(id => !['strike', 'guard', 'staff', 'cloudstep'].includes(id))
const starter = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'staff', 'cloudstep']

function seedNumber(seed) {
  if (typeof seed === 'number') return seed >>> 0 || 1
  let hash = 2166136261
  for (const char of String(seed ?? Date.now())) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return hash >>> 0 || 1
}
function random(s) {
  s.rng = (Math.imul(1664525, s.rng) + 1013904223) >>> 0
  return s.rng / 4294967296
}
function shuffle(s, values) {
  const result = values.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1)); [result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
function instance(s, id) { return { uid: `c${s.nextUid++}`, id, upgraded: false } }
function log(s, message) { s.log = [...s.log, message].slice(-40) }
function effect(s, type, amount = 0, target = null, cardId = null, targets = []) {
  s.effectCount += 1
  s.lastEffect = { id: s.effectCount, type, amount, target, cardId, targets }
}
function draw(s, count) {
  for (let i = 0; i < count && s.hand.length < 10; i++) {
    if (!s.drawPile.length && s.discard.length) {
      s.drawPile = shuffle(s, s.discard); s.discard = []
      log(s, 'The discard pile returns to your draw pile.')
    }
    if (!s.drawPile.length) break
    s.hand.push(s.drawPile.pop())
  }
}
function damageValue(base, attacker, defender) {
  return Math.max(0, Math.floor((base + (attacker.strength || 0)) * (attacker.weak > 0 ? 0.75 : 1) * (defender.vulnerable > 0 ? 1.5 : 1)))
}
function hurt(target, amount) {
  const absorbed = Math.min(target.block, amount)
  target.block -= absorbed
  const dealt = Math.min(target.hp, amount - absorbed)
  target.hp -= dealt
  return dealt
}

export function getIntent(enemy) {
  if (!enemy || enemy.hp <= 0) return { type: 'dead', damage: 0, block: 0, label: 'Defeated', labelTh: 'ปราบแล้ว', icon: 'check' }
  const template = ENEMIES[enemy.id] || ENEMIES.rakshasa
  const base = template.pattern[(enemy.intentIndex || 0) % template.pattern.length]
  const statuses = enemy.statuses || emptyStatuses()
  const damage = base.damage ? damageValue(base.damage, statuses, {}) : 0
  const result = { ...base, damage, hits: base.hits || 1, block: base.block || 0 }
  if (base.type === 'attack') Object.assign(result, { label: `Attack ${damage}${base.hits ? ` × ${base.hits}` : ''}`, labelTh: `โจมตี ${damage}${base.hits ? ` × ${base.hits}` : ''}`, icon: 'sword' })
  if (base.type === 'defend') Object.assign(result, { label: `Guard ${base.block}`, labelTh: `เกราะ ${base.block}`, icon: 'shield' })
  if (base.type === 'buff') Object.assign(result, { label: `Empower +${base.strength}${base.block ? ` · Guard ${base.block}` : ''}`, labelTh: `เพิ่มพลัง +${base.strength}${base.block ? ` · เกราะ ${base.block}` : ''}`, icon: 'flame' })
  if (base.type === 'debuff') Object.assign(result, { label: `${damage ? `Attack ${damage} · ` : ''}Weaken ${base.weak}`, labelTh: `${damage ? `โจมตี ${damage} · ` : ''}อ่อนแรง ${base.weak}`, icon: 'eye' })
  return result
}

export function getAvailableNodes(s) {
  if (s.phase !== 'map') return []
  return MAP_NODES.filter(n => n.floor === s.floor + 1)
}

function makeEnemy(s, id, scale = 0) {
  const source = ENEMIES[id]
  return { uid: `e${s.nextUid++}`, id, name: source.name, nameTh: source.nameTh, art: source.art, hp: source.hp + scale, maxHp: source.hp + scale, block: 0, statuses: emptyStatuses(), intentIndex: 0 }
}
function beginBattle(s, type) {
  s.phase = 'battle'; s.turn = 1; s.block = s.relics?.includes('immortalSpirit') ? 3 : 0; s.energy = s.maxEnergy
  s.statuses = emptyStatuses(); s.hand = []; s.discard = []; s.exhaust = []
  s.drawPile = shuffle(s, s.deck.map(c => ({ ...c })))
  if (type === 'boss') s.enemies = [makeEnemy(s, 'sovereign')]
  else if (type === 'elite') s.enemies = [makeEnemy(s, 'guardian', s.floor >= 5 ? 10 : 0)]
  else if (s.floor === 1) s.enemies = [makeEnemy(s, 'rakshasa')]
  else if (s.floor === 2) s.enemies = [makeEnemy(s, 'shadow')]
  else if (s.floor === 3) s.enemies = [makeEnemy(s, 'naga')]
  else if (s.floor === 4) s.enemies = [makeEnemy(s, 'shadow'), makeEnemy(s, 'rakshasa', -4)]
  else s.enemies = [makeEnemy(s, 'naga'), makeEnemy(s, 'shadow')]
  draw(s, 5)
  log(s, `Floor ${s.floor}: ${MAP_NODES.find(n => n.id === s.currentNode)?.name || 'A new battle'}.`)
  if (s.block) log(s, 'Immortal Spirit grants 3 Block at the start of battle.')
  effect(s, 'battle')
}

export function createRun(seed) {
  const actualSeed = seed ?? Date.now()
  const s = {
    version: 1, seed: actualSeed, rng: seedNumber(actualSeed), nextUid: 1,
    phase: 'battle', floor: 1, currentNode: 'f1-battle', path: ['f1-battle'],
    hp: 72, maxHp: 72, block: 0, energy: 3, maxEnergy: 3, gold: 80,
    deck: [], drawPile: [], hand: [], discard: [], exhaust: [], enemies: [],
    statuses: emptyStatuses(), relics: ['immortalSpirit'], turn: 1, rewardCards: [], rewardGold: 0,
    shopItems: [], event: null, log: [], lastEffect: null, effectCount: 0,
    stats: { cardsPlayed: 0, battlesWon: 0, damageDealt: 0, goldEarned: 0 },
  }
  s.deck = starter.map(id => instance(s, id))
  beginBattle(s, 'battle')
  // The opening hand teaches attack, defense, and free card draw every run.
  const openingIds = ['strike', 'guard', 'staff', 'cloudstep', 'strike']
  const pool = [...s.hand, ...s.drawPile]
  s.hand = openingIds.map(id => pool.splice(pool.findIndex(c => c.id === id), 1)[0])
  s.drawPile = shuffle(s, pool)
  return s
}

function finishBattle(s) {
  if (s.hp <= 0) {
    s.phase = 'defeat'; log(s, 'Your journey ends here. A new legend awaits.'); effect(s, 'defeat'); return true
  }
  if (s.enemies.some(e => e.hp > 0)) return false
  s.stats.battlesWon += 1
  if (s.floor === 7) {
    s.phase = 'victory'; log(s, 'The Tenfold King falls. Your legend is written.'); effect(s, 'victory'); return true
  }
  const elite = s.currentNode.endsWith('-elite')
  const gold = elite ? 45 : 25
  s.gold += gold; s.stats.goldEarned += gold; s.rewardGold = gold
  s.rewardCards = shuffle(s, rewardPool).slice(0, 3)
  s.phase = 'reward'; s.block = 0
  log(s, `Battle won! Gained ${gold} gold. Choose a new technique.`)
  effect(s, 'reward', gold)
  return true
}

function leaveRoom(s) {
  s.phase = 'map'; s.rewardCards = []; s.shopItems = []; s.event = null
  s.block = 0; s.enemies = []; s.hand = []; s.drawPile = []; s.discard = []; s.exhaust = []
  effect(s, 'map')
}

function eventChoices(s) {
  return {
    name: s.floor === 2 ? 'The Lost Manuscript' : s.floor === 4 ? 'The Golden Grove' : 'A Celestial Gift',
    nameTh: s.floor === 2 ? 'คัมภีร์ที่สาบสูญ' : s.floor === 4 ? 'สวนสุวรรณ' : 'ของขวัญจากฟ้า',
    description: 'A golden leaf drifts into your hand. Its ink moves like a living thing. What will you ask of the old magic?',
    descriptionTh: 'ใบไม้สีทองลอยลงบนฝ่ามือ หมึกไหวราวกับมีชีวิต เจ้าจะขอสิ่งใดจากมนต์โบราณ?',
    choices: [
      { id: 'wisdom', name: 'Read the forbidden verse', nameTh: 'อ่านโศลกต้องห้าม', description: 'Lose 6 HP. Gain Thousand Hands.', descriptionTh: 'เสียพลังชีวิต 6 หน่วย ได้รับไพ่พันกรวานร', disabled: s.hp <= 6 },
      { id: 'vitality', name: 'Accept the forest’s blessing', nameTh: 'รับพรแห่งพงไพร', description: 'Restore 14 HP.', descriptionTh: 'ฟื้นฟูพลังชีวิต 14 หน่วย' },
      { id: 'fortune', name: 'Follow the golden leaf', nameTh: 'ตามใบไม้สีทอง', description: 'Gain 35 gold.', descriptionTh: 'ได้รับทอง 35 เหรียญ' },
    ],
  }
}

export function gameReducer(state, action) {
  if (!state) return createRun()
  if (!action || typeof action.type !== 'string') return state
  if (action.type === 'RESTART') return createRun(action.seed)
  // Keep JSON persistence compatible across browsers; no Maps, Sets, or functions.
  const s = JSON.parse(JSON.stringify(state))
  if (action.type === 'PLAY_CARD') {
    if (s.phase !== 'battle' || !Number.isInteger(action.index) || !s.hand[action.index]) return state
    const ownedCard = s.hand[action.index]; const c = getCard(ownedCard)
    if (s.energy < c.cost) return state
    const living = s.enemies.filter(e => e.hp > 0)
    let target = typeof action.target === 'number' ? s.enemies[action.target] : s.enemies.find(e => e.uid === action.target)
    if (action.target == null) target = living[0]
    if (c.target === 'enemy' && (!target || target.hp <= 0)) return state
    s.hand.splice(action.index, 1); s.energy -= c.cost; s.stats.cardsPlayed += 1
    let total = 0
    const damageByTarget = []
    const targets = c.target === 'all' ? living : target ? [target] : []
    if (c.damage) {
      for (const enemy of targets) {
        let enemyDamage = 0
        for (let hit = 0; hit < (c.hits || 1) && enemy.hp > 0; hit++) {
          enemyDamage += hurt(enemy, damageValue(c.damage, s.statuses, enemy.statuses))
        }
        total += enemyDamage
        damageByTarget.push({ uid: enemy.uid, amount: enemyDamage })
      }
      s.stats.damageDealt += total
    }
    if (c.block) s.block += c.block
    if (c.strength) s.statuses.strength += c.strength
    if (c.energy) s.energy += c.energy
    if (c.heal) s.hp = Math.min(s.maxHp, s.hp + c.heal)
    for (const enemy of targets) {
      if (enemy.hp <= 0) continue
      if (c.weak) enemy.statuses.weak += c.weak
      if (c.vulnerable) enemy.statuses.vulnerable += c.vulnerable
      if (c.poison) enemy.statuses.poison += c.poison
    }
    if (c.draw) draw(s, c.draw)
    // A card is in play while resolving: it cannot draw itself from discard.
    ;(c.exhaust ? s.exhaust : s.discard).push(ownedCard)
    log(s, `${c.name}${total ? ` deals ${total} damage` : c.block ? ` grants ${c.block} Block` : c.heal ? ` restores ${c.heal} HP` : ' played'}.`)
    effect(s, c.damage ? 'attack' : c.block ? 'block' : c.heal ? 'heal' : 'power', total || c.block || c.heal || c.strength || 0, c.target === 'self' ? 'player' : target?.uid ?? null, c.id, damageByTarget)
    finishBattle(s)
    return s
  }

  if (action.type === 'END_TURN') {
    if (s.phase !== 'battle') return state
    s.discard.push(...s.hand); s.hand = []
    // Existing debuffs expire after the player's turn. Fresh enemy debuffs
    // below keep their full duration for the following player turns.
    if (s.statuses.weak > 0) s.statuses.weak -= 1
    if (s.statuses.vulnerable > 0) s.statuses.vulnerable -= 1
    // Burn bypasses Block and decays by one at the beginning of an enemy turn.
    for (const enemy of s.enemies.filter(e => e.hp > 0)) {
      if (enemy.statuses.poison > 0) {
        const burn = Math.min(enemy.hp, enemy.statuses.poison)
        enemy.hp -= burn; enemy.statuses.poison -= 1; s.stats.damageDealt += burn
        log(s, `${enemy.name} takes ${burn} Burn damage.`)
      }
    }
    if (finishBattle(s)) return s
    let totalDamage = 0
    for (const enemy of s.enemies.filter(e => e.hp > 0)) {
      const intent = getIntent(enemy)
      enemy.block = 0
      if (intent.damage) {
        const template = ENEMIES[enemy.id].pattern[enemy.intentIndex % ENEMIES[enemy.id].pattern.length]
        let dealt = 0
        for (let hit = 0; hit < intent.hits; hit++) dealt += hurt(s, damageValue(template.damage, enemy.statuses, s.statuses))
        totalDamage += dealt
        log(s, `${enemy.name} attacks for ${dealt} damage.`)
      }
      if (s.hp <= 0) { finishBattle(s); return s }
      if (intent.block) enemy.block = intent.block
      if (intent.strength) enemy.statuses.strength += intent.strength
      if (intent.weak) s.statuses.weak += intent.weak
      if (enemy.statuses.weak) enemy.statuses.weak -= 1
      if (enemy.statuses.vulnerable) enemy.statuses.vulnerable -= 1
      enemy.intentIndex += 1
    }
    s.turn += 1; s.block = 0; s.energy = s.maxEnergy; draw(s, 5)
    log(s, `Turn ${s.turn}. Energy restored.`)
    effect(s, 'enemyAttack', totalDamage, 'player')
    return s
  }

  if (action.type === 'CHOOSE_REWARD') {
    if (s.phase !== 'reward' || !s.rewardCards.includes(action.cardId)) return state
    s.deck.push(instance(s, action.cardId)); log(s, `Added ${CARDS[action.cardId].name} to your deck.`)
    leaveRoom(s); return s
  }
  if (action.type === 'SKIP_REWARD') {
    if (s.phase !== 'reward') return state
    leaveRoom(s); return s
  }
  if (action.type === 'CHOOSE_NODE') {
    if (s.phase !== 'map') return state
    const chosen = getAvailableNodes(s).find(n => n.id === action.nodeId)
    if (!chosen) return state
    s.floor = chosen.floor; s.currentNode = chosen.id; s.path.push(chosen.id)
    if (['battle', 'elite', 'boss'].includes(chosen.type)) beginBattle(s, chosen.type)
    else {
      s.phase = chosen.type; log(s, `Floor ${s.floor}: ${chosen.name}.`)
      if (chosen.type === 'shop') s.shopItems = shuffle(s, rewardPool).slice(0, 3).map(cardId => ({ cardId, price: CARDS[cardId].rarity === 'rare' ? 70 : CARDS[cardId].rarity === 'uncommon' ? 45 : 30, sold: false }))
      if (chosen.type === 'event') s.event = eventChoices(s)
      effect(s, chosen.type)
    }
    return s
  }
  if (action.type === 'CAMP_HEAL') {
    if (s.phase !== 'camp') return state
    const heal = Math.min(s.maxHp - s.hp, Math.round(s.maxHp * 0.3)); s.hp += heal
    log(s, `Restored ${heal} HP at the sanctuary.`); leaveRoom(s); return s
  }
  if (action.type === 'CAMP_UPGRADE') {
    if (s.phase !== 'camp') return state
    const selected = action.cardUid ? s.deck.find(c => c.uid === action.cardUid) : s.deck.find(c => !c.upgraded)
    if (!selected || selected.upgraded) return state
    selected.upgraded = true; log(s, `Upgraded ${CARDS[selected.id].name}.`); leaveRoom(s); return s
  }
  if (action.type === 'EVENT_CHOICE') {
    if (s.phase !== 'event') return state
    const choice = action.choiceId ?? action.choice
    if (choice === 'wisdom' && s.hp > 6) { s.hp -= 6; s.deck.push(instance(s, 'thousand')); log(s, 'The forbidden verse teaches Thousand Hands. Lost 6 HP.') }
    else if (choice === 'vitality') { s.hp = Math.min(s.maxHp, s.hp + 14); log(s, 'The forest restores 14 HP.') }
    else if (choice === 'fortune') { s.gold += 35; s.stats.goldEarned += 35; log(s, 'The golden leaf leads to 35 gold.') }
    else return state
    leaveRoom(s); return s
  }
  if (action.type === 'BUY_CARD') {
    if (s.phase !== 'shop') return state
    const item = s.shopItems.find(i => i.cardId === action.cardId)
    if (!item || item.sold || s.gold < item.price) return state
    s.gold -= item.price; item.sold = true; s.deck.push(instance(s, item.cardId))
    log(s, `Bought ${CARDS[item.cardId].name} for ${item.price} gold.`); effect(s, 'purchase', item.price); return s
  }
  if (action.type === 'LEAVE') {
    if (!['shop', 'event', 'camp'].includes(s.phase)) return state
    leaveRoom(s); return s
  }
  return state
}
