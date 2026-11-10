"use client";

import { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronRight, Coins, Compass, Crown, Flame, Heart, HelpCircle, Layers, Moon, RotateCcw, ScrollText, Settings2, Shield, Skull, Sparkles, Swords, Tent, Volume2, VolumeX, Wind, X, Zap } from 'lucide-react';
import { CARDS, CLASSES, MAP_NODES, MAX_FLOORS, ACTS, RELICS, createRun, gameReducer, getAvailableNodes, getCard, getIntent, getAct, getClass, migrateRun } from '../src/game/engine';
import { audioManager } from '../src/game/audio';
import CombatFX from './combat-fx';
import { LegendRoster, TechniqueLibrary, heroImage, cardArtwork } from './legend-ui';
import { animateAttack, animateSkill, animateCardDeparture, shakeStage, prefersReducedMotion } from '../src/game/motion';

const SAVE_KEY = 'wanakhadi.run.v3';
const ActiveLegendContext = createContext('hanuman');
const ICONS = { sword: Swords, shield: Shield, wind: Wind, flame: Flame, heart: Heart, sun: Sparkles, music: Wind, moon: Moon, eye: Sparkles };
const NODE_ICONS = { battle: Swords, elite: Skull, camp: Tent, event: ScrollText, shop: Coins, boss: Crown };
const LORE = [
  { title: 'Hanuman', thai: 'หนุมาน', subtitle: 'THE IMMORTAL WARRIOR', text: 'The white monkey warrior of the Ramakien inspires our first hero. His courage, resourcefulness, and extraordinary feats become the foundation of a deck built around movement and decisive attacks.', textTh: 'หนุมาน วานรเผือกจากรามเกียรติ์ เป็นแรงบันดาลใจให้วีรบุรุษคนแรกของเกม ความกล้าหาญ ไหวพริบ และฤทธิ์เดชของเขาถ่ายทอดเป็นสำรับที่เน้นความคล่องตัวและการโจมตีอย่างเฉียบขาด', image: 'hanuman.png' },
  { title: 'The Himmapan', thai: 'ป่าหิมพานต์', subtitle: 'A FOREST BETWEEN WORLDS', text: 'A wondrous forest familiar across Thai literary and artistic traditions. Our moonlit ruins, wandering spirits, and branching paths imagine a new adventure within that rich visual world.', textTh: 'ป่ามหัศจรรย์ที่ปรากฏในวรรณคดีและศิลปะไทย โบราณสถานใต้แสงจันทร์ เหล่าวิญญาณ และทางแยกในเกม เป็นจินตนาการใหม่ที่ได้รับแรงบันดาลใจจากโลกอันงดงามนี้', image: 'arena.png' },
  { title: 'The Guardians', thai: 'เหล่าผู้พิทักษ์', subtitle: 'ORNAMENT, POWER & MYSTERY', text: 'Thai yaksha imagery inspires these imposing guardians. Their names, combat patterns, and role in this journey are original game creations. Study their intentions before committing your energy.', textTh: 'รูปลักษณ์ยักษ์ในศิลปะไทยเป็นแรงบันดาลใจให้ผู้พิทักษ์เหล่านี้ ชื่อ รูปแบบการต่อสู้ และบทบาทในการเดินทาง เป็นสิ่งที่แต่งขึ้นสำหรับเกม สังเกตเจตนาของศัตรูก่อนใช้พลังงาน', image: 'yaksha.png' },
];

