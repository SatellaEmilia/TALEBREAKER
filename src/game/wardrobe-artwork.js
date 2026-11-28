import { WARDROBE_SLOTS } from './wardrobe.js'

// The masks share the original sprite coordinates. Red selects a slot and
// green marks pixels that can be removed without cutting through the figure.
const slotNumbers = Object.fromEntries(WARDROBE_SLOTS.map(({ id }, index) => [id, index + 1]))
const metalSlots = new Set(['hat', 'weapon', 'boots', 'accessory'])
const colors = ramp => ramp.split(' ').map(hex => hex.match(/../g).map(channel => parseInt(channel, 16)))
const material = (cloth, metal) => ({ cloth: colors(cloth), metal: colors(metal) })

const materials = {
  ivory: material('665653 b7a385 f2e9d5', '694b36 be9b64 fff4d9'),
  bronze: material('422934 78584a c08e67', '573342 ae6748 f2b17a'),
  crimson: material('4c2039 a12f49 e77590', '66333e b9586a ffc6b5'),
  sapphire: material('1d315b 3e66b3 8ebdef', '353f77 6388c8 bee7ff'),
  dawn: material('56243c ab4448 eb865d', '76502e c58a41 ffe094'),
  ember: material('442627 8c4239 d8754e', '703339 ac4e36 ff9b62'),
  sunset: material('59335c ae587b f79a87', '7c455d dd7d87 ffd59a'),
  obsidian: material('181b2a 34354c 777a92', '33364d 686a81 bac6dd'),
  sunstone: material('674020 b47b2e f7c55f', '885923 dfa848 fff0aa'),
  moon: material('29234e 615198 a199dd', '43496d 899bc6 e1eaff'),
  silver: material('3d4358 7f8ba8 c6d7e9', '56647b a0b6c9 f3f9ff'),
  aurora: material('293a5c 576d9a 93c9bd', '4b5481 8e7dc2 b6f8e7'),
  rose: material('704461 c779a0 f7bada', '946173 dc9aa5 ffead2'),
  midnight: material('202344 363f79 797fcb', '3c3868 6e67ae c1b1f0'),
  jade: material('1b3c3e 368065 78b892', '356554 83aa73 e2efae'),
  moss: material('344334 677c4b a4b97b', '455638 879654 d5df9e'),
  coral: material('394958 598c87 9bc4a2', '79465c c97179 ffc6ad'),
  tide: material('1a3e59 357891 7ec7d1', '30637e 4eabbb acf3ee'),
  lotus: material('376265 6eaa96 bbe3c5', '74476c bd83aa ffd9e5'),
  none: material('3b333a 60535f a396a3', '493e48 766976 b6a9ad'),
}

function clamp(value) {
  return Math.min(1, Math.max(0, value))
}

function tint(pixel, offset, variant, slot) {
  const palette = Object.hasOwn(materials, variant) ? materials[variant] : null
  if (!palette) return

  const red = pixel[offset], green = pixel[offset + 1], blue = pixel[offset + 2]
  const light = (red * 77 + green * 150 + blue * 29) / 256
  // Keep the original near-black pixel outlines and the tonal variation within the cloth.
  if (light < 24) return
  const goldTrim = red > green + 11 && green > blue + 20 && light > 80
  const ramp = metalSlots.has(slot) || goldTrim ? palette.metal : palette.cloth
  const position = clamp((light - 29) / 202) * 2
  const band = Math.min(1, Math.floor(position))
  const blend = 0.88 * clamp((light - 24) / 31)
  for (let channel = 0; channel < 3; channel++) {
    const target = ramp[band][channel] + (ramp[band + 1][channel] - ramp[band][channel]) * (position - band)
    pixel[offset + channel] += (target - pixel[offset + channel]) * blend
  }
}

export function heroImage(classId, action = false) {
  const file = `${classId}${action ? '-action' : ''}.png`
  return `/art/pixel/${classId === 'hanuman' ? '' : 'classes/'}${file}`
}

const assets = new Map()
const rendered = new Map()

function canvas(width, height) {
  const element = document.createElement('canvas')
  element.width = width
  element.height = height
  return element.getContext('2d')
}

