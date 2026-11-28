const RAMAKIEN = {
  title: 'Ramakien', titleTh: 'รามเกียรติ์',
  sourceUrl: 'https://thailitdir.sac.or.th/literature-detail.php?meta_id=208',
}
const APHAI_MANI = {
  title: 'Phra Aphai Mani', titleTh: 'พระอภัยมณี',
  sourceUrl: 'https://thailitdir.sac.or.th/literature-detail.php?meta_id=170',
}
const KHUN_CHANG_KHUN_PHAEN = {
  title: 'Khun Chang Khun Phaen', titleTh: 'ขุนช้างขุนแผน',
  sourceUrl: 'https://thailitdir.sac.or.th/character-detail.php?n_id=324',
}
const SANG_THONG = {
  title: 'Sang Thong', titleTh: 'สังข์ทอง',
  sourceUrl: 'https://www.finearts.go.th/storage/contents/file/BszhOkeQwMeah5UBxgA7xTNYjsOVtEu7uXGW3407.pdf',
}

const introductoryChapter = { type: 'start' }
const reachFloor = floor => ({ type: 'floor', floor })
const winJourney = { type: 'win' }

function chapter(id, milestone, title, titleTh, image, description, descriptionTh) {
  return { id, milestone, title, titleTh, image, description, descriptionTh }
}

