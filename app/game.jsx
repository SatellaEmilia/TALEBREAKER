"use client";

import { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronRight, Coins, Compass, Crown, Flame, Heart, HelpCircle, Layers, Moon, RotateCcw, ScrollText, Settings2, Shield, Skull, Sparkles, Swords, Tent, Volume2, VolumeX, Wind, X, Zap } from 'lucide-react';
import { CARDS, MAP_NODES, createRun, gameReducer, getAvailableNodes, getCard, getIntent } from '../src/game/engine';
import { audioManager } from '../src/game/audio';

const SAVE_KEY = 'wanakhadi.run.v1';
const ICONS = { sword: Swords, shield: Shield, wind: Wind, flame: Flame, heart: Heart, sun: Sparkles, music: Wind, moon: Moon, eye: Sparkles };
const NODE_ICONS = { battle: Swords, elite: Skull, camp: Tent, event: ScrollText, shop: Coins, boss: Crown };
const ART_POSITIONS = { strike: '0% 0%', staff: '0% 0%', guard: '100% 0%', cloudstep: '0% 100%', lullaby: '100% 100%', flame: '100% 100%' };
const LORE = [
  { title: 'Hanuman', thai: 'หนุมาน', subtitle: 'THE IMMORTAL WARRIOR', text: 'The white monkey warrior of the Ramakien inspires our first hero. His courage, resourcefulness, and extraordinary feats become the foundation of a deck built around movement and decisive attacks.', textTh: 'หนุมาน วานรเผือกจากรามเกียรติ์ เป็นแรงบันดาลใจให้วีรบุรุษคนแรกของเกม ความกล้าหาญ ไหวพริบ และฤทธิ์เดชของเขาถ่ายทอดเป็นสำรับที่เน้นความคล่องตัวและการโจมตีอย่างเฉียบขาด', image: 'hanuman.png' },
  { title: 'The Himmapan', thai: 'ป่าหิมพานต์', subtitle: 'A FOREST BETWEEN WORLDS', text: 'A wondrous forest familiar across Thai literary and artistic traditions. Our moonlit ruins, wandering spirits, and branching paths imagine a new adventure within that rich visual world.', textTh: 'ป่ามหัศจรรย์ที่ปรากฏในวรรณคดีและศิลปะไทย โบราณสถานใต้แสงจันทร์ เหล่าวิญญาณ และทางแยกในเกม เป็นจินตนาการใหม่ที่ได้รับแรงบันดาลใจจากโลกอันงดงามนี้', image: 'arena.png' },
  { title: 'The Guardians', thai: 'เหล่าผู้พิทักษ์', subtitle: 'ORNAMENT, POWER & MYSTERY', text: 'Thai yaksha imagery inspires these imposing guardians. Their names, combat patterns, and role in this journey are original game creations. Study their intentions before committing your energy.', textTh: 'รูปลักษณ์ยักษ์ในศิลปะไทยเป็นแรงบันดาลใจให้ผู้พิทักษ์เหล่านี้ ชื่อ รูปแบบการต่อสู้ และบทบาทในการเดินทาง เป็นสิ่งที่แต่งขึ้นสำหรับเกม สังเกตเจตนาของศัตรูก่อนใช้พลังงาน', image: 'yaksha.png' },
];

function Card({ instance, lang, onClick, disabled, selected, compact, index }) {
  const card = getCard(instance);
  if (!card) return null;
  const Icon = ICONS[card.icon] || Sparkles;
  const CardTag = onClick ? 'button' : 'article';
  return <CardTag className={`game-card ${card.type} ${card.rarity} ${compact ? 'compact' : ''} ${selected ? 'armed' : ''} ${disabled ? 'unplayable' : ''}`} onClick={onClick} disabled={disabled} aria-pressed={selected || undefined} aria-label={`${lang === 'th' ? card.nameTh : card.name}, ${card.cost} energy. ${lang === 'th' ? card.descriptionTh : card.description}`} style={{ '--card-angle': `${index == null ? 0 : (index - 2) * 2.3}deg`, '--card-offset': `${index == null ? 0 : Math.abs(index - 2) * 6}px` }}>
    <span className="card-corner corner-tl" /><span className="card-corner corner-tr" />
    <span className="card-cost">{card.cost}</span>
    <span className="card-art" style={{ backgroundPosition: ART_POSITIONS[card.art] || '100% 100%' }}><span className="art-shade" /><Icon size={24} className="card-type-icon" /></span>
    <span className="card-title">{lang === 'th' ? card.nameTh : card.name}</span>
    <span className="card-category">{lang === 'th' ? ({ attack: 'โจมตี', skill: 'ทักษะ', power: 'พลัง' })[card.type] : card.type}<span>◆</span>{card.upgraded ? '+' : 'I'}</span>
    <span className="card-description">{lang === 'th' ? card.descriptionTh : card.description}</span>
    <span className="card-base">✦</span>{index != null && <span className="card-key">{index + 1}</span>}
  </CardTag>;
}

