/**
 * Original Thai fantasy techniques. This catalogue contains no third-party card
 * names, rules text, artwork, or catalogue data. Every class has 30 techniques;
 * artIndex identifies its own cell in that class's 6 × 5 illustration atlas.
 */

function describe(values) {
  const en = []; const th = []
  const all = values.target === 'all'
  if (values.damage) {
    en.push(`Deal ${values.damage} damage${values.hits ? ` ${values.hits} times` : ''}${all ? ' to ALL enemies' : ''}.`)
    th.push(`สร้างความเสียหาย ${values.damage} หน่วย${values.hits ? ` ${values.hits} ครั้ง` : ''}${all ? 'แก่ศัตรูทั้งหมด' : ''}`)
  }
  if (values.damagePerBlock) {
    en.push(`Deal ${values.damage ? 'additional ' : ''}damage equal to ${Math.round(values.damagePerBlock * 100)}% of your Block${all ? ' to ALL enemies' : ''}.`)
    th.push(`สร้างความเสียหาย${values.damage ? 'เพิ่ม' : ''}เท่ากับ ${Math.round(values.damagePerBlock * 100)}% ของเกราะที่มี${all ? 'แก่ศัตรูทั้งหมด' : ''}`)
  }
  if (values.bonusVsBurn) { en.push(`Deal ${values.bonusVsBurn} extra damage per hit to a Burning enemy.`); th.push(`แต่ละครั้งสร้างความเสียหายเพิ่ม ${values.bonusVsBurn} หน่วยแก่ศัตรูที่กำลังเผาไหม้`) }
  if (values.bonusVsWeak) { en.push(`Deal ${values.bonusVsWeak} extra damage per hit to a Weak enemy.`); th.push(`แต่ละครั้งสร้างความเสียหายเพิ่ม ${values.bonusVsWeak} หน่วยแก่ศัตรูที่อ่อนแรง`) }
  if (values.armorPiercing) { en.push('Ignore enemy Block.'); th.push('โจมตีทะลุเกราะศัตรู') }
  if (values.lifesteal) { en.push(`Heal for ${Math.round(values.lifesteal * 100)}% of HP damage dealt.`); th.push(`ฟื้นชีวิตเท่ากับ ${Math.round(values.lifesteal * 100)}% ของความเสียหายที่ลดชีวิตศัตรู`) }
  if (values.block) { en.push(`Gain ${values.block} Block.`); th.push(`ได้รับเกราะ ${values.block} หน่วย`) }
  if (values.strength) { en.push(`Gain ${values.strength} Strength this battle.`); th.push(`ได้รับพลังโจมตี ${values.strength} หน่วยตลอดการต่อสู้`) }
  if (values.dexterity) { en.push(`Gain ${values.dexterity} Dexterity this battle.`); th.push(`ได้รับความคล่องตัว ${values.dexterity} หน่วย เพิ่มเกราะจากไพ่ตลอดการต่อสู้`) }
  if (values.weak) { en.push(`Apply ${values.weak} Weak${all ? ' to ALL enemies' : ''}.`); th.push(`ทำให้ศัตรู${all ? 'ทั้งหมด' : ''}อ่อนแรง ${values.weak} เทิร์น`) }
  if (values.vulnerable) { en.push(`Apply ${values.vulnerable} Vulnerable${all ? ' to ALL enemies' : ''}.`); th.push(`ทำให้ศัตรู${all ? 'ทั้งหมด' : ''}เปราะบาง ${values.vulnerable} เทิร์น`) }
  if (values.poison) { en.push(`Apply ${values.poison} Burn${all ? ' to ALL enemies' : ''}.`); th.push(`เผาไหม้ศัตรู${all ? 'ทั้งหมด' : ''} ${values.poison} หน่วย`) }
  if (values.nextAttack) { en.push(`Your next attack card deals ${values.nextAttack} extra damage per hit.`); th.push(`ไพ่โจมตีใบถัดไปสร้างความเสียหายเพิ่ม ${values.nextAttack} หน่วยต่อครั้ง`) }
  if (values.drawOnAttack) { en.push(`This battle, draw ${values.drawOnAttack} card${values.drawOnAttack > 1 ? 's' : ''} after each attack card.`); th.push(`ตลอดการต่อสู้ จั่วไพ่ ${values.drawOnAttack} ใบหลังใช้ไพ่โจมตีแต่ละใบ`) }
  if (values.blockOnAttack) { en.push(`This battle, gain ${values.blockOnAttack} Block after each attack card.`); th.push(`ตลอดการต่อสู้ ได้รับเกราะ ${values.blockOnAttack} หน่วยหลังใช้ไพ่โจมตีแต่ละใบ`) }
  if (values.burnOnAttack) { en.push(`This battle, each attack card applies ${values.burnOnAttack} Burn to its targets.`); th.push(`ตลอดการต่อสู้ ไพ่โจมตีแต่ละใบทำให้เป้าหมายเผาไหม้ ${values.burnOnAttack} หน่วย`) }
  if (values.draw) { en.push(`Draw ${values.draw} card${values.draw > 1 ? 's' : ''}.`); th.push(`จั่วไพ่ ${values.draw} ใบ`) }
  if (values.energy) { en.push(`Gain ${values.energy} Energy.`); th.push(`ได้รับพลังงาน ${values.energy} หน่วย`) }
  if (values.heal) { en.push(`Restore ${values.heal} HP.`); th.push(`ฟื้นฟูพลังชีวิต ${values.heal} หน่วย`) }
  if (values.innate) { en.push('Innate.'); th.push('อยู่ในมือเมื่อเริ่มการต่อสู้') }
  if (values.retain) { en.push('Retain.'); th.push('เก็บไว้ในมือเมื่อจบเทิร์น') }
  if (values.ethereal) { en.push('Ethereal.'); th.push('หากไม่ใช้ จะพักไพ่เมื่อจบเทิร์น') }
  if (values.exhaust) { en.push('Exhaust.'); th.push('ใช้แล้วพักไพ่') }
  return { description: en.join(' '), descriptionTh: th.join(' ') }
}

