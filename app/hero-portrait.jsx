import { WardrobeSprite } from './wardrobe-art';
import { heroImage } from '../src/game/wardrobe-artwork.js';

export { heroImage };

export default function HeroPortrait({ classId, outfit, action = false, alt = '', className, ...props }) {
  if (!outfit) return <img src={heroImage(classId, action)} alt={alt} draggable={false} className={className} {...props} />;

  return <WardrobeSprite
    classId={classId}
    outfit={outfit}
    action={action}
    alt={alt}
    className={['hero-portrait-art', className].filter(Boolean).join(' ')}
    {...props}
  />;
}
