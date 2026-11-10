/**
 * Immutable, JSON-serializable deck-building rules. Cards in deck/piles are
 * instances: { uid, id, upgraded }. Definitions live in CARDS; getCard resolves
 * upgrade values. An enemy target is its array index or uid. No timers or DOM.
 */
import { CLASS_CARDS } from './class-cards.js'

const card = (id, name, nameTh, type, cost, description, descriptionTh, values = {}) => ({
  id, name, nameTh, type, cost, description, descriptionTh,
  rarity: 'common', target: type === 'attack' ? 'enemy' : 'self', ...values,
})

const HANUMAN_CARDS = {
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
  sunlance: card('sunlance', 'Spear of Dawn', 'หอกอรุณ', 'attack', 1, 'Deal 10 damage. Apply 1 Weak.', 'สร้างความเสียหาย 10 หน่วย ทำให้ศัตรูอ่อนแรง 1 เทิร์น', { damage: 10, weak: 1, upgrade: { damage: 14 }, rarity: 'uncommon', icon: 'sun', art: 'staff' }),
  tidecut: card('tidecut', 'Tidebreaker', 'ผ่าคลื่น', 'attack', 1, 'Deal 7 damage. Gain 4 Block.', 'สร้างความเสียหาย 7 หน่วย ได้รับเกราะ 4 หน่วย', { damage: 7, block: 4, upgrade: { damage: 10, block: 6 }, icon: 'sword', art: 'strike' }),
  lotusbreath: card('lotusbreath', 'Breath of the Lotus', 'ลมหายใจบัว', 'skill', 1, 'Gain 7 Block. Restore 3 HP. Exhaust.', 'ได้รับเกราะ 7 หน่วย ฟื้นชีวิต 3 หน่วย ใช้แล้วพักไพ่', { block: 7, heal: 3, exhaust: true, upgrade: { block: 10, heal: 5 }, icon: 'heart', art: 'guard' }),
  garuda: card('garuda', 'Garuda Descent', 'ครุฑโฉบ', 'attack', 3, 'Deal 28 damage. Apply 2 Vulnerable.', 'สร้างความเสียหาย 28 หน่วย ศัตรูเปราะบาง 2 เทิร์น', { damage: 28, vulnerable: 2, upgrade: { damage: 36 }, rarity: 'rare', icon: 'sword', art: 'staff' }),
  nagasong: card('nagasong', 'Song of the Deep', 'เพลงนาคา', 'skill', 1, 'Apply 2 Weak to ALL enemies. Draw 1 card.', 'ทำให้ศัตรูทั้งหมดอ่อนแรง 2 เทิร์น จั่วไพ่ 1 ใบ', { weak: 2, draw: 1, target: 'all', upgrade: { weak: 3, draw: 2 }, rarity: 'uncommon', icon: 'music', art: 'lullaby' }),
  mirrorward: card('mirrorward', 'Moonlit Reflection', 'เงาจันทรา', 'skill', 1, 'Gain 7 Block. Apply 1 Weak to an enemy.', 'ได้รับเกราะ 7 หน่วย ทำให้ศัตรูหนึ่งตนอ่อนแรง 1 เทิร์น', { block: 7, weak: 1, target: 'enemy', upgrade: { block: 10, weak: 2 }, icon: 'moon', art: 'guard' }),
  meteorshower: card('meteorshower', 'Rain of Stars', 'ฝนดาวเพลิง', 'attack', 2, 'Deal 5 damage twice to ALL enemies. Apply 2 Burn.', 'สร้างความเสียหาย 5 หน่วย 2 ครั้งแก่ศัตรูทั้งหมด เผาไหม้ 2 หน่วย', { damage: 5, hits: 2, poison: 2, target: 'all', upgrade: { damage: 7, poison: 3 }, rarity: 'rare', icon: 'flame', art: 'flame' }),
  oceanboon: card('oceanboon', 'Pearl of Insight', 'ไข่มุกปัญญา', 'skill', 0, 'Draw 2 cards. Exhaust.', 'จั่วไพ่ 2 ใบ ใช้แล้วพักไพ่', { draw: 2, exhaust: true, upgrade: { draw: 3 }, icon: 'moon', art: 'lullaby' }),
  royalmandate: card('royalmandate', 'Oath of the Vanguard', 'สัตย์ทัพหน้า', 'power', 2, 'Gain 3 Strength and 8 Block. Exhaust.', 'ได้รับพลังโจมตี 3 หน่วยและเกราะ 8 หน่วย ใช้แล้วพักไพ่', { strength: 3, block: 8, exhaust: true, upgrade: { strength: 4, block: 12 }, rarity: 'rare', icon: 'flame', art: 'staff' }),
  vayuform: card('vayuform', 'Form of the Wind', 'กายวายุ', 'skill', 1, 'Gain 8 Block and 1 Energy. Exhaust.', 'ได้รับเกราะ 8 หน่วยและพลังงาน 1 หน่วย ใช้แล้วพักไพ่', { block: 8, energy: 1, exhaust: true, upgrade: { block: 12, energy: 2 }, rarity: 'uncommon', icon: 'wind', art: 'cloudstep' }),
  serpentvenom: card('serpentvenom', 'Serpent’s Ember', 'พิษอัคคีนาคา', 'skill', 1, 'Apply 6 Burn to an enemy.', 'ทำให้ศัตรูหนึ่งตนเผาไหม้ 6 หน่วย', { poison: 6, target: 'enemy', upgrade: { poison: 9 }, rarity: 'uncommon', icon: 'flame', art: 'flame' }),
  blazingarc: card('blazingarc', 'Crimson Horizon', 'ขอบฟ้าสีชาด', 'attack', 1, 'Deal 5 damage to ALL enemies. Apply 1 Vulnerable.', 'สร้างความเสียหาย 5 หน่วยแก่ศัตรูทั้งหมด ทำให้เปราะบาง 1 เทิร์น', { damage: 5, vulnerable: 1, target: 'all', upgrade: { damage: 8, vulnerable: 2 }, rarity: 'uncommon', icon: 'flame', art: 'strike' }),
  diamondfist: card('diamondfist', 'Diamond Fist', 'หมัดเพชร', 'attack', 2, 'Deal 20 damage. Apply 1 Weak.', 'สร้างความเสียหาย 20 หน่วย ทำให้ศัตรูอ่อนแรง 1 เทิร์น', { damage: 20, weak: 1, upgrade: { damage: 27, weak: 2 }, rarity: 'uncommon', icon: 'sword', art: 'staff' }),
  moonprayer: card('moonprayer', 'Prayer to the Moon', 'คำขอใต้จันทร์', 'skill', 1, 'Restore 8 HP. Draw 1 card. Exhaust.', 'ฟื้นชีวิต 8 หน่วย จั่วไพ่ 1 ใบ ใช้แล้วพักไพ่', { heal: 8, draw: 1, exhaust: true, upgrade: { heal: 12, draw: 2 }, rarity: 'rare', icon: 'heart', art: 'lullaby' }),
  dawnblade: card('dawnblade', 'First Light', 'แสงแรก', 'attack', 0, 'Deal 5 damage. Exhaust.', 'สร้างความเสียหาย 5 หน่วย ใช้แล้วพักไพ่', { damage: 5, exhaust: true, upgrade: { damage: 9 }, icon: 'sun', art: 'strike' }),
}

export const CARDS = Object.freeze({
  ...Object.fromEntries(Object.entries(HANUMAN_CARDS).map(([id, definition], artIndex) => [id, { ...definition, classId: ['strike', 'guard'].includes(id) ? 'neutral' : 'hanuman', artIndex }])),
  ...CLASS_CARDS,
})

