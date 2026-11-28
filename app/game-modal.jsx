'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { X } from 'lucide-react';
import { audioManager } from '../src/game/audio';

export default function GameModal({ title, eyebrow, onClose, children, wide = false, className = '', closeLabel = 'Close' }) {
  const panel = useRef(null);
  function close() { audioManager.play('click'); onClose(); }
  const closeFromKeyboard = useEffectEvent(close);

  useEffect(() => {
    const previous = document.activeElement;
    const el = panel.current;
    el?.querySelector('button')?.focus();
    function key(event) {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') closeFromKeyboard();
      if (event.key !== 'Tab') return;
      const items = [...(el?.querySelectorAll('button:not(:disabled),a[href],input,select:not([tabindex="-1"]),summary,[tabindex="0"]') || [])].filter(item => item.getClientRects().length > 0);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      const outside = !el.contains(document.activeElement);
      if (event.shiftKey && (outside || document.activeElement === first)) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && (outside || document.activeElement === last)) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); previous?.focus?.(); };
  }, []);

  return <div className="modal-backdrop" onClick={close}>
    <section role="dialog" aria-modal="true" aria-label={title} className={`modal ${wide ? 'wide' : ''} ${className}`} ref={panel} onClick={event => event.stopPropagation()}>
      <button type="button" className="icon-button modal-close" onClick={close} aria-label={closeLabel}><X size={20} /></button>
      {eyebrow !== false && <div className="eyebrow">{eyebrow || 'THE BOOK OF LEGENDS'}</div>}
      <h2>{title}</h2>
      {children}
    </section>
  </div>;
}