// Each sequence follows its own book. Run milestones reveal the readings in order.
export const CHARACTER_TIMELINES = Object.freeze({
  hanuman: {
    ...RAMAKIEN,
    sourceUrl: 'https://thailitdir.sac.or.th/character-detail.php?n_id=4573',
    chapters: [
      chapter('wind-born', introductoryChapter, 'Child of the Wind', 'วายุบุตร', 'hanuman.png',
        'At Phra Isuan’s command, the wind god Phra Phai brings divine power to Nang Sawaha. Her child Hanuman, the white monkey warrior, is destined to serve Phra Ram.',
        'พระอิศวรมีรับสั่งให้พระพายนำกำลังและอาวุธทิพย์ไปให้นางสวาหะ นางจึงให้กำเนิดหนุมาน วานรเผือกผู้จะเป็นทหารเอกของพระราม'),
      chapter('meeting-ram', reachFloor(5), 'An Oath in the Forest', 'ถวายตัวกลางไพร', 'arena.png',
        'Hanuman meets Phra Ram in the forest of Katthaliwan. Recognizing the incarnation of Phra Narai, he pledges his service and brings Sukhrip to meet the prince.',
        'หนุมานพบพระรามในป่ากัทลีวัน เมื่อรู้ว่าพระองค์คือพระนารายณ์อวตารจึงถวายตัวรับใช้ แล้วพาสุครีพมาเข้าเฝ้า'),
      chapter('sidas-ring', reachFloor(10), 'Sida’s Ring', 'หนุมานถวายแหวน', 'sea.png',
        'Hanuman crosses the sea to Lanka and finds Sida in the royal garden. He presents the ring and shawl entrusted to him by Phra Ram so that she can recognize his messenger.',
        'หนุมานเหาะข้ามสมุทรไปลงกาและพบนางสีดาในอุทยาน เขาถวายพระธำมรงค์กับผ้าสไบที่พระรามฝากมาเป็นเครื่องยืนยันว่าเป็นผู้ส่งสาร'),
      chapter('burning-lanka', reachFloor(20), 'Lanka in Flames', 'หนุมานเผาลงกา', 'lanka.png',
        'Captured by Intharachit, Hanuman tricks his captors into setting him alight. He carries the fire across the palaces, then seeks the sage Narot’s help to extinguish his burning tail.',
        'เมื่อถูกอินทรชิตจับตัว หนุมานลวงให้เหล่ายักษ์จุดไฟเผาตน แล้วพาไฟลามไปทั่วปราสาทราชวัง ก่อนขอคำแนะนำจากฤๅษีนารทเพื่อดับไฟที่ปลายหาง'),
      chapter('hidden-heart', winJourney, 'The Heart in the Stone Box', 'กล่องดวงใจทศกัณฐ์', 'boss.png',
        'Hanuman pretends to defect to Thotsakan and tricks the sage guarding the demon king’s heart. He crushes the heart after Phra Ram’s arrow strikes, ending the king’s resistance.',
        'หนุมานแสร้งสวามิภักดิ์ต่อทศกัณฐ์และลวงเอากล่องดวงใจจากฤๅษีโคบุตร เมื่อศรของพระรามต้องทศกัณฐ์ หนุมานจึงขยี้ดวงใจของราชายักษ์'),
    ],
  },
  rama: {
    ...RAMAKIEN,
    sourceUrl: 'https://thailitdir.sac.or.th/character-detail.php?n_id=3410',
    chapters: [
      chapter('ayutthaya-prince', introductoryChapter, 'The Prince of Ayutthaya', 'เจ้าชายแห่งอยุธยา', 'classes/rama.png',
        'Phra Narai descends to earth as Phra Ram, son of Thao Thotsarot of Ayutthaya. As a prince, Phra Ram proves his strength in the trial of the sacred bow and marries Sida.',
        'พระนารายณ์อวตารลงมาเป็นพระราม โอรสท้าวทศรถแห่งอยุธยา พระรามแสดงพระปรีชาด้วยการยกศรศักดิ์สิทธิ์ในการเลือกคู่ แล้วอภิเษกกับนางสีดา'),
      chapter('exile', reachFloor(5), 'Exile in the Forest', 'เสด็จออกเดินป่า', 'arena.png',
        'Queen Kaiyakesi claims the promise Thao Thotsarot once made to her. Phra Ram goes into exile so his father can keep his word. Sida and Phra Lak follow him into the forest.',
        'นางไกยเกษีทวงสัญญาที่ท้าวทศรถเคยให้ไว้ พระรามจึงยอมออกจากเมืองเพื่อรักษาพระสัตย์ของพระบิดา โดยมีนางสีดาและพระลักษมณ์ตามเสด็จ'),
      chapter('golden-deer', reachFloor(10), 'The Golden Deer', 'กวางทองลวง', 'arena.png',
        'Thotsakan sends Marit in the guise of a golden deer to draw Phra Ram and Phra Lak away. When Sida is taken, the dying bird Sadayu tells Phra Ram who has carried her off.',
        'ทศกัณฐ์ให้มารีศแปลงเป็นกวางทองล่อพระรามและพระลักษมณ์ออกจากอาศรม แล้วลักพานางสีดา พญานกสดายุผู้บาดเจ็บทูลเรื่องนี้แก่พระรามก่อนสิ้นใจ'),
      chapter('causeway', reachFloor(20), 'The Road Across the Sea', 'จองถนนข้ามสมุทร', 'sea.png',
        'The monkey army builds a causeway to Lanka. When stones vanish under the water, Hanuman discovers that Suphanna Matcha and her fish are carrying them away. Work resumes after he persuades her to stop.',
        'กองทัพวานรจองถนนไปยังกรุงลงกา เมื่อก้อนหินหายไปใต้น้ำ หนุมานพบว่านางสุพรรณมัจฉากับฝูงปลาขนหินออกไป หลังหนุมานเจรจากับนางจึงสร้างทางต่อได้'),
      chapter('final-arrow', winJourney, 'The Final Arrow', 'ศรพรหมาสตร์', 'lanka.png',
        'After a long war, Phra Ram’s Brahmastra strikes Thotsakan while Hanuman holds the king’s hidden heart. The battle ends, Phiphek takes the throne of Lanka, and Phra Ram returns to Ayutthaya with Sida.',
        'หลังทำศึกยืดเยื้อ พระรามแผลงศรพรหมาสตร์ต้องทศกัณฐ์ ขณะที่หนุมานกุมกล่องดวงใจไว้ เมื่อศึกยุติ พิเภกได้ครองลงกา ส่วนพระรามเสด็จกลับอยุธยาพร้อมนางสีดา'),
    ],
  },
  aphai: {
    ...APHAI_MANI,
    chapters: [
      chapter('pi-lessons', introductoryChapter, 'The Art of the Pi', 'วิชาเป่าปี่', 'classes/aphai.png',
        'Phra Aphai Mani studies the pi, a Thai reed instrument, while his brother Si Suwan learns staff fighting. Their father judges these skills unfit for princes, and the brothers leave Rattana.',
        'พระอภัยมณีไปเรียนวิชาเป่าปี่ ส่วนศรีสุวรรณผู้น้องเรียนกระบี่กระบอง พระบิดาเห็นว่าวิชาที่เรียนมาไม่สมควรแก่เจ้าชาย ทั้งสองจึงต้องออกจากเมืองรัตนา'),
      chapter('sea-cave', reachFloor(5), 'Captive in the Sea Cave', 'เชลยในถ้ำสมุทร', 'sea.png',
        'Phra Aphai Mani plays a melody that sends his companions to sleep. The sea ogress Phisuea Samut follows the sound and carries him to her cave. Their son is named Sin Samut.',
        'พระอภัยมณีเป่าปี่จนเพื่อนร่วมทางหลับ นางผีเสื้อสมุทรได้ยินจึงตามเสียงมาและลักพาพระอภัยมณีไปไว้ในถ้ำ ต่อมาทั้งสองมีโอรสชื่อสินสมุทร'),
      chapter('ko-kaeo', reachFloor(10), 'Refuge on Ko Kaeo Phitsadan', 'หลบภัยที่เกาะแก้วพิสดาร', 'sea.png',
        'With a mermaid family’s help, Phra Aphai Mani and Sin Samut escape to Ko Kaeo Phitsadan. A hermit protects the island, and the fugitive prince finds refuge there.',
        'พระอภัยมณีกับสินสมุทรหนีออกจากถ้ำโดยอาศัยความช่วยเหลือของครอบครัวเงือก ทั้งสองไปถึงเกาะแก้วพิสดารและได้รับความคุ้มครองจากพระฤๅษี'),
      chapter('ma-hingsa', reachFloor(20), 'The Lament of Mahingsa', 'เสียงปี่ที่เกาะมหิงษะ', 'tidequeen.png',
        'The ogress sinks the ship taking Phra Aphai Mani away from the island. On Mahingsa, she pursues him once more, and the prince plays a final melody that takes her life.',
        'นางผีเสื้อสมุทรทำให้เรือที่พาพระอภัยมณีออกจากเกาะอับปาง เมื่อพระอภัยมณีหนีไปถึงเกาะมหิงษะ นางก็ติดตามไปอีก พระอภัยมณีจึงเป่าปี่จนนางสิ้นชีวิต'),
      chapter('after-war', winJourney, 'After the Wars of Lanka', 'หลังสิ้นศึกกรุงลังกา', 'lanka.png',
        'Phra Aphai Mani becomes entangled in the wars of Phaluek and Lanka. After the fighting ends and the next generation takes up its duties, he leaves court life and takes ordination on Mount Singkhut.',
        'พระอภัยมณีเข้าไปพัวพันกับศึกเมืองผลึกและกรุงลังกา เมื่อสงครามสงบและคนรุ่นลูกเข้ารับหน้าที่ พระองค์จึงละชีวิตในราชสำนักและออกบวช ณ เขาสิงคุตร์'),
    ],
  },
  phaen: {
    ...KHUN_CHANG_KHUN_PHAEN,
    chapters: [
      chapter('phlai-kaeo', introductoryChapter, 'The Boy Called Phlai Kaeo', 'วัยเยาว์ของพลายแก้ว', 'classes/phaen.png',
        'Born to Khun Krai and Nang Thong Prasi, Phlai Kaeo grows up in Suphan Buri with Khun Chang and Phim Philalai. After his father’s execution, his mother takes him to Kanchanaburi.',
        'พลายแก้วเป็นบุตรขุนไกรกับนางทองประศรี เติบโตที่สุพรรณบุรีและเล่นกับขุนช้างและนางพิมพิลาไลย เมื่อขุนไกรต้องโทษประหาร มารดาจึงพาพลายแก้วไปกาญจนบุรี'),
      chapter('temple-lessons', reachFloor(5), 'Lessons of the Novice', 'วิชาของเณรแก้ว', 'arena.png',
        'Phlai Kaeo becomes a novice monk and studies protective spells and ritual arts. At Suphan Buri he preaches the story of Matri at the Mahachat festival, where Phim hears him.',
        'พลายแก้วบวชเณรและเรียนวิชาอาคม ก่อนกลับไปเรียนต่อที่สุพรรณบุรี ในงานเทศน์มหาชาติ เณรแก้วเทศน์กัณฑ์มัทรีให้นางพิมและชาวเมืองฟัง'),
      chapter('khun-phaen', reachFloor(10), 'The Name Khun Phaen', 'จากพลายแก้วถึงขุนแผน', 'classes/phaen.png',
        'Phlai Kaeo earns the title Khun Phaen for his service in war. While he is away, Khun Chang claims he has died and presses Phim, now called Wanthong, into a marriage she resists.',
        'พลายแก้วได้รับบรรดาศักดิ์เป็นขุนแผนจากความชอบในการศึก ระหว่างที่เขาไม่อยู่ ขุนช้างกุข่าวว่าเขาตายและพยายามให้นางพิมซึ่งได้ชื่อใหม่ว่าวันทองแต่งงานด้วย'),
      chapter('fa-fuen', reachFloor(20), 'The Sword Fa Fuen', 'ดาบฟ้าฟื้นและม้าสีหมอก', 'lanka.png',
        'Khun Phaen acquires the enchanted sword Fa Fuen and the swift horse Si Mok. His weapons and spells aid him in battle, while his loyalty and his dealings with Wanthong draw him into conflict at court.',
        'ขุนแผนได้ดาบวิเศษฟ้าฟื้นและม้าสีหมอกมาเป็นคู่กาย อาวุธและเวทมนตร์ช่วยเขาในการศึก ขณะที่หน้าที่ต่อราชสำนักและเรื่องของนางวันทองนำเขาเข้าสู่ความขัดแย้ง'),
      chapter('phlai-ngam', winJourney, 'Father and Son at War', 'ขุนแผนกับพลายงามออกรบ', 'lanka.png',
        'After years in prison, Khun Phaen returns to military service alongside his son Phlai Ngam. Their campaign brings fresh honors, including the governorship of Kanchanaburi for Khun Phaen.',
        'หลังถูกจำคุกหลายปี ขุนแผนกลับมารับราชการทหารและออกรบพร้อมพลายงามผู้เป็นบุตร เมื่อมีความชอบในการศึก ขุนแผนจึงได้ไปเป็นเจ้าเมืองกาญจนบุรี'),
    ],
  },
  phisuea: {
    ...APHAI_MANI,
    sourceUrl: 'https://thailitdir.sac.or.th/character-detail.php?n_id=2259',
    chapters: [
      chapter('heart-in-stone', introductoryChapter, 'A Heart Kept in Stone', 'ดวงใจในศิลา', 'classes/phisuea.png',
        'The sea ogress once kept her heart in stone. After a battle with Phra Phloeng consumes her body, her spirit endures in the rock and gradually takes form again.',
        'นางอสูรเคยถอดดวงใจเก็บไว้ในก้อนหิน เมื่อร่างถูกไฟเผาในการต่อสู้กับพระเพลิง วิญญาณของนางยังสิงอยู่ในหินและค่อย ๆ ก่อร่างขึ้นใหม่'),
      chapter('song-on-sea', reachFloor(5), 'A Song Across the Water', 'เสียงปี่เหนือสมุทร', 'sea.png',
        'Hearing music above the waves, Phisuea Samut finds Phra Aphai Mani and takes him to her cave. There she assumes the shape of a beautiful woman and conceals her true form.',
        'เมื่อได้ยินเสียงปี่เหนือทะเล นางผีเสื้อสมุทรตามไปพบพระอภัยมณีและพาเขาไปไว้ในถ้ำ นางแปลงกายเป็นหญิงงามเพื่อปิดบังร่างจริง'),
      chapter('sin-samut', reachFloor(10), 'Mother of Sin Samut', 'แม่ของสินสมุทร', 'classes/phisuea.png',
        'Phisuea Samut raises Sin Samut in the cave. The child inherits her strength. He eventually moves the stone that seals the cave and ventures out into the sea.',
        'นางผีเสื้อสมุทรเลี้ยงสินสมุทรอยู่ในถ้ำ ลูกชายได้รับพละกำลังจากนาง จนวันหนึ่งสามารถยกหินที่ปิดปากถ้ำและออกไปเที่ยวทะเลได้'),
      chapter('dream-and-flight', reachFloor(20), 'A Dream and a Flight', 'ฝันร้ายและการหลบหนี', 'sea.png',
        'Troubled by a dream, the ogress seeks the prince’s advice and leaves the cave to fast. When she returns, Phra Aphai Mani and Sin Samut have fled. She pursues them to the hermit’s island, whose protection keeps her outside.',
        'นางฝันร้ายจึงให้พระอภัยมณีทำนายฝันและออกไปจำศีลอดอาหาร ครั้นกลับมาพบว่าพระอภัยมณีกับสินสมุทรหนีไปแล้ว นางจึงตามถึงเกาะของพระฤๅษี แต่เข้าไปไม่ได้เพราะอาคมคุ้มกัน'),
      chapter('last-pursuit', winJourney, 'The Last Pursuit', 'ติดตามเป็นครั้งสุดท้าย', 'tidequeen.png',
        'Phisuea Samut follows the prince after he sails away and sinks his ship. She continues to Mahingsa, where his pi brings her pursuit to an end and her body turns to stone.',
        'นางผีเสื้อสมุทรตามพระอภัยมณีเมื่อเขาออกเรือและทำให้เรืออับปาง นางติดตามไปถึงเกาะมหิงษะ ที่ซึ่งเสียงปี่คร่าชีวิตนางและร่างของนางกลายเป็นหิน'),
    ],
  },
})