const basicStarter = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard']
export const CLASSES = Object.freeze({
  hanuman: { id: 'hanuman', name: 'Hanuman', nameTh: 'หนุมาน', title: 'The Immortal Warrior', titleTh: 'วานรผู้เป็นอมตะ', description: 'A nimble warrior who chains swift attacks into decisive bursts of energy.', descriptionTh: 'วานรนักรบผู้คล่องแคล่ว ใช้วิชาต่อเนื่องเพื่อปลุกพลังโจมตี', color: '#e6c56b', hp: 72, startingRelic: 'immortalSpirit', startingRelicName: 'Immortal Spirit', startingRelicNameTh: 'จิตวานรอมตะ', passive: 'Your third attack card each turn grants 1 Energy, once per turn.', passiveTh: 'ไพ่โจมตีใบที่สามในแต่ละเทิร์นมอบพลังงาน 1 หน่วย หนึ่งครั้งต่อเทิร์น', starter: [...basicStarter, 'staff', 'cloudstep'], art: 'hanuman.png' },
  rama: { id: 'rama', name: 'Phra Ram', nameTh: 'พระราม', title: 'The Celestial Archer', titleTh: 'นักรบศรทิพย์', description: 'A precise archer who exposes enemy weaknesses and prepares powerful arrows.', descriptionTh: 'นักรบธนูผู้แม่นยำ เปิดจุดอ่อนศัตรูและเตรียมศรอันทรงพลัง', color: '#8ccf8d', hp: 72, startingRelic: 'bowOfDawn', startingRelicName: 'Bow of Dawn', startingRelicNameTh: 'คันศรอรุณ', passive: 'Your first attack card each turn deals 3 additional damage per hit.', passiveTh: 'ไพ่โจมตีใบแรกในแต่ละเทิร์นสร้างความเสียหายเพิ่ม 3 หน่วยต่อครั้ง', starter: [...basicStarter, 'ramashot', 'steadybow'], art: 'rama.png' },
  aphai: { id: 'aphai', name: 'Phra Aphai Mani', nameTh: 'พระอภัยมณี', title: 'The Tide-Song Virtuoso', titleTh: 'จอมมนต์เพลงสมุทร', description: 'An enchanted musician who weakens enemies and conducts a flowing hand of techniques.', descriptionTh: 'ผู้ใช้ท่วงทำนองอาคม ทำให้ศัตรูอ่อนแรงและจั่ววิชาต่อเนื่อง', color: '#7acfe6', hp: 68, startingRelic: 'seaFlute', startingRelicName: 'Sea-Flute', startingRelicNameTh: 'ขลุ่ยสมุทร', passive: 'The first Skill you play each turn draws 1 additional card.', passiveTh: 'ไพ่ทักษะใบแรกที่ใช้ในแต่ละเทิร์นจั่วไพ่เพิ่ม 1 ใบ', starter: [...basicStarter, 'openingnote', 'gentlechord'], art: 'aphai.png' },
  phaen: { id: 'phaen', name: 'Khun Phaen', nameTh: 'ขุนแผน', title: 'The Ember Spellblade', titleTh: 'นักรบคาถาอัคคี', description: 'A spellblade who binds lasting fire to his blade and turns consumed techniques into momentum.', descriptionTh: 'นักรบคาถาผสานดาบและเปลวไฟ ใช้วิชาอาคมเพื่อเร่งจังหวะการต่อสู้', color: '#f29164', hp: 74, startingRelic: 'emberSeal', startingRelicName: 'Ember Seal', startingRelicNameTh: 'ยันต์สะเก็ดเพลิง', passive: 'The first card that applies Burn each turn applies 2 additional Burn to its targets.', passiveTh: 'ไพ่ใบแรกที่ทำให้เผาไหม้ในแต่ละเทิร์นเพิ่มเผาไหม้อีก 2 หน่วยแก่เป้าหมาย', starter: [...basicStarter, 'emberblade', 'wardingscript'], art: 'phaen.png' },
  phisuea: { id: 'phisuea', name: 'Nang Phisuea Samut', nameTh: 'นางผีเสื้อสมุทร', title: 'The Ocean Colossus', titleTh: 'มหายักษ์แห่งสมุทร', description: 'A relentless tide bruiser who carries protection forward and turns Block into crushing force.', descriptionTh: 'ยักษ์สมุทรผู้ทรหด สะสมเกราะข้ามเทิร์นและแปรพลังป้องกันเป็นหมัดคลื่น', color: '#9cacee', hp: 86, startingRelic: 'tideHeart', startingRelicName: 'Heart of the Tide', startingRelicNameTh: 'หัวใจเกลียวคลื่น', passive: 'Keep up to 6 unused Block after enemy attacks at the start of your next turn.', passiveTh: 'เก็บเกราะที่เหลือหลังศัตรูโจมตีได้สูงสุด 6 หน่วยเมื่อเริ่มเทิร์นถัดไป', starter: [...basicStarter, 'tidalblow', 'shellguard'], art: 'phisuea.png' },
})

export function getClass(value) {
  const id = typeof value === 'object' && value ? value.classId : value
  return Object.hasOwn(CLASSES, id) ? CLASSES[id] : CLASSES.hanuman
}

/** All class cards plus the two shared basic techniques; reward selection excludes starters. */
export function getCardPool(value = 'hanuman') {
  const id = getClass(value).id
  return Object.keys(CARDS).filter(cardId => CARDS[cardId].classId === id || CARDS[cardId].classId === 'neutral')
}

export function getCard(instance) {
  const id = typeof instance === 'string' ? instance : instance?.id
  const definition = Object.hasOwn(CARDS, id) ? CARDS[id] : null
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
    if (resolved.damagePerBlock) { en.push(`Add damage equal to ${resolved.damagePerBlock === 1 ? '' : `${resolved.damagePerBlock} × `}your current Block.`); th.push(`เพิ่มความเสียหายเท่ากับเกราะปัจจุบัน${resolved.damagePerBlock === 1 ? '' : ` × ${resolved.damagePerBlock}`}`) }
    if (resolved.block) { en.push(`Gain ${resolved.block} Block.`); th.push(`ได้รับเกราะ ${resolved.block} หน่วย`) }
    if (resolved.strength) { en.push(`Gain ${resolved.strength} Strength for this battle.`); th.push(`ได้รับพลังโจมตี ${resolved.strength} หน่วยตลอดการต่อสู้`) }
    if (resolved.weak) { en.push(`Apply ${resolved.weak} Weak${resolved.target === 'all' ? ' to ALL enemies' : ''}.`); th.push(`ทำให้ศัตรู${resolved.target === 'all' ? 'ทั้งหมด' : ''}อ่อนแรง ${resolved.weak} เทิร์น`) }
    if (resolved.vulnerable) { en.push(`Apply ${resolved.vulnerable} Vulnerable${resolved.target === 'all' ? ' to ALL enemies' : ''}.`); th.push(`ศัตรู${resolved.target === 'all' ? 'ทั้งหมด' : ''}เปราะบาง ${resolved.vulnerable} เทิร์น`) }
    if (resolved.poison) { en.push(`Apply ${resolved.poison} Burn${resolved.target === 'all' ? ' to ALL enemies' : ''}.`); th.push(`เผาไหม้${resolved.target === 'all' ? 'ศัตรูทั้งหมด' : ''} ${resolved.poison} หน่วย`) }
    if (resolved.draw) { en.push(`Draw ${resolved.draw} card${resolved.draw > 1 ? 's' : ''}.`); th.push(`จั่วไพ่ ${resolved.draw} ใบ`) }
    if (resolved.energy) { en.push(`Gain ${resolved.energy} Energy.`); th.push(`ได้รับพลังงาน ${resolved.energy} หน่วย`) }
    if (resolved.heal) { en.push(`Restore ${resolved.heal} HP.`); th.push(`ฟื้นฟูพลังชีวิต ${resolved.heal} หน่วย`) }
    if (resolved.dexterity) { en.push(`Gain ${resolved.dexterity} Dexterity.`); th.push(`ได้รับความคล่องตัว ${resolved.dexterity} หน่วย`) }
    if (resolved.nextAttack) { en.push(`Your next attack gains ${resolved.nextAttack} damage per hit.`); th.push(`ไพ่โจมตีถัดไปแรงขึ้น ${resolved.nextAttack} หน่วยต่อครั้ง`) }
    if (resolved.drawOnAttack) { en.push(`Each attack card draws ${resolved.drawOnAttack} card${resolved.drawOnAttack > 1 ? 's' : ''} this battle.`); th.push(`ไพ่โจมตีแต่ละใบจั่วไพ่ ${resolved.drawOnAttack} ใบตลอดการต่อสู้`) }
    if (resolved.blockOnAttack) { en.push(`Each attack card grants ${resolved.blockOnAttack} Block this battle.`); th.push(`ไพ่โจมตีแต่ละใบมอบเกราะ ${resolved.blockOnAttack} หน่วยตลอดการต่อสู้`) }
    if (resolved.burnOnAttack) { en.push(`Each attack card applies ${resolved.burnOnAttack} Burn this battle.`); th.push(`ไพ่โจมตีแต่ละใบเผาไหม้ ${resolved.burnOnAttack} หน่วยตลอดการต่อสู้`) }
    if (resolved.bonusVsBurn) { en.push(`Deal ${resolved.bonusVsBurn} extra damage per hit to Burning enemies.`); th.push(`โจมตีศัตรูที่เผาไหม้แรงขึ้น ${resolved.bonusVsBurn} หน่วยต่อครั้ง`) }
    if (resolved.bonusVsWeak) { en.push(`Deal ${resolved.bonusVsWeak} extra damage per hit to Weak enemies.`); th.push(`โจมตีศัตรูที่อ่อนแรงแรงขึ้น ${resolved.bonusVsWeak} หน่วยต่อครั้ง`) }
    if (resolved.armorPiercing) { en.push('Ignore enemy Block.'); th.push('โจมตีทะลุเกราะศัตรู') }
    if (resolved.lifesteal) { en.push(`Heal for ${Math.round((resolved.lifesteal === true ? 1 : resolved.lifesteal) * 100)}% of HP damage dealt.`); th.push(`ฟื้นชีวิต ${Math.round((resolved.lifesteal === true ? 1 : resolved.lifesteal) * 100)}% ของความเสียหายต่อชีวิต`) }
    if (resolved.innate) { en.push('Starts in your opening hand.'); th.push('อยู่ในมือเมื่อเริ่มการต่อสู้') }
    if (resolved.retain) { en.push('Retain.'); th.push('เก็บค้างมือ') }
    if (resolved.ethereal) { en.push('Exhaust if unplayed at end of turn.'); th.push('หากไม่ใช้จะพักไพ่เมื่อจบเทิร์น') }
    if (resolved.exhaust) { en.push('Exhaust.'); th.push('ใช้แล้วพักไพ่') }
    resolved.description = en.join(' '); resolved.descriptionTh = th.join(' ')
  }
  return resolved
}

