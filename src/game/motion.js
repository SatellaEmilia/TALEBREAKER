/** Browser-only, bounded motion helpers. State commits belong to the impact callback. */
export function prefersReducedMotion() {
  return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const call = fn => { try { fn?.(); } catch (error) { globalThis.console?.error('Combat callback failed:', error); } };
const connected = element => element && typeof element.animate === 'function' && element.isConnected;
function baseTransform(element) {
  if (!element || typeof getComputedStyle !== 'function') return '';
  const value = getComputedStyle(element).transform;
  return value === 'none' ? '' : value;
}

async function tween(element, frames, options) {
  if (!connected(element)) { await pause(Math.min(options.duration || 0, 40)); return; }
  let animation;
  let fallback;
  try {
    animation = element.animate(frames, { easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'none', ...options });
    await Promise.race([animation.finished.catch(() => {}), new Promise(resolve => { fallback = setTimeout(resolve, (options.duration || 0) + (options.delay || 0) + 100); })]);
  } catch { /* A removed node or an older browser still completes the game action. */ }
  finally { clearTimeout(fallback); try { animation?.cancel(); } catch {} }
}

export async function animateCardDeparture(cardElement, destination = {}) {
  if (!cardElement || typeof document === 'undefined' || prefersReducedMotion()) return;
  const rect = cardElement.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const clone = cardElement.cloneNode(true);
  clone.removeAttribute('id');
  clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  clone.classList.remove('armed', 'unplayable');
  clone.classList.add('card-flight');
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('tabindex', '-1');
  clone.inert = true;
  Object.assign(clone.style, { position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, margin: '0', transform: 'none', pointerEvents: 'none', zIndex: '95', '--card-angle': '0deg', '--card-offset': '0px' });
  document.body.appendChild(clone);
  const dx = (Number.isFinite(destination.x) ? destination.x : innerWidth / 2) - rect.left - rect.width / 2;
  const dy = (Number.isFinite(destination.y) ? destination.y : innerHeight * .4) - rect.top - rect.height / 2;
  try {
    await tween(clone, [
      { transform: 'translate3d(0,0,0) rotate(0) scale(1)', opacity: 1, filter: 'brightness(1)' },
      { transform: `translate3d(${dx * .35}px,${dy * .55 - 32}px,0) rotate(-6deg) scale(1.12)`, opacity: 1, filter: 'brightness(1.35)', offset: .45 },
      { transform: `translate3d(${dx}px,${dy}px,0) rotate(8deg) scale(.16)`, opacity: 0, filter: 'brightness(2)' },
    ], { duration: 440, easing: 'cubic-bezier(.25,.55,.3,1)' });
  } finally { clone.remove(); }
}

export async function animateHero(element, kind = 'slash') {
  if (!connected(element) || prefersReducedMotion()) return;
  const b = baseTransform(element);
  const distance = kind === 'heavy' ? 68 : kind === 'wind' ? 90 : 48;
  await tween(element, [
    { transform: `${b} translate3d(0,0,0) rotate(0)`, offset: 0 },
    { transform: `${b} translate3d(-13px,3px,0) rotate(-4deg) scale(.98)`, offset: .23 },
    { transform: `${b} translate3d(${distance}px,-9px,0) rotate(6deg) scale(1.04)`, offset: .42 },
    { transform: `${b} translate3d(${distance * .3}px,0,0) rotate(-1deg)`, offset: .64 },
    { transform: `${b} translate3d(0,0,0) rotate(0)`, offset: 1 },
  ], { duration: kind === 'heavy' ? 680 : 590 });
}

export async function animateEnemy(element, kind = 'attack') {
  if (!connected(element) || prefersReducedMotion()) return;
  const b = baseTransform(element);
  const direction = kind === 'hit' ? 1 : -1;
  await tween(element, [
    { transform: `${b} translate3d(0,0,0)`, offset: 0 },
    { transform: `${b} translate3d(${-direction * 9}px,3px,0) rotate(${-direction * 3}deg)`, offset: .25 },
    { transform: `${b} translate3d(${direction * 42}px,-3px,0) rotate(${direction * 5}deg)`, offset: .43 },
    { transform: `${b} translate3d(${direction * 9}px,0,0)`, offset: .66 },
    { transform: `${b} translate3d(0,0,0)`, offset: 1 },
  ], { duration: kind === 'hit' ? 400 : 630 });
}

export async function shakeStage(element, strength = 1) {
  if (!connected(element) || prefersReducedMotion()) return;
  const s = Math.max(.25, Math.min(2, Number(strength) || 1));
  const b = baseTransform(element);
  await tween(element, [
    { transform: `${b} translate3d(0,0,0)` },
    { transform: `${b} translate3d(${-5 * s}px,${2 * s}px,0)`, offset: .18 },
    { transform: `${b} translate3d(${4 * s}px,${-2 * s}px,0)`, offset: .36 },
    { transform: `${b} translate3d(${-2.5 * s}px,${s}px,0)`, offset: .55 },
    { transform: `${b} translate3d(${s}px,0,0)`, offset: .75 },
    { transform: `${b} translate3d(0,0,0)` },
  ], { duration: 280, easing: 'ease-out' });
}

export async function animateReward(element) {
  if (!connected(element) || prefersReducedMotion()) return;
  const b = baseTransform(element);
  await tween(element, [
    { transform: `${b} translateY(20px) scale(.95)`, opacity: 0 },
    { transform: `${b} translateY(-3px) scale(1.01)`, opacity: 1, offset: .72 },
    { transform: `${b} translateY(0) scale(1)`, opacity: 1 },
  ], { duration: 600 });
}

export async function animateAttack({ attacker, target, kind = 'slash', onImpact, onComplete } = {}) {
  let committed = false;
  const commit = () => { if (!committed) { committed = true; call(onImpact); } };
  let impactTimer;
  try {
    if (prefersReducedMotion() || !connected(attacker)) { commit(); await pause(40); return; }
    const heavy = kind === 'heavy' || kind === 'boss';
    const duration = heavy ? 760 : kind === 'wind' ? 660 : 600;
    const impactAt = heavy ? 245 : 195;
    const enemy = attacker.classList.contains('enemy-art');
    const a = attacker.getBoundingClientRect();
    const t = target?.getBoundingClientRect?.();
    const direction = t ? Math.sign(t.left + t.width / 2 - a.left - a.width / 2) || (enemy ? -1 : 1) : enemy ? -1 : 1;
    const b = baseTransform(attacker);
    const distance = Math.min(heavy ? 82 : 66, Math.max(30, (t ? Math.abs(t.left - a.left) : 250) * .19));
    impactTimer = setTimeout(() => {
      commit();
      if (connected(target)) {
        const tb = baseTransform(target);
        void tween(target, [
          { transform: `${tb} translateX(0)`, filter: 'brightness(1)' },
          { transform: `${tb} translateX(${direction * (heavy ? 19 : 11)}px) rotate(${direction * 3}deg)`, filter: 'brightness(1.65) sepia(.15)', offset: .18 },
          { transform: `${tb} translateX(${-direction * 4}px)`, filter: 'brightness(1)', offset: .52 },
          { transform: `${tb} translateX(0)`, filter: 'brightness(1)' },
        ], { duration: heavy ? 420 : 340, easing: 'ease-out' });
      }
    }, impactAt);
    await tween(attacker, [
      { transform: `${b} translate3d(0,0,0) rotate(0)`, filter: 'brightness(1)', offset: 0 },
      { transform: `${b} translate3d(${-direction * 14}px,4px,0) rotate(${-direction * 4}deg) scale(.98)`, filter: 'brightness(1.05)', offset: .22 },
      { transform: `${b} translate3d(${direction * distance}px,-9px,0) rotate(${direction * 6}deg) scale(1.045)`, filter: `brightness(${heavy ? 1.4 : 1.18})`, offset: impactAt / duration },
      { transform: `${b} translate3d(${direction * distance * .83}px,-5px,0) rotate(${direction * 3}deg)`, filter: 'brightness(1.05)', offset: .5 },
      { transform: `${b} translate3d(${direction * 8}px,0,0) rotate(${-direction}deg)`, filter: 'brightness(1)', offset: .79 },
      { transform: `${b} translate3d(0,0,0) rotate(0)`, filter: 'brightness(1)', offset: 1 },
    ], { duration });
  } finally {
    clearTimeout(impactTimer);
    commit();
    call(onComplete);
  }
}

export async function animateSkill({ actor, kind = 'block', onImpact, onComplete } = {}) {
  let committed = false;
  const commit = () => { if (!committed) { committed = true; call(onImpact); } };
  let impactTimer;
  try {
    if (prefersReducedMotion() || !connected(actor)) { commit(); return; }
    const b = baseTransform(actor);
    impactTimer = setTimeout(commit, 170);
    await tween(actor, [
      { transform: `${b} translateY(0) scale(1)`, filter: 'brightness(1)' },
      { transform: `${b} translateY(-6px) scale(1.025)`, filter: kind === 'heal' ? 'brightness(1.25) drop-shadow(0 0 15px #99d9a0)' : 'brightness(1.3) drop-shadow(0 0 14px #d9bf78)', offset: .42 },
      { transform: `${b} translateY(0) scale(1)`, filter: 'brightness(1)' },
    ], { duration: 470 });
  } finally { clearTimeout(impactTimer); commit(); call(onComplete); }
}
