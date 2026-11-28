import test from 'node:test'
import assert from 'node:assert/strict'
import { colorWardrobePixels } from './wardrobe-artwork.js'

test('matched pieces change color while unmarked pixels, ink, and original gear keep their art', () => {
  const original = new Uint8ClampedArray([205, 163, 54, 255, 210, 167, 57, 192, 14, 12, 11, 255, 210, 163, 55, 255])
  const mask = new Uint8ClampedArray([0, 0, 0, 255, 1, 0, 0, 255, 1, 0, 0, 255, 2, 0, 0, 255])
  const recolored = colorWardrobePixels(original, mask, { hat: 'rose', weapon: 'classic' })
  assert.deepEqual(recolored.slice(0, 4), original.slice(0, 4))
  assert.notDeepEqual(recolored.slice(4, 7), original.slice(4, 7))
  assert.equal(recolored[7], 192)
  assert.deepEqual(recolored.slice(8), original.slice(8))
})

test('unequipping a garment removes just the pixels with a safe removal mark', () => {
  const original = new Uint8ClampedArray([195, 154, 44, 255, 194, 154, 43, 255, 192, 150, 40, 255])
  const mask = new Uint8ClampedArray([4, 255, 0, 255, 4, 0, 0, 255, 0, 0, 0, 255])
  const recolored = colorWardrobePixels(original, mask, { coat: 'none' })
  assert.equal(recolored[3], 0)
  assert.equal(recolored[7], 255)
  assert.deepEqual(recolored.slice(8), original.slice(8))
  assert.equal(original[3], 255)
})