export function isChapterUnlocked(chapterEntry, classStats) {
  const milestone = chapterEntry?.milestone
  if (milestone?.type === 'start') return classStats?.runs > 0 || classStats?.furthestFloor > 0 || classStats?.wins > 0
  if (milestone?.type === 'win') return classStats?.wins > 0
  if (milestone?.type === 'floor') return classStats?.wins > 0 || (classStats?.furthestFloor ?? 0) >= milestone.floor
  return false
}

const FOREST = ['Himmapan', 'หิมพานต์']
const SEA = ['Sea of Illusions', 'สมุทรมายา']
const LANKA = ['Golden Citadel of Lanka', 'นครลงกาสุวรรณ']
const SHARED = ['Shared world encounter', 'ศึกบอสร่วม']
const NAGA = { title: 'Thai Naga traditions', titleTh: 'คติเรื่องพญานาค' }
const HIMMAPAN = { title: 'Himmapan imagery', titleTh: 'คติป่าหิมพานต์' }

function enemy([region, regionTh], image, description, descriptionTh, work, literaryContext, literaryContextTh) {
  return { region, regionTh, image, description, descriptionTh, source: work.title, sourceTh: work.titleTh, sourceUrl: work.sourceUrl, literaryContext, literaryContextTh }
}

// A field account of each game encounter, followed by its literary or visual influence.
export const ENEMY_LORE = Object.freeze({
  rakshasa: enemy(FOREST, 'yaksha.png',
    'At the Emerald Gate a yaksha tall enough to look over the forest wall bars every traveler. An old vow obliges him to leave the gate open at sunrise, so he spends the final watch trying to drive visitors away.',
    'ยักษ์ร่างสูงเหนือกำแพงป่าเฝ้าประตูมรกตและขวางนักเดินทางทุกคน คำปฏิญาณแต่โบราณบังคับให้เขาเปิดประตูยามอาทิตย์ขึ้น เขาจึงใช้เวรยามสุดท้ายขับไล่ผู้มาเยือน', RAMAKIEN,
    'The design uses the towering yaksha figures familiar from Ramakien performance and Thai guardian sculpture.',
    'รูปลักษณ์ได้แรงบันดาลใจจากยักษ์ในการแสดงรามเกียรติ์และประติมากรรมยักษ์ผู้พิทักษ์ของไทย'),
  shadow: enemy(FOREST, 'wraith.png',
    'Lost travelers once tied bells to their wrists to find their way out of the grove. A shivering shadow learned to follow the bells. Now it repeats the sound just beyond the edge of the path.',
    'นักเดินทางที่หลงป่าเคยผูกกระดิ่งไว้ที่ข้อมือเพื่อส่งเสียงหากัน เงาสั่นไหวตนหนึ่งจำเสียงนั้นได้ ทุกวันนี้มันเลียนเสียงกระดิ่งจากนอกทางเดินเพื่อชักคนให้หลง', HIMMAPAN,
    'The wraith is an original spirit for the game’s imagined forest of wonders.',
    'เงามายาเป็นภูตที่แต่งขึ้นสำหรับป่าพิสดารในเกม'),
  naga: enemy(FOREST, 'naga.png',
    'This naga lives under a stone crossing whose pillars it coils about when the mountain rains arrive. It has come to regard every footstep overhead as a threat to the eggs beneath the bridge.',
    'นาคนี้อาศัยใต้สะพานศิลาและขดตัวรอบเสาเมื่อฝนจากภูเขาไหลบ่า มันระแวงทุกฝีเท้าบนสะพานเพราะมีไข่อยู่ข้างใต้', NAGA,
    'The bridge guardian draws on naga imagery associated with water, thresholds, and protection.',
    'ผู้เฝ้าสะพานได้แรงบันดาลใจจากภาพพญานาคในฐานะผู้เกี่ยวข้องกับสายน้ำ ทางผ่าน และการคุ้มครอง'),
  guardian: enemy(FOREST, 'yaksha.png',
    'An unknown sculptor cut this guardian from a black boulder and inscribed a promise on the inside of its shield. After the shrine collapsed, it began patrolling the trees, looking for a place to set the shield down.',
    'ช่างนิรนามสลักผู้พิทักษ์จากหินดำและจารึกคำสัตย์ไว้ด้านในโล่ เมื่อศาลาพังลง ยักษ์ศิลาจึงเริ่มเดินตรวจป่าเพื่อหาที่วางโล่ของตน', RAMAKIEN,
    'The stone body reimagines the guardian role of a sculpted yaksha as a wandering creature.',
    'ร่างศิลาเป็นการจินตนาการให้รูปสลักยักษ์ผู้เฝ้าทางเข้ากลายเป็นผู้พิทักษ์ที่ออกเดินทางได้'),
  thornling: enemy(FOREST, 'wraith.png',
    'The thornling grew from a vine that wound itself around a broken manuscript chest. It copies the curved letters into the bushes and lashes out at anything that might crush its new script.',
    'ภูตตนนี้เกิดจากเถาวัลย์ที่พันหีบคัมภีร์แตก มันเลียนรูปอักษรโค้งลงบนกิ่งไม้และฟาดใส่ผู้ที่อาจเหยียบงานเขียนของมัน', HIMMAPAN,
    'The game imagines a plant spirit among the extraordinary inhabitants of Himmapan.',
    'เกมสร้างภูตพืชให้เป็นหนึ่งในผู้อาศัยพิสดารแห่งหิมพานต์'),
  rootwarden: enemy(FOREST, 'rootwarden.png',
    'The Rootwarden remembers the names of those buried under the first trees. As the paths above grew crowded, he drew those memories into a living throne, whose roots shield him from visitors.',
    'มหายักษ์จดจำชื่อผู้ที่ฝังอยู่ใต้ต้นไม้รุ่นแรก เมื่อมีผู้เดินทางมากขึ้น เขาดึงความทรงจำเหล่านั้นมารวมไว้ในบัลลังก์มีชีวิตที่แผ่รากคอยป้องกันเขา', HIMMAPAN,
    'The Heartwood Throne and its guardian are original to the game’s Himmapan.',
    'บัลลังก์แก่นพฤกษาและผู้เฝ้าเป็นเรื่องแต่งสำหรับหิมพานต์ในเกม'),
  rootbud: enemy(FOREST, 'rootwarden.png',
    'When the Heartwood Throne cracks, a pale root rises and carries the forest’s strength back to the Rootwarden. The root spends its brief life protecting the old creature that called it up.',
    'เมื่อบัลลังก์แก่นพฤกษาแตกร้าว รากสีซีดจะผุดขึ้นและส่งกำลังของป่ากลับไปยังมหายักษ์ รากใช้ชีวิตอันสั้นเพื่อปกป้องผู้ที่เรียกมันขึ้นมา', HIMMAPAN,
    'The roots belong to the original story of the Heartwood Throne.',
    'รากเหล่านี้เป็นส่วนหนึ่งของเรื่องบัลลังก์แก่นพฤกษาที่แต่งขึ้นสำหรับเกม'),
  reefguard: enemy(SEA, 'yaksha.png',
    'Once a harbor statue, the sentinel fell into deep water with the harbor it watched. The tide queen raised it from the seabed, and now its coral armor marks a boundary few sailors cross twice.',
    'มันเคยเป็นรูปสลักเฝ้าท่าเรือก่อนจมลงพร้อมท่า ราชินีสมุทรชุบมันขึ้นจากก้นทะเล เกราะปะการังของมันจึงกลายเป็นเครื่องหมายเขตแดนที่กะลาสีไม่กล้าข้ามเป็นครั้งที่สอง', APHAI_MANI,
    'An original sea guardian for a realm inspired by the islands and sea crossings in Phra Aphai Mani.',
    'ยักษ์เฝ้าทะเลตนนี้แต่งขึ้นสำหรับดินแดนที่ได้แรงบันดาลใจจากเกาะและการเดินเรือในเรื่องพระอภัยมณี'),
  siren: enemy(SEA, 'wraith.png',
    'The Pearl Siren collects the words sailors sing when they cannot see the shore. Cradling a pearl that holds the last sound it heard, it draws travelers closer by singing in a voice they remember.',
    'ภูตไข่มุกเก็บถ้อยคำจากเพลงที่กะลาสีร้องยามมองไม่เห็นฝั่ง มันประคองไข่มุกที่กักเสียงล่าสุดไว้ แล้วร้องด้วยเสียงที่นักเดินทางจำได้เพื่อเรียกให้เข้ามาหา', APHAI_MANI,
    'The game turns the poem’s theme of music with supernatural power into an encounter with an original sea spirit.',
    'เกมนำแนวคิดเรื่องเสียงดนตรีที่มีอำนาจเหนือธรรมชาติมาสร้างเป็นการเผชิญหน้ากับภูตสมุทรตนใหม่'),
  coralnaga: enemy(SEA, 'naga.png',
    'This naga tends coral that grows in the shape of a sunken shrine. The reef gleams in daylight, and the naga opens passages at night to let its smallest creatures reach the open sea.',
    'นาคานิลสมุทรดูแลปะการังที่แผ่ตัวเป็นรูปศาลาจมทะเล แนวปะการังเป็นประกายในยามกลางวัน พอตกค่ำนาคจะเปิดทางให้สัตว์ตัวเล็กออกสู่ทะเลกว้าง', NAGA,
    'The shrine keeper uses naga imagery from Thai stories and art about waters and sacred places.',
    'ผู้ดูแลศาลาได้แรงบันดาลใจจากภาพพญานาคในเรื่องเล่าและศิลปะไทยที่เชื่อมสายน้ำกับสถานที่ศักดิ์สิทธิ์'),
  stormdrake: enemy(SEA, 'naga.png',
    'After a fleet tried to pass through its channel at the height of the monsoon, the naga took the storm into its scales. Thunder now follows it as it doubles back across the passage.',
    'เมื่อกองเรือพยายามฝ่าช่องแคบในฤดูมรสุม นาคาพายุก็ดึงพายุมาเก็บไว้ในเกล็ด ทุกครั้งที่มันวกกลับข้ามช่องแคบ เสียงฟ้าร้องจะตามมา', NAGA,
    'An original storm creature built around the imagery of a naga ruling a stretch of water.',
    'นาคาพายุเป็นสัตว์ที่แต่งขึ้นโดยอาศัยภาพพญานาคผู้มีอำนาจเหนือน่านน้ำ'),
  tidequeen: enemy(SEA, 'tidequeen.png',
    'The queen keeps a drowned court in the abyss. She offers lost crews a passage home in exchange for a single memory. Those who break the bargain discover how much strength she can draw from the sea.',
    'ราชินีตั้งราชสำนักจมอยู่ในห้วงสมุทร นางเสนอทางกลับบ้านแก่ลูกเรือหลงทางแลกกับความทรงจำหนึ่งอย่าง ผู้ผิดสัญญาจะได้รู้ว่านางดึงพลังจากทะเลได้มากเพียงใด', APHAI_MANI,
    'The queen takes inspiration from the poem’s powerful sea ogress, Nang Phisuea Samut. Her drowned court and bargains belong to the game.',
    'ราชินีได้แรงบันดาลใจจากนางผีเสื้อสมุทรผู้มีฤทธิ์ในบทกลอน ส่วนราชสำนักใต้บาดาลและการแลกความทรงจำเป็นเรื่องแต่งสำหรับเกม'),
  ashguard: enemy(LANKA, 'yaksha.png',
    'This gatekeeper threw his body against Lanka’s bronze doors to keep a fire from the inner courtyards. He still keeps watch, brushing the ash off the hinges before every round.',
    'ยักษ์เถ้าถ่านใช้ร่างดันประตูสำริดของลงกาเพื่อกันไฟไม่ให้ลามถึงลานชั้นใน เขายังเฝ้าประตูอยู่และปัดเถ้าออกจากบานพับก่อนออกตรวจทุกครั้ง', RAMAKIEN,
    'The game imagines a watchman left behind after Hanuman’s burning of Lanka.',
    'เกมจินตนาการถึงผู้เฝ้าประตูที่ยังอยู่หลังเหตุหนุมานเผาลงกา'),
  emberwraith: enemy(LANKA, 'wraith.png',
    'A palace lamp went on burning when the hall around it collapsed. Each time the small flame goes out, the spirit borrows heat from another ember and rises to relight its lamp.',
    'ตะเกียงในวังยังติดอยู่แม้ตำหนักรอบข้างพังลง ทุกครั้งที่ไฟน้อย ๆ ดับ วิญญาณจะดึงความร้อนจากถ่านก้อนอื่นมาจุดตะเกียงอีกครั้ง', RAMAKIEN,
    'The revenant’s lamp is an original detail inspired by the fire that sweeps through Lanka in the epic.',
    'ตะเกียงของวิญญาณเป็นรายละเอียดที่แต่งขึ้นจากแรงบันดาลใจของไฟที่ลุกลามทั่วลงกาในรามเกียรติ์'),
  palacenaga: enemy(LANKA, 'naga.png',
    'Under the royal treasury, a gilded naga lies at the entrance to an underground river. When its scales cease to match the gold in the floor, the servants know to stay above ground.',
    'ใต้อาคารคลังหลวง นาคาสุวรรณขดตัวอยู่ตรงปากแม่น้ำใต้ดิน เมื่อเกล็ดของมันขยับแยกจากลายทองบนพื้น คนในวังรู้ว่าควรอยู่บนพื้นดินต่อไป', NAGA,
    'Palace ornament and guardian naga imagery inspired this original keeper of the treasury.',
    'ลวดลายประดับวังและภาพนาคาผู้พิทักษ์เป็นแรงบันดาลใจให้ผู้เฝ้าคลังหลวงตนนี้'),
  ironrakshasa: enemy(LANKA, 'yaksha.png',
    'The Iron Marshal learned to count the missing by the shields left at the ramparts. He reforged those shields into armor and keeps fighting under his own command when the palace falls silent.',
    'แม่ทัพเหล็กนับผู้สูญหายจากโล่ที่ทิ้งไว้บนกำแพง เขาหลอมโล่เหล่านั้นเป็นเกราะและรบต่อด้วยคำสั่งของตนเองเมื่อวังเงียบเสียง', RAMAKIEN,
    'The marshal is an original officer imagined among the yaksha armies of Lanka.',
    'แม่ทัพเหล็กเป็นนายทัพที่แต่งขึ้นสำหรับกองทัพยักษ์แห่งลงกา'),
  sovereign: enemy(LANKA, 'boss.png',
    'The Tenfold King sits behind layers of gilded armor, defending a court held together by vows and fear. Different faces guide his sword, veil him from the light, and summon the embers beneath his throne.',
    'ราชาทศพักตร์ประทับอยู่หลังเกราะทองหลายชั้น ปกครองราชสำนักด้วยคำสัตย์และความเกรงกลัว แต่ละพักตร์ผลัดกันนำคมดาบ กางม่านบังแสง และเรียกสะเก็ดไฟใต้บัลลังก์',
    { ...RAMAKIEN, sourceUrl: 'https://thailitdir.sac.or.th/character-detail.php?n_id=1522' },
    'He is inspired by Thotsakan, the king of Lanka who abducts Sida. In the Ramakien, Thotsakan preserves his life by entrusting his heart to a sage outside his body.',
    'ราชาทศพักตร์ได้แรงบันดาลใจจากทศกัณฐ์ เจ้าแห่งลงกาผู้ลักพานางสีดา ในรามเกียรติ์ ทศกัณฐ์ถอดดวงใจออกจากร่างและฝากฤๅษีให้รักษาไว้'),
  sangthong: enemy(SHARED, 'sangthong.png',
    'A golden figure waits beyond the shared expedition’s last gate, holding his disguise in one hand. He has heard other people judge heroes by their appearances and now asks what their deeds reveal.',
    'บุรุษกายทองรออยู่หลังประตูสุดท้ายของการเดินทางร่วม เขาถือรูปอำพรางไว้ในมือ เคยได้ยินผู้คนตัดสินวีรบุรุษจากรูปลักษณ์ คราวนี้จึงขอดูว่าการกระทำของผู้มาถึงเผยอะไรบ้าง', SANG_THONG,
    'In Sang Thong, Rojana chooses a prince whose golden form is hidden by the Ngo disguise. His public test comes when Indra challenges the kingdom to a game of khli.',
    'ในเรื่องสังข์ทอง นางรจนาเลือกพระสังข์ผู้ซ่อนรูปทองไว้ในรูปเงาะ ต่อมาพระองค์ต้องเผยรูปเมื่อพระอินทร์ท้าตีคลีพนันเอาเมือง'),
})
