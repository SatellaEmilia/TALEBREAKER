/**
 * Read-only combat forecasts. Run the same immutable rules as an actual action
 * and retain only the information a player can use to make that decision.
 * In particular, never duplicate the damage, passive, or relic formulas here.
 */
import { gameReducer, getCard, getPotion } from './engine.js'

const increase = (after, before) => Math.max(0, (after || 0) - (before || 0))
const emptyPreview = reason => ({
  valid: false, reason, targets: [], block: 0, heal: 0,
  energySpent: 0, energyGained: 0, drawn: 0, passives: [], powers: [],
  damage: 0, totalBlocked: 0, warnings: [], outcome: null,
})

function checkTarget(state, definition, targetUID) {
  if (definition.target !== 'enemy') return null
  if (targetUID == null) return 'choose-target'
  if (typeof targetUID !== 'string' || !state.enemies.some(enemy => enemy.uid === targetUID && enemy.hp > 0)) return 'invalid-target'
  return null
}

function describeResolution(state, next, definition, targetUID, cost) {
  const effect = next.lastEffect || {}
  const livingTargets = definition.target === 'all'
    ? state.enemies.filter(enemy => enemy.hp > 0)
    : definition.target === 'enemy'
      ? state.enemies.filter(enemy => enemy.uid === targetUID && enemy.hp > 0)
      : []
  const targets = livingTargets.map(before => {
    const hit = effect.targets?.find(target => target.uid === before.uid)
    // Rootwarden can replace its root actors on a phase transition. Their
    // original UIDs still belong to the resolved attack, so use its measured
    // damage rather than silently reporting their pre-attack HP.
    const after = next.enemies.find(enemy => enemy.uid === before.uid) || (hit ? {
      ...before, hp: Math.max(0, before.hp - (hit.amount || 0)),
      block: Math.max(0, (before.block || 0) - (hit.blocked || 0)),
    } : before)
    const damage = Number.isFinite(hit?.amount) ? Math.max(0, hit.amount) : increase(before.hp, after.hp)
    const blocked = Number.isFinite(hit?.blocked)
      ? Math.max(0, hit.blocked)
      : definition.armorPiercing ? 0 : Math.min(before.block || 0, increase(before.block, after.block))
    return {
      uid: before.uid, name: before.name, nameTh: before.nameTh,
      damage, blocked, beforeHp: before.hp, afterHp: after.hp,
      beforeBlock: before.block || 0, afterBlock: after.block || 0,
      burn: increase(after.statuses?.poison, before.statuses?.poison),
      weak: increase(after.statuses?.weak, before.statuses?.weak),
      vulnerable: increase(after.statuses?.vulnerable, before.statuses?.vulnerable),
      defeated: before.hp > 0 && after.hp <= 0,
    }
  })
  const powers = Object.keys(next.powers || {}).flatMap(id => {
    const amount = increase(next.powers[id], state.powers?.[id])
    return amount ? [{ id, amount }] : []
  })
  const strength = increase(next.statuses?.strength, state.statuses?.strength)
  if (strength) powers.push({ id: 'strength', amount: strength })
  const phaseChanges = (effect.bossEvents || []).filter(event => event.type === 'phase')
  const warnings = phaseChanges.map(event => {
    const boss = state.enemies.find(enemy => enemy.uid === event.uid)
    return boss?.id === 'rootwarden'
      ? { id: 'root-regrowth', description: 'Triggers phase two: both roots regrow. A warning turn gives you time to prepare.', descriptionTh: 'เข้าสู่ระยะที่สอง รากทั้งสองงอกใหม่ มีเทิร์นเตือนให้เตรียมตัว' }
      : { id: 'phase-two', description: 'Triggers phase two. A warning turn gives you time to prepare for the stronger pattern.', descriptionTh: 'เข้าสู่ระยะที่สอง มีเทิร์นเตือนให้เตรียมรับรูปแบบการโจมตีที่รุนแรงขึ้น' }
  })
  return {
    valid: true, reason: null, targets,
    // These are resolution amounts rather than the final-state differences:
    // victory can reset Block and grant additional healing after the card.
    block: Math.max(0, effect.block || 0), heal: Math.max(0, effect.heal || 0),
    energySpent: cost, energyGained: Math.max(0, effect.energyGained || 0),
    drawn: Math.max(0, effect.drawn || 0),
    passives: [...(effect.passives || [])], powers,
    damage: targets.reduce((sum, target) => sum + target.damage, 0),
    totalBlocked: targets.reduce((sum, target) => sum + target.blocked, 0),
    warnings, outcome: next.phase,
  }
}