function Card({ instance, lang, onClick, disabled, selected, compact, index, heroClass }) {
  const activeLegend = useContext(ActiveLegendContext);
  const card = getCard(instance);
  if (!card) return null;
  const Icon = ICONS[card.icon] || Sparkles;
  const collection = getClass(card.classId);
  const CardTag = onClick ? 'button' : 'article';
  return <CardTag className={`game-card ${card.type} ${card.rarity} ${compact ? 'compact' : ''} ${card.description.length > 100 || card.descriptionTh.length > 110 ? 'long-description' : ''} ${selected ? 'armed' : ''} ${disabled ? 'unplayable' : ''}`} data-card-uid={instance?.uid} data-card-id={card.id} onClick={onClick} disabled={disabled} aria-pressed={selected || undefined} aria-label={`${lang === 'th' ? card.nameTh : card.name}, ${card.cost} energy. ${lang === 'th' ? card.descriptionTh : card.description}`} onPointerMove={event => { if (disabled || !onClick || event.pointerType === 'touch') return; const rect = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--tilt-x', `${(event.clientY - rect.top - rect.height / 2) / -28}deg`); event.currentTarget.style.setProperty('--tilt-y', `${(event.clientX - rect.left - rect.width / 2) / 22}deg`); }} onPointerLeave={event => { event.currentTarget.style.setProperty('--tilt-x', '0deg'); event.currentTarget.style.setProperty('--tilt-y', '0deg'); }} style={{ '--card-angle': `${index == null ? 0 : (index - 2) * 2.3}deg`, '--card-offset': `${index == null ? 0 : Math.abs(index - 2) * 6}px`, '--deal-order': index || 0 }}>
    <span className="card-corner corner-tl" /><span className="card-corner corner-tr" />
    <span className="card-cost">{card.cost}</span>
    <span className="card-art"><span className="card-art-image" style={cardArtwork(card, heroClass || activeLegend)} /><span className="art-shade" /><Icon size={24} className="card-type-icon" /></span>
    <span className="card-class-mark" style={{ color: collection.color }} title={card.classId === 'neutral' ? (lang === 'th' ? 'ไพ่ร่วม' : 'Shared technique') : (lang === 'th' ? collection.nameTh : collection.name)}>{card.classId === 'neutral' ? '◇' : ({ hanuman: '✦', rama: '↗', aphai: '♪', phaen: '♨', phisuea: '≈' })[card.classId]}</span>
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

function renderTechnique({ key, ...props }) { return <Card key={key || props.instance?.uid || props.instance?.id} {...props} />; }

function PowerStatuses({ powers, lang }) {
  const labels = { nextAttack: ['Next attack', 'โจมตีถัดไป'], drawOnAttack: ['Draw on attack', 'จั่วเมื่อโจมตี'], blockOnAttack: ['Guard on attack', 'เกราะเมื่อโจมตี'], burnOnAttack: ['Burn on attack', 'ไฟเมื่อโจมตี'], dexterity: ['Dexterity', 'ความคล่อง'] };
  return <div className="statuses power-statuses">{Object.entries(powers || {}).filter(([key, value]) => labels[key] && value > 0).map(([key, value]) => <span key={key} title={labels[key][lang === 'th' ? 1 : 0]}><Sparkles size={11} />{labels[key][lang === 'th' ? 1 : 0]} {value}</span>)}</div>;
}

function HealthBar({ hp, maxHp, block = 0, hero = false }) {
  const [trail, setTrail] = useState(hp);
  useEffect(() => { const timer = setTimeout(() => setTrail(hp), hp < trail ? 420 : 0); return () => clearTimeout(timer); }, [hp, trail]);
  return <div className={`unit-health ${hero ? 'hero-health' : ''}`}><div className="unit-health-trail" style={{ width: `${Math.max(0, trail / maxHp) * 100}%` }} /><div className="unit-health-fill" style={{ width: `${Math.max(0, hp / maxHp) * 100}%` }} /><span><Heart size={11} fill="currentColor" />{hp}<i>/ {maxHp}</i></span>{block > 0 && <b className="block-badge"><Shield size={12} />{block}</b>}</div>;
}

function AnimatedNumber({ value }) {
  const [shown, setShown] = useState(value);
  const lastValue = useRef(value);
  useEffect(() => {
    if (lastValue.current === value) return;
    if (prefersReducedMotion()) { lastValue.current = value; setShown(value); return; }
    const from = lastValue.current; const start = performance.now(); let frame;
    const tick = now => { const progress = Math.min(1, (now - start) / 520); setShown(Math.round(from + (value - from) * (1 - (1 - progress) ** 3))); if (progress < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick); lastValue.current = value;
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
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
  const [busy, setBusy] = useState(false);
  const [fxEvent, setFxEvent] = useState(null);
  const [floaters, setFloaters] = useState([]);
  const [announcement, setAnnouncement] = useState(null);
  const [combo, setCombo] = useState({ count: 0, damage: 0 });
  const [casting, setCasting] = useState(null);
  const [actIntro, setActIntro] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [mapAct, setMapAct] = useState(1);
  const [actionArtReady, setActionArtReady] = useState(false);
  const [toast, setToast] = useState('');
  const [deckTab, setDeckTab] = useState('deck');
  const [loreTab, setLoreTab] = useState(0);
  const [legendChoice, setLegendChoice] = useState('hanuman');
  const [libraryClass, setLibraryClass] = useState('all');
  const [hasProgress, setHasProgress] = useState(false);
  const turnTimeout = useRef(null);
  const toastTimeout = useRef(null);
  const stageRef = useRef(null);
  const shellRef = useRef(null);
  const worldRef = useRef(null);
  const heroRef = useRef(null);
  const enemyRefs = useRef(new Map());
  const busyRef = useRef(false);
  const stateRef = useRef(state); stateRef.current = state;
  const actionToken = useRef(0);
  const effectId = useRef(0);
  const timers = useRef(new Set());
  const activeAct = useRef(null);
  const t = (en, th) => lang === 'th' ? th : en;
  const currentNode = MAP_NODES.find(n => n.id === state.currentNode);
  const battle = state.phase === 'battle';
  const alive = state.enemies.filter(e => e.hp > 0);
  const act = getAct(state);
  const mapRegion = ACTS.find(region => region.id === mapAct) || act;
  const legend = getClass(state.classId);
  const turnStats = state.turnStats || {};
  const giftProgress = legend.id === 'hanuman' ? `${Math.min(3, turnStats.attacks || 0)}/3 ${t('attacks', 'โจมตี')}` : legend.id === 'rama' ? t(turnStats.ramaPrecisionUsed ? 'Precision used' : 'Precision ready', turnStats.ramaPrecisionUsed ? 'ใช้เล็งศรแล้ว' : 'เล็งศรพร้อม') : legend.id === 'aphai' ? t(turnStats.aphaiEchoUsed ? 'Echo used' : 'Echo ready', turnStats.aphaiEchoUsed ? 'ใช้เสียงสะท้อนแล้ว' : 'เสียงสะท้อนพร้อม') : legend.id === 'phaen' ? t(turnStats.phaenEmberUsed ? 'Ember used' : 'Ember ready', turnStats.phaenEmberUsed ? 'ใช้เพลิงแล้ว' : 'เพลิงพร้อม') : t('Retain ≤6 Block', 'เก็บเกราะ ≤6');
  function openLegends() { setLegendChoice(legend.id); setModal('classes'); }
  function openLibrary(collection = 'all') { setLibraryClass(collection); setModal('library'); }

  function later(fn, ms) { const timer = setTimeout(() => { timers.current.delete(timer); fn(); }, ms); timers.current.add(timer); return timer; }
  function pause(ms) { return new Promise(resolve => later(resolve, ms)); }
  function commit(next) { stateRef.current = next; dispatch({ type: 'RESTORE', state: next }); }
  function center(el) { if (!el) return { x: window.innerWidth / 2, y: window.innerHeight * .42 }; const box = el.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height * .48 }; }
  function burst(kind, source, target, amount = 0, impacts) { setFxEvent({ id: ++effectId.current, kind, source, target, amount, impacts }); }
  function floatText(point, label, kind = 'damage') { const id = ++effectId.current; setFloaters(list => [...list.slice(-10), { id, ...point, label, kind }]); later(() => setFloaters(list => list.filter(item => item.id !== id)), 1300); }
  function announce(text, kind = 'technique') { setAnnouncement({ id: ++effectId.current, text, kind }); }
  function openMap() { setMapAct(act.id); setModal('map'); }
  function wakeAudio() { audioManager.unlock().then(() => audioManager.startAmbient?.(getAct(stateRef.current).id)); }

  useEffect(() => {
    let active = true;
    setActionArtReady(false);
    const image = new Image(); image.src = heroImage(legend.id, true);
    image.decode().then(() => { if (active) setActionArtReady(true); }).catch(() => {});
    return () => { active = false; };
  }, [legend.id]);
  useEffect(() => {
    if (state.floor % 10 < 8) return;
    const nextAct = ACTS[act.id];
    if (nextAct) { const image = new Image(); image.src = `/art/pixel/${nextAct.background}`; }
  }, [state.floor, act.id]);

  useEffect(() => {
    let restored = null;
    for (const key of [SAVE_KEY, 'wanakhadi.run.v2', 'wanakhadi.run.v1']) {
      try { restored = migrateRun(JSON.parse(localStorage.getItem(key) || 'null')); } catch { /* Try the previous save format. */ }
      if (restored) break;
    }
    if (restored) { commit(restored); setLegendChoice(restored.classId || 'hanuman'); setHasProgress(true); }
    else setModal('classes');
    try {
      const preferences = JSON.parse(localStorage.getItem('wanakhadi.preferences') || '{}');
      if (preferences.lang === 'th') setLang('th');
      if (preferences.muted) { setMuted(true); audioManager.setMuted(true); }
      setSystemReducedMotion(prefersReducedMotion());
      setReducedMotion(prefersReducedMotion() || preferences.reducedMotion || false);
    } catch { setSystemReducedMotion(prefersReducedMotion()); setReducedMotion(prefersReducedMotion()); }
    setReady(true);
    return () => { actionToken.current += 1; clearTimeout(turnTimeout.current); clearTimeout(toastTimeout.current); for (const timer of timers.current) clearTimeout(timer); timers.current.clear(); audioManager.stopAmbient?.(); };
  }, []);
  useEffect(() => { if (ready && !busy && hasProgress) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {} } }, [state, ready, busy, hasProgress]);
  useEffect(() => { if (ready) { try { localStorage.setItem('wanakhadi.preferences', JSON.stringify({ lang, muted, reducedMotion })); } catch {} } }, [lang, muted, reducedMotion, ready]);
  useEffect(() => {
    if (!ready) return;
    if (['reward', 'relic', 'victory', 'defeat'].includes(state.phase)) {
      audioManager.play(state.phase);
      const point = { x: window.innerWidth / 2, y: window.innerHeight * .4 };
      burst(state.phase === 'defeat' ? 'defeat' : state.phase === 'reward' ? 'reward' : 'victory', point, point);
    }
  }, [state.phase, ready]);
  useEffect(() => {
    if (!ready) return;
    if (activeAct.current !== act.id) {
      if (activeAct.current !== null) { setActIntro({ id: ++effectId.current, act }); later(() => setActIntro(null), reducedMotion ? 700 : 2550); audioManager.play('act'); }
      activeAct.current = act.id;
    }
    audioManager.startAmbient?.(act.id);
  }, [act.id, ready]);
  useEffect(() => { setCombo({ count: 0, damage: 0 }); setArmed(null); }, [state.currentNode]);

  function notify(message) { setToast(message); clearTimeout(toastTimeout.current); toastTimeout.current = setTimeout(() => setToast(''), 2800); }
  function send(action) {
    if (busyRef.current) return;
    wakeAudio(); audioManager.play(action.type === 'CHOOSE_RELIC' ? 'relic' : 'click');
    const before = stateRef.current; const next = gameReducer(before, action);
    commit(next); setArmed(null);
    if (action.type === 'CHOOSE_NODE' && next.phase === 'battle') { announce(next.currentNode.endsWith('-boss') ? t('A legend stands in your way', 'ตำนานขวางทางอยู่เบื้องหน้า') : t('Battle begins', 'การต่อสู้เริ่มขึ้น'), 'battle'); if (next.currentNode.endsWith('-boss')) audioManager.play('boss'); }
  }
  function chooseCard(index) {
    if (!battle || busyRef.current) return;
    wakeAudio();
    const card = getCard(state.hand[index]);
    if (!card) return;
    if (card.cost > state.energy) { notify(t('Not enough energy. End your turn to recharge.', 'พลังงานไม่พอ จบเทิร์นเพื่อฟื้นพลังงาน')); return; }
    if (card.target === 'enemy') { setArmed(armed === index ? null : index); audioManager.play('card'); }
    else playTechnique(index);
  }
  function attack(enemy) {
    if (busyRef.current || enemy.hp <= 0) return;
    if (armed == null) { notify(t('Select an attack card first, then choose your target.', 'เลือกไพ่โจมตีก่อน แล้วเลือกศัตรูเป้าหมาย')); return; }
    playTechnique(armed, enemy.uid);
  }
  async function playTechnique(index, targetUid) {
    if (busyRef.current) return;
    const before = stateRef.current;
    const owned = before.hand[index]; const card = getCard(owned);
    if (!card || card.cost > before.energy) return;
    const action = { type: 'PLAY_CARD', index, target: targetUid };
    const next = gameReducer(before, action);
    if (next === before) return;
    const token = ++actionToken.current;
    busyRef.current = true; setBusy(true); setArmed(null); setActIntro(null);
    const hero = heroRef.current?.querySelector('.hero-figure');
    const target = enemyRefs.current.get(targetUid || before.enemies.find(enemy => enemy.hp > 0)?.uid)?.querySelector('.enemy-art');
    const source = center(hero), destination = card.target === 'self' ? source : center(target);
    const kind = card.type === 'attack' ? card.poison ? 'burn' : (card.hits || 1) > 1 || card.cost > 1 ? 'heavy' : card.icon === 'wind' ? 'wind' : 'slash' : card.poison ? 'burn' : card.heal ? 'heal' : card.block ? 'block' : 'wind';
    const cardElement = shellRef.current?.querySelector(`[data-card-uid="${CSS.escape(owned.uid)}"]`);
    audioManager.play('card'); audioManager.startAmbient?.(act.id);
    announce(lang === 'th' ? card.nameTh : card.name);
    setCasting({ id: token, kind });
    if (!reducedMotion) animateCardDeparture(cardElement, destination);
    let impacted = false;
    const onImpact = () => {
      if (impacted || token !== actionToken.current) return;
      impacted = true;
      const effect = next.lastEffect;
      burst(kind, source, destination, effect?.amount || 0, card.target === 'all' ? (effect?.targets || []).map(hit => ({ target: center(enemyRefs.current.get(hit.uid)?.querySelector('.enemy-art')), amount: hit.amount })) : undefined);
      audioManager.play(kind === 'slash' ? 'attack' : kind, { combo: combo.count + 1, intensity: card.cost });
      if (card.type === 'attack') {
        for (const hit of effect?.targets || []) { const point = center(enemyRefs.current.get(hit.uid)?.querySelector('.enemy-art')); if (hit.amount > 0) floatText(point, `−${hit.amount}`, hit.amount >= 15 ? 'critical' : 'damage'); else floatText(point, t('BLOCKED', 'ป้องกัน'), 'block'); }
        if ((card.hits || 1) > 1 && !reducedMotion) for (let hit = 1; hit < card.hits; hit++) later(() => { if (token === actionToken.current) { burst('slash', source, { x: destination.x + (hit % 2 ? 10 : -10), y: destination.y - hit * 7 }); audioManager.play('crit', { combo: hit }); } }, hit * 90);
        if (effect?.heal > 0) floatText(source, `+${effect.heal} HP`, 'heal');
        setCombo(previous => ({ count: previous.count + 1, damage: previous.damage + (effect?.amount || 0) }));
        if (!reducedMotion) { shakeStage(stageRef.current, kind === 'heavy' ? 1.1 : .45); shakeStage(worldRef.current, kind === 'heavy' ? .6 : .2); }
      } else if (card.block) floatText(source, `+${effect?.block || card.block} ${t('BLOCK', 'เกราะ')}`, 'block');
      else if (card.heal) floatText(source, `+${Math.max(0, next.hp - before.hp)} HP`, 'heal');
      else if (card.target === 'self') floatText(source, card.strength ? `+${card.strength} ${t('STRENGTH', 'พลัง')}` : t('EMPOWERED', 'เสริมพลัง'), 'power');
      if (card.target !== 'self' && (card.poison || card.weak || card.vulnerable)) {
        for (const enemy of before.enemies.filter(enemy => enemy.hp > 0 && (card.target === 'all' || enemy.uid === targetUid))) {
          const after = next.enemies.find(candidate => candidate.uid === enemy.uid);
          if (!after || after.hp <= 0) continue;
          const changes = [['poison', 'BURN', 'ไฟ'], ['weak', 'WEAK', 'อ่อนแรง'], ['vulnerable', 'VULNERABLE', 'เปราะบาง']].map(([key, en, th]) => { const gained = (after.statuses[key] || 0) - (enemy.statuses[key] || 0); return gained > 0 ? `+${gained} ${t(en, th)}` : ''; }).filter(Boolean);
          if (changes.length) { const point = center(enemyRefs.current.get(enemy.uid)?.querySelector('.enemy-art')); floatText({ x: point.x, y: point.y + 35 }, changes.join(' · '), 'power'); }
        }
      }
      commit(next.phase === 'battle' ? next : { ...next, phase: 'battle' });
    };
    try {
      if (reducedMotion) onImpact();
      else if (card.type === 'attack' || card.target === 'enemy') await animateAttack({ attacker: hero, target, kind, onImpact });
      else await animateSkill({ actor: hero, kind, onImpact });
    } finally {
      if (token !== actionToken.current) return;
      onImpact();
      if (next.phase !== 'battle' && !reducedMotion) await pause(260);
      if (token !== actionToken.current) return;
      commit(next); setCasting(null); setBusy(false); busyRef.current = false;
    }
  }
  async function endTurn() {
    if (!battle || busyRef.current) return;
    const before = stateRef.current, next = gameReducer(before, { type: 'END_TURN' });
    const token = ++actionToken.current;
    busyRef.current = true; setBusy(true); setEnemyTurn(true); setArmed(null); setCombo({ count: 0, damage: 0 });
    wakeAudio(); audioManager.play('endTurn'); announce(t('The enemy moves', 'ศัตรูเริ่มลงมือ'), 'enemy');
    let working = JSON.parse(JSON.stringify(before)); working.hand = working.hand.filter(owned => { const card = getCard(owned); return card?.retain && !card.ethereal; }); working.energy = 0;
    commit(working);
    const hero = heroRef.current?.querySelector('.hero-figure');
    try {
      for (const step of next.lastEffect?.sequence || []) {
        if (token !== actionToken.current) return;
        const enemy = enemyRefs.current.get(step.uid)?.querySelector('.enemy-art');
        if (step.type === 'burn') {
          const burningEnemy = working.enemies.find(item => item.uid === step.uid);
          if (burningEnemy) { working = JSON.parse(JSON.stringify(working)); const target = working.enemies.find(item => item.uid === step.uid); target.hp = Math.max(0, target.hp - (step.damage || step.amount || 0)); const point = center(enemy); burst('burn', point, point); floatText(point, `−${step.damage || step.amount || 0}`, 'damage'); commit(working); }
          if (!reducedMotion) await pause(160);
          continue;
        }
        const impact = () => {
          if (token !== actionToken.current) return;
          working = JSON.parse(JSON.stringify(working));
          const point = center(hero);
          working.hp = Math.max(0, working.hp - (step.damage || 0));
          working.block = Math.max(0, working.block - (step.blocked || 0));
          const actingEnemy = working.enemies.find(item => item.uid === step.uid);
          if (actingEnemy) { actingEnemy.block = step.block || 0; actingEnemy.hp = Math.min(actingEnemy.maxHp, actingEnemy.hp + (step.heal || 0)); actingEnemy.statuses.strength += step.strength || 0; }
          if (step.weak) working.statuses.weak += step.weak;
          if (step.vulnerable) working.statuses.vulnerable += step.vulnerable;
          if (step.damage || step.blocked) {
            burst(step.damage > 0 ? 'enemy' : 'block', center(enemy), point, step.damage || 0);
            floatText(point, step.damage > 0 ? `−${step.damage}` : t('BLOCKED', 'ป้องกันสำเร็จ'), step.damage > 0 ? 'damage' : 'block');
            audioManager.play(step.damage > 0 ? 'enemy' : 'block');
            if (!reducedMotion && step.damage > 0) { shakeStage(stageRef.current, .8); shakeStage(worldRef.current, .3); }
          } else if (step.type === 'debuff') {
            burst('wind', center(enemy), point); audioManager.play('wind');
            floatText(point, step.weak ? t('WEAKENED', 'อ่อนแรง') : t('EXPOSED', 'เปราะบาง'), 'power');
          } else if (step.heal) {
            const enemyPoint = center(enemy); burst('heal', enemyPoint, enemyPoint); audioManager.play('heal');
            floatText(enemyPoint, `+${step.heal} HP`, 'heal');
          } else {
            const enemyPoint = center(enemy); burst('block', enemyPoint, enemyPoint); audioManager.play('block');
            floatText(enemyPoint, step.block ? `+${step.block} ${t('BLOCK', 'เกราะ')}` : t('EMPOWERED', 'เสริมพลัง'), 'power');
          }
          commit({ ...working });
        };
        if (reducedMotion) impact();
        else if (step.damage || step.blocked) await animateAttack({ attacker: enemy, target: hero, kind: 'enemy', onImpact: impact });
        else await animateSkill({ actor: enemy, kind: 'block', onImpact: impact });
      }
    } finally {
      if (token !== actionToken.current) return;
      commit(next); setEnemyTurn(false); setBusy(false); busyRef.current = false;
      if (next.phase === 'battle') { announce(t('Your turn', 'เทิร์นของคุณ'), 'turn'); audioManager.play('draw'); }
    }
  }
  function startLegend(classId) { actionToken.current += 1; busyRef.current = false; clearTimeout(turnTimeout.current); setBusy(false); setEnemyTurn(false); setCasting(null); setFloaters([]); setCombo({ count: 0, damage: 0 }); setHasProgress(true); commit(createRun(Date.now(), classId)); setModal(null); setArmed(null); wakeAudio(); }
  function restart() { openLegends(); }
  useEffect(() => {
    function keyboard(e) {
      if (modal || busyRef.current || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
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
  const phaseIcon = { reward: Sparkles, relic: Crown, map: Compass, camp: Tent, event: ScrollText, shop: Coins, victory: Crown, defeat: Moon };
  const PhaseIcon = phaseIcon[state.phase] || Sparkles;
  const pileCards = deckTab === 'draw' ? state.drawPile : deckTab === 'discard' ? state.discard : deckTab === 'exhaust' ? state.exhaust : state.deck;

  return <ActiveLegendContext.Provider value={legend.id}><main ref={shellRef} style={{ '--class-color': legend.color, '--hero-action-art': `url('${heroImage(legend.id, true)}')` }} className={`game-shell class-${legend.id} act-${act.id} ${lang === 'th' ? 'thai' : ''} ${armed != null ? 'targeting' : ''} ${busy ? 'action-in-progress' : ''} ${reducedMotion ? 'reduced-motion' : ''}`} onPointerMove={event => { if (reducedMotion || event.pointerType === 'touch') return; shellRef.current?.style.setProperty('--pan-x', `${(event.clientX / window.innerWidth - .5) * -8}px`); shellRef.current?.style.setProperty('--pan-y', `${(event.clientY / window.innerHeight - .5) * -5}px`); }}>
    <div className="world-background" ref={worldRef} style={{ backgroundImage: `url('/art/pixel/${act.background}')` }} /><div className="world-vignette" /><div className="paper-texture" aria-hidden="true" />
    <CombatFX event={fxEvent} reducedMotion={reducedMotion} />
    <div className="combat-floaters" aria-hidden="true">{floaters.map(item => <span key={item.id} className={`floating-combat-text ${item.kind}`} style={{ left: item.x, top: item.y }}>{item.label}</span>)}</div>
    {actIntro && <div className="act-transition-overlay" key={actIntro.id} aria-hidden="true"><span className="act-transition-eyebrow">{t('A NEW LEGEND UNFOLDS', 'ตำนานบทใหม่เริ่มต้น')}</span><span className="act-transition-number">{t('ACT', 'บทที่')} {actIntro.act.id}</span><h2>{lang === 'th' ? actIntro.act.nameTh : actIntro.act.name}</h2><p>{lang === 'th' ? actIntro.act.subtitleTh : actIntro.act.subtitle}</p></div>}
    <div className="fireflies" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37 + 11) % 100}%`, '--delay': `${i * -.87}s`, '--duration': `${6 + i % 5}s`, '--drift': `${i % 2 ? -30 : 35}px` }} />)}</div>
    <header className="main-header">
      <button className="brand" onClick={() => setModal('about')} aria-label="About Wanakhadi"><span className="brand-emblem">✥</span><span><strong>WANAKHADI</strong><small>LEGENDS REAWAKENED</small></span></button>
      <nav aria-label="Main navigation"><button aria-label={t('The Journey', 'เส้นทาง')} className={modal === 'map' ? 'active' : ''} onClick={openMap}><Compass size={16} />{t('Journey', 'เส้นทาง')}</button><button aria-label={t('Your Deck', 'สำรับไพ่') + ' ' + state.deck.length} onClick={() => openDeck()}><Layers size={16} />{t('Deck', 'สำรับ')}<span className="nav-count">{state.deck.length}</span></button><button onClick={() => openLibrary()}><ScrollText size={16} />{t('Cards', 'ไพ่')}</button><button onClick={openLegends}><Crown size={16} />{t('Legends', 'ตัวละคร')}</button><button aria-label={t('The Codex', 'บันทึกตำนาน')} onClick={() => setModal('codex')}><BookOpen size={16} />{t('Codex', 'ตำนาน')}</button></nav>
      <div className="header-tools"><button className="language-button" onClick={() => setLang(lang === 'en' ? 'th' : 'en')} title="Switch English / Thai">{lang === 'en' ? 'EN' : 'ไทย'}<span>⌄</span></button><span className="tool-divider" /><button className="icon-button" onClick={() => { audioManager.unlock(); setMuted(!muted); audioManager.setMuted(!muted); }} aria-label={muted ? 'Unmute sound' : 'Mute sound'}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button><button className="icon-button" onClick={() => setModal('settings')} aria-label="Game settings"><Settings2 size={18} /></button></div>
    </header>
    <div className="run-status">
      <div className="hero-identity"><div className="hero-avatar"><img src={heroImage(legend.id)} alt="" /></div><div><strong>{t(legend.name, legend.nameTh)}</strong><small className="hero-class-name">{t(legend.title, legend.titleTh)}</small><button className="class-gift" title={t(legend.passive, legend.passiveTh)} onClick={openLegends}><Sparkles size={10} /><span className="class-gift-progress">{giftProgress}</span></button></div></div>
      <div className="header-hp"><Heart size={17} fill="currentColor" /><span>{state.hp}<i> / {state.maxHp}</i></span><div><b style={{ width: `${state.hp / state.maxHp * 100}%` }} /></div></div>
      <div className="gold-stat"><Coins size={18} /><strong><AnimatedNumber value={state.gold} /></strong><small>{t('GOLD', 'ทอง')}</small></div>
      <button className="relic-stat" onClick={() => setModal('relics')} title={t('Inspect your relics', 'สำรวจเครื่องราง')}><span>✺</span><small>{t('RELICS', 'เครื่องราง')} <b>{state.relics?.length || 1}</b></small></button>
      <div className="act-status"><span>{t('ACT', 'บทที่')} {['I', 'II', 'III'][act.id - 1]}<i>◆</i>{lang === 'th' ? act.nameTh : act.name}</span><small><Compass size={12} />{t('STAGE', 'ด่าน')} {String(state.floor).padStart(2, '0')} <i>/ {MAX_FLOORS}</i></small><button className="act-progress" onClick={openMap} aria-label={t('View campaign progress', 'ดูความคืบหน้าการเดินทาง')}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={act.startFloor + i < state.floor ? 'complete' : act.startFloor + i === state.floor ? 'current' : ''}>{i === 9 && <Crown size={7} />}</i>)}</button></div>
    </div>
    <section ref={stageRef} className={`battle-stage ${!battle ? 'peaceful' : ''}`} aria-label="Battlefield" aria-busy={busy}>
      <div className="location-title"><span className="ornament-line" /><div><p>{t('A NEW CHAPTER UNFOLDS', 'บทใหม่แห่งตำนาน')}</p><h1>{(lang === 'th' ? currentNode?.nameTh : currentNode?.name)?.split(' · ')[0]}</h1>{lang === 'en' && <small className="location-native">{currentNode?.nameTh?.split(' · ')[0]}</small>}</div><span className="ornament-line" /></div>
      <div className="scene-label"><span>{['๑', '๒', '๓'][act.id - 1]}</span><div>{(lang === 'th' ? act.subtitleTh : act.subtitle).split(' · ')[0]}<small>{(lang === 'th' ? act.subtitleTh : act.subtitle).split(' · ')[1]}</small></div></div>
      <div className="hero-unit" ref={heroRef}>
        <div className="ground-aura hero-aura" /><div className={`hero-figure ${actionArtReady && casting && ['slash', 'heavy', 'wind', 'burn'].includes(casting.kind) && !reducedMotion ? 'using-technique' : ''}`} style={{ '--pose-duration': casting?.kind === 'heavy' ? '760ms' : casting?.kind === 'wind' ? '660ms' : '600ms' }}><img className="hero-art" src={heroImage(legend.id)} alt={t(legend.name, legend.nameTh)} draggable="false" /><div className="hero-action-sheet" key={casting?.id || 'idle'} aria-hidden="true" /></div>
        <div className="unit-info"><strong>{t(legend.name, legend.nameTh)}<span>{t('LEGEND', 'ตัวละคร')}</span></strong><HealthBar hp={state.hp} maxHp={state.maxHp} block={state.block} hero /><Statuses statuses={state.statuses} /><PowerStatuses powers={state.powers} lang={lang} /></div>
      </div>
      {battle && <div className={`enemy-formation count-${state.enemies.length}`}>
        {state.enemies.map(enemy => { const intent = getIntent(enemy); const IntentIcon = ICONS[intent.icon] || Swords; const dead = enemy.hp <= 0; return <button key={enemy.uid} ref={el => { if (el) enemyRefs.current.set(enemy.uid, el); else enemyRefs.current.delete(enemy.uid); }} className={`enemy-unit ${enemy.id} art-${enemy.art} ${dead ? 'defeated' : ''} ${armed != null && !dead && !busy ? 'available-target' : ''}`} onClick={() => attack(enemy)} disabled={dead || busy} aria-label={`${lang === 'th' ? enemy.nameTh : enemy.name}, ${enemy.hp} HP, ${lang === 'th' ? intent.labelTh : intent.label}. ${armed != null ? 'Click to attack' : 'Enemy target'}`}>
          {!dead && <div className={`intent-chip ${intent.type}`}><IntentIcon size={15} /><span>{lang === 'th' ? intent.labelTh : intent.label}</span><small>{t('INTENT', 'เจตนา')}</small></div>}
          <div className="ground-aura enemy-aura" /><img className="enemy-art" src={`/art/pixel/${enemy.id === 'rootwarden' ? 'rootwarden' : ({ wraith: 'wraith', naga: 'naga', boss: 'boss', tidequeen: 'tidequeen' })[enemy.art] || 'yaksha'}.png`} alt="" draggable="false" /><span className="target-reticle"><i /><i /><i /><i /></span>
          <div className="unit-info"><strong>{lang === 'th' ? enemy.nameTh : enemy.name}</strong><HealthBar hp={enemy.hp} maxHp={enemy.maxHp} block={enemy.block} /><Statuses statuses={enemy.statuses} /></div>
        </button>; })}
      </div>}
      {battle && <div className="turn-banner"><span className="turn-dot" /><span>{enemyTurn ? t('ENEMY TURN', 'เทิร์นศัตรู') : t('YOUR TURN', 'เทิร์นของคุณ')}</span><i>·</i><small>{t('ROUND', 'รอบที่')} {state.turn}</small></div>}
      {battle && announcement && <div className={`combat-announcement ${announcement.kind}`} key={announcement.id} aria-hidden="true">{announcement.text}</div>}
      {battle && combo.count >= 2 && <div className="combo-indicator" key={`${state.turn}-${combo.count}`} aria-live="polite"><strong>{combo.count}<i>×</i></strong><span>{t('TECHNIQUE CHAIN', 'วิชาต่อเนื่อง')}<small>{combo.damage} {t('DAMAGE', 'ความเสียหาย')}</small></span></div>}
      {battle && <button className="battle-log-button" onClick={() => setModal('log')}><ScrollText size={14} />{t('Battle log', 'บันทึกการต่อสู้')}<ChevronRight size={13} /></button>}

      {!battle && <div className="journey-panel"><div className="phase-symbol"><PhaseIcon /></div>
        {state.phase === 'reward' && <><div className="eyebrow">{t('VICTORY IS YOURS', 'ชัยชนะเป็นของคุณ')}</div><h2>{t('A new power awaits.', 'วิชาใหม่กำลังรอเจ้า')}</h2><p>{t('Choose a technique to add to your deck.', 'เลือกวิชาใหม่หนึ่งใบเพื่อเพิ่มลงในสำรับ')}<span className="reward-gold"><Coins size={14} />+{state.rewardGold}</span></p><div className="reward-cards">{state.rewardCards.map(id => <Card key={id} instance={{ id, upgraded: state.rewardUpgraded }} lang={lang} onClick={() => send({ type: 'CHOOSE_REWARD', cardId: id })} />)}</div><button className="text-button" onClick={() => send({ type: 'SKIP_REWARD' })}>{t('Skip reward', 'ข้ามรางวัล')}<ArrowRight size={15} /></button></>}
        {state.phase === 'relic' && <><div className="eyebrow">{t('AN ACT CONQUERED · A GREATER POWER', 'พิชิตบทแห่งตำนาน · รับพลังใหม่')}</div><h2>{t('Carry a piece of the legend.', 'รับเครื่องรางแห่งตำนาน')}</h2><p>{t('Choose a permanent relic. Your vitality and energy have grown.', 'เลือกเครื่องรางถาวร พลังชีวิตและพลังงานของเจ้าเพิ่มขึ้นแล้ว')}</p><div className="relic-choices">{(state.relicChoices || []).map(id => { const relic = RELICS[id]; if (!relic) return null; const Icon = ICONS[relic.icon] || Crown; return <button className="relic-choice" key={id} onClick={() => send({ type: 'CHOOSE_RELIC', relicId: id })}><span className="relic-seal"><Icon size={34} /></span><small>{t('ANCIENT RELIC', 'เครื่องรางโบราณ')}</small><h3>{lang === 'th' ? relic.nameTh : relic.name}</h3><p>{lang === 'th' ? relic.descriptionTh : relic.description}</p><span className="path-enter">{t('Claim this relic', 'รับเครื่องราง')}<ArrowRight size={14} /></span></button>; })}</div><div className="act-power-reward"><Heart size={14} />{state.maxHp} {t('MAX HEALTH', 'พลังชีวิตสูงสุด')}<span>◆</span><Zap size={14} />{state.maxEnergy} {t('ENERGY', 'พลังงาน')}</div></>}
        {state.phase === 'map' && <><div className="eyebrow">{t('THE PATH IS YOURS TO CHOOSE', 'เส้นทางเป็นของเจ้า')}</div><h2>{t('Where will your legend lead?', 'ตำนานของเจ้าจะไปทางใด')}</h2><p>{t('Every path brings a different kind of strength.', 'ทุกเส้นทางมอบพลังในรูปแบบที่ต่างกัน')}</p><div className="path-choices">{mapChoices.map(n => { const Icon = NODE_ICONS[n.type]; return <button key={n.id} className={`path-choice ${n.type}`} onClick={() => send({ type: 'CHOOSE_NODE', nodeId: n.id })}><span className="node-icon"><Icon size={25} /></span><small>{t(n.type, ({ battle: 'ต่อสู้', elite: 'ศัตรูชั้นสูง', camp: 'ที่พัก', event: 'เหตุการณ์', shop: 'ร้านค้า', boss: 'บอส' })[n.type])}</small><h3>{lang === 'th' ? n.nameTh : n.name}</h3><p>{lang === 'th' ? n.descriptionTh : n.description}</p><span className="path-enter">{t('Take this path', 'เลือกเส้นทางนี้')}<ArrowRight size={15} /></span></button>; })}</div><button className="text-button" onClick={openMap}><Compass size={14} />{t('View the whole journey', 'ดูเส้นทางทั้งหมด')}</button></>}
        {state.phase === 'camp' && <><div className="eyebrow">{t('A MOMENT OF STILLNESS', 'ช่วงเวลาแห่งความสงบ')}</div><h2>{t('Rest beneath the stars.', 'พักกายใต้แสงดารา')}</h2><p>{t('The fire is warm. The road ahead is long.', 'ไออุ่นจากกองไฟ กับเส้นทางที่ยังอีกไกล')}</p><div className="path-choices"><button className="path-choice" onClick={() => send({ type: 'CAMP_HEAL' })}><Heart size={30} /><h3>{t('Rest & recover', 'พักฟื้น')}</h3><p>{t(`Restore ${Math.round(state.maxHp * .3)} health.`, `ฟื้นพลังชีวิต ${Math.round(state.maxHp * .3)} หน่วย`)}</p><span className="path-enter">{state.hp} → {Math.min(state.maxHp, state.hp + Math.round(state.maxHp * .3))} HP<ArrowRight size={15} /></span></button><button className="path-choice" onClick={() => setModal('upgrade')} disabled={!state.deck.some(c => !c.upgraded)}><Flame size={30} /><h3>{t('Refine your technique', 'ฝึกฝนวิชา')}</h3><p>{t('Permanently upgrade a card in your deck.', 'อัปเกรดไพ่หนึ่งใบในสำรับอย่างถาวร')}</p><span className="path-enter">{t('Choose a card', 'เลือกไพ่')}<ArrowRight size={15} /></span></button></div><button className="text-button" onClick={() => send({ type: 'LEAVE' })}>{t('Continue without resting', 'เดินทางต่อโดยไม่พัก')}<ArrowRight size={15} /></button></>}
        {state.phase === 'event' && <><div className="eyebrow">{t('AN ENCOUNTER WITH DESTINY', 'เมื่อโชคชะตาพานพบ')}</div><h2>{lang === 'th' ? state.event?.nameTh : state.event?.name}</h2><p className="event-description">{lang === 'th' ? state.event?.descriptionTh : state.event?.description}</p><div className="event-choices">{state.event?.choices.map(c => <button key={c.id} disabled={c.disabled} onClick={() => send({ type: 'EVENT_CHOICE', choiceId: c.id })}><div><strong>{lang === 'th' ? c.nameTh : c.name}</strong><span>{lang === 'th' ? c.descriptionTh : c.description}</span></div><ArrowRight size={18} /></button>)}</div></>}
        {state.phase === 'shop' && <><div className="eyebrow">{t('TREASURES FOR THE ROAD', 'ขุมทรัพย์แห่งการเดินทาง')}</div><h2>{t('The Moonlit Bazaar', 'ตลาดจันทรา')}</h2><p>{t('A rare technique may turn the tide.', 'วิชาหายากอาจพลิกชะตาการต่อสู้')}<span className="reward-gold"><Coins size={14} />{state.gold}</span></p><div className="shop-cards">{state.shopItems.map(item => <div className="shop-item" key={item.cardId}><Card instance={item.cardId} lang={lang} disabled={item.sold || state.gold < item.price} onClick={() => send({ type: 'BUY_CARD', cardId: item.cardId })} /><span>{item.sold ? <><Check size={15} />{t('Acquired', 'ซื้อแล้ว')}</> : <><Coins size={14} />{item.price} {t('gold', 'ทอง')}</>}</span></div>)}</div><button className="gold-button" onClick={() => send({ type: 'LEAVE' })}>{t('Continue the journey', 'เดินทางต่อ')}<ArrowRight size={16} /></button></>}
        {['victory', 'defeat'].includes(state.phase) && <><div className="eyebrow">{state.phase === 'victory' ? t('A LEGEND IS WRITTEN', 'ตำนานได้ถูกจารึก') : t('EVERY LEGEND BEGINS AGAIN', 'ทุกตำนานเริ่มต้นใหม่ได้')}</div><h2>{state.phase === 'victory' ? t('The dawn is yours.', 'รุ่งอรุณเป็นของเจ้า') : t('Your story is not over.', 'เรื่องราวของเจ้ายังไม่จบ')}</h2><p>{state.phase === 'victory' ? t('The Tenfold King has fallen. Himmapan remembers your name.', 'ราชาทศพักตร์พ่ายแพ้แล้ว หิมพานต์จะจดจำนามของเจ้า') : t('Take what you have learned into a new journey.', 'นำสิ่งที่ได้เรียนรู้ไปสู่การเดินทางครั้งใหม่')}</p><div className="run-results"><span><strong>{state.floor}</strong>{t('FLOORS REACHED', 'ชั้นที่ไปถึง')}</span><span><strong>{state.stats.battlesWon}</strong>{t('BATTLES WON', 'ชัยชนะ')}</span><span><strong>{state.stats.cardsPlayed}</strong>{t('CARDS PLAYED', 'ไพ่ที่ใช้')}</span></div><button className="gold-button" onClick={restart}><RotateCcw size={16} />{t('Begin a new legend', 'เริ่มตำนานบทใหม่')}</button></>}
      </div>}
    </section>
    {battle && <section className="hand-area" aria-label="Your hand">
      <div className="hand-topline"><span /><p>{enemyTurn ? t('The enemy makes its move…', 'ศัตรูกำลังลงมือ…') : armed != null ? t('Choose an enemy to unleash your technique.', 'เลือกศัตรูเพื่อใช้วิชาโจมตี') : t('Your story. Your strategy.', 'ตำนานของเจ้า กลยุทธ์ของเจ้า')}</p><span /></div>
      <div className="hand-layout"><button className="pile draw-pile" onClick={() => openDeck('draw')} aria-label={`Draw pile: ${state.drawPile.length} cards`}><span className="card-back"><span>✥</span></span><b>{state.drawPile.length}</b><small>{t('DRAW PILE', 'กองจั่ว')}</small></button>
        <div className={`card-hand ${state.hand.length > 6 ? 'many-cards' : ''}`}>{state.hand.map((c, index) => <Card key={c.uid} instance={c} lang={lang} selected={armed === index} disabled={busy || getCard(c).cost > state.energy} onClick={() => chooseCard(index)} index={index} />)}{state.hand.length === 0 && <div className="empty-hand"><Wind /><p>{t('A breath between techniques.', 'พักหายใจระหว่างวิชา')}</p><small>{enemyTurn ? t('Your next hand is on its way.', 'ไพ่ชุดใหม่กำลังมา') : t('End your turn to draw a new hand.', 'จบเทิร์นเพื่อจั่วไพ่ชุดใหม่')}</small></div>}</div>
        <button className="pile discard-pile" onClick={() => openDeck('discard')} aria-label={`Discard pile: ${state.discard.length} cards`}><span className="card-back"><Layers size={25} /></span><b>{state.discard.length}</b><small>{t('DISCARD', 'กองทิ้ง')}</small></button></div>
    </section>}
    <footer className="game-footer"><div className="energy-display"><span className="energy-orb"><Zap size={19} fill="currentColor" /></span><strong>{battle ? state.energy : '—'}<i> / {state.maxEnergy}</i></strong><div><span>{t('ENERGY', 'พลังงาน')}</span><small>{t('Refills each turn', 'ฟื้นฟูทุกเทิร์น')}</small></div></div><div className="footer-hint"><span>✧</span>{battle ? armed != null ? t('Click an enemy to attack · Esc to cancel', 'คลิกศัตรูเพื่อโจมตี · Esc เพื่อยกเลิก') : t('Select a card to play · 1–5 shortcuts', 'เลือกไพ่เพื่อใช้ · ปุ่มลัด 1–5') : t('Every choice writes your legend.', 'ทุกทางเลือกจารึกตำนานของเจ้า')}</div><div className="footer-actions"><button className="help-button" onClick={() => setModal('help')} aria-label="How to play"><HelpCircle size={18} /></button>{battle ? <button className="end-turn gold-button" onClick={endTurn} disabled={busy}>{enemyTurn ? t('Enemy turn…', 'เทิร์นศัตรู…') : t('End turn', 'จบเทิร์น')}<ArrowRight size={17} /><kbd>E</kbd></button> : <span className="autosave"><Check size={12} />{t('Journey saved', 'บันทึกแล้ว')}</span>}</div></footer>
    {toast && <div className="toast" role="status"><Sparkles size={16} />{toast}</div>}
    <span className="sr-only" role="status" aria-live="polite">{state.log.at(-1)}</span>

    {modal === 'classes' && <Modal title={t('Choose your legend', 'เลือกตำนานของเจ้า')} eyebrow={t('FIVE LEGENDS · ONE ODYSSEY', 'ห้าตำนาน · หนึ่งมหากาพย์')} onClose={() => { setHasProgress(true); setModal(null); }} wide><LegendRoster lang={lang} selected={legendChoice} onSelect={setLegendChoice} onStart={startLegend} onBrowse={openLibrary} hasProgress={hasProgress} renderCard={renderTechnique} /></Modal>}
    {modal === 'library' && <Modal title={t('The book of techniques', 'คัมภีร์วิชา')} eyebrow={t('150 ORIGINAL CARDS · FIVE COLLECTIONS', '150 ไพ่ต้นฉบับ · ห้าชุดวิชา')} onClose={() => setModal(hasProgress ? null : 'classes')} wide><TechniqueLibrary key={libraryClass} lang={lang} initialClass={libraryClass} renderCard={renderTechnique} /></Modal>}
    {modal === 'deck' && <Modal title={t('Your arsenal of legends', 'สำรับวิชาแห่งตำนาน')} onClose={() => setModal(null)} wide><div className="modal-tabs">{[['deck', 'Full deck', 'สำรับทั้งหมด'], ['draw', 'Draw pile', 'กองจั่ว'], ['discard', 'Discard', 'กองทิ้ง'], ['exhaust', 'Exhausted', 'ไพ่พัก']].map(([id, en, th]) => <button key={id} className={deckTab === id ? 'active' : ''} onClick={() => setDeckTab(id)}>{t(en, th)}<span>{(id === 'draw' ? state.drawPile : id === 'discard' ? state.discard : id === 'exhaust' ? state.exhaust : state.deck).length}</span></button>)}</div><p className="modal-description">{deckTab === 'draw' ? t('Your remaining cards, shown in no particular draw order.', 'ไพ่ที่เหลือในกองจั่ว ไม่ได้เรียงตามลำดับการจั่ว') : t('Inspect a technique and plan your next move.', 'สำรวจวิชาและวางแผนการเดินครั้งต่อไป')}</p><div className="deck-grid">{pileCards.map(c => <Card key={c.uid} instance={c} lang={lang} compact />)}</div>{!pileCards.length && <div className="empty-pile"><Layers /><p>{t('No cards in this pile yet.', 'ยังไม่มีไพ่ในกองนี้')}</p></div>}</Modal>}
    {modal === 'map' && <Modal title={t('An odyssey in three acts', 'มหากาพย์แห่งสามบท')} eyebrow={t('30 STAGES · YOUR JOURNEY', '30 ด่าน · การเดินทางของเจ้า')} onClose={() => setModal(null)} wide>
      <div className="region-tabs">{ACTS.map(region => <button key={region.id} className={mapAct === region.id ? 'selected' : ''} onClick={() => setMapAct(region.id)} style={{ '--region-art': `url('/art/pixel/${region.background}')` }}><span>{t('ACT', 'บทที่')} {region.id}<small>{region.startFloor}–{region.endFloor}</small></span><strong>{lang === 'th' ? region.nameTh : region.name}</strong>{state.floor > region.endFloor && <Check size={15} />}</button>)}</div>
      <p className="modal-description">{lang === 'th' ? mapRegion.subtitleTh : mapRegion.subtitle}</p><div className="journey-map">{Array.from({ length: mapRegion.endFloor - mapRegion.startFloor + 1 }, (_, i) => mapRegion.startFloor + i).map(floor => <div className={`map-row ${floor < state.floor ? 'past' : ''} ${floor % 10 === 0 ? 'boss-row' : ''}`} key={floor}><span className="floor-number">{String(floor).padStart(2, '0')}</span><div>{MAP_NODES.filter(n => n.floor === floor).map(n => { const Icon = NODE_ICONS[n.type] || Compass; const visited = state.path.includes(n.id); const available = mapChoices.some(c => c.id === n.id); return <button key={n.id} className={`map-node ${visited ? 'visited' : ''} ${n.id === state.currentNode ? 'current' : ''} ${available ? 'available' : ''}`} disabled={!available || busy} onClick={() => { send({ type: 'CHOOSE_NODE', nodeId: n.id }); setModal(null); }}><Icon size={19} /><span>{lang === 'th' ? n.nameTh : n.name}</span>{visited && <Check size={12} />}</button>; })}</div></div>)}</div></Modal>}
    {modal === 'relics' && <Modal title={t('The power you carry', 'พลังที่อยู่กับเจ้า')} eyebrow={t('YOUR ANCIENT RELICS', 'เครื่องรางโบราณของเจ้า')} onClose={() => setModal(null)}><div className="owned-relics">{(state.relics || ['immortalSpirit']).map(id => { const relic = RELICS[id]; if (!relic) return null; const Icon = ICONS[relic.icon] || Sparkles; return <article key={id}><span className="relic-seal"><Icon size={25} /></span><div><h3>{lang === 'th' ? relic.nameTh : relic.name}</h3><p>{lang === 'th' ? relic.descriptionTh : relic.description}</p></div></article>; })}</div><p className="modal-description">{t('Defeat an act boss to claim another relic and increase your energy.', 'พิชิตบอสท้ายบทเพื่อรับเครื่องรางใหม่และเพิ่มพลังงาน')}</p></Modal>}
    {modal === 'codex' && <Modal title={t('Stories behind the legends', 'เรื่องราวเบื้องหลังตำนาน')} eyebrow={t('THE CODEX', 'บันทึกตำนาน')} onClose={() => setModal(null)} wide><div className="modal-tabs">{LORE.map((entry, i) => <button key={entry.title} className={i === loreTab ? 'active' : ''} onClick={() => setLoreTab(i)}>{lang === 'th' ? entry.thai : entry.title}</button>)}</div><div className="lore-entry"><div className={`lore-art lore-${loreTab}`}><img src={`/art/pixel/${LORE[loreTab].image}`} alt={LORE[loreTab].title} /></div><article><span className="eyebrow">{LORE[loreTab].subtitle}</span><h3>{LORE[loreTab].thai}</h3><p>{lang === 'th' ? LORE[loreTab].textTh : LORE[loreTab].text}</p><small>{t('An original fantasy adaptation inspired by Thai literature. Card names, powers, encounters, and this storyline were invented for the game.', 'เกมแฟนตาซีดัดแปลงที่ได้รับแรงบันดาลใจจากวรรณคดีไทย ชื่อไพ่ พลัง เหตุการณ์ และเนื้อเรื่องแต่งขึ้นสำหรับเกม')}</small><a href="https://thailitdir.sac.or.th/" target="_blank" rel="noreferrer">{t('Explore the Thai Literature Directory', 'สำรวจนามานุกรมวรรณคดีไทย')}<ArrowRight size={14} /></a></article></div></Modal>}
    {modal === 'help' && <Modal title={t('Write your own legend.', 'จารึกตำนานของเจ้า')} eyebrow={t('HOW TO PLAY', 'วิธีเล่น')} onClose={() => setModal(null)}><div className="help-steps"><div><Zap /><p><strong>{t('Spend your energy wisely', 'ใช้พลังงานอย่างชาญฉลาด')}</strong>{t('Start with 3 energy each turn. Defeating act bosses increases it. The number on a card is its cost.', 'เริ่มต้นด้วยพลังงาน 3 หน่วยต่อเทิร์น พิชิตบอสท้ายบทเพื่อเพิ่มพลังงาน ตัวเลขบนไพ่คือต้นทุน')}</p></div><div><Swords /><p><strong>{t('Choose a card, then a target', 'เลือกไพ่ แล้วเลือกเป้าหมาย')}</strong>{t('Cards that target an enemy ask you to choose one. Self-targeted techniques resolve immediately.', 'ไพ่ที่เลือกเป้าหมายศัตรูต้องคลิกศัตรูก่อน วิชาที่ใช้กับตนเองจะทำงานทันที')}</p></div><div><Shield /><p><strong>{t('Read the enemy’s intentions', 'อ่านเจตนาของศัตรู')}</strong>{t('The badge above an enemy shows its next action. Block absorbs damage and expires at the start of your next turn.', 'ป้ายเหนือศัตรูบอกการกระทำถัดไป เกราะดูดซับความเสียหายและหายไปเมื่อเริ่มเทิร์นถัดไป')}</p></div><div><Compass /><p><strong>{t('Build a deck. Choose a path.', 'สร้างสำรับ เลือกเส้นทาง')}</strong>{t('Travel through 30 stages in three acts. Defeat each act boss for a powerful relic and more energy. Your progress saves on this device.', 'เดินทางผ่าน 30 ด่านในสามบท พิชิตบอสท้ายบทเพื่อรับเครื่องรางและพลังงานเพิ่ม เกมบันทึกอัตโนมัติบนอุปกรณ์นี้')}</p></div></div><div className="keyboard-guide"><kbd>1–5</kbd>{t('Select card', 'เลือกไพ่')}<kbd>Enter</kbd>{t('First target', 'เป้าหมายแรก')}<kbd>E</kbd>{t('End turn', 'จบเทิร์น')}</div><button className="gold-button" onClick={() => setModal(null)}>{t('My legend begins', 'เริ่มตำนานของข้า')}<ArrowRight size={16} /></button></Modal>}
    {modal === 'log' && <Modal title={t('Echoes of the battle', 'เสียงสะท้อนแห่งการต่อสู้')} eyebrow={t('BATTLE LOG', 'บันทึกการต่อสู้')} onClose={() => setModal(null)}><div className="battle-log">{state.log.slice().reverse().map((entry, i) => <p key={i}><span>✦</span>{entry}</p>)}</div></Modal>}
    {modal === 'upgrade' && <Modal title={t('Perfect your technique', 'ฝึกวิชาให้สมบูรณ์')} eyebrow={t('SELECT A CARD TO UPGRADE', 'เลือกไพ่เพื่ออัปเกรด')} onClose={() => setModal(null)} wide><p className="modal-description">{t('Each card below shows the stronger technique you will receive.', 'ไพ่ด้านล่างแสดงวิชาที่แข็งแกร่งขึ้นหลังอัปเกรด')}</p><div className="deck-grid">{state.deck.filter(c => !c.upgraded).map(c => <Card key={c.uid} instance={{ ...c, upgraded: true }} lang={lang} compact onClick={() => { send({ type: 'CAMP_UPGRADE', cardUid: c.uid }); setModal(null); }} />)}</div></Modal>}
    {modal === 'settings' && <Modal title={t('A journey of your own', 'การเดินทางในแบบของเจ้า')} eyebrow={t('SETTINGS', 'การตั้งค่า')} onClose={() => setModal(null)}><div className="settings-row"><span>{t('Language', 'ภาษา')}</span><button onClick={() => setLang(lang === 'en' ? 'th' : 'en')}>{lang === 'en' ? 'English → ไทย' : 'ไทย → English'}</button></div><div className="settings-row"><span>{t('Sound effects', 'เสียงประกอบ')}</span><button onClick={() => { audioManager.unlock(); setMuted(!muted); audioManager.setMuted(!muted); }}>{muted ? t('Off', 'ปิด') : t('On', 'เปิด')}</button></div><div className="settings-row"><span>{t('Motion effects', 'เอฟเฟกต์การเคลื่อนไหว')}</span><button disabled={systemReducedMotion} onClick={() => setReducedMotion(!reducedMotion)}>{systemReducedMotion ? t('System: reduced', 'ตามระบบ: ลดการเคลื่อนไหว') : reducedMotion ? t('Reduced', 'ลดการเคลื่อนไหว') : t('Full', 'เต็มรูปแบบ')}</button></div><p className="save-note"><Check size={14} />{t('Your progress saves automatically in this browser.', 'ความคืบหน้าจะบันทึกอัตโนมัติในเบราว์เซอร์นี้')}</p><div className="restart-zone"><h3>{t('A fresh beginning', 'การเริ่มต้นใหม่')}</h3><p>{t('Starting a new journey replaces your current run.', 'การเริ่มเดินทางใหม่จะลบการเดินทางปัจจุบัน')}</p><button className="text-button" onClick={restart}><RotateCcw size={15} />{t('Start a new journey', 'เริ่มการเดินทางใหม่')}</button></div></Modal>}
    {modal === 'about' && <Modal title="WANAKHADI" eyebrow="LEGENDS REAWAKENED" onClose={() => setModal(null)}><p className="about-thai">วรรณคดี · ตำนานบทใหม่</p><p className="modal-description">{t('A pixel art deck-building odyssey inspired by Thai literature. Five playable legends, 150 original techniques, thirty stages, and ancient relics. Shape a legend of your own.', 'เกมผจญภัยสร้างสำรับไพ่จากแรงบันดาลใจแห่งวรรณคดีไทย ห้าตัวละคร 150 วิชาต้นฉบับ สามสิบด่าน และเครื่องรางโบราณ จารึกตำนานในแบบของเจ้า')}</p><div className="about-divider">✦</div><p className="art-note">{t('Original AI-generated pixel art, directed toward a detailed 16-bit Thai fantasy style. Gameplay and this story are original adaptations.', 'ภาพพิกเซลสร้างด้วย AI ในแนวแฟนตาซีไทย 16 บิต ระบบการเล่นและเนื้อเรื่องเป็นการดัดแปลงขึ้นใหม่')}</p><button className="gold-button" onClick={() => setModal('help')}>{t('Discover the game', 'ทำความรู้จักเกม')}<ArrowRight size={16} /></button></Modal>}
  </main></ActiveLegendContext.Provider>;
}
