const tales = {
  ramakien: ['Ramakien', 'รามเกียรติ์'],
  aphai: ['Phra Aphai Mani', 'พระอภัยมณี'],
  phaen: ['Khun Chang Khun Phaen', 'ขุนช้างขุนแผน'],
  himmapan: ['Himmapan folklore', 'คติป่าหิมพานต์'],
  sangthong: ['Sang Thong', 'สังข์ทอง'],
}

export const relicLore = {
  immortalSpirit: ['starter', 'ramakien', 'A charm inspired by Hanuman’s kinship with the wind and his extraordinary resilience.', 'เครื่องรางจากสายสัมพันธ์ของหนุมานกับพระพายและพลังฟื้นคืนอันอัศจรรย์'],
  bowOfDawn: ['starter', 'ramakien', 'The bow commemorates Phra Ram’s archery and the duty that guides every arrow he looses.', 'คันศรนี้รำลึกถึงฝีพระหัตถ์ของพระรามและหน้าที่ที่ทรงยึดมั่นทุกครั้งที่แผลงศร'],
  seaFlute: ['starter', 'aphai', 'Phra Aphai Mani’s flute could do what a blade could not, reaching listeners through melody.', 'ปี่ของพระอภัยมณีทำสิ่งที่คมดาบทำไม่ได้ คือเข้าถึงผู้ฟังด้วยท่วงทำนอง'],
  emberSeal: ['starter', 'phaen', 'The seal draws on Khun Phaen’s mastery of spells and protective charms.', 'ยันต์นี้ได้แรงบันดาลใจจากความชำนาญด้านคาถาและเครื่องรางของขุนแผน'],
  tideHeart: ['starter', 'aphai', 'A sea-worn token for the giantess who held Phra Aphai Mani and raised Sin Samut in her cave.', 'ของแทนใจนางยักษ์สมุทรผู้กักพระอภัยมณีไว้และเลี้ยงดูสินสมุทรในถ้ำ'],
  sunEmber: ['rare', 'ramakien', 'Soldiers of the forest guard keep a coal alive through the long march to Lanka.', 'ทหารกองทัพวานรเก็บถ่านไฟก้อนหนึ่งให้คุกรุ่นตลอดทางไปลงกา'],
  lotusHeart: ['rare', 'himmapan', 'A lotus that grows in still pools along the mountain paths, tended by hermits between rainy seasons.', 'บัวที่ขึ้นในสระนิ่งริมทางเขา เหล่าฤๅษีเฝ้าดูแลเมื่อสิ้นฤดูฝน'],
  windBell: ['ancient', 'ramakien', 'A bell dedicated to Phra Phai. It rings before his breeze reaches the shrine.', 'กระดิ่งบูชาพระพาย ส่งเสียงก่อนสายลมจะพัดถึงศาล'],
  moonMirror: ['uncommon', 'aphai', 'A polished disk that sailors turn toward the moon when the night sea goes quiet.', 'แผ่นขัดเงาที่ชาวเรือหันรับแสงจันทร์เมื่อทะเลยามค่ำสงบนิ่ง'],
  nagaPearl: ['rare', 'himmapan', 'The pearl recalls the nāga of sacred waters, who guarded rivers and the treasures beneath them.', 'มณีชวนให้นึกถึงพญานาคผู้พิทักษ์สายน้ำศักดิ์สิทธิ์และสมบัติใต้น้ำ'],
  goldenKinnari: ['rare', 'himmapan', 'A small tribute to the birdlike kinnari said to sing and dance in Himmapan.', 'ของบูชาชิ้นเล็กแด่กินรีผู้ขับร้องและร่ายรำในป่าหิมพานต์'],
  solarCrown: ['ancient', 'ramakien', 'The crest borrows its shape from the high crowns of Ramakien’s royal court.', 'ยอดมงกุฎได้เค้าจากเครื่องศิราภรณ์ของเหล่ากษัตริย์ในรามเกียรติ์'],
  dewSeed: ['common', 'himmapan', 'Foragers collect the seeds at sunrise, while drops of dew still cling to their husks.', 'คนเก็บของป่าหาเมล็ดนี้เมื่ออาทิตย์ขึ้น ขณะที่น้ำค้างยังเกาะเปลือกอยู่'],
  stonePetal: ['common', 'himmapan', 'Generations of shrine keepers carved these petals from the same river stone.', 'ผู้ดูแลศาลหลายชั่วอายุคนแกะกลีบบัวจากศิลาแม่น้ำก้อนเดียวกัน'],
  sunThread: ['common', 'phaen', 'A bright cord bound with knots inspired by the protective charms of the epic.', 'ด้ายสีสว่างผูกปมตามเค้าเครื่องรางคุ้มครองในเสภา'],
  windFeather: ['uncommon', 'himmapan', 'A light feather shed on a mountain pass traveled by the winged kin of Himmapan.', 'ขนนกเบาที่ร่วงอยู่บนช่องเขาซึ่งเหล่าสัตว์มีปีกแห่งหิมพานต์ใช้เดินทาง'],
  copperScale: ['common', 'himmapan', 'Craftspeople beat copper into a nāga scale for travelers crossing difficult waters.', 'ช่างตีทองแดงเป็นเกล็ดนาคให้ผู้เดินทางข้ามสายน้ำเชี่ยว'],
  moonInk: ['common', 'phaen', 'Seal makers mix soot into the ink they use to mark protective cloth.', 'ช่างทำตราผสมเขม่าลงในหมึกสำหรับลงลายผ้ายันต์'],
  emberBloom: ['uncommon', 'phaen', 'A dried flower warmed beside a brazier while an apprentice recites the opening spell.', 'ดอกไม้แห้งที่อังข้างเตาถ่านระหว่างศิษย์ท่องคาถาบทแรก'],
  mirrorSeed: ['uncommon', 'sangthong', 'Its shell reflects a figure different from the one holding it, a reminder of Sang Thong’s disguise.', 'เปลือกสะท้อนรูปที่ต่างจากผู้ถือ ชวนให้นึกถึงรูปเงาะที่พระสังข์ใช้ซ่อนกาย'],
  ashCharm: ['common', 'phaen', 'Ash from a burned practice charm is sealed into a new one by its maker.', 'ผู้ทำเครื่องรางเก็บเถ้าจากยันต์ฝึกเขียนมาปิดผนึกไว้ในยันต์ใหม่'],
  tideShell: ['uncommon', 'aphai', 'Swimmers tie this shell to their belts as a reminder of Sin Samut’s strength in the sea.', 'นักว่ายน้ำผูกเปลือกหอยไว้กับเอวเพื่อระลึกถึงกำลังของสินสมุทรยามอยู่ในทะเล'],
  sapphireCup: ['uncommon', 'aphai', 'A glazed cup used by coastal healers to serve travelers a restorative draught.', 'ถ้วยเคลือบของหมอยาริมฝั่งสำหรับรินโอสถให้ผู้เดินทาง'],
  paintedGong: ['uncommon', 'ramakien', 'Three strokes call the troupe onto the stage before a battle scene in the masked dance.', 'เสียงฆ้องสามครั้งเรียกผู้แสดงโขนเข้าสู่เวทีก่อนฉากรบ'],
  suvannamacchaComb: ['rare', 'ramakien', 'A mother-of-pearl comb inspired by Suvannamaccha, whose fish carried off stones from the causeway to Lanka.', 'หวีมุกที่ได้แรงบันดาลใจจากนางสุพรรณมัจฉาผู้ให้ฝูงปลาขนหินจากทางข้ามไปกรุงลงกา'],
  hermitSash: ['event', 'himmapan', 'A forest hermit hands this sash to a traveler willing to spend their own gold on a crumbling shrine.', 'ฤๅษีมอบผ้าคาดให้ผู้เดินทางที่ยอมสละทองของตนเพื่อบูรณะศาลทรุดโทรม'],
  whiteElephantStamp: ['shop', 'ramakien', 'Merchants use a royal elephant seal to certify tribute presented by returning warriors.', 'พ่อค้าใช้ตราช้างหลวงรับรองเครื่องบรรณาการที่นักรบนำกลับมา'],
}