/** A single-target card requires an explicit living enemy UID. */
export function previewCard(state, index, targetUID) {
  if (!state || state.phase !== 'battle') return emptyPreview('not-battle')
  if (!Number.isInteger(index) || !state.hand?.[index]) return emptyPreview('missing-card')
  const definition = getCard(state.hand[index])
  if (!definition) return emptyPreview('missing-card')
  if (state.energy < definition.cost) return emptyPreview('not-enough-energy')
  const targetError = checkTarget(state, definition, targetUID)
  if (targetError) return emptyPreview(targetError)
  const next = gameReducer(state, { type: 'PLAY_CARD', index, target: targetUID })
  if (next === state) return emptyPreview('unavailable')
  return describeResolution(state, next, definition, targetUID, definition.cost)
}

/** Potions obey the same phase, target, and inventory rules as their Use action. */
export function previewPotion(state, slot, targetUID) {
  if (!state || ['victory', 'defeat', 'boon'].includes(state.phase)) return emptyPreview('unavailable')
  if (!Number.isInteger(slot) || slot < 0 || slot > 2) return emptyPreview('missing-potion')
  const definition = getPotion(state.potions?.[slot])
  if (!definition) return emptyPreview('missing-potion')
  if (state.phase !== 'battle' && !definition.usableOutsideBattle) return emptyPreview('not-battle')
  if (definition.heal && state.hp === state.maxHp) return emptyPreview('cannot-heal')
  const targetError = checkTarget(state, definition, targetUID)
  if (targetError) return emptyPreview(targetError)
  const next = gameReducer(state, { type: 'USE_POTION', slot, target: targetUID })
  if (next === state) return emptyPreview('unavailable')
  return describeResolution(state, next, definition, targetUID, 0)
}

/** Includes Burn deaths, debuffs, multi-hit attacks, and carried Block. */
export function previewEndTurn(state) {
  const invalid = { valid: false, damage: 0, blocked: 0, hpAfter: state?.hp || 0, blockAfter: state?.block || 0, sequence: [], outcome: state?.phase || null }
  if (!state || state.phase !== 'battle') return invalid
  const next = gameReducer(state, { type: 'END_TURN' })
  if (next === state) return invalid
  const effect = next.lastEffect || {}
  return {
    valid: true, damage: Math.max(0, effect.amount || 0),
    blocked: Math.max(0, effect.blocked || 0),
    hpAfter: next.hp, blockAfter: next.block,
    sequence: (effect.sequence || []).map(step => ({ ...step })),
    outcome: next.phase,
  }
}

const rule = (id, name, nameTh, description, descriptionTh, duration, durationTh) => Object.freeze({ id, name, nameTh, description, descriptionTh, duration, durationTh })

