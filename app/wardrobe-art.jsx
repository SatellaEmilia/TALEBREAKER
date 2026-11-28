'use client';

import { useEffect, useState } from 'react';
import { Ban } from 'lucide-react';
import { heroImage, renderWardrobeIcon, renderWardrobeSprite, wardrobeSpriteKey } from '../src/game/wardrobe-artwork.js';

export function useWardrobeSpriteSource(classId, outfit, action = false) {
  const original = heroImage(classId, action);
  const key = outfit ? wardrobeSpriteKey(classId, outfit, action) : null;
  const [rendered, setRendered] = useState(null);

  useEffect(() => {
    if (!outfit) return;
    let active = true;
    renderWardrobeSprite(classId, outfit, action).then(source => {
      if (active) setRendered({ key, source });
    }, () => { /* The original sprite is available if its mask fails to load. */ });
    return () => { active = false; };
  }, [action, classId, key, outfit]);

  return key && rendered?.key === key ? rendered.source : original;
}

export function WardrobeSprite({ classId, outfit, action, alt = '', ...props }) {
  const source = useWardrobeSpriteSource(classId, outfit, action);
  return <img src={source} alt={alt} draggable={false} width={128} height={128} {...props} />;
}

export function WardrobeItem({ classId, slot, variant, className }) {
  const [rendered, setRendered] = useState(null);
  const key = `${classId}:${slot}:${variant}`;
  useEffect(() => {
    if (variant === 'none') return;
    let active = true;
    renderWardrobeIcon(classId, slot, variant).then(source => {
      if (active) setRendered({ key, source });
    }, () => { /* A missing icon does not prevent changing the selected piece. */ });
    return () => { active = false; };
  }, [classId, slot, variant, key]);

  if (variant === 'none') return <Ban className={className} size={32} aria-hidden="true" />;
  const source = rendered?.key === key ? rendered.source : null;
  if (!source) return <span className={className} aria-hidden="true" />;
  return <img className={className} src={source} width={32} height={32} alt="" draggable={false} />;
}