function readImage(path) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      try {
        const context = canvas(image.naturalWidth, image.naturalHeight)
        context.drawImage(image, 0, 0)
        resolve(context.getImageData(0, 0, image.naturalWidth, image.naturalHeight))
      } catch (error) { reject(error) }
    }
    image.onerror = () => reject(new Error(`Could not load ${path}`))
    image.src = path
  })
}

function sourcePixels(classId, action) {
  const path = heroImage(classId, action)
  if (!assets.has(path)) {
    const maskPath = `/art/pixel/wardrobe/${classId}${action ? '-action' : ''}.png`
    const pending = Promise.all([readImage(path), readImage(maskPath)]).then(([sprite, mask]) => {
      if (sprite.width !== mask.width || sprite.height !== mask.height) throw new Error('Wardrobe mask size mismatch')
      return { sprite, mask }
    }).catch(error => { assets.delete(path); throw error })
    assets.set(path, pending)
  }
  return assets.get(path)
}

function cachedArt(key, draw) {
  if (!rendered.has(key)) {
    if (rendered.size >= 150) rendered.delete(rendered.keys().next().value)
    rendered.set(key, draw().catch(error => { rendered.delete(key); throw error }))
  }
  return rendered.get(key)
}

export function wardrobeSpriteKey(classId, outfit, action) {
  return `${classId}:${action ? 'action' : 'idle'}:${WARDROBE_SLOTS.map(({ id }) => outfit?.[id] || 'classic').join(':')}`
}

export function colorWardrobePixels(original, mask, outfit) {
  const pixels = new Uint8ClampedArray(original)
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const slot = WARDROBE_SLOTS[mask[offset] - 1]?.id
    if (!slot || !pixels[offset + 3]) continue
    const variant = outfit[slot]
    if (variant === 'none' && mask[offset + 1] === 255) pixels[offset + 3] = 0
    else tint(pixels, offset, variant, slot)
  }
  return pixels
}

export function renderWardrobeSprite(classId, outfit, action) {
  const key = wardrobeSpriteKey(classId, outfit, action)
  return cachedArt(key, async () => {
    const { sprite, mask } = await sourcePixels(classId, action)
    const pixels = colorWardrobePixels(sprite.data, mask.data, outfit)
    const context = canvas(sprite.width, sprite.height)
    context.putImageData(new ImageData(pixels, sprite.width, sprite.height), 0, 0)
    return context.canvas.toDataURL()
  })
}

function iconBounds(sprite, mask, number, from = 0, to = sprite.width) {
  let left = to, right = -1, top = sprite.height, bottom = -1, count = 0
  for (let y = 0; y < sprite.height; y++) {
    for (let x = from; x < to; x++) {
      const offset = (y * sprite.width + x) * 4
      if (mask.data[offset] !== number || !sprite.data[offset + 3]) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
      count++
    }
  }
  return { left, right, top, bottom, count }
}

export function renderWardrobeIcon(classId, slot, variant) {
  return cachedArt(`${classId}:icon:${slot}:${variant}`, async () => {
    const { sprite, mask } = await sourcePixels(classId, false)
    const number = slotNumbers[slot]
    let bounds = iconBounds(sprite, mask, number)
    if (!bounds.count) return null
    // Show one of a pair when the pose separates the feet or wrists widely.
    if ((slot === 'boots' || slot === 'accessory') && bounds.right - bounds.left > 2 * (bounds.bottom - bounds.top)) {
      const split = Math.ceil((bounds.right + bounds.left) / 2)
      const left = iconBounds(sprite, mask, number, bounds.left, split)
      const right = iconBounds(sprite, mask, number, split, bounds.right + 1)
      bounds = left.count > right.count ? left : right
    }

    const { left, right, top, bottom } = bounds
    const width = right - left + 1, height = bottom - top + 1
    const size = Math.max(width, height) + 4
    const context = canvas(size, size)
    const output = context.createImageData(size, size)
    const insetX = Math.floor((size - width) / 2), insetY = Math.floor((size - height) / 2)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const offset = ((top + y) * sprite.width + left + x) * 4
        if (mask.data[offset] !== number || !sprite.data[offset + 3]) continue
        const target = ((insetY + y) * size + insetX + x) * 4
        output.data.set(sprite.data.subarray(offset, offset + 4), target)
        tint(output.data, target, variant, slot)
      }
    }
    context.putImageData(output, 0, 0)
    return context.canvas.toDataURL()
  })
}