/** Shared definitions for mouse, keyboard, and touch status explanations. */
export const STATUS_RULES = Object.freeze({
  strength: rule('strength', 'Strength', 'พลังโจมตี', 'Adds its amount to each attack hit before Weak and Vulnerable are applied. It does not increase potion or Burn damage.', 'เพิ่มความเสียหายตามจำนวนในทุกครั้งที่โจมตี ก่อนคำนวณอ่อนแรงและเปราะบาง ไม่เพิ่มความเสียหายจากน้ำยาหรือเผาไหม้', 'Lasts for this battle.', 'คงอยู่ตลอดการต่อสู้นี้'),
  weak: rule('weak', 'Weak', 'อ่อนแรง', 'Attack damage is reduced by 25%, rounded down after all damage modifiers. Affects every hit.', 'ลดความเสียหายโจมตี 25% ปัดเศษลงหลังคำนวณตัวปรับทั้งหมด มีผลกับทุกครั้งที่โจมตี', 'The counter falls by 1 after the affected actor’s turn.', 'จำนวนลดลง 1 หลังเทิร์นของผู้ที่ติดสถานะ'),
  vulnerable: rule('vulnerable', 'Vulnerable', 'เปราะบาง', 'Takes 50% more attack damage before Block, rounded down after all damage modifiers. Does not increase potion or Burn damage.', 'รับความเสียหายโจมตีเพิ่ม 50% ก่อนหักเกราะ ปัดเศษลงหลังคำนวณตัวปรับทั้งหมด ไม่เพิ่มความเสียหายจากน้ำยาหรือเผาไหม้', 'Enemies lose 1 after acting. Existing player Vulnerable loses 1 after the enemy turn; a newly applied stack keeps its duration.', 'ศัตรูลดลง 1 หลังออกท่า ผู้เล่นลดลง 1 หลังเทิร์นศัตรู แต่สถานะที่เพิ่งได้รับยังคงระยะเวลาเต็ม'),
  poison: rule('poison', 'Burn', 'เผาไหม้', 'At the beginning of the enemy turn, deals damage equal to its current amount directly to HP, ignoring Block. A defeated enemy cannot act.', 'เมื่อเริ่มเทิร์นศัตรู สร้างความเสียหายต่อชีวิตตามจำนวนที่มี โดยไม่สนเกราะ ศัตรูที่ถูกปราบจะออกท่าไม่ได้', 'After dealing damage, Burn decreases by 1.', 'หลังสร้างความเสียหาย จำนวนเผาไหม้ลดลง 1'),
  block: rule('block', 'Block', 'เกราะ', 'Absorbs incoming attack damage one for one. Piercing attacks and Burn bypass it. Unused player Block normally clears before the next player turn.', 'รับความเสียหายโจมตีแทนชีวิตหน่วยต่อหน่วย การโจมตีทะลุเกราะและเผาไหม้ข้ามเกราะได้ โดยปกติเกราะผู้เล่นที่เหลือจะหายก่อนเทิร์นถัดไป', 'Phisuea retains up to 6 unused Block; Tide Shell retains 3 more. Enemy Block clears when that enemy acts.', 'นางผีเสื้อสมุทรเก็บเกราะได้สูงสุด 6 และเปลือกเกลียวคลื่นเพิ่มอีก 3 เกราะศัตรูหายเมื่อศัตรูตนนั้นออกท่า'),
  nextAttack: rule('nextAttack', 'Prepared Strike', 'เตรียมโจมตี', 'Adds this amount of damage to every hit of the next attack card, before Strength, Weak, and Vulnerable are calculated.', 'เพิ่มความเสียหายตามจำนวนในทุกครั้งของไพ่โจมตีใบถัดไป ก่อนคำนวณพลังโจมตี อ่อนแรง และเปราะบาง', 'Consumed by the next attack card; otherwise lasts this battle.', 'ใช้หมดเมื่อใช้ไพ่โจมตีใบถัดไป หรือคงอยู่จนจบการต่อสู้'),
  drawOnAttack: rule('drawOnAttack', 'Flow', 'จังหวะต่อเนื่อง', 'After each attack card resolves, draw this many cards, up to the 10-card hand limit. Triggers once per card, regardless of its number of hits.', 'หลังไพ่โจมตีแต่ละใบทำงาน จั่วไพ่ตามจำนวน สูงสุด 10 ใบในมือ ทำงานหนึ่งครั้งต่อไพ่ ไม่ขึ้นกับจำนวนครั้งโจมตี', 'Lasts for this battle.', 'คงอยู่ตลอดการต่อสู้นี้'),
  blockOnAttack: rule('blockOnAttack', 'Guarded Assault', 'รุกพร้อมรับ', 'Each attack card grants this much Block after its damage. Triggers once per card, regardless of its number of hits.', 'ไพ่โจมตีแต่ละใบมอบเกราะตามจำนวนหลังสร้างความเสียหาย ทำงานหนึ่งครั้งต่อไพ่ ไม่ขึ้นกับจำนวนครั้งโจมตี', 'Lasts for this battle.', 'คงอยู่ตลอดการต่อสู้นี้'),
  burnOnAttack: rule('burnOnAttack', 'Ember Edge', 'คมเพลิง', 'Each attack card applies this much Burn to every surviving target after damage. Khun Phaen adds 2 Burn to the first card that applies Burn each turn.', 'ไพ่โจมตีแต่ละใบทำให้เป้าหมายที่รอดเผาไหม้ตามจำนวนหลังรับความเสียหาย ขุนแผนเพิ่มเผาไหม้ 2 หน่วยแก่ไพ่ใบแรกที่เผาไหม้ในแต่ละเทิร์น', 'Lasts for this battle.', 'คงอยู่ตลอดการต่อสู้นี้'),
  dexterity: rule('dexterity', 'Dexterity', 'ความคล่องตัว', 'Adds its amount to Block printed on a card. Does not increase Block from potions, relics, or Guarded Assault. The card that grants Dexterity uses your previous amount.', 'เพิ่มเกราะตามจำนวนให้เกราะที่ระบุบนไพ่ ไม่เพิ่มเกราะจากน้ำยา วัตถุวิเศษ หรือรุกพร้อมรับ ไพ่ที่มอบความคล่องตัวใช้จำนวนเดิมในการคำนวณเกราะ', 'Lasts for this battle.', 'คงอยู่ตลอดการต่อสู้นี้'),
  retain: rule('retain', 'Retain', 'เก็บค้างมือ', 'An unplayed card with Retain stays in your hand when you end your turn. It still counts toward the 10-card hand limit.', 'ไพ่เก็บค้างมือที่ยังไม่ใช้จะอยู่ในมือเมื่อจบเทิร์น และยังนับรวมในขีดจำกัดไพ่ในมือ 10 ใบ', 'Until played, exhausted, or the battle ends.', 'จนกว่าจะใช้ พักไพ่ หรือจบการต่อสู้'),
  innate: rule('innate', 'Innate', 'ติดตัว', 'This card is included in your opening hand when a battle begins, within the 10-card hand limit.', 'ไพ่ใบนี้อยู่ในมือเมื่อเริ่มการต่อสู้ โดยยังมีขีดจำกัดไพ่ในมือ 10 ใบ', 'Applies at the start of each battle.', 'ทำงานเมื่อเริ่มการต่อสู้แต่ละครั้ง'),
  ethereal: rule('ethereal', 'Ethereal', 'เลือนสลาย', 'If this card remains unplayed at end of turn, move it to the exhaust pile instead of discarding or retaining it.', 'หากยังไม่ใช้เมื่อจบเทิร์น ไพ่จะเข้ากองพักแทนการทิ้งหรือเก็บค้างมือ', 'An exhausted card returns to your deck next battle.', 'ไพ่ที่พักจะกลับเข้าสำรับในการต่อสู้ถัดไป'),
  exhaust: rule('exhaust', 'Exhaust', 'พักไพ่', 'After this card resolves, move it to the exhaust pile. It cannot be redrawn during this battle.', 'หลังไพ่ทำงาน ให้นำเข้ากองพัก และไม่สามารถจั่วใหม่ในการต่อสู้นี้', 'Returns to your deck next battle.', 'กลับเข้าสำรับในการต่อสู้ถัดไป'),
})
