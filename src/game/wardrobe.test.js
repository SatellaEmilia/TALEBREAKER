import test from 'node:test'
import assert from 'node:assert/strict'
import { CLASSES } from './engine.js'
import { createWardrobePreset, getWardrobeOptions, readWardrobe, updateWardrobe, WARDROBE_COLLECTIONS, WARDROBE_PRESETS, WARDROBE_SLOTS } from './wardrobe.js'

test('every playable legend has twenty pieces in each slot, grouped into four collections', () => {
  for (const classId of Object.keys(CLASSES)) {
    for (const slot of WARDROBE_SLOTS) {
      const options = getWardrobeOptions(slot.id, classId)
      const pieces = options.filter(option => option.id !== 'none')
      assert.equal(new Set(pieces.map(piece => piece.id)).size, 20)
      assert.equal(new Set(pieces.map(piece => piece.name)).size, 20)
      assert.equal(new Set(pieces.map(piece => piece.nameTh)).size, 20)
      for (const collection of WARDROBE_COLLECTIONS) {
        assert.equal(pieces.filter(piece => piece.family === collection.id).length, 5)
      }
      assert.equal(options.some(option => option.id === 'none'), ['hat', 'coat', 'accessory'].includes(slot.id))
    }
  }
  assert.equal(getWardrobeOptions('weapon', 'rama').find(piece => piece.id === 'dawn').name, 'Dawnsteel Bow')
  assert.equal(getWardrobeOptions('weapon', 'aphai').find(piece => piece.id === 'dawn').name, 'Dawnsteel Flute')
})

test('every full outfit equips its named pieces, including Rose Quartz and Lotus Bloom', () => {
  assert.ok(WARDROBE_PRESETS.some(look => look.id === 'rose'))
  assert.ok(WARDROBE_PRESETS.some(look => look.id === 'lotus'))
  for (const look of WARDROBE_PRESETS) {
    const outfit = createWardrobePreset(look.id)
    assert.deepEqual(Object.keys(outfit), WARDROBE_SLOTS.map(slot => slot.id))
    assert.ok(Object.values(outfit).every(variant => variant === look.id))
  }
})

test('a mixed outfit round-trips without changing or resetting another legend', () => {
  const hanuman = createWardrobePreset('dawn')
  const rama = { ...createWardrobePreset('classic'), hat: 'none', weapon: 'tide', accessory: 'sapphire', coat: 'midnight' }
  const withHanuman = updateWardrobe({}, 'hanuman', hanuman)
  const outfits = updateWardrobe(withHanuman, 'rama', rama)
  assert.deepEqual(withHanuman, { hanuman })
  assert.deepEqual(readWardrobe(JSON.stringify(outfits)), { hanuman, rama })
  assert.deepEqual(updateWardrobe(outfits, 'rama', null), { hanuman })
})

test('older and partial saved looks load with safe defaults for unavailable pieces', () => {
  const old = createWardrobePreset('moon')
  const outfits = readWardrobe(JSON.stringify({ phaen: old, aphai: { hat: 'dawn', shirt: 'none', boots: 'missing' }, unknown: old }))
  assert.deepEqual(outfits, { phaen: old, aphai: { ...createWardrobePreset('classic'), hat: 'dawn' } })
  assert.deepEqual(readWardrobe('{invalid'), {})
  assert.equal(updateWardrobe(outfits, 'aphai', { boots: 'none' }), outfits)
  assert.equal(updateWardrobe(outfits, '__proto__', old), outfits)
})