const define = (classId, artIndex, id, name, nameTh, type, cost, values, upgrade, rarity = 'common') => {
  const art = type === 'attack' ? (values.poison ? 'flame' : 'strike') : type === 'power' ? 'staff' : values.draw ? 'lullaby' : 'guard'
  const icon = values.poison || values.burnOnAttack ? 'flame' : values.heal || values.lifesteal ? 'heart' : type === 'attack' ? 'sword' : values.block || values.dexterity ? 'shield' : classId === 'aphai' ? 'music' : 'sun'
  const resolved = { target: type === 'attack' ? 'enemy' : 'self', ...values }
  return { id, name, nameTh, type, cost, classId, artIndex, art, icon, rarity, ...resolved, ...describe(resolved), upgrade }
}

const rama = [
  ['ramashot', 'Arrow of Ayodhya', 'ศรอโยธยา', 'attack', 1, { damage: 7, vulnerable: 1 }, { damage: 10, vulnerable: 2 }],
  ['reedarrow', 'Reed Needle', 'ศรปล้องอ้อ', 'attack', 0, { damage: 4, armorPiercing: true }, { damage: 7 }],
  ['silkstring', 'Silken Bowstring', 'สายศรแพรไหม', 'attack', 1, { damage: 4, hits: 2 }, { damage: 6 }],
  ['watchfulshaft', 'Watchful Shaft', 'ศรยามเฝ้า', 'attack', 1, { damage: 6, block: 4 }, { damage: 9, block: 6 }],
  ['lotuspoint', 'Lotus Point', 'ปลายศรบัว', 'attack', 1, { damage: 8, bonusVsWeak: 5 }, { damage: 11, bonusVsWeak: 7 }, 'uncommon'],
  ['dawnquiver', 'Dawn Quiver', 'แล่งศรอรุณ', 'attack', 2, { damage: 4, hits: 3 }, { damage: 6 }, 'uncommon'],
  ['leaffallvolley', 'Leaf-Fall Volley', 'ห่าศรใบไม้ร่วง', 'attack', 2, { damage: 7, vulnerable: 1, target: 'all' }, { damage: 10, vulnerable: 2 }, 'uncommon'],
  ['glimmerpiercer', 'Glimmer Piercer', 'ศรเจาะประกาย', 'attack', 2, { damage: 15, armorPiercing: true }, { damage: 21 }, 'uncommon'],
  ['rainpiercer', 'Rain-Woven Arrow', 'ศรสานสายฝน', 'attack', 1, { damage: 9, draw: 1 }, { damage: 12 }],
  ['highcanopy', 'Above the Canopy', 'เหนือเรือนยอด', 'attack', 2, { damage: 17, retain: true }, { damage: 23 }, 'uncommon'],
  ['distantthunder', 'Distant Thunder', 'อสนีไกล', 'attack', 3, { damage: 29, vulnerable: 2 }, { damage: 37, vulnerable: 3 }, 'rare'],
  ['oatharrow', 'Arrow of the Oath', 'ศรแห่งสัตย์', 'attack', 2, { damage: 12, vulnerable: 3, draw: 1 }, { damage: 17, vulnerable: 4 }, 'rare'],
  ['horizonsplit', 'Split the Horizon', 'ผ่าขอบฟ้า', 'attack', 2, { damage: 9, armorPiercing: true, target: 'all' }, { damage: 13 }, 'rare'],
  ['steadybow', 'Steady the Bow', 'ตั้งคันศร', 'skill', 1, { block: 6, nextAttack: 3 }, { block: 9, nextAttack: 5 }],
  ['rangelesson', 'Read the Distance', 'หยั่งระยะ', 'skill', 0, { vulnerable: 1, draw: 1, target: 'enemy' }, { vulnerable: 2 }],
  ['reedblind', 'Reed Blind', 'ซุ้มอ้อกำบัง', 'skill', 1, { weak: 2, block: 4, target: 'enemy' }, { weak: 3, block: 6 }],
  ['silkenretreat', 'Silken Retreat', 'ถอยย่างแพรไหม', 'skill', 1, { block: 7, draw: 1 }, { block: 10 }],
  ['markofsun', 'Mark of the Sun', 'ตราสุริยา', 'skill', 1, { vulnerable: 3, target: 'all' }, { vulnerable: 4 }, 'uncommon'],
  ['quietfletching', 'Quiet Fletching', 'ขนนกไร้เสียง', 'skill', 0, { nextAttack: 5, exhaust: true }, { nextAttack: 8 }],
  ['blindcorner', 'Sheltered Corner', 'มุมกำบัง', 'skill', 1, { block: 5, retain: true }, { block: 8 }],
  ['balancedstance', 'Archer’s Balance', 'สมดุลนักธนู', 'skill', 1, { dexterity: 2, exhaust: true }, { dexterity: 3 }, 'uncommon'],
  ['hollowshaft', 'Hollow Shaft', 'ก้านศรกลวง', 'skill', 1, { draw: 3, exhaust: true }, { draw: 4 }, 'uncommon'],
  ['lastsight', 'One Clear Sight', 'มองทะลุหมอก', 'skill', 0, { draw: 1, nextAttack: 4, exhaust: true }, { draw: 2, nextAttack: 6 }, 'uncommon'],
  ['royalcanopy', 'Royal Canopy', 'ฉัตรพิทักษ์', 'skill', 2, { block: 19, innate: true }, { block: 25 }, 'rare'],
  ['trailsign', 'Signs on the Trail', 'รอยนำทาง', 'skill', 1, { block: 10, vulnerable: 1, target: 'all' }, { block: 14, vulnerable: 2 }, 'rare'],
  ['vanguardvow', 'Vow at the Gate', 'สัตย์หน้าประตู', 'power', 1, { strength: 2, draw: 1, exhaust: true }, { strength: 3 }, 'uncommon'],
  ['carvedquiver', 'The Carved Quiver', 'แล่งศรสลัก', 'power', 1, { drawOnAttack: 1, exhaust: true }, { cost: 0 }, 'rare'],
  ['goldenfletching', 'Golden Fletching', 'ขนนกสุวรรณ', 'power', 2, { nextAttack: 10, strength: 2, exhaust: true }, { nextAttack: 14, strength: 3 }, 'rare'],
  ['forestdiscipline', 'Forest Discipline', 'วินัยกลางพนา', 'power', 1, { blockOnAttack: 2, exhaust: true }, { blockOnAttack: 3 }, 'uncommon'],
  ['farwatch', 'The Far Watch', 'ยามเฝ้าไกล', 'power', 2, { dexterity: 2, drawOnAttack: 1, exhaust: true }, { dexterity: 3 }, 'rare'],
]