function Modal({ title, eyebrow, onClose, children, wide = false }) {
  const panel = useRef(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const el = panel.current;
    el?.querySelector('button')?.focus();
    function key(e) {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab') return;
      const items = el?.querySelectorAll('button:not(:disabled),a[href],input,select,[tabindex="0"]');
      if (!items?.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); previous?.focus?.(); };
  }, []);
  return <div className="modal-backdrop" onClick={onClose}><section role="dialog" aria-modal="true" aria-label={title} className={`modal ${wide ? 'wide' : ''}`} ref={panel} onClick={e => e.stopPropagation()}><button className="icon-button modal-close" onClick={onClose} aria-label="Close"><X size={20} /></button><div className="eyebrow">{eyebrow || 'THE BOOK OF LEGENDS'}</div><h2>{title}</h2>{children}</section></div>;
}

function HealthBar({ hp, maxHp, block = 0, hero = false }) {
  return <div className={`unit-health ${hero ? 'hero-health' : ''}`}><div className="unit-health-fill" style={{ width: `${Math.max(0, hp / maxHp) * 100}%` }} /><span><Heart size={11} fill="currentColor" />{hp}<i>/ {maxHp}</i></span>{block > 0 && <b className="block-badge"><Shield size={12} />{block}</b>}</div>;
}

function Statuses({ statuses }) {
  return <div className="statuses">{Object.entries(statuses || {}).filter(([, n]) => n > 0).map(([key, n]) => <span key={key} title={key === 'poison' ? 'Burn: loses HP each turn' : key === 'weak' ? 'Weak: deals 25% less damage' : key === 'vulnerable' ? 'Vulnerable: takes 50% more damage' : 'Strength: extra attack damage'}>{key === 'strength' ? <Swords size={12} /> : key === 'poison' ? <Flame size={12} /> : <Wind size={12} />}{n}</span>)}</div>;
}