export const MAX_FLOORS = 30
export const ACTS = Object.freeze([
  { id: 1, name: 'The Enchanted Forest', nameTh: 'พนาอาถรรพ์', subtitle: 'HIMMAPAN · ROOTS OF THE LEGEND', subtitleTh: 'หิมพานต์ · รากแห่งตำนาน', background: 'arena.png', startFloor: 1, endFloor: 10 },
  { id: 2, name: 'The Sea of Illusions', nameTh: 'สมุทรมายา', subtitle: 'THE MOONLIT SEA · BENEATH THE TIDE', subtitleTh: 'มหาสมุทรจันทรา · ใต้เกลียวคลื่น', background: 'sea.png', startFloor: 11, endFloor: 20 },
  { id: 3, name: 'The Golden Citadel', nameTh: 'นครลงกาสุวรรณ', subtitle: 'LANKA · THE LAST LIGHT', subtitleTh: 'ลงกา · แสงสุดท้าย', background: 'lanka.png', startFloor: 21, endFloor: 30 },
])
export function getAct(value) {
  const floor = typeof value === 'object' && value ? value.floor : value
  return ACTS[Math.max(0, Math.min(2, Math.floor(((Number(floor) || 1) - 1) / 10)))]
}

export const RELICS = Object.freeze({
  immortalSpirit: { id: 'immortalSpirit', name: 'Immortal Spirit', nameTh: 'จิตวานรอมตะ', description: 'Begin every battle with 3 Block.', descriptionTh: 'เริ่มทุกการต่อสู้ด้วยเกราะ 3 หน่วย', icon: 'sun', starting: true, classId: 'hanuman' },
  bowOfDawn: { id: 'bowOfDawn', name: 'Bow of Dawn', nameTh: 'คันศรอรุณ', description: CLASSES.rama.passive, descriptionTh: CLASSES.rama.passiveTh, icon: 'sun', starting: true, classId: 'rama' },
  seaFlute: { id: 'seaFlute', name: 'Sea-Flute', nameTh: 'ขลุ่ยสมุทร', description: CLASSES.aphai.passive, descriptionTh: CLASSES.aphai.passiveTh, icon: 'music', starting: true, classId: 'aphai' },
  emberSeal: { id: 'emberSeal', name: 'Ember Seal', nameTh: 'ยันต์สะเก็ดเพลิง', description: CLASSES.phaen.passive, descriptionTh: CLASSES.phaen.passiveTh, icon: 'flame', starting: true, classId: 'phaen' },
  tideHeart: { id: 'tideHeart', name: 'Heart of the Tide', nameTh: 'หัวใจเกลียวคลื่น', description: CLASSES.phisuea.passive, descriptionTh: CLASSES.phisuea.passiveTh, icon: 'shield', starting: true, classId: 'phisuea' },
  sunEmber: { id: 'sunEmber', name: 'Ember of the Sun', nameTh: 'สะเก็ดสุริยา', description: 'Begin every battle with 2 Strength.', descriptionTh: 'เริ่มทุกการต่อสู้ด้วยพลังโจมตี 2 หน่วย', icon: 'flame' },
  lotusHeart: { id: 'lotusHeart', name: 'Heart of the Lotus', nameTh: 'หัวใจบัวแก้ว', description: 'Gain 18 maximum HP and heal 18 HP now. Heal 4 HP after every victory.', descriptionTh: 'เพิ่มชีวิตสูงสุด 18 หน่วยและฟื้นชีวิต 18 หน่วยทันที ฟื้นชีวิต 4 หน่วยหลังชนะทุกครั้ง', icon: 'heart' },
  windBell: { id: 'windBell', name: 'Bell of the Four Winds', nameTh: 'กระดิ่งจตุรวายุ', description: 'Draw 1 additional card at the start of every turn.', descriptionTh: 'จั่วไพ่เพิ่ม 1 ใบเมื่อเริ่มทุกเทิร์น', icon: 'wind' },
  moonMirror: { id: 'moonMirror', name: 'Moonlit Mirror', nameTh: 'กระจกจันทรา', description: 'Gain 3 Block at the start of every turn.', descriptionTh: 'ได้รับเกราะ 3 หน่วยเมื่อเริ่มทุกเทิร์น', icon: 'shield' },
  nagaPearl: { id: 'nagaPearl', name: 'Pearl of the Naga', nameTh: 'มณีนาคา', description: 'Apply 2 Weak to all enemies at the start of every battle.', descriptionTh: 'ทำให้ศัตรูทั้งหมดอ่อนแรง 2 เทิร์นเมื่อเริ่มการต่อสู้', icon: 'moon' },
  goldenKinnari: { id: 'goldenKinnari', name: 'Golden Kinnari', nameTh: 'กินรีทอง', description: 'Earn 20 additional gold after every victory.', descriptionTh: 'ได้รับทองเพิ่ม 20 เหรียญหลังชนะทุกครั้ง', icon: 'sun' },
  solarCrown: { id: 'solarCrown', name: 'Crown of Daybreak', nameTh: 'มงกุฎรุ่งอรุณ', description: 'Gain 1 additional Energy every turn.', descriptionTh: 'ได้รับพลังงานเพิ่ม 1 หน่วยทุกเทิร์น', icon: 'sun' },
})