const aphai = [
  ['openingnote', 'The Opening Note', 'ปฐมเสียง', 'attack', 1, { damage: 6, weak: 1 }, { damage: 9, weak: 2 }],
  ['shelltap', 'Tap of the Shell', 'เคาะเปลือกหอย', 'attack', 0, { damage: 3, draw: 1 }, { damage: 5 }],
  ['refraincut', 'Refrain of Reeds', 'สร้อยเพลงกออ้อ', 'attack', 1, { damage: 3, hits: 2, draw: 1 }, { damage: 5 }],
  ['bamboocrescendo', 'Bamboo Crescendo', 'ขลุ่ยไผ่ก้อง', 'attack', 2, { damage: 14, weak: 2 }, { damage: 19, weak: 3 }, 'uncommon'],
  ['echoingreed', 'Echoing Reed', 'ลำอ้อสะท้อน', 'attack', 1, { damage: 7, bonusVsWeak: 6 }, { damage: 10, bonusVsWeak: 8 }],
  ['choruswake', 'Wake of the Chorus', 'คลื่นประสานเสียง', 'attack', 2, { damage: 7, weak: 1, target: 'all' }, { damage: 10, weak: 2 }, 'uncommon'],
  ['sharpwhistle', 'A Sharp Whistle', 'ผิวปากแหลม', 'attack', 1, { damage: 11, armorPiercing: true }, { damage: 15 }],
  ['pearlrhythm', 'Pearl Rhythm', 'จังหวะไข่มุก', 'attack', 1, { damage: 8, block: 4 }, { damage: 11, block: 6 }],
  ['moonlitduet', 'Moonlit Duet', 'เพลงคู่ใต้จันทร์', 'attack', 2, { damage: 6, hits: 2, heal: 2, exhaust: true }, { damage: 8, heal: 4 }, 'uncommon'],
  ['coastalsolo', 'Coastal Solo', 'เพลงเดี่ยวริมฝั่ง', 'attack', 1, { damage: 9, retain: true }, { damage: 13 }],
  ['sunglassshatter', 'Shatter the Sea Glass', 'สะท้านแก้วสมุทร', 'attack', 2, { damage: 18, vulnerable: 2 }, { damage: 24, vulnerable: 3 }, 'rare'],
  ['finalcrescendo', 'The Last Rising Note', 'เสียงสุดท้ายทะยาน', 'attack', 3, { damage: 11, hits: 3, weak: 2, exhaust: true }, { damage: 15 }, 'rare'],
  ['sirenanswer', 'Answer to the Siren', 'ขานรับเพลงมายา', 'attack', 2, { damage: 10, bonusVsWeak: 6, target: 'all' }, { damage: 14, bonusVsWeak: 8 }, 'rare'],
  ['gentlechord', 'Gentle Chord', 'สายเสียงอ่อนโยน', 'skill', 1, { block: 6, draw: 1 }, { block: 9 }],
  ['breathmark', 'A Breath Between Notes', 'พักลมระหว่างเสียง', 'skill', 0, { weak: 1, draw: 1, target: 'enemy' }, { weak: 2 }],
  ['soothingmeasure', 'Soothing Measure', 'ทำนองปลอบขวัญ', 'skill', 1, { block: 9, weak: 1, target: 'enemy' }, { block: 12, weak: 2 }],
  ['seachange', 'Change of the Sea', 'เปลี่ยนเพลงสมุทร', 'skill', 1, { draw: 2, retain: true }, { draw: 3 }, 'uncommon'],
  ['cadencebreak', 'Break the Cadence', 'ขัดจังหวะ', 'skill', 0, { weak: 2, target: 'enemy', exhaust: true }, { weak: 3 }],
  ['saltwindrest', 'Rest in the Salt Wind', 'พักกลางลมเค็ม', 'skill', 1, { heal: 6, draw: 1, exhaust: true }, { heal: 9, draw: 2 }, 'uncommon'],
  ['hushedchorus', 'Hushed Chorus', 'ประสานเสียงแผ่ว', 'skill', 1, { weak: 2, target: 'all' }, { weak: 3 }],
  ['pearlpause', 'Pearl Pause', 'หยุดเสียงมุก', 'skill', 0, { block: 4, ethereal: true }, { block: 7 }],
  ['risingoctave', 'Rising Octave', 'เสียงคู่แปดทะยาน', 'skill', 1, { energy: 2, exhaust: true }, { energy: 3 }, 'uncommon'],
  ['distantreply', 'A Distant Reply', 'เสียงขานจากไกล', 'skill', 1, { nextAttack: 5, draw: 2 }, { nextAttack: 8, draw: 3 }, 'uncommon'],
  ['tenderinterval', 'Tender Interval', 'ช่วงเสียงละมุน', 'skill', 2, { block: 16, heal: 4, exhaust: true }, { block: 22, heal: 6 }, 'rare'],
  ['tidalnotation', 'Tidal Notation', 'โน้ตลายคลื่น', 'skill', 2, { draw: 3, weak: 2, target: 'all' }, { draw: 4, weak: 3 }, 'rare'],
  ['unbrokenmelody', 'Unbroken Melody', 'ทำนองไม่สิ้นสาย', 'power', 1, { drawOnAttack: 1, exhaust: true }, { cost: 0 }, 'rare'],
  ['measuredpulse', 'Measured Pulse', 'จังหวะมั่นคง', 'power', 1, { blockOnAttack: 2, exhaust: true }, { blockOnAttack: 3 }, 'uncommon'],
  ['steadyrhythm', 'Rhythm of the Heart', 'จังหวะแห่งใจ', 'power', 1, { dexterity: 2, draw: 1, exhaust: true }, { dexterity: 3, draw: 2 }, 'uncommon'],
  ['oceanicresonance', 'Ocean Resonance', 'เสียงก้องมหาสมุทร', 'power', 2, { strength: 2, blockOnAttack: 2, exhaust: true }, { strength: 3, blockOnAttack: 3 }, 'rare'],
  ['chorusofhome', 'Chorus of Home', 'เพลงประสานคืนถิ่น', 'power', 2, { drawOnAttack: 1, dexterity: 2, block: 8, exhaust: true }, { dexterity: 3, block: 12 }, 'rare'],
]