export default function Game() {
  const [state, dispatch] = useReducer((s, a) => a.type === 'RESTORE' ? a.state : gameReducer(s, a), undefined, () => createRun(111026));
  const [lang, setLang] = useState('en');
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);
  const [modal, setModal] = useState(null);
  const [armed, setArmed] = useState(null);
  const [enemyTurn, setEnemyTurn] = useState(false);
  const [toast, setToast] = useState('');
  const [deckTab, setDeckTab] = useState('deck');
  const [loreTab, setLoreTab] = useState(0);
  const turnTimeout = useRef(null);
  const toastTimeout = useRef(null);
  const t = (en, th) => lang === 'th' ? th : en;
  const currentNode = MAP_NODES.find(n => n.id === state.currentNode);
  const battle = state.phase === 'battle';
  const alive = state.enemies.filter(e => e.hp > 0);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (saved?.version === 1 && Array.isArray(saved.deck) && saved.deck.every(c => CARDS[c.id]) && Array.isArray(saved.hand) && Array.isArray(saved.enemies) && saved.hp >= 0 && saved.floor >= 1 && saved.floor <= 7) dispatch({ type: 'RESTORE', state: saved });
      const preferences = JSON.parse(localStorage.getItem('wanakhadi.preferences') || '{}');
      if (preferences.lang === 'th') setLang('th');
      if (preferences.muted) { setMuted(true); audioManager.setMuted(true); }
    } catch { /* Start a fresh run if storage is unavailable. */ }
    setReady(true);
    return () => { clearTimeout(turnTimeout.current); clearTimeout(toastTimeout.current); };
  }, []);
  useEffect(() => { if (ready) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {} } }, [state, ready]);
  useEffect(() => { if (ready) { try { localStorage.setItem('wanakhadi.preferences', JSON.stringify({ lang, muted })); } catch {} } }, [lang, muted, ready]);
  useEffect(() => { if (['reward', 'victory', 'defeat'].includes(state.phase)) audioManager.play(state.phase); }, [state.phase]);

  function notify(message) { setToast(message); clearTimeout(toastTimeout.current); toastTimeout.current = setTimeout(() => setToast(''), 2800); }
  function send(action) { audioManager.unlock(); audioManager.play('click'); dispatch(action); setArmed(null); }
  function chooseCard(index) {
    if (!battle || enemyTurn) return;
    audioManager.unlock();
    const card = getCard(state.hand[index]);
    if (!card) return;
    if (card.cost > state.energy) { notify(t('Not enough energy. End your turn to recharge.', 'พลังงานไม่พอ จบเทิร์นเพื่อฟื้นพลังงาน')); return; }
    if (card.target === 'enemy') { setArmed(armed === index ? null : index); audioManager.play('card'); }
    else { audioManager.play(card.block ? 'block' : 'attack'); dispatch({ type: 'PLAY_CARD', index }); setArmed(null); }
  }
  function attack(enemy) {
    if (armed == null) { notify(t('Select an attack card first, then choose your target.', 'เลือกไพ่โจมตีก่อน แล้วเลือกศัตรูเป้าหมาย')); return; }
    audioManager.play('attack'); dispatch({ type: 'PLAY_CARD', index: armed, target: enemy.uid }); setArmed(null);
  }
  function endTurn() {
    if (!battle || enemyTurn) return;
    audioManager.unlock(); audioManager.play('endTurn'); setArmed(null); setEnemyTurn(true);
    turnTimeout.current = setTimeout(() => { dispatch({ type: 'END_TURN' }); setEnemyTurn(false); }, 700);
  }
  function restart() { clearTimeout(turnTimeout.current); setEnemyTurn(false); send({ type: 'RESTART', seed: Date.now() }); setModal(null); }
  useEffect(() => {
    function keyboard(e) {
      if (modal || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'Escape') setArmed(null);
      if (e.key >= '1' && e.key <= '9') chooseCard(Number(e.key) - 1);
      if ((e.code === 'Space' || e.key.toLowerCase() === 'e') && battle) { e.preventDefault(); endTurn(); }
      if (e.key === 'Enter' && armed != null && alive[0]) attack(alive[0]);
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });
  const openDeck = (tab = 'deck') => { setDeckTab(tab); setModal('deck'); audioManager.unlock(); audioManager.play('card'); };
  const mapChoices = getAvailableNodes(state);
  const effect = state.lastEffect;
  const phaseIcon = { reward: Sparkles, map: Compass, camp: Tent, event: ScrollText, shop: Coins, victory: Crown, defeat: Moon };
  const PhaseIcon = phaseIcon[state.phase] || Sparkles;
  const pileCards = deckTab === 'draw' ? state.drawPile : deckTab === 'discard' ? state.discard : deckTab === 'exhaust' ? state.exhaust : state.deck;

  return <main className={`game-shell ${lang === 'th' ? 'thai' : ''} ${armed != null ? 'targeting' : ''}`}>
    <div className="world-background" /><div className="world-vignette" /><div className="paper-texture" aria-hidden="true" />
    <div className="fireflies" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37 + 11) % 100}%`, '--delay': `${i * -.87}s`, '--duration': `${6 + i % 5}s`, '--drift': `${i % 2 ? -30 : 35}px` }} />)}</div>
    <header className="main-header">
      <button className="brand" onClick={() => setModal('about')} aria-label="About Wanakhadi"><span className="brand-emblem">✥</span><span><strong>WANAKHADI</strong><small>LEGENDS REAWAKENED</small></span></button>
      <nav aria-label="Main navigation"><button className={modal === 'map' ? 'active' : ''} onClick={() => setModal('map')}><Compass size={16} />{t('The Journey', 'เส้นทาง')}</button><button onClick={() => openDeck()}><Layers size={16} />{t('Your Deck', 'สำรับไพ่')}<span className="nav-count">{state.deck.length}</span></button><button onClick={() => setModal('codex')}><BookOpen size={16} />{t('The Codex', 'บันทึกตำนาน')}</button></nav>
      <div className="header-tools"><button className="language-button" onClick={() => setLang(lang === 'en' ? 'th' : 'en')} title="Switch English / Thai">{lang === 'en' ? 'EN' : 'ไทย'}<span>⌄</span></button><span className="tool-divider" /><button className="icon-button" onClick={() => { audioManager.unlock(); setMuted(!muted); audioManager.setMuted(!muted); }} aria-label={muted ? 'Unmute sound' : 'Mute sound'}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button><button className="icon-button" onClick={() => setModal('settings')} aria-label="Game settings"><Settings2 size={18} /></button></div>
    </header>
    <div className="run-status">
      <div className="hero-identity"><div className="hero-avatar"><img src="/art/hanuman.png" alt="" /></div><div><strong>{t('Hanuman', 'หนุมาน')}</strong><small>{t('หนุมาน · The Immortal Warrior', 'วานรผู้เป็นอมตะ')}</small></div></div>
      <div className="header-hp"><Heart size={17} fill="currentColor" /><span>{state.hp}<i> / {state.maxHp}</i></span><div><b style={{ width: `${state.hp / state.maxHp * 100}%` }} /></div></div>
      <div className="gold-stat"><Coins size={18} /><strong>{state.gold}</strong><small>{t('GOLD', 'ทอง')}</small></div>
      <div className="relic-stat" title="Immortal Spirit — gain 3 Block at the start of every battle"><span>✺</span><small>{t('IMMORTAL SPIRIT', 'จิตวานรอมตะ')}</small></div>
      <div className="act-status"><span>{t('ACT I', 'บทที่ ๑')}<i>◆</i>{t('THE ENCHANTED FOREST', 'พนาอาถรรพ์')}</span><small><Compass size={12} />{t('FLOOR', 'ชั้น')} {String(state.floor).padStart(2, '0')} <i>/ 07</i></small></div>
    </div>
    <section className={`battle-stage ${!battle ? 'peaceful' : ''}`} aria-label="Battlefield">
      <div className="location-title"><span className="ornament-line" /><div><p>{t('A NEW CHAPTER UNFOLDS', 'บทใหม่แห่งตำนาน')}</p><h1>{lang === 'th' ? currentNode?.nameTh : currentNode?.name}</h1>{lang === 'en' && <small className="location-native">{currentNode?.nameTh}</small>}</div><span className="ornament-line" /></div>
      <div className="scene-label"><span>๑</span><div>{t('HIMMAPAN', 'หิมพานต์')}<small>{t('Where legends find their way.', 'ณ ที่ซึ่งตำนานเริ่มต้น')}</small></div></div>
      <div className={`hero-unit ${enemyTurn ? 'taking-hit' : ''} ${effect?.type === 'attack' ? 'attacking' : ''}`} key={`hero-${enemyTurn}-${effect?.id}`}>
        <div className="ground-aura hero-aura" /><img className="hero-art" src="/art/hanuman.png" alt={t('Hanuman, a white monkey warrior in traditional gold armor', 'หนุมานในชุดเกราะทอง')} draggable="false" />
        <div className="unit-info"><strong>{t('Hanuman', 'หนุมาน')}<span>{t('WARRIOR', 'วีรบุรุษ')}</span></strong><HealthBar hp={state.hp} maxHp={state.maxHp} block={state.block} hero /><Statuses statuses={state.statuses} /></div>
      </div>
      {battle && <div className={`enemy-formation count-${state.enemies.length}`}>
        {state.enemies.map(enemy => { const intent = getIntent(enemy); const IntentIcon = ICONS[intent.icon] || Swords; const dead = enemy.hp <= 0; return <button key={enemy.uid} className={`enemy-unit ${enemy.id} ${dead ? 'defeated' : ''} ${armed != null && !dead ? 'available-target' : ''} ${effect?.target === enemy.uid ? 'enemy-hit' : ''}`} onClick={() => attack(enemy)} disabled={dead || enemyTurn} aria-label={`${lang === 'th' ? enemy.nameTh : enemy.name}, ${enemy.hp} HP, ${lang === 'th' ? intent.labelTh : intent.label}. ${armed != null ? 'Click to attack' : 'Enemy target'}`}>
          {!dead && <div className={`intent-chip ${intent.type}`}><IntentIcon size={15} /><span>{lang === 'th' ? intent.labelTh : intent.label}</span><small>{t('INTENT', 'เจตนา')}</small></div>}
          <div className="ground-aura enemy-aura" /><img className="enemy-art" src={`/art/${({ wraith: 'wraith', naga: 'naga', boss: 'boss' })[enemy.art] || 'yaksha'}.png`} alt="" draggable="false" /><span className="target-reticle"><i /><i /><i /><i /></span>
          {effect?.type === 'attack' && (effect.targets?.find(target => target.uid === enemy.uid)?.amount || 0) > 0 && <span className="damage-float" key={effect.id}>−{effect.targets.find(target => target.uid === enemy.uid).amount}</span>}
          <div className="unit-info"><strong>{lang === 'th' ? enemy.nameTh : enemy.name}</strong><HealthBar hp={enemy.hp} maxHp={enemy.maxHp} block={enemy.block} /><Statuses statuses={enemy.statuses} /></div>
        </button>; })}
      </div>}
      {battle && <div className="turn-banner"><span className="turn-dot" /><span>{enemyTurn ? t('ENEMY TURN', 'เทิร์นศัตรู') : t('YOUR TURN', 'เทิร์นของคุณ')}</span><i>·</i><small>{t('ROUND', 'รอบที่')} {state.turn}</small></div>}
      {battle && <button className="battle-log-button" onClick={() => setModal('log')}><ScrollText size={14} />{t('Battle log', 'บันทึกการต่อสู้')}<ChevronRight size={13} /></button>}

      {!battle && <div className="journey-panel"><div className="phase-symbol"><PhaseIcon /></div>
        {state.phase === 'reward' && <><div className="eyebrow">{t('VICTORY IS YOURS', 'ชัยชนะเป็นของคุณ')}</div><h2>{t('A new power awaits.', 'วิชาใหม่กำลังรอเจ้า')}</h2><p>{t('Choose a technique to add to your deck.', 'เลือกวิชาใหม่หนึ่งใบเพื่อเพิ่มลงในสำรับ')}<span className="reward-gold"><Coins size={14} />+{state.rewardGold}</span></p><div className="reward-cards">{state.rewardCards.map(id => <Card key={id} instance={id} lang={lang} onClick={() => send({ type: 'CHOOSE_REWARD', cardId: id })} />)}</div><button className="text-button" onClick={() => send({ type: 'SKIP_REWARD' })}>{t('Skip reward', 'ข้ามรางวัล')}<ArrowRight size={15} /></button></>}
        {state.phase === 'map' && <><div className="eyebrow">{t('THE PATH IS YOURS TO CHOOSE', 'เส้นทางเป็นของเจ้า')}</div><h2>{t('Where will your legend lead?', 'ตำนานของเจ้าจะไปทางใด')}</h2><p>{t('Every path brings a different kind of strength.', 'ทุกเส้นทางมอบพลังในรูปแบบที่ต่างกัน')}</p><div className="path-choices">{mapChoices.map(n => { const Icon = NODE_ICONS[n.type]; return <button key={n.id} className={`path-choice ${n.type}`} onClick={() => send({ type: 'CHOOSE_NODE', nodeId: n.id })}><span className="node-icon"><Icon size={25} /></span><small>{t(n.type, ({ battle: 'ต่อสู้', elite: 'ศัตรูชั้นสูง', camp: 'ที่พัก', event: 'เหตุการณ์', shop: 'ร้านค้า', boss: 'บอส' })[n.type])}</small><h3>{lang === 'th' ? n.nameTh : n.name}</h3><p>{lang === 'th' ? n.descriptionTh : n.description}</p><span className="path-enter">{t('Take this path', 'เลือกเส้นทางนี้')}<ArrowRight size={15} /></span></button>; })}</div><button className="text-button" onClick={() => setModal('map')}><Compass size={14} />{t('View the whole journey', 'ดูเส้นทางทั้งหมด')}</button></>}
        {state.phase === 'camp' && <><div className="eyebrow">{t('A MOMENT OF STILLNESS', 'ช่วงเวลาแห่งความสงบ')}</div><h2>{t('Rest beneath the stars.', 'พักกายใต้แสงดารา')}</h2><p>{t('The fire is warm. The road ahead is long.', 'ไออุ่นจากกองไฟ กับเส้นทางที่ยังอีกไกล')}</p><div className="path-choices"><button className="path-choice" onClick={() => send({ type: 'CAMP_HEAL' })}><Heart size={30} /><h3>{t('Rest & recover', 'พักฟื้น')}</h3><p>{t(`Restore ${Math.round(state.maxHp * .3)} health.`, `ฟื้นพลังชีวิต ${Math.round(state.maxHp * .3)} หน่วย`)}</p><span className="path-enter">{state.hp} → {Math.min(state.maxHp, state.hp + Math.round(state.maxHp * .3))} HP<ArrowRight size={15} /></span></button><button className="path-choice" onClick={() => setModal('upgrade')} disabled={!state.deck.some(c => !c.upgraded)}><Flame size={30} /><h3>{t('Refine your technique', 'ฝึกฝนวิชา')}</h3><p>{t('Permanently upgrade a card in your deck.', 'อัปเกรดไพ่หนึ่งใบในสำรับอย่างถาวร')}</p><span className="path-enter">{t('Choose a card', 'เลือกไพ่')}<ArrowRight size={15} /></span></button></div><button className="text-button" onClick={() => send({ type: 'LEAVE' })}>{t('Continue without resting', 'เดินทางต่อโดยไม่พัก')}<ArrowRight size={15} /></button></>}
        {state.phase === 'event' && <><div className="eyebrow">{t('AN ENCOUNTER WITH DESTINY', 'เมื่อโชคชะตาพานพบ')}</div><h2>{lang === 'th' ? state.event?.nameTh : state.event?.name}</h2><p className="event-description">{lang === 'th' ? state.event?.descriptionTh : state.event?.description}</p><div className="event-choices">{state.event?.choices.map(c => <button key={c.id} disabled={c.disabled} onClick={() => send({ type: 'EVENT_CHOICE', choiceId: c.id })}><div><strong>{lang === 'th' ? c.nameTh : c.name}</strong><span>{lang === 'th' ? c.descriptionTh : c.description}</span></div><ArrowRight size={18} /></button>)}</div></>}
        {state.phase === 'shop' && <><div className="eyebrow">{t('TREASURES FOR THE ROAD', 'ขุมทรัพย์แห่งการเดินทาง')}</div><h2>{t('The Moonlit Bazaar', 'ตลาดจันทรา')}</h2><p>{t('A rare technique may turn the tide.', 'วิชาหายากอาจพลิกชะตาการต่อสู้')}<span className="reward-gold"><Coins size={14} />{state.gold}</span></p><div className="shop-cards">{state.shopItems.map(item => <div className="shop-item" key={item.cardId}><Card instance={item.cardId} lang={lang} disabled={item.sold || state.gold < item.price} onClick={() => send({ type: 'BUY_CARD', cardId: item.cardId })} /><span>{item.sold ? <><Check size={15} />{t('Acquired', 'ซื้อแล้ว')}</> : <><Coins size={14} />{item.price} {t('gold', 'ทอง')}</>}</span></div>)}</div><button className="gold-button" onClick={() => send({ type: 'LEAVE' })}>{t('Continue the journey', 'เดินทางต่อ')}<ArrowRight size={16} /></button></>}
        {['victory', 'defeat'].includes(state.phase) && <><div className="eyebrow">{state.phase === 'victory' ? t('A LEGEND IS WRITTEN', 'ตำนานได้ถูกจารึก') : t('EVERY LEGEND BEGINS AGAIN', 'ทุกตำนานเริ่มต้นใหม่ได้')}</div><h2>{state.phase === 'victory' ? t('The dawn is yours.', 'รุ่งอรุณเป็นของเจ้า') : t('Your story is not over.', 'เรื่องราวของเจ้ายังไม่จบ')}</h2><p>{state.phase === 'victory' ? t('The Tenfold King has fallen. Himmapan remembers your name.', 'ราชาทศพักตร์พ่ายแพ้แล้ว หิมพานต์จะจดจำนามของเจ้า') : t('Take what you have learned into a new journey.', 'นำสิ่งที่ได้เรียนรู้ไปสู่การเดินทางครั้งใหม่')}</p><div className="run-results"><span><strong>{state.floor}</strong>{t('FLOORS REACHED', 'ชั้นที่ไปถึง')}</span><span><strong>{state.stats.battlesWon}</strong>{t('BATTLES WON', 'ชัยชนะ')}</span><span><strong>{state.stats.cardsPlayed}</strong>{t('CARDS PLAYED', 'ไพ่ที่ใช้')}</span></div><button className="gold-button" onClick={restart}><RotateCcw size={16} />{t('Begin a new legend', 'เริ่มตำนานบทใหม่')}</button></>}
      </div>}
    </section>
    {battle && <section className="hand-area" aria-label="Your hand">
      <div className="hand-topline"><span /><p>{enemyTurn ? t('The enemy makes its move…', 'ศัตรูกำลังลงมือ…') : armed != null ? t('Choose an enemy to unleash your technique.', 'เลือกศัตรูเพื่อใช้วิชาโจมตี') : t('Your story. Your strategy.', 'ตำนานของเจ้า กลยุทธ์ของเจ้า')}</p><span /></div>
      <div className="hand-layout"><button className="pile draw-pile" onClick={() => openDeck('draw')} aria-label={`Draw pile: ${state.drawPile.length} cards`}><span className="card-back"><span>✥</span></span><b>{state.drawPile.length}</b><small>{t('DRAW PILE', 'กองจั่ว')}</small></button>
        <div className={`card-hand ${state.hand.length > 6 ? 'many-cards' : ''}`}>{state.hand.map((c, index) => <Card key={c.uid} instance={c} lang={lang} selected={armed === index} disabled={enemyTurn || getCard(c).cost > state.energy} onClick={() => chooseCard(index)} index={index} />)}{state.hand.length === 0 && <div className="empty-hand"><Wind /><p>{t('A breath between techniques.', 'พักหายใจระหว่างวิชา')}</p><small>{t('End your turn to draw a new hand.', 'จบเทิร์นเพื่อจั่วไพ่ชุดใหม่')}</small></div>}</div>
        <button className="pile discard-pile" onClick={() => openDeck('discard')} aria-label={`Discard pile: ${state.discard.length} cards`}><span className="card-back"><Layers size={25} /></span><b>{state.discard.length}</b><small>{t('DISCARD', 'กองทิ้ง')}</small></button></div>
    </section>}
    <footer className="game-footer"><div className="energy-display"><span className="energy-orb"><Zap size={19} fill="currentColor" /></span><strong>{battle ? state.energy : '—'}<i> / {state.maxEnergy}</i></strong><div><span>{t('ENERGY', 'พลังงาน')}</span><small>{t('Refills each turn', 'ฟื้นฟูทุกเทิร์น')}</small></div></div><div className="footer-hint"><span>✧</span>{battle ? armed != null ? t('Click an enemy to attack · Esc to cancel', 'คลิกศัตรูเพื่อโจมตี · Esc เพื่อยกเลิก') : t('Select a card to play · 1–5 shortcuts', 'เลือกไพ่เพื่อใช้ · ปุ่มลัด 1–5') : t('Every choice writes your legend.', 'ทุกทางเลือกจารึกตำนานของเจ้า')}</div><div className="footer-actions"><button className="help-button" onClick={() => setModal('help')} aria-label="How to play"><HelpCircle size={18} /></button>{battle ? <button className="end-turn gold-button" onClick={endTurn} disabled={enemyTurn}>{enemyTurn ? t('Enemy turn…', 'เทิร์นศัตรู…') : t('End turn', 'จบเทิร์น')}<ArrowRight size={17} /><kbd>E</kbd></button> : <span className="autosave"><Check size={12} />{t('Journey saved', 'บันทึกแล้ว')}</span>}</div></footer>
    {toast && <div className="toast" role="status"><Sparkles size={16} />{toast}</div>}
    <span className="sr-only" role="status" aria-live="polite">{state.log.at(-1)}</span>

    {modal === 'deck' && <Modal title={t('Your arsenal of legends', 'สำรับวิชาแห่งตำนาน')} onClose={() => setModal(null)} wide><div className="modal-tabs">{[['deck', 'Full deck', 'สำรับทั้งหมด'], ['draw', 'Draw pile', 'กองจั่ว'], ['discard', 'Discard', 'กองทิ้ง'], ['exhaust', 'Exhausted', 'ไพ่พัก']].map(([id, en, th]) => <button key={id} className={deckTab === id ? 'active' : ''} onClick={() => setDeckTab(id)}>{t(en, th)}<span>{(id === 'draw' ? state.drawPile : id === 'discard' ? state.discard : id === 'exhaust' ? state.exhaust : state.deck).length}</span></button>)}</div><p className="modal-description">{deckTab === 'draw' ? t('Your remaining cards, shown in no particular draw order.', 'ไพ่ที่เหลือในกองจั่ว ไม่ได้เรียงตามลำดับการจั่ว') : t('Inspect a technique and plan your next move.', 'สำรวจวิชาและวางแผนการเดินครั้งต่อไป')}</p><div className="deck-grid">{pileCards.map(c => <Card key={c.uid} instance={c} lang={lang} compact />)}</div>{!pileCards.length && <div className="empty-pile"><Layers /><p>{t('No cards in this pile yet.', 'ยังไม่มีไพ่ในกองนี้')}</p></div>}</Modal>}
    {modal === 'map' && <Modal title={t('The road through Himmapan', 'เส้นทางผ่านหิมพานต์')} eyebrow={t('ACT I · YOUR JOURNEY', 'บทที่ ๑ · การเดินทาง')} onClose={() => setModal(null)} wide><p className="modal-description">{t('Seven stages. Many paths. One legend.', 'เจ็ดชั้น หลากเส้นทาง หนึ่งตำนาน')}</p><div className="journey-map">{Array.from({ length: 7 }, (_, i) => i + 1).map(floor => <div className={`map-row ${floor < state.floor ? 'past' : ''}`} key={floor}><span className="floor-number">{String(floor).padStart(2, '0')}</span><div>{MAP_NODES.filter(n => n.floor === floor).map(n => { const Icon = NODE_ICONS[n.type]; const visited = state.path.includes(n.id); const available = mapChoices.some(c => c.id === n.id); return <button key={n.id} className={`map-node ${visited ? 'visited' : ''} ${n.id === state.currentNode ? 'current' : ''} ${available ? 'available' : ''}`} disabled={!available} onClick={() => { send({ type: 'CHOOSE_NODE', nodeId: n.id }); setModal(null); }}><Icon size={19} /><span>{lang === 'th' ? n.nameTh : n.name}</span>{visited && <Check size={12} />}</button>; })}</div></div>)}</div></Modal>}
    {modal === 'codex' && <Modal title={t('Stories behind the legends', 'เรื่องราวเบื้องหลังตำนาน')} eyebrow={t('THE CODEX', 'บันทึกตำนาน')} onClose={() => setModal(null)} wide><div className="modal-tabs">{LORE.map((entry, i) => <button key={entry.title} className={i === loreTab ? 'active' : ''} onClick={() => setLoreTab(i)}>{lang === 'th' ? entry.thai : entry.title}</button>)}</div><div className="lore-entry"><div className={`lore-art lore-${loreTab}`}><img src={`/art/${LORE[loreTab].image}`} alt={LORE[loreTab].title} /></div><article><span className="eyebrow">{LORE[loreTab].subtitle}</span><h3>{LORE[loreTab].thai}</h3><p>{lang === 'th' ? LORE[loreTab].textTh : LORE[loreTab].text}</p><small>{t('An original fantasy adaptation inspired by Thai literature. Card names, powers, encounters, and this storyline were invented for the game.', 'เกมแฟนตาซีดัดแปลงที่ได้รับแรงบันดาลใจจากวรรณคดีไทย ชื่อไพ่ พลัง เหตุการณ์ และเนื้อเรื่องแต่งขึ้นสำหรับเกม')}</small><a href="https://thailitdir.sac.or.th/" target="_blank" rel="noreferrer">{t('Explore the Thai Literature Directory', 'สำรวจนามานุกรมวรรณคดีไทย')}<ArrowRight size={14} /></a></article></div></Modal>}
    {modal === 'help' && <Modal title={t('Write your own legend.', 'จารึกตำนานของเจ้า')} eyebrow={t('HOW TO PLAY', 'วิธีเล่น')} onClose={() => setModal(null)}><div className="help-steps"><div><Zap /><p><strong>{t('Spend your energy wisely', 'ใช้พลังงานอย่างชาญฉลาด')}</strong>{t('You have 3 energy each turn. The number on a card is its cost.', 'แต่ละเทิร์นมีพลังงาน 3 หน่วย ตัวเลขบนไพ่คือต้นทุนพลังงาน')}</p></div><div><Swords /><p><strong>{t('Choose a card, then a target', 'เลือกไพ่ แล้วเลือกเป้าหมาย')}</strong>{t('Click an attack card and then an enemy. Defensive skills take effect immediately.', 'คลิกไพ่โจมตีแล้วคลิกศัตรู ไพ่ป้องกันจะทำงานทันที')}</p></div><div><Shield /><p><strong>{t('Read the enemy’s intentions', 'อ่านเจตนาของศัตรู')}</strong>{t('The badge above an enemy shows its next action. Block absorbs damage and expires at the start of your next turn.', 'ป้ายเหนือศัตรูบอกการกระทำถัดไป เกราะดูดซับความเสียหายและหายไปเมื่อเริ่มเทิร์นถัดไป')}</p></div><div><Compass /><p><strong>{t('Build a deck. Choose a path.', 'สร้างสำรับ เลือกเส้นทาง')}</strong>{t('Win cards, visit merchants, and rest before the final boss on floor 7. Your journey saves automatically on this device.', 'ชนะเพื่อรับไพ่ เยือนพ่อค้า และพักฟื้นก่อนพบบอสชั้น 7 เกมจะบันทึกอัตโนมัติบนอุปกรณ์นี้')}</p></div></div><div className="keyboard-guide"><kbd>1–5</kbd>{t('Select card', 'เลือกไพ่')}<kbd>Enter</kbd>{t('First target', 'เป้าหมายแรก')}<kbd>E</kbd>{t('End turn', 'จบเทิร์น')}</div><button className="gold-button" onClick={() => setModal(null)}>{t('My legend begins', 'เริ่มตำนานของข้า')}<ArrowRight size={16} /></button></Modal>}
    {modal === 'log' && <Modal title={t('Echoes of the battle', 'เสียงสะท้อนแห่งการต่อสู้')} eyebrow={t('BATTLE LOG', 'บันทึกการต่อสู้')} onClose={() => setModal(null)}><div className="battle-log">{state.log.slice().reverse().map((entry, i) => <p key={i}><span>✦</span>{entry}</p>)}</div></Modal>}
    {modal === 'upgrade' && <Modal title={t('Perfect your technique', 'ฝึกวิชาให้สมบูรณ์')} eyebrow={t('SELECT A CARD TO UPGRADE', 'เลือกไพ่เพื่ออัปเกรด')} onClose={() => setModal(null)} wide><p className="modal-description">{t('Each card below shows the stronger technique you will receive.', 'ไพ่ด้านล่างแสดงวิชาที่แข็งแกร่งขึ้นหลังอัปเกรด')}</p><div className="deck-grid">{state.deck.filter(c => !c.upgraded).map(c => <Card key={c.uid} instance={{ ...c, upgraded: true }} lang={lang} compact onClick={() => { send({ type: 'CAMP_UPGRADE', cardUid: c.uid }); setModal(null); }} />)}</div></Modal>}
    {modal === 'settings' && <Modal title={t('A journey of your own', 'การเดินทางในแบบของเจ้า')} eyebrow={t('SETTINGS', 'การตั้งค่า')} onClose={() => setModal(null)}><div className="settings-row"><span>{t('Language', 'ภาษา')}</span><button onClick={() => setLang(lang === 'en' ? 'th' : 'en')}>{lang === 'en' ? 'English → ไทย' : 'ไทย → English'}</button></div><div className="settings-row"><span>{t('Sound effects', 'เสียงประกอบ')}</span><button onClick={() => { audioManager.unlock(); setMuted(!muted); audioManager.setMuted(!muted); }}>{muted ? t('Off', 'ปิด') : t('On', 'เปิด')}</button></div><p className="save-note"><Check size={14} />{t('Your progress saves automatically in this browser.', 'ความคืบหน้าจะบันทึกอัตโนมัติในเบราว์เซอร์นี้')}</p><div className="restart-zone"><h3>{t('A fresh beginning', 'การเริ่มต้นใหม่')}</h3><p>{t('Starting a new journey replaces your current run.', 'การเริ่มเดินทางใหม่จะลบการเดินทางปัจจุบัน')}</p><button className="text-button" onClick={restart}><RotateCcw size={15} />{t('Start a new journey', 'เริ่มการเดินทางใหม่')}</button></div></Modal>}
    {modal === 'about' && <Modal title="WANAKHADI" eyebrow="LEGENDS REAWAKENED" onClose={() => setModal(null)}><p className="about-thai">วรรณคดี · ตำนานบทใหม่</p><p className="modal-description">{t('A complete, compact roguelike deck-building adventure inspired by the imagination of Thai literature. Seven stages, fifteen techniques, and a path you make your own.', 'เกมผจญภัยสร้างสำรับไพ่ที่ได้รับแรงบันดาลใจจากจินตนาการแห่งวรรณคดีไทย เจ็ดชั้น สิบห้าวิชา และเส้นทางที่เจ้าเป็นผู้เลือก')}</p><div className="about-divider">✦</div><p className="art-note">{t('Original AI-generated illustrations, directed toward a painterly Thai fantasy style. Gameplay and this story are original adaptations.', 'ภาพประกอบสร้างด้วย AI ในแนวภาพวาดแฟนตาซีไทย ระบบการเล่นและเนื้อเรื่องเป็นการดัดแปลงขึ้นใหม่')}</p><button className="gold-button" onClick={() => setModal('help')}>{t('Discover the game', 'ทำความรู้จักเกม')}<ArrowRight size={16} /></button></Modal>}
  </main>;
}