export const ENEMIES = Object.freeze({
  rakshasa: { id: 'rakshasa', name: 'Forest Yaksha', nameTh: 'ยักษ์พิทักษ์พนา', hp: 24, art: 'yaksha', pattern: [{ type: 'attack', damage: 6 }, { type: 'defend', block: 7 }, { type: 'attack', damage: 9 }] },
  shadow: { id: 'shadow', name: 'Shadow Wraith', nameTh: 'เงามายา', hp: 23, art: 'wraith', pattern: [{ type: 'attack', damage: 5 }, { type: 'debuff', weak: 2 }, { type: 'attack', damage: 9 }] },
  naga: { id: 'naga', name: 'Jade Naga', nameTh: 'นาคามรกต', hp: 34, art: 'naga', pattern: [{ type: 'defend', block: 9 }, { type: 'attack', damage: 11 }, { type: 'attack', damage: 8 }] },
  guardian: { id: 'guardian', name: 'Obsidian Guardian', nameTh: 'ยักษ์ศิลา', hp: 58, art: 'yaksha', pattern: [{ type: 'attack', damage: 10 }, { type: 'buff', strength: 2, block: 8 }, { type: 'attack', damage: 14 }] },
  thornling: { id: 'thornling', name: 'Thornbound Spirit', nameTh: 'ภูตเถาวัลย์', hp: 29, art: 'wraith', pattern: [{ type: 'debuff', vulnerable: 1 }, { type: 'attack', damage: 4, hits: 2 }, { type: 'defend', block: 6 }] },
  rootwarden: { id: 'rootwarden', name: 'The Ancient Rootwarden', nameTh: 'มหายักษ์รากพฤกษา', hp: 100, art: 'yaksha', pattern: [{ type: 'attack', damage: 11 }, { type: 'buff', strength: 2, block: 8 }, { type: 'attack', damage: 6, hits: 2 }, { type: 'debuff', weak: 1, damage: 7 }] },
  reefguard: { id: 'reefguard', name: 'Coral Sentinel', nameTh: 'ยักษ์ปะการัง', hp: 43, art: 'yaksha', pattern: [{ type: 'attack', damage: 10 }, { type: 'defend', block: 12 }, { type: 'attack', damage: 7, hits: 2 }] },
  siren: { id: 'siren', name: 'Pearl Siren', nameTh: 'ภูตไข่มุก', hp: 38, art: 'wraith', pattern: [{ type: 'attack', damage: 8 }, { type: 'heal', heal: 8, block: 4 }, { type: 'debuff', damage: 6, weak: 1 }] },
  coralnaga: { id: 'coralnaga', name: 'Sapphire Naga', nameTh: 'นาคานิลสมุทร', hp: 49, art: 'naga', pattern: [{ type: 'debuff', vulnerable: 2 }, { type: 'attack', damage: 13 }, { type: 'defend', block: 11 }] },
  stormdrake: { id: 'stormdrake', name: 'Storm Coil', nameTh: 'นาคาพายุ', hp: 90, art: 'naga', pattern: [{ type: 'attack', damage: 7, hits: 2 }, { type: 'buff', strength: 2, block: 10 }, { type: 'attack', damage: 19 }] },
  tidequeen: { id: 'tidequeen', name: 'The Queen Beneath the Tide', nameTh: 'ราชินีสมุทรมายา', hp: 166, art: 'tidequeen', pattern: [{ type: 'attack', damage: 15 }, { type: 'heal', heal: 10, block: 10 }, { type: 'attack', damage: 7, hits: 3 }, { type: 'debuff', weak: 2, damage: 9 }] },
  ashguard: { id: 'ashguard', name: 'Ashen Gatekeeper', nameTh: 'ยักษ์เถ้าถ่าน', hp: 58, art: 'yaksha', pattern: [{ type: 'attack', damage: 15 }, { type: 'buff', block: 9, strength: 2 }, { type: 'attack', damage: 9, hits: 2 }] },
  emberwraith: { id: 'emberwraith', name: 'Ember Revenant', nameTh: 'วิญญาณอัคคี', hp: 48, art: 'wraith', pattern: [{ type: 'debuff', damage: 7, vulnerable: 1 }, { type: 'attack', damage: 6, hits: 3 }, { type: 'debuff', weak: 2 }] },
  palacenaga: { id: 'palacenaga', name: 'Gilded Palace Naga', nameTh: 'นาคาสุวรรณวัง', hp: 66, art: 'naga', pattern: [{ type: 'defend', block: 15 }, { type: 'attack', damage: 20 }, { type: 'debuff', damage: 11, weak: 1 }] },
  ironrakshasa: { id: 'ironrakshasa', name: 'The Iron Marshal', nameTh: 'แม่ทัพเหล็ก', hp: 120, art: 'yaksha', pattern: [{ type: 'attack', damage: 16 }, { type: 'buff', strength: 3, block: 14 }, { type: 'attack', damage: 8, hits: 3 }] },
  sovereign: { id: 'sovereign', name: 'The Tenfold King', nameTh: 'ราชาทศพักตร์', hp: 250, art: 'boss', pattern: [{ type: 'attack', damage: 20 }, { type: 'buff', strength: 3, block: 14 }, { type: 'attack', damage: 8, hits: 3 }, { type: 'debuff', weak: 2, damage: 12 }, { type: 'attack', damage: 27 }] },
})

