import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { CARDS } from '../src/game/engine.js';

// Keep each technique's original illustration, without runtime atlas positioning.
const output = new URL('../public/art/pixel/cards/', import.meta.url);
await mkdir(output, { recursive: true });
for (const card of Object.values(CARDS)) {
  const collection = card.classId === 'neutral' ? 'hanuman' : card.classId;
  const atlas = new URL(`../public/art/pixel/classes/cards-${collection}.png`, import.meta.url);
  await sharp(fileURLToPath(atlas))
    .extract({ left: card.artIndex % 6 * 96, top: Math.floor(card.artIndex / 6) * 96, width: 96, height: 96 })
    .webp({ lossless: true, effort: 6 })
    .toFile(fileURLToPath(new URL(`${card.id}.webp`, output)));
}
console.log(`Extracted ${Object.keys(CARDS).length} original card illustrations.`);