export const potionLore = {
  lotusDraught: ['common', 'himmapan', 'Herbalists gather the dew from lotus leaves before dawn and seal it in clay.', 'หมอยาเก็บน้ำค้างบนใบบัวก่อนฟ้าสางแล้วผนึกไว้ในภาชนะดิน'],
  jadeWard: ['common', 'himmapan', 'A clear resin sold by craftsmen who carve river stones into warding tokens.', 'ยางไม้ใสจากช่างแกะศิลาแม่น้ำเป็นเครื่องคุ้มครอง'],
  sunDrop: ['rare', 'ramakien', 'Pilgrims leave a drop of this bright tincture at shrines to the dawn before taking the road.', 'ผู้แสวงบุญหยดน้ำยาสีสว่างถวายที่ศาลรับอรุณก่อนออกเดินทาง'],
  memoryTea: ['common', 'phaen', 'A scholar’s steeped leaves, prepared before a long evening of reciting verse.', 'ใบชาที่นักอ่านชงไว้ก่อนค่ำคืนแห่งการท่องบทเสภา'],
  emberOil: ['uncommon', 'phaen', 'An oil from a spellblade’s lamp, made with the same care as the inscriptions on its base.', 'น้ำมันจากตะเกียงของนักรบคาถา ปรุงอย่างพิถีพิถันเช่นเดียวกับอักขระใต้ฐาน'],
  silentConch: ['common', 'aphai', 'Its salt-cured contents fall quiet whenever a strong wave strikes shore.', 'ตัวยาหมักเกลือในสังข์สงบลงทุกครั้งที่คลื่นแรงซัดฝั่ง'],
  tigerTonic: ['uncommon', 'phaen', 'The brew’s name recalls Phlai Kaeo’s resolve while studying as a novice.', 'ชื่อโอสถชวนให้นึกถึงความมุ่งมั่นของพลายแก้วครั้งบวชเณร'],
  thunderPearl: ['uncommon', 'ramakien', 'A pearl steeped in stormwater collected by lookouts on the coast facing Lanka.', 'ไข่มุกแช่น้ำฝนพายุที่คนเฝ้ายามตักเก็บบนชายฝั่งตรงข้ามลงกา'],
  mistPhial: ['common', 'himmapan', 'Foragers bottle the first mist above the pool before the day warms the rocks.', 'คนเก็บของป่าบรรจุไอหมอกแรกเหนือสระก่อนแสงวันจะอุ่นโขดหิน'],
  nagaPeel: ['uncommon', 'himmapan', 'Dyers brew green bark until its color resembles the scales of a river nāga.', 'ช่างย้อมเคี่ยวเปลือกไม้เขียวจนมีสีดุจเกล็ดพญานาคในแม่น้ำ'],
  kinnariEssence: ['rare', 'himmapan', 'Distilled beneath a branch where a kinnari was said to practice her steps.', 'กลั่นใต้กิ่งไม้ที่เล่ากันว่ากินรีเคยฝึกท่าร่ายรำ'],
  brahmaCord: ['uncommon', 'ramakien', 'A tincture tied with a sacred thread before it is carried into a rehearsal of Phra Ram’s battle.', 'น้ำยาผูกด้ายมงคลก่อนนำเข้าฉากซ้อมการรบของพระราม'],
}

export function withItemLore(definitions, catalogue) {
  return Object.freeze(Object.fromEntries(Object.entries(definitions).map(([id, item]) => {
    const [rarity, tale, lore, loreTh] = catalogue[id]
    const [source, sourceTh] = tales[tale]
    return [id, Object.freeze({ ...item, rarity, source, sourceTh, lore, loreTh })]
  })))
}
