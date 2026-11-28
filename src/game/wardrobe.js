export const WARDROBE_STORAGE_KEY = 'wanakhadi.wardrobe.v1'

export const WARDROBE_SLOTS = Object.freeze([
  { id: 'hat', name: 'Hat', nameTh: 'เครื่องศีรษะ' },
  { id: 'weapon', name: 'Weapon', nameTh: 'อาวุธ' },
  { id: 'shirt', name: 'Shirt', nameTh: 'เสื้อ' },
  { id: 'coat', name: 'Coat', nameTh: 'เสื้อคลุม' },
  { id: 'pants', name: 'Pants', nameTh: 'กางเกง' },
  { id: 'boots', name: 'Boots', nameTh: 'รองเท้าบูต' },
  { id: 'accessory', name: 'Accessories', nameTh: 'เครื่องประดับ' },
])

const collections = [
  [
    ['classic', 'Royal Classic', 'ทรงตำนาน', '#e8c680'],
    ['ivory', 'Ivory', 'งาช้าง', '#ede5bf'],
    ['bronze', 'Bronze', 'สำริด', '#c68957'],
    ['crimson', 'Crimson', 'ชาด', '#f18391'],
    ['sapphire', 'Sapphire', 'ไพลิน', '#7aa5f8'],
  ],
  [
    ['dawn', 'Dawnforge', 'แสงอรุณ', '#f5a451'],
    ['ember', 'Ember', 'ถ่านเพลิง', '#fa7757'],
    ['sunset', 'Sunset', 'สนธยา', '#f59581'],
    ['obsidian', 'Obsidian', 'ออบซิเดียน', '#a29cb2'],
    ['sunstone', 'Sunstone', 'ซันสโตน', '#ffdb7d'],
  ],
  [
    ['moon', 'Moonveil', 'ม่านจันทรา', '#c6a6fb'],
    ['silver', 'Silver', 'เงิน', '#e0edf4'],
    ['aurora', 'Aurora', 'แสงเหนือ', '#80eac7'],
    ['rose', 'Rose Quartz', 'โรสควอตซ์', '#efa6d1'],
    ['midnight', 'Midnight', 'รัตติกาล', '#969bfa'],
  ],
  [
    ['jade', 'Jadeguard', 'พิทักษ์หยก', '#67d7a0'],
    ['moss', 'Moss', 'มอส', '#b1c578'],
    ['coral', 'Coral', 'ปะการัง', '#f7aa8f'],
    ['tide', 'Tideglass', 'แก้วสมุทร', '#76d9ec'],
    ['lotus', 'Lotus', 'บัว', '#eaacdc'],
  ],
]

const variants = collections.flatMap(collection => collection.map(([id, name, nameTh, color]) => ({
  id, name, nameTh, color, family: collection[0][0],
})))
const none = { id: 'none', name: 'None', nameTh: 'ไม่สวม', color: '#8eaa9b', family: null }
export const WARDROBE_VARIANTS = Object.freeze(Object.fromEntries([...variants, none].map(variant => [variant.id, variant])))
export const WARDROBE_COLLECTIONS = Object.freeze(variants.filter(variant => variant.id === variant.family))
export const WARDROBE_PRESETS = Object.freeze([
  ...WARDROBE_COLLECTIONS,
  WARDROBE_VARIANTS.rose,
  { ...WARDROBE_VARIANTS.lotus, name: 'Lotus Bloom', nameTh: 'บัวบาน' },
])
export const DEFAULT_OUTFIT = Object.freeze(createWardrobePreset('classic'))

const optionalSlots = new Set(['hat', 'coat', 'accessory'])
const classIds = ['hanuman', 'rama', 'aphai', 'phaen', 'phisuea']

const clothingTypes = {
  hat: ['Crown', 'มงกุฎ'],
  shirt: ['Armor', 'เสื้อเกราะ'],
  coat: ['Sash', 'ผ้าคาดเอว'],
  pants: ['Trousers', 'กางเกง'],
  boots: ['Ankle Guards', 'เครื่องหุ้มข้อเท้า'],
  accessory: ['Bracelet', 'กำไล'],
}

const classClothing = {
  rama: { boots: ['Boots', 'รองเท้าบูต'] },
  aphai: { hat: ['Hairpiece', 'เครื่องประดับผม'], shirt: ['Tunic', 'เสื้อทอ'], boots: ['Sandals', 'รองเท้าสาน'] },
  phaen: { hat: ['Headband', 'ผ้าคาดศีรษะ'], shirt: ['Vest', 'เสื้อกั๊ก'], boots: ['Sandals', 'รองเท้าสาน'] },
  phisuea: { coat: ['Mantle', 'ผ้าคลุม'] },
}

const weaponNames = {
  hanuman: ['Staff', 'กระบอง'],
  rama: ['Bow', 'คันศร'],
  aphai: ['Flute', 'ขลุ่ย'],
  phaen: ['Blade', 'ดาบ'],
  phisuea: ['Trident', 'ตรีศูล'],
}

const weaponMaterials = [['Royal', 'ตำนาน'], ['Dawnsteel', 'เหล็กอรุณ'], ['Moonstone', 'จันทรา'], ['Jade', 'หยก']]

export function getWardrobeOptions(slotId, classId) {
  if (slotId !== 'weapon' && !Object.hasOwn(clothingTypes, slotId)) return []
  const hero = classIds.includes(classId) ? classId : 'hanuman'
  const [type, typeTh] = slotId === 'weapon' ? weaponNames[hero] : classClothing[hero]?.[slotId] || clothingTypes[slotId]
  const options = variants.map(variant => {
    const collection = slotId === 'weapon' ? WARDROBE_COLLECTIONS.findIndex(preset => preset.id === variant.id) : -1
    const [material, materialTh] = weaponMaterials[collection] || [variant.name, variant.nameTh]
    return { ...variant, name: `${material} ${type}`, nameTh: `${typeTh}${materialTh}` }
  })
  if (optionalSlots.has(slotId)) options.push(WARDROBE_VARIANTS.none)
  return options
}

export function createWardrobePreset(presetId) {
  const variant = WARDROBE_PRESETS.some(preset => preset.id === presetId) ? presetId : 'classic'
  return Object.fromEntries(WARDROBE_SLOTS.map(({ id }) => [id, variant]))
}

function normalizeOutfit(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const pieces = WARDROBE_SLOTS.flatMap(({ id }) => {
    if (!Object.hasOwn(value, id)) return []
    const variant = value[id]
    const allowed = typeof variant === 'string' && Object.hasOwn(WARDROBE_VARIANTS, variant)
      && (variant !== 'none' || optionalSlots.has(id))
    return allowed ? [[id, variant]] : []
  })
  return pieces.length ? { ...DEFAULT_OUTFIT, ...Object.fromEntries(pieces) } : null
}

export function updateWardrobe(outfits, classId, value) {
  if (!classIds.includes(classId)) return outfits
  const outfit = normalizeOutfit(value)
  if (!outfit && value != null) return outfits
  const next = { ...outfits }
  if (outfit) next[classId] = outfit
  else delete next[classId]
  return next
}

export function readWardrobe(json) {
  try {
    const data = JSON.parse(json)
    return classIds.reduce((outfits, id) => {
      if (!data || !Object.hasOwn(data, id)) return outfits
      return updateWardrobe(outfits, id, data[id])
    }, {})
  } catch {
    return {}
  }
}