const phaen = [
  ['emberblade', 'Ember-Edged Blade', 'ดาบคมถ่าน', 'attack', 1, { damage: 6, poison: 2 }, { damage: 9, poison: 3 }],
  ['cinderneedle', 'Cinder Needle', 'เข็มสะเก็ดเพลิง', 'attack', 0, { damage: 3, poison: 1, ethereal: true }, { damage: 5, poison: 2 }],
  ['blackwrit', 'The Black Writ', 'อักขระดำ', 'attack', 1, { damage: 8, draw: 1, exhaust: true }, { damage: 12, draw: 2 }],
  ['saffronedge', 'Saffron Edge', 'คมดาบชาด', 'attack', 1, { damage: 5, hits: 2, poison: 1 }, { damage: 7, poison: 2 }, 'uncommon'],
  ['ashoffering', 'Ash Offering', 'บูชาเถ้าธุลี', 'attack', 2, { damage: 18, exhaust: true }, { damage: 26 }],
  ['smokedagger', 'Smoke-Hidden Dagger', 'กริชเร้นควัน', 'attack', 1, { damage: 7, bonusVsBurn: 7 }, { damage: 10, bonusVsBurn: 10 }],
  ['spiritfang', 'Spirit Fang', 'เขี้ยววิญญาณ', 'attack', 2, { damage: 14, lifesteal: .4, exhaust: true }, { damage: 20, lifesteal: .5 }, 'uncommon'],
  ['kindledarc', 'Kindled Arc', 'วงดาบจุดเพลิง', 'attack', 2, { damage: 7, poison: 3, target: 'all' }, { damage: 10, poison: 4 }, 'uncommon'],
  ['templebrand', 'Temple Brand', 'ตราเพลิงอาราม', 'attack', 1, { damage: 8, vulnerable: 1, poison: 2 }, { damage: 11, vulnerable: 2, poison: 3 }],
  ['lanternambush', 'Lantern Ambush', 'ซุ่มเงาโคม', 'attack', 1, { damage: 11, innate: true }, { damage: 15 }, 'uncommon'],
  ['funeralcomet', 'Comet of Ashes', 'ดาวหางเถ้าถ่าน', 'attack', 3, { damage: 28, poison: 8, exhaust: true }, { damage: 36, poison: 12 }, 'rare'],
  ['scriptstorm', 'Storm of Scripts', 'พายุอักขระ', 'attack', 2, { damage: 4, hits: 3, armorPiercing: true }, { damage: 6 }, 'rare'],
  ['sealedinferno', 'Unseal the Inferno', 'คลายผนึกอัคคี', 'attack', 2, { damage: 12, bonusVsBurn: 8, target: 'all', exhaust: true }, { damage: 17, bonusVsBurn: 10 }, 'rare'],
  ['wardingscript', 'Warding Script', 'ยันต์พิทักษ์', 'skill', 1, { block: 6, poison: 2, target: 'enemy' }, { block: 9, poison: 3 }],
  ['ashentoken', 'Ashen Token', 'เบี้ยเถ้าถ่าน', 'skill', 0, { energy: 1, poison: 2, target: 'enemy', exhaust: true }, { energy: 2, poison: 3 }],
  ['smokescreen', 'Smoke Veil', 'ม่านควัน', 'skill', 1, { block: 9, weak: 1, target: 'enemy' }, { block: 12, weak: 2 }],
  ['emberscript', 'Letters in Embers', 'จารึกถ่านแดง', 'skill', 1, { poison: 5, target: 'enemy' }, { poison: 8 }],
  ['coalward', 'Coal-Woven Ward', 'เกราะถักถ่าน', 'skill', 1, { block: 5, burnOnAttack: 1, exhaust: true }, { block: 8, burnOnAttack: 2 }, 'uncommon'],
  ['nightscript', 'Night Script', 'คัมภีร์ราตรี', 'skill', 1, { draw: 3, ethereal: true }, { draw: 4 }, 'uncommon'],
  ['spiritwax', 'Spirit Wax', 'เทียนวิญญาณ', 'skill', 0, { block: 4, exhaust: true }, { block: 7 }],
  ['dousingrite', 'Rite of Cool Ash', 'พิธีเถ้าเย็น', 'skill', 1, { heal: 6, block: 4, exhaust: true }, { heal: 9, block: 6 }, 'uncommon'],
  ['flamealphabet', 'Alphabet of Flame', 'อักษรเปลวเพลิง', 'skill', 1, { poison: 3, target: 'all' }, { poison: 5 }, 'uncommon'],
  ['coppercharm', 'Copper Charm', 'ตะกรุดทองแดง', 'skill', 1, { block: 8, retain: true }, { block: 12 }],
  ['knotofsmoke', 'Knot of Smoke', 'ปมควัน', 'skill', 1, { dexterity: 2, energy: 1, exhaust: true }, { dexterity: 3, energy: 2 }, 'rare'],
  ['burningcodex', 'The Burning Codex', 'คัมภีร์ลุกไหม้', 'skill', 2, { poison: 8, weak: 1, target: 'all', exhaust: true }, { poison: 12, weak: 2 }, 'rare'],
  ['emberpact', 'Pact of the Ember', 'สัญญาสะเก็ดไฟ', 'power', 1, { burnOnAttack: 2, exhaust: true }, { burnOnAttack: 3 }, 'uncommon'],
  ['tigerink', 'Tiger Ink', 'หมึกพยัคฆ์', 'power', 1, { strength: 2, block: 4, exhaust: true }, { strength: 3, block: 7 }, 'uncommon'],
  ['smokefedwill', 'Smoke-Fed Will', 'จิตเลี้ยงควัน', 'power', 2, { drawOnAttack: 1, burnOnAttack: 1, exhaust: true }, { burnOnAttack: 2 }, 'rare'],
  ['unquenchedseal', 'The Unquenched Seal', 'ผนึกไฟอมตะ', 'power', 2, { burnOnAttack: 2, dexterity: 2, exhaust: true }, { burnOnAttack: 3, dexterity: 3 }, 'rare'],
  ['blackbladevow', 'Vow of the Dark Blade', 'สัตย์ดาบทมิฬ', 'power', 2, { strength: 3, nextAttack: 8, exhaust: true }, { strength: 4, nextAttack: 12 }, 'rare'],
]