const node = (floor, type, name, nameTh, description, descriptionTh) => ({ id: `f${floor}-${type}`, floor, type, name, nameTh, description, descriptionTh })
const LEGACY_MAP_NODES = Object.freeze([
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

const locations = [
  ['The Emerald Gate', 'ประตูมรกต'], ['Whispering Woods', 'พนากระซิบ'], ['Jade Crossing', 'สะพานนาคา'], ['The Golden Grove', 'สวนสุวรรณ'], ['Lotus Hollow', 'หุบเขาบัว'], ['The Starfall Shrine', 'ศาลาดาวตก'], ['Roots of Memory', 'รากแห่งความทรงจำ'], ['The Elder Canopy', 'เรือนยอดพฤกษา'], ['Sanctuary of Dawn', 'อาศรมอรุณ'], ['The Heartwood Throne', 'บัลลังก์แก่นพฤกษา'],
  ['The Silver Shore', 'ชายฝั่งเงิน'], ['The Pearl Causeway', 'ทางมุก'], ['The Coral Labyrinth', 'เขาวงกตปะการัง'], ['The Drowned Library', 'หอคัมภีร์จมสมุทร'], ['The Sapphire Reef', 'แนวปะการังไพลิน'], ['The Moonpool', 'สระจันทรา'], ['The Storm Passage', 'ช่องแคบพายุ'], ['The Sunken Spires', 'ปราสาทใต้น้ำ'], ['The Tidemark Sanctuary', 'อาศรมรอยคลื่น'], ['The Queen’s Abyss', 'ห้วงลึกราชินี'],
  ['The Gates of Lanka', 'ประตูลงกา'], ['The Ashen Avenue', 'ถนนเถ้าถ่าน'], ['The Hall of Mirrors', 'ตำหนักกระจก'], ['The Ember Gardens', 'อุทยานอัคคี'], ['The Iron Ramparts', 'กำแพงเหล็ก'], ['The Celestial Archive', 'หอจารึกสวรรค์'], ['The Siege of Gold', 'ศึกปราการทอง'], ['The Scarlet Stair', 'บันไดสีชาด'], ['The Last Lantern', 'โคมสุดท้าย'], ['The Tenfold Throne', 'บัลลังก์ทศพักตร์'],
]
const routeTypes = [
  ['battle'], ['battle', 'event', 'shop'], ['battle', 'elite', 'camp'], ['event', 'battle', 'shop'], ['battle', 'elite'], ['camp', 'event', 'shop'], ['battle', 'elite'], ['elite', 'camp', 'shop'], ['camp', 'event', 'shop'], ['boss'],
]
const routeNames = {
  battle: ['Trial', 'ด่านทดสอบ'], elite: ['Guardian', 'ผู้พิทักษ์'], camp: ['Sanctuary', 'ที่พัก'], event: ['Mystery', 'ปริศนา'], shop: ['Bazaar', 'ตลาด'], boss: ['', ''],
}
const routeDescriptions = {
  battle: ['Overcome an enemy formation. Earn gold and a new technique.', 'ฝ่ากองกำลังศัตรู รับทองและวิชาใหม่'],
  elite: ['Face a dangerous guardian for extra gold and an upgraded reward.', 'เผชิญผู้พิทักษ์ชั้นสูง รับทองเพิ่มและไพ่รางวัลที่อัปเกรดแล้ว'],
  camp: ['Recover 30% of maximum HP or permanently upgrade a technique.', 'ฟื้นชีวิต 30% ของค่าสูงสุด หรืออัปเกรดวิชาถาวร'],
  event: ['Discover a local story and choose the blessing you need.', 'พบเรื่องราวระหว่างทางและเลือกพรที่ต้องการ'],
  shop: ['Spend gold on three new techniques. Purchases last for this run.', 'ใช้ทองซื้อวิชาใหม่สามแบบ ติดตัวตลอดการเดินทางนี้'],
  boss: ['Defeat the ruler of this realm and awaken your next power.', 'ปราบผู้ครองอาณาจักรเพื่อปลุกพลังบทต่อไป'],
}
export const MAP_NODES = Object.freeze(locations.flatMap(([name, nameTh], index) => {
  const floor = index + 1
  return routeTypes[index % 10].map(type => ({
    id: `f${floor}-${type}`, floor, act: getAct(floor).id, type,
    name: type === 'boss' || index % 10 === 0 ? name : `${name} · ${routeNames[type][0]}`,
    nameTh: type === 'boss' || index % 10 === 0 ? nameTh : `${nameTh} · ${routeNames[type][1]}`,
    description: floor === 30 ? 'Face the Tenfold King. Write the last page of your legend.' : routeDescriptions[type][0],
    descriptionTh: floor === 30 ? 'เผชิญราชาทศพักตร์ จารึกหน้าสุดท้ายของตำนาน' : routeDescriptions[type][1],
  }))
}))

const emptyStatuses = () => ({ strength: 0, weak: 0, vulnerable: 0, poison: 0 })
const emptyPowers = () => ({ nextAttack: 0, drawOnAttack: 0, blockOnAttack: 0, burnOnAttack: 0, dexterity: 0 })
const emptyTurnStats = () => ({ attacks: 0, skills: 0, cardsPlayed: 0, hanumanEnergyGranted: false, ramaPrecisionUsed: false, aphaiEchoUsed: false, phaenEmberUsed: false })
const rewardPool = s => getCardPool(s).filter(id => !getClass(s).starter.includes(id))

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
function effect(s, type, amount = 0, target = null, cardId = null, targets = [], metadata = {}) {
  s.effectCount += 1
  s.lastEffect = { id: s.effectCount, type, amount, target, cardId, targets, cardType: cardId ? CARDS[cardId]?.type || null : null, hits: 1, blocked: 0, sequence: [], ...metadata }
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
function hurt(target, amount, armorPiercing = false) {
  const absorbed = armorPiercing ? 0 : Math.min(target.block, amount)
  target.block -= absorbed
  const dealt = Math.min(target.hp, amount - absorbed)
  target.hp -= dealt
  return dealt
}

const hasRelic = (s, id) => s.relics.includes(id)
function setMaxEnergy(s) { s.maxEnergy = 3 + Math.min(2, s.stats.actsCleared) + (hasRelic(s, 'solarCrown') ? 1 : 0) }

export function getIntent(enemy) {
  if (!enemy || enemy.hp <= 0) return { type: 'dead', damage: 0, block: 0, label: 'Defeated', labelTh: 'ปราบแล้ว', icon: 'check' }
  const template = ENEMIES[enemy.id] || ENEMIES.rakshasa
  const base = template.pattern[(enemy.intentIndex || 0) % template.pattern.length]
  const statuses = enemy.statuses || emptyStatuses()
  const damage = base.damage ? damageValue(base.damage + (enemy.attackBonus || 0), statuses, {}) : 0
  const result = { ...base, damage, hits: base.hits || 1, block: base.block || 0 }
  if (base.type === 'attack') Object.assign(result, { label: `Attack ${damage}${base.hits ? ` × ${base.hits}` : ''}`, labelTh: `โจมตี ${damage}${base.hits ? ` × ${base.hits}` : ''}`, icon: 'sword' })
  if (base.type === 'defend') Object.assign(result, { label: `Guard ${base.block}`, labelTh: `เกราะ ${base.block}`, icon: 'shield' })
  if (base.type === 'buff') Object.assign(result, { label: `Empower +${base.strength}${base.block ? ` · Guard ${base.block}` : ''}`, labelTh: `เพิ่มพลัง +${base.strength}${base.block ? ` · เกราะ ${base.block}` : ''}`, icon: 'flame' })
  if (base.type === 'debuff') Object.assign(result, { label: [damage ? `Attack ${damage}` : '', base.weak ? `Weaken ${base.weak}` : '', base.vulnerable ? `Expose ${base.vulnerable}` : ''].filter(Boolean).join(' · '), labelTh: [damage ? `โจมตี ${damage}` : '', base.weak ? `อ่อนแรง ${base.weak}` : '', base.vulnerable ? `เปราะบาง ${base.vulnerable}` : ''].filter(Boolean).join(' · '), icon: 'eye' })
  if (base.type === 'heal') Object.assign(result, { label: `Restore ${base.heal} HP${base.block ? ` · Guard ${base.block}` : ''}`, labelTh: `ฟื้นชีวิต ${base.heal}${base.block ? ` · เกราะ ${base.block}` : ''}`, icon: 'heart' })
  return result
}

export function getAvailableNodes(s) {
  if (s.phase !== 'map') return []
  return MAP_NODES.filter(n => n.floor === s.floor + 1)
}

function makeEnemy(s, id, scale = 0) {
  const source = ENEMIES[id]
  return { uid: `e${s.nextUid++}`, id, name: source.name, nameTh: source.nameTh, art: source.art, hp: source.hp + scale, maxHp: source.hp + scale, block: 0, statuses: emptyStatuses(), intentIndex: 0, attackBonus: 0 }
}
const ENCOUNTERS = [
  [['rakshasa'], ['shadow'], ['naga'], ['shadow', 'thornling'], ['rakshasa', 'naga'], ['thornling', 'shadow'], ['naga', 'thornling'], ['rakshasa', 'shadow'], ['naga']],
  [['reefguard'], ['siren'], ['coralnaga'], ['reefguard', 'siren'], ['coralnaga', 'siren'], ['reefguard', 'coralnaga'], ['siren', 'reefguard'], ['coralnaga', 'siren'], ['reefguard']],
  [['ashguard'], ['emberwraith'], ['palacenaga'], ['ashguard', 'emberwraith'], ['palacenaga', 'emberwraith'], ['ashguard', 'palacenaga'], ['emberwraith', 'ashguard'], ['palacenaga', 'emberwraith'], ['ashguard']],
]
function beginBattle(s, type) {
  s.act = getAct(s).id; setMaxEnergy(s)
  const stage = (s.floor - 1) % 10 + 1
  s.phase = 'battle'; s.turn = 1; s.block = (hasRelic(s, 'immortalSpirit') ? 3 : 0) + (hasRelic(s, 'moonMirror') ? 3 : 0); s.energy = s.maxEnergy
  s.statuses = { ...emptyStatuses(), strength: hasRelic(s, 'sunEmber') ? 2 : 0 }; s.powers = emptyPowers(); s.turnStats = emptyTurnStats(); s.hand = []; s.discard = []; s.exhaust = []
  s.drawPile = shuffle(s, s.deck.map(c => ({ ...c })))
  // Innate cards are pulled from the shuffled deck, preserving unique instances.
  const innate = s.drawPile.filter(c => getCard(c).innate).slice(0, 10)
  s.hand.push(...innate)
  const innateUids = new Set(innate.map(c => c.uid))
  s.drawPile = s.drawPile.filter(c => !innateUids.has(c.uid))
  if (type === 'boss') s.enemies = [makeEnemy(s, ['rootwarden', 'tidequeen', 'sovereign'][s.act - 1])]
  else if (type === 'elite') s.enemies = [makeEnemy(s, ['guardian', 'stormdrake', 'ironrakshasa'][s.act - 1], stage)]
  else s.enemies = ENCOUNTERS[s.act - 1][stage - 1].map(id => makeEnemy(s, id, stage === 1 ? 0 : stage - 1))
  if (hasRelic(s, 'nagaPearl')) for (const enemy of s.enemies) enemy.statuses.weak = 2
  draw(s, Math.max(0, 5 + (hasRelic(s, 'windBell') ? 1 : 0) - s.hand.length))
  log(s, `Floor ${s.floor}: ${MAP_NODES.find(n => n.id === s.currentNode)?.name || 'A new battle'}.`)
  if (hasRelic(s, 'immortalSpirit')) log(s, 'Immortal Spirit grants 3 Block at the start of battle.')
  effect(s, 'battle')
}

export function createRun(seed, classId = 'hanuman') {
  const actualSeed = seed ?? Date.now()
  const hero = getClass(classId)
  const s = {
    version: 3, classId: hero.id, seed: actualSeed, rng: seedNumber(actualSeed), nextUid: 1,
    phase: 'battle', act: 1, floor: 1, currentNode: 'f1-battle', path: ['f1-battle'],
    hp: hero.hp, maxHp: hero.hp, block: 0, energy: 3, maxEnergy: 3, gold: 80,
    deck: [], drawPile: [], hand: [], discard: [], exhaust: [], enemies: [],
    statuses: emptyStatuses(), powers: emptyPowers(), turnStats: emptyTurnStats(), relics: [hero.startingRelic], relicChoices: [], turn: 1, rewardCards: [], rewardGold: 0, rewardUpgraded: false,
    shopItems: [], event: null, log: [], lastEffect: null, effectCount: 0,
    stats: { cardsPlayed: 0, battlesWon: 0, damageDealt: 0, goldEarned: 0, actsCleared: 0 },
  }
  s.deck = hero.starter.map(id => instance(s, id))
  beginBattle(s, 'battle')
  // The opening hand teaches attack, defense, and free card draw every run.
  const openingIds = ['strike', 'guard', ...hero.starter.slice(-2), 'strike']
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
  const elite = s.currentNode.endsWith('-elite')
  const boss = s.floor % 10 === 0
  const gold = (boss ? 75 * s.act : elite ? 45 + s.act * 10 : 25 + (s.act - 1) * 5) + (hasRelic(s, 'goldenKinnari') ? 20 : 0)
  s.gold += gold; s.stats.goldEarned += gold; s.rewardGold = gold
  if (hasRelic(s, 'lotusHeart')) s.hp = Math.min(s.maxHp, s.hp + 4)
  if (boss) {
    s.stats.actsCleared = Math.max(s.stats.actsCleared, s.act)
    if (s.floor === MAX_FLOORS) {
      s.phase = 'victory'; log(s, 'The Tenfold King falls. Across thirty stages, your legend is written.'); effect(s, 'victory'); return true
    }
    s.maxHp += 12; s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.5)); setMaxEnergy(s)
    s.relicChoices = shuffle(s, Object.keys(RELICS).filter(id => !RELICS[id].starting && !s.relics.includes(id))).slice(0, 3)
    s.phase = 'relic'; s.block = 0
    log(s, `Act ${s.act} complete! +12 maximum HP, restored health, +1 Energy every turn, and ${gold} gold. Choose a relic.`)
    effect(s, 'relic', gold); return true
  }
  s.rewardCards = shuffle(s, rewardPool(s)).slice(0, 3)
  s.rewardUpgraded = elite; s.phase = 'reward'; s.block = 0
  log(s, `Battle won! Gained ${gold} gold. Choose a new technique.`)
  effect(s, 'reward', gold)
  return true
}

function leaveRoom(s) {
  s.phase = 'map'; s.rewardCards = []; s.relicChoices = []; s.shopItems = []; s.event = null; s.rewardUpgraded = false
  s.block = 0; s.enemies = []; s.hand = []; s.drawPile = []; s.discard = []; s.exhaust = []
  effect(s, 'map')
}

const eventStories = [
  [
    ['A golden leaf lands in your hand. Living ink offers a forgotten technique, a healing breeze, or a trail to buried gold.', 'ใบไม้สีทองลอยสู่ฝ่ามือ หมึกมีชีวิตเสนอวิชาที่สาบสูญ สายลมฟื้นพลัง หรือทางสู่ทองที่ฝังไว้'],
    ['An injured forest spirit guards a broken shrine. It offers three gifts to the traveler who will carry its story onward.', 'ภูตพงไพรที่บาดเจ็บเฝ้าศาลาร้าง มันมอบของขวัญสามอย่างแก่ผู้ที่จะสืบสานเรื่องราวของมัน'],
    ['The roots part to reveal an ancient stone garden. A silent hermit draws three paths in the moss.', 'รากไม้เปิดเผยสวนศิลาโบราณ ฤๅษีผู้เงียบงันวาดเส้นทางสามสายในตะไคร่'],
  ],
  [
    ['A pearl within a giant conch holds a memory of the sea. Give it a drop of blood, ask for renewal, or trade it with a passing ship.', 'ไข่มุกในหอยสังข์ยักษ์เก็บความทรงจำแห่งสมุทร มอบเลือดหนึ่งหยด ขอการฟื้นฟู หรือแลกมันกับเรือที่ผ่านไป'],
    ['A drowned library rises beneath the moon. Its pages promise a forbidden current, a healing spring, and a lost merchant’s fortune.', 'หอคัมภีร์จมสมุทรโผล่ใต้แสงจันทร์ หน้าหนังสือเผยกระแสวิชาลับ น้ำพุเยียวยา และทรัพย์สินพ่อค้าที่สาบสูญ'],
    ['A coral artisan offers a gift before the storm. Choose a dangerous lesson, a restorative pearl, or a purse of sea-worn coins.', 'ช่างปะการังเสนอของขวัญก่อนพายุ เลือกวิชาอันตราย ไข่มุกฟื้นพลัง หรือถุงเหรียญจากทะเล'],
  ],
  [
    ['Words of fire dance over a bronze door. The inscription asks what you value most: knowledge, life, or fortune.', 'อักษรเพลิงร่ายบนประตูสำริด จารึกถามว่าสิ่งใดสำคัญที่สุด วิชา ชีวิต หรือโชคลาภ'],
    ['A deserted armory hides a guardian’s last offering. The empty armor points toward a sealed scroll, a healing urn, and a golden chest.', 'คลังอาวุธร้างซ่อนของขวัญสุดท้ายผู้พิทักษ์ ชุดเกราะว่างเปล่าชี้สู่ม้วนคัมภีร์ โอสถ และหีบทอง'],
    ['An astral map unfolds above the citadel. Three constellations shine: the warrior, the lotus, and the golden bird.', 'แผนที่ดาราคลี่เหนือนคร กลุ่มดาวสามดวงส่องแสง วีรบุรุษ ดอกบัว และวิหคทอง'],
  ],
]
function eventChoices(s) {
  const act = getAct(s).id; const variant = Math.floor((s.floor % 10) / 2) % 3
  const classPool = rewardPool(s)
  const legacyGifts = [['thousand', 'moonblade', 'renewal'], ['meteorshower', 'serpentvenom', 'nagasong'], ['garuda', 'royalmandate', 'diamondfist']]
  const rewardCard = getClass(s).id === 'hanuman' ? legacyGifts[act - 1][variant] : classPool[((act - 1) * 7 + variant * 3) % classPool.length]
  const cost = 4 + act * 2; const heal = 14 + act * 4; const gold = 25 + act * 10
  const location = MAP_NODES.find(n => n.id === s.currentNode)
  return {
    name: location?.name.split(' · ')[0] || 'A Celestial Gift', nameTh: location?.nameTh.split(' · ')[0] || 'ของขวัญจากฟ้า',
    description: eventStories[act - 1][variant][0], descriptionTh: eventStories[act - 1][variant][1],
    rewardCard, cost, heal, gold,
    choices: [
      { id: 'wisdom', name: 'Accept the forbidden lesson', nameTh: 'รับวิชาลับ', description: `Lose ${cost} HP. Gain ${CARDS[rewardCard].name}.`, descriptionTh: `เสียชีวิต ${cost} หน่วย ได้รับไพ่${CARDS[rewardCard].nameTh}`, disabled: s.hp <= cost },
      { id: 'vitality', name: 'Choose renewal', nameTh: 'เลือกพรฟื้นพลัง', description: `Restore ${heal} HP.`, descriptionTh: `ฟื้นชีวิต ${heal} หน่วย` },
      { id: 'fortune', name: 'Claim the hidden fortune', nameTh: 'รับทรัพย์ที่ซ่อนอยู่', description: `Gain ${gold} gold.`, descriptionTh: `ได้รับทอง ${gold} เหรียญ` },
    ],
  }
}

/** Return a fully normalized v3 run, or null when an essential save is invalid. */
export function migrateRun(saved) {
  try {
    if (!saved || typeof saved !== 'object' || ![1, 2, 3].includes(saved.version)) return null
    if (saved.version === 3 && !Object.hasOwn(CLASSES, saved.classId)) return null
    if (!Number.isInteger(saved.floor) || saved.floor < 1 || saved.floor > (saved.version === 1 ? 7 : MAX_FLOORS)) return null
    if (!Number.isFinite(saved.maxHp) || saved.maxHp <= 0 || saved.maxHp > 10000 || !Number.isFinite(saved.hp) || saved.hp < 0 || saved.hp > saved.maxHp) return null
    if (!Number.isFinite(saved.gold) || saved.gold < 0 || saved.gold > 10000000 || !Array.isArray(saved.deck) || !saved.deck.length || saved.deck.length > 150) return null
    const validPhase = ['battle', 'map', 'reward', 'relic', 'camp', 'event', 'shop', 'victory', 'defeat']
    if (!validPhase.includes(saved.phase)) return null
    const s = createRun(typeof saved.seed === 'number' || typeof saved.seed === 'string' ? saved.seed : 111026, saved.version === 3 ? saved.classId : 'hanuman')
    const allowedCards = new Set(getCardPool(s))
    const cleanCard = (c, index) => {
      if (!c || typeof c !== 'object' || !allowedCards.has(c.id)) throw new Error('Invalid card')
      return { uid: typeof c.uid === 'string' && c.uid.length < 80 ? c.uid : `m${index}`, id: c.id, upgraded: Boolean(c.upgraded) }
    }
    s.deck = saved.deck.map(cleanCard)
    if (new Set(s.deck.map(c => c.uid)).size !== s.deck.length) return null
    const cleanStatuses = value => Object.fromEntries(Object.keys(emptyStatuses()).map(key => [key, Number.isFinite(value?.[key]) ? Math.max(0, Math.min(10000, Math.floor(value[key]))) : 0]))
    s.version = 3; s.floor = saved.floor; s.act = getAct(s).id; s.phase = saved.phase
    s.hp = Math.floor(saved.hp); s.maxHp = Math.floor(saved.maxHp); s.gold = Math.floor(saved.gold)
    s.rng = Number.isInteger(saved.rng) ? saved.rng >>> 0 : seedNumber(s.seed)
    s.turn = Number.isInteger(saved.turn) && saved.turn > 0 ? saved.turn : 1
    s.block = Number.isFinite(saved.block) ? Math.max(0, Math.floor(saved.block)) : 0
    s.statuses = cleanStatuses(saved.statuses)
    s.powers = Object.fromEntries(Object.keys(emptyPowers()).map(key => [key, Number.isFinite(saved.powers?.[key]) ? Math.max(0, Math.min(10000, saved.powers[key])) : 0]))
    s.turnStats = Object.fromEntries(Object.entries(emptyTurnStats()).map(([key, fallback]) => [key, typeof fallback === 'boolean' ? Boolean(saved.turnStats?.[key]) : Number.isFinite(saved.turnStats?.[key]) ? Math.max(0, Math.floor(saved.turnStats[key])) : 0]))
    const starterRelic = getClass(s).startingRelic
    s.relics = Array.isArray(saved.relics) ? [...new Set(saved.relics.filter(id => Object.hasOwn(RELICS, id) && (!RELICS[id].starting || id === starterRelic)))] : [starterRelic]
    if (!s.relics.includes(starterRelic)) s.relics.unshift(starterRelic)
    for (const key of Object.keys(s.stats)) s.stats[key] = Number.isFinite(saved.stats?.[key]) ? Math.max(0, Math.floor(saved.stats[key])) : 0
    const clearedAtThisFloor = s.floor % 10 === 0 && !['battle', 'defeat'].includes(s.phase) ? 1 : 0
    s.stats.actsCleared = Math.min(3, Math.max(s.stats.actsCleared, Math.floor((s.floor - 1) / 10) + clearedAtThisFloor))
    setMaxEnergy(s)
    s.energy = Number.isFinite(saved.energy) ? Math.max(0, Math.min(20, Math.floor(saved.energy))) : s.maxEnergy
    const knownNodes = new Set([...MAP_NODES, ...LEGACY_MAP_NODES].map(n => n.id))
    s.path = Array.isArray(saved.path) ? saved.path.filter(id => typeof id === 'string' && knownNodes.has(id)).slice(0, MAX_FLOORS + 1) : []
    s.currentNode = MAP_NODES.some(n => n.id === saved.currentNode && n.floor === s.floor) ? saved.currentNode : MAP_NODES.find(n => n.floor === s.floor)?.id
    if (!s.path.length) s.path = [s.currentNode]
    s.log = Array.isArray(saved.log) ? saved.log.filter(line => typeof line === 'string').slice(-40) : []
    s.effectCount = Number.isInteger(saved.effectCount) && saved.effectCount >= 0 ? saved.effectCount : 0
    s.lastEffect = null
    s.rewardCards = Array.isArray(saved.rewardCards) ? [...new Set(saved.rewardCards.filter(id => allowedCards.has(id)))].slice(0, 3) : []
    s.rewardGold = Number.isFinite(saved.rewardGold) ? Math.max(0, Math.floor(saved.rewardGold)) : 0
    s.rewardUpgraded = Boolean(saved.rewardUpgraded)
    s.relicChoices = Array.isArray(saved.relicChoices) ? [...new Set(saved.relicChoices.filter(id => Object.hasOwn(RELICS, id) && !RELICS[id].starting && !s.relics.includes(id)))].slice(0, 3) : []
    s.shopItems = Array.isArray(saved.shopItems) ? saved.shopItems.filter(i => i && allowedCards.has(i.cardId) && Number.isFinite(i.price) && i.price > 0).slice(0, 3).map(i => ({ cardId: i.cardId, price: Math.floor(i.price), sold: Boolean(i.sold) })) : []
    const pileUids = new Set()
    for (const pile of ['hand', 'drawPile', 'discard', 'exhaust']) {
      s[pile] = Array.isArray(saved[pile]) ? saved[pile].map(cleanCard) : []
      for (const c of s[pile]) {
        if (pileUids.has(c.uid) || !s.deck.some(d => d.uid === c.uid && d.id === c.id && d.upgraded === c.upgraded)) return null
        pileUids.add(c.uid)
      }
    }
    s.enemies = []
    if (Array.isArray(saved.enemies)) for (const e of saved.enemies.slice(0, 3)) {
      if (!e || !Object.hasOwn(ENEMIES, e.id) || !Number.isFinite(e.hp) || !Number.isFinite(e.maxHp) || e.hp < 0 || e.hp > e.maxHp || e.maxHp <= 0) return null
      const id = saved.version === 1 && s.floor === 7 && e.id === 'sovereign' ? 'rootwarden' : e.id
      const source = ENEMIES[id]
      s.enemies.push({ uid: typeof e.uid === 'string' ? e.uid : `me${s.enemies.length}`, id, name: source.name, nameTh: source.nameTh, art: source.art, hp: Math.floor(e.hp), maxHp: Math.floor(e.maxHp), block: Number.isFinite(e.block) ? Math.max(0, Math.floor(e.block)) : 0, statuses: cleanStatuses(e.statuses), intentIndex: Number.isInteger(e.intentIndex) && e.intentIndex >= 0 ? e.intentIndex : 0, attackBonus: Number.isFinite(e.attackBonus) ? Math.max(0, e.attackBonus) : 0 })
    }
    if (new Set(s.enemies.map(e => e.uid)).size !== s.enemies.length) return null
    if (s.hp === 0 && s.phase !== 'defeat') return null
    if (s.phase === 'battle' && (!s.enemies.some(e => e.hp > 0) || pileUids.size !== s.deck.length || s.hp === 0)) return null
    if (s.phase === 'defeat' && s.hp > 0) return null
    if (s.phase === 'reward' && !s.rewardCards.length) return null
    if (s.phase === 'relic' && (![10, 20].includes(s.floor) || s.relicChoices.length !== 3)) return null
    if (s.phase === 'event') s.event = eventChoices(s)
    if (s.phase === 'victory' && saved.version >= 2 && s.floor !== MAX_FLOORS) return null
    const usedIds = [...s.deck, ...s.enemies].map(item => Number(item.uid.match(/(\d+)$/)?.[1]) || 0)
    s.nextUid = Math.max(Number.isInteger(saved.nextUid) ? saved.nextUid : 1, ...usedIds.map(id => id + 1))
    if (saved.version === 1 && saved.phase === 'victory') {
      leaveRoom(s)
      log(s, 'The legend continues: the thirty-stage journey now stretches beyond the forest. Your deck, health, gold, and old path are preserved.')
    }
    return s
  } catch { return null }
}

export function gameReducer(state, action) {
  if (!state) return createRun()
  if (!action || typeof action.type !== 'string') return state
  if (action.type === 'RESTART') return createRun(action.seed, action.classId || state.classId || 'hanuman')
  // Keep JSON persistence compatible across browsers; no Maps, Sets, or functions.
  const s = JSON.parse(JSON.stringify(state))
  if (action.type === 'PLAY_CARD') {
    if (s.phase !== 'battle' || !Number.isInteger(action.index) || !s.hand[action.index]) return state
    const ownedCard = s.hand[action.index]; const c = getCard(ownedCard)
    if (!c || s.energy < c.cost) return state
    const living = s.enemies.filter(e => e.hp > 0)
    let target = typeof action.target === 'number' ? s.enemies[action.target] : s.enemies.find(e => e.uid === action.target)
    if (action.target == null) target = living[0]
    if (c.target === 'enemy' && (!target || target.hp <= 0)) return state
    s.hand.splice(action.index, 1); s.energy -= c.cost; s.stats.cardsPlayed += 1; s.turnStats.cardsPlayed += 1
    const isAttack = c.type === 'attack'; const heroId = getClass(s).id
    const priorPowers = { ...s.powers }; const passives = []
    let total = 0; let blocked = 0; let precision = 0; let passiveDraw = 0; let passiveEnergy = 0
    const damageByTarget = []
    const targets = c.target === 'all' ? living : c.target === 'enemy' && target ? [target] : []
    if (isAttack) {
      s.turnStats.attacks += 1
      if (heroId === 'rama' && !s.turnStats.ramaPrecisionUsed) { precision = 3; s.turnStats.ramaPrecisionUsed = true; passives.push('rama') }
      if (heroId === 'hanuman' && s.turnStats.attacks === 3 && !s.turnStats.hanumanEnergyGranted) {
        passiveEnergy = 1; s.turnStats.hanumanEnergyGranted = true; passives.push('hanuman')
        log(s, 'Hanuman’s third attack restores 1 Energy.')
      }
      const blockDamage = Math.floor(s.block * (c.damagePerBlock || 0))
      for (const enemy of targets) {
        let enemyDamage = 0
        const conditionBonus = (enemy.statuses.poison > 0 ? c.bonusVsBurn || 0 : 0) + (enemy.statuses.weak > 0 ? c.bonusVsWeak || 0 : 0)
        const baseDamage = (c.damage || 0) + blockDamage + priorPowers.nextAttack + precision + conditionBonus
        for (let hit = 0; hit < (c.hits || 1) && enemy.hp > 0; hit++) {
          const priorBlock = enemy.block
          enemyDamage += hurt(enemy, damageValue(baseDamage, s.statuses, enemy.statuses), Boolean(c.armorPiercing))
          blocked += priorBlock - enemy.block
        }
        total += enemyDamage
        damageByTarget.push({ uid: enemy.uid, amount: enemyDamage })
      }
      s.powers.nextAttack = 0
      s.stats.damageDealt += total
    }
    if (c.type === 'skill') {
      s.turnStats.skills += 1
      if (heroId === 'aphai' && !s.turnStats.aphaiEchoUsed) { passiveDraw = 1; s.turnStats.aphaiEchoUsed = true; passives.push('aphai') }
    }
    const blockGained = (c.block ? Math.max(0, c.block + priorPowers.dexterity) : 0) + (isAttack ? priorPowers.blockOnAttack : 0)
    s.block += blockGained
    if (c.strength) s.statuses.strength += c.strength
    s.energy += (c.energy || 0) + passiveEnergy
    const siphoned = c.lifesteal ? Math.floor(total * Math.max(0, Math.min(1, c.lifesteal === true ? 1 : c.lifesteal))) : 0
    const restored = Math.min(s.maxHp - s.hp, (c.heal || 0) + siphoned)
    if (restored) s.hp += restored
    let burnApplied = (c.poison || 0) + (isAttack ? priorPowers.burnOnAttack : 0)
    if (burnApplied > 0 && targets.some(enemy => enemy.hp > 0) && heroId === 'phaen' && !s.turnStats.phaenEmberUsed) {
      burnApplied += 2; s.turnStats.phaenEmberUsed = true; passives.push('phaen')
    }
    for (const enemy of targets) {
      if (enemy.hp <= 0) continue
      if (c.weak) enemy.statuses.weak += c.weak
      if (c.vulnerable) enemy.statuses.vulnerable += c.vulnerable
      if (burnApplied) enemy.statuses.poison += burnApplied
    }
    for (const key of Object.keys(emptyPowers())) if (c[key]) s.powers[key] += c[key]
    const cardsBeforeDraw = s.hand.length
    draw(s, (c.draw || 0) + passiveDraw + (isAttack ? priorPowers.drawOnAttack : 0))
    const drawn = s.hand.length - cardsBeforeDraw
    // A card is in play while resolving: it cannot draw itself from discard.
    ;(c.exhaust ? s.exhaust : s.discard).push(ownedCard)
    log(s, `${c.name}${total ? ` deals ${total} damage` : blockGained ? ` grants ${blockGained} Block` : restored ? ` restores ${restored} HP` : ' played'}.`)
    finishBattle(s)
    effect(s, isAttack ? 'attack' : blockGained ? 'block' : c.heal ? 'heal' : 'power', isAttack ? total : blockGained || restored || c.strength || 0, c.target === 'self' ? 'player' : target?.uid ?? null, c.id, damageByTarget, { hits: c.hits || 1, blocked, outcome: s.phase, heal: restored, block: blockGained, drawn, burn: burnApplied, energyGained: (c.energy || 0) + passiveEnergy, passives })
    return s
  }

  if (action.type === 'END_TURN') {
    if (s.phase !== 'battle') return state
    const retained = []
    for (const owned of s.hand) {
      const definition = getCard(owned)
      if (definition.ethereal) s.exhaust.push(owned)
      else if (definition.retain) retained.push(owned)
      else s.discard.push(owned)
    }
    s.hand = retained
    // Existing debuffs expire after the player's turn. Fresh enemy debuffs
    // below keep their full duration for the following player turns.
    if (s.statuses.weak > 0) s.statuses.weak -= 1
    const priorVulnerable = s.statuses.vulnerable
    const sequence = []; let totalDamage = 0; let totalBlocked = 0
    const recordEnemyTurn = () => effect(s, 'enemyAttack', totalDamage, 'player', null, [{ uid: 'player', amount: totalDamage }], { blocked: totalBlocked, sequence, outcome: s.phase })
    // Burn bypasses Block and decays by one at the beginning of an enemy turn.
    for (const enemy of s.enemies.filter(e => e.hp > 0)) {
      if (enemy.statuses.poison > 0) {
        const burn = Math.min(enemy.hp, enemy.statuses.poison)
        enemy.hp -= burn; enemy.statuses.poison -= 1; s.stats.damageDealt += burn
        sequence.push({ uid: enemy.uid, target: enemy.uid, type: 'burn', damage: burn, blocked: 0, hits: 1 })
        log(s, `${enemy.name} takes ${burn} Burn damage.`)
      }
    }
    if (finishBattle(s)) { recordEnemyTurn(); return s }
    for (const enemy of s.enemies.filter(e => e.hp > 0)) {
      const intent = getIntent(enemy)
      enemy.block = 0
      let dealt = 0; let absorbed = 0
      if (intent.damage) {
        const template = ENEMIES[enemy.id].pattern[enemy.intentIndex % ENEMIES[enemy.id].pattern.length]
        for (let hit = 0; hit < intent.hits && s.hp > 0; hit++) {
          const priorBlock = s.block
          dealt += hurt(s, damageValue(template.damage + (enemy.attackBonus || 0), enemy.statuses, s.statuses))
          absorbed += priorBlock - s.block
        }
        totalDamage += dealt
        totalBlocked += absorbed
        log(s, `${enemy.name} attacks for ${dealt} damage.`)
      }
      let healed = 0
      if (s.hp > 0 && intent.heal) { healed = Math.min(intent.heal, enemy.maxHp - enemy.hp); enemy.hp += healed }
      sequence.push({ uid: enemy.uid, target: 'player', type: intent.type, damage: dealt, blocked: absorbed, block: intent.block || 0, heal: healed, strength: intent.strength || 0, weak: intent.weak || 0, vulnerable: intent.vulnerable || 0, hits: intent.hits })
      if (s.hp <= 0) { finishBattle(s); recordEnemyTurn(); return s }
      if (intent.block) enemy.block = intent.block
      if (intent.strength) enemy.statuses.strength += intent.strength
      if (intent.weak) s.statuses.weak += intent.weak
      if (intent.vulnerable) s.statuses.vulnerable += intent.vulnerable
      if (enemy.statuses.weak) enemy.statuses.weak -= 1
      if (enemy.statuses.vulnerable) enemy.statuses.vulnerable -= 1
      enemy.intentIndex += 1
    }
    if (priorVulnerable > 0) s.statuses.vulnerable = Math.max(0, s.statuses.vulnerable - 1)
    const carriedBlock = getClass(s).id === 'phisuea' ? Math.min(6, s.block) : 0
    s.turn += 1; s.turnStats = emptyTurnStats(); s.block = carriedBlock + (hasRelic(s, 'moonMirror') ? 3 : 0); s.energy = s.maxEnergy; draw(s, 5 + (hasRelic(s, 'windBell') ? 1 : 0))
    log(s, `Turn ${s.turn}. Energy restored.`)
    recordEnemyTurn()
    return s
  }

  if (action.type === 'CHOOSE_REWARD') {
    if (s.phase !== 'reward' || !s.rewardCards.includes(action.cardId)) return state
    const reward = instance(s, action.cardId); reward.upgraded = Boolean(s.rewardUpgraded)
    s.deck.push(reward); log(s, `Added ${CARDS[action.cardId].name}${reward.upgraded ? ' +' : ''} to your deck.`)
    leaveRoom(s); return s
  }
  if (action.type === 'SKIP_REWARD') {
    if (s.phase !== 'reward') return state
    leaveRoom(s); return s
  }
  if (action.type === 'CHOOSE_RELIC') {
    if (s.phase !== 'relic' || !s.relicChoices.includes(action.relicId) || s.relics.includes(action.relicId)) return state
    s.relics.push(action.relicId)
    if (action.relicId === 'lotusHeart') { s.maxHp += 18; s.hp = Math.min(s.maxHp, s.hp + 18) }
    setMaxEnergy(s)
    log(s, `Claimed ${RELICS[action.relicId].name}.`)
    leaveRoom(s); return s
  }
  if (action.type === 'CHOOSE_NODE') {
    if (s.phase !== 'map') return state
    const chosen = getAvailableNodes(s).find(n => n.id === action.nodeId)
    if (!chosen) return state
    s.floor = chosen.floor; s.act = getAct(s).id; s.currentNode = chosen.id; s.path.push(chosen.id)
    if (['battle', 'elite', 'boss'].includes(chosen.type)) beginBattle(s, chosen.type)
    else {
      s.phase = chosen.type; log(s, `Floor ${s.floor}: ${chosen.name}.`)
      if (chosen.type === 'shop') s.shopItems = shuffle(s, rewardPool(s)).slice(0, 3).map(cardId => ({ cardId, price: CARDS[cardId].rarity === 'rare' ? 70 : CARDS[cardId].rarity === 'uncommon' ? 45 : 30, sold: false }))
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
    const event = s.event || eventChoices(s)
    if (choice === 'wisdom' && s.hp > event.cost && CARDS[event.rewardCard]) { s.hp -= event.cost; s.deck.push(instance(s, event.rewardCard)); log(s, `Learned ${CARDS[event.rewardCard].name}. Lost ${event.cost} HP.`) }
    else if (choice === 'vitality') { s.hp = Math.min(s.maxHp, s.hp + event.heal); log(s, `Restored ${event.heal} HP.`) }
    else if (choice === 'fortune') { s.gold += event.gold; s.stats.goldEarned += event.gold; log(s, `Found ${event.gold} gold.`) }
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
