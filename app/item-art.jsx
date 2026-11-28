export function ItemArt({ kind, id, size = 32, lazy = false }) {
  return <img className="item-art" src={`/art/pixel/${kind === 'potion' ? 'potions' : 'relics'}/${id}.webp`} width={size} height={size} loading={lazy ? 'lazy' : undefined} decoding="async" alt="" draggable={false} />;
}
