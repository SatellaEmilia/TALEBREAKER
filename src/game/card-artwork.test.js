import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { CARDS, CLASSES, getCard } from './engine.js'
import { cardArtwork } from './card-artwork.js'

test('all 150 techniques have separate 96 × 96 illustrations with unique decoded pixels', async () => {
  const cards = Object.values(CARDS)
  assert.equal(cards.length, 150)
  const sources = cards.map(cardArtwork)
  assert.equal(new Set(sources).size, cards.length, 'Different techniques must not share artwork URLs')

  const directory = new URL('../../public/art/pixel/cards/', import.meta.url)
  const filenames = (await readdir(directory)).filter(name => name.endsWith('.webp')).sort()
  assert.deepEqual(filenames, cards.map(card => `${card.id}.webp`).sort(), 'Every catalogue entry needs its own artwork file')

  const decoded = await Promise.all(cards.map(async card => {
    const filename = fileURLToPath(new URL(`../../public${cardArtwork(card)}`, import.meta.url))
    const { data, info } = await sharp(filename).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    assert.equal(info.width, 96, `${card.id} artwork width`)
    assert.equal(info.height, 96, `${card.id} artwork height`)
    return { id: card.id, hash: createHash('sha256').update(data).digest('hex') }
  }))
  const seen = new Map()
  for (const { id, hash } of decoded) {
    assert.ok(!seen.has(hash), `${id} repeats the illustration used by ${seen.get(hash)}`)
    seen.set(hash, id)
  }
})

test('shared Strike and Guard have their own art beside every hero’s signature techniques', () => {
  assert.equal(cardArtwork(CARDS.strike), '/art/pixel/cards/strike.webp')
  assert.equal(cardArtwork(CARDS.guard), '/art/pixel/cards/guard.webp')
  for (const hero of Object.values(CLASSES)) {
    const techniques = [...new Set(hero.starter)]
    const sources = techniques.map(id => cardArtwork(getCard(id)))
    assert.equal(new Set(sources).size, techniques.length, `${hero.id} starter techniques must have distinct artwork`)
    assert.ok(sources.includes('/art/pixel/cards/strike.webp'))
    assert.ok(sources.includes('/art/pixel/cards/guard.webp'))
  }
})

test('upgrading a technique preserves its illustration', () => {
  for (const id of Object.keys(CARDS)) {
    assert.equal(cardArtwork(getCard({ id, upgraded: true })), cardArtwork(getCard(id)), `${id} upgrade artwork`)
  }
})