const phisuea = [
  ['tidalblow', 'Tidal Blow', 'ฝ่ามือคลื่น', 'attack', 1, { damage: 7, block: 3 }, { damage: 10, block: 5 }],
  ['shorepalm', 'Palm of the Shore', 'ฝ่ามือชายฝั่ง', 'attack', 1, { damage: 5, weak: 1 }, { damage: 8, weak: 2 }],
  ['brineknuckle', 'Brine Knuckle', 'หมัดเกลือสมุทร', 'attack', 0, { damage: 4, retain: true }, { damage: 7 }],
  ['conchbreaker', 'Conch Breaker', 'หักหอยสังข์', 'attack', 1, { damage: 8, armorPiercing: true }, { damage: 12 }],
  ['foamrush', 'Rush of Foam', 'ฟองคลื่นถาโถม', 'attack', 1, { damage: 4, hits: 2, block: 2 }, { damage: 6, block: 4 }],
  ['pearlcrusher', 'Pearl Crusher', 'บดไข่มุก', 'attack', 2, { damage: 12, damagePerBlock: .5 }, { damage: 16, damagePerBlock: .6 }, 'uncommon'],
  ['tidalcrush', 'Weight of the Tide', 'น้ำหนักมหาสมุทร', 'attack', 2, { damagePerBlock: 1 }, { damagePerBlock: 1.5 }, 'rare'],
  ['deepwaterbite', 'Deepwater Bite', 'คมเขี้ยวห้วงลึก', 'attack', 1, { damage: 9, lifesteal: .4, exhaust: true }, { damage: 13, lifesteal: .5 }, 'uncommon'],
  ['whirlpoolgrip', 'Whirlpool Grip', 'อ้อมแขนวังวน', 'attack', 2, { damage: 8, weak: 2, target: 'all' }, { damage: 11, weak: 3 }, 'uncommon'],
  ['undertowswing', 'Undertow Swing', 'หมัดคลื่นย้อน', 'attack', 1, { damage: 8, bonusVsWeak: 5 }, { damage: 11, bonusVsWeak: 7 }],
  ['oceansfist', 'Fist of the Ocean', 'กำปั้นมหรรณพ', 'attack', 3, { damage: 28, block: 10 }, { damage: 36, block: 14 }, 'rare'],
  ['moonreef', 'Moon Reef', 'แนวหินจันทรา', 'attack', 2, { damage: 6, hits: 3 }, { damage: 8 }, 'uncommon'],
  ['depthlessroar', 'Depthless Roar', 'คำรามไร้ก้นสมุทร', 'attack', 2, { damage: 12, lifesteal: .35, target: 'all', exhaust: true }, { damage: 17, lifesteal: .45 }, 'rare'],
  ['shellguard', 'Shell Guard', 'เกราะเปลือกหอย', 'skill', 1, { block: 7 }, { block: 10 }],
  ['sandbed', 'Shelter in the Sand', 'หลบในผืนทราย', 'skill', 1, { block: 4, retain: true }, { block: 7 }],
  ['coralbrace', 'Coral Brace', 'ยันกายปะการัง', 'skill', 1, { block: 8, nextAttack: 4 }, { block: 11, nextAttack: 6 }],
  ['ebbcurrent', 'Ebb Current', 'กระแสน้ำลด', 'skill', 0, { block: 3, draw: 1 }, { block: 5 }],
  ['reefbreath', 'Breath of the Reef', 'ลมหายใจแนวหิน', 'skill', 1, { block: 6, heal: 3, exhaust: true }, { block: 9, heal: 5 }, 'uncommon'],
  ['darkwaterveil', 'Darkwater Veil', 'ม่านน้ำลึก', 'skill', 1, { block: 7, weak: 1, target: 'all' }, { block: 10, weak: 2 }, 'uncommon'],
  ['borrowedtide', 'Borrowed Tide', 'คลื่นยืมแรง', 'skill', 0, { block: 7, ethereal: true }, { block: 10 }],
  ['scalememory', 'Memory of Scales', 'ความทรงจำเกล็ด', 'skill', 1, { dexterity: 2, block: 3, exhaust: true }, { dexterity: 3, block: 5 }, 'uncommon'],
  ['deepreserve', 'Deep Reserve', 'ขุมพลังใต้สมุทร', 'skill', 2, { block: 18, retain: true }, { block: 25 }, 'uncommon'],
  ['pearlheart', 'Pearl Heart', 'ดวงใจไข่มุก', 'skill', 1, { heal: 7, exhaust: true }, { heal: 11 }, 'uncommon'],
  ['fathomlessrest', 'Fathomless Rest', 'นิทราใต้ห้วงลึก', 'skill', 2, { block: 16, draw: 2, exhaust: true }, { block: 23, draw: 3 }, 'rare'],
  ['stormhush', 'Hush the Storm', 'สงบพายุ', 'skill', 1, { weak: 3, block: 6, target: 'all', exhaust: true }, { weak: 4, block: 10 }, 'rare'],
  ['mantleofcoral', 'Mantle of Coral', 'ผ้าคลุมปะการัง', 'power', 1, { blockOnAttack: 2, exhaust: true }, { blockOnAttack: 3 }, 'uncommon'],
  ['stilltide', 'The Still Tide', 'คลื่นสงบนิ่ง', 'power', 1, { dexterity: 3, exhaust: true }, { dexterity: 4 }, 'uncommon'],
  ['abyssaloath', 'Oath of the Abyss', 'สัตย์ห้วงสมุทร', 'power', 2, { strength: 2, dexterity: 2, exhaust: true }, { strength: 3, dexterity: 3 }, 'rare'],
  ['mothershelter', 'Mother’s Shelter', 'อ้อมกอดพิทักษ์', 'power', 2, { blockOnAttack: 3, draw: 1, exhaust: true }, { blockOnAttack: 4, draw: 2 }, 'rare'],
  ['enduringocean', 'The Enduring Ocean', 'มหาสมุทรยืนยง', 'power', 2, { dexterity: 3, heal: 6, exhaust: true }, { dexterity: 4, heal: 9 }, 'rare'],
]

export const CLASS_CARDS = Object.freeze(Object.fromEntries(
  Object.entries({ rama, aphai, phaen, phisuea }).flatMap(([classId, definitions]) =>
    definitions.map((definition, artIndex) => {
      const entry = define(classId, artIndex, ...definition)
      return [entry.id, entry]
    }),
  ),
))
