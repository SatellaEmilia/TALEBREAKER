"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronRight, Coins, Compass, Crown, Flame, Heart, HelpCircle, Layers, Moon, Music2, RotateCcw, ScrollText, Settings2, Shield, Skull, Sparkles, Swords, Tent, Volume2, VolumeX, Wind, Zap } from 'lucide-react';
import { MAX_FLOORS, ACTS, RELICS, POTIONS, BOONS, DIFFICULTIES, createRun, gameReducer, getAvailableNodes, getMapNodes, getCard, getIntent, getBossInfo, getAct, getClass, migrateRun } from '../src/game/engine';
import { previewCard, previewPotion, previewEndTurn, STATUS_RULES } from '../src/game/preview';
import { audioManager } from '../src/game/audio';
import { getSpotifyEmbedUrl, parseSpotifyChoice } from '../src/game/external-music';
import MusicSettings from './music-settings';
import SpotifyPlayer from './spotify-player';
import CombatFX from './combat-fx';
import { LegendRoster, TechniqueLibrary } from './legend-ui';
import HeroPortrait from './hero-portrait';
import Modal from './game-modal';
import Wardrobe from './wardrobe';
import { useWardrobeSpriteSource } from './wardrobe-art';
import useWardrobe from './use-wardrobe';
import { cardArtwork } from '../src/game/card-artwork';
import { JourneyMap, PotionBelt, RelicShelf, MerchantExtras, StartingBlessing } from './journey-ui';
import { GameMenu } from './run-meta';
import PlayerAccess, { PlayerEntry } from './player-access';
import { playerRequest } from './player-auth';
import SoloPracticePicker from './solo-practice';
import { archiveTitle, Compendium, PotionReward, rarityLabel } from './compendium';
import { ItemArt } from './item-art';
import { createPlayClock, finishArchivedRun, getArchiveStats, loadArchive, observeRun, saveArchive } from '../src/game/archive';
import { CombatForecast, BossBanner, StatusExplanation, BattleTutorial } from './combat-guide';
import { animateAttack, animateSkill, animateCardDeparture, shakeStage, prefersReducedMotion } from '../src/game/motion';

const SAVE_KEY = 'wanakhadi.run.v4';
const ActiveLegendContext = createContext('hanuman');
const CardInspectionContext = createContext(null);
const TUTORIAL_KEY = 'wanakhadi.tutorial.v1';
const ICONS = { sword: Swords, shield: Shield, wind: Wind, flame: Flame, heart: Heart, sun: Sparkles, music: Wind, moon: Moon, eye: Sparkles };


function Card({ instance, lang, onClick, disabled, selected, compact, index, heroClass, onPeek }) {
  const activeLegend = useContext(ActiveLegendContext);
  const inspector = useContext(CardInspectionContext);
  const holdTimer = useRef(null), held = useRef(false), holdOrigin = useRef(null);
  useEffect(() => () => clearTimeout(holdTimer.current), []);
  const card = getCard(instance);
  if (!card) return null;
  const Icon = ICONS[card.icon] || Sparkles;
  const collection = getClass(card.classId);
  const CardTag = onClick ? 'button' : 'article';
  const inspect = () => inspector?.(instance, heroClass || activeLegend);
  return <CardTag className={`game-card ${card.type} ${card.rarity} ${compact ? 'compact' : ''} ${card.description.length > 100 || card.descriptionTh.length > 110 ? 'long-description' : ''} ${selected ? 'armed' : ''} ${disabled ? 'unplayable' : ''}`} data-card-uid={instance?.uid} data-card-id={card.id} onClick={event => { if (held.current) { held.current = false; event.preventDefault(); return; } if (!disabled) onClick?.(event); }} disabled={index == null && disabled} aria-disabled={disabled || undefined} aria-pressed={selected || undefined} aria-label={`${lang === 'th' ? card.nameTh : card.name}, ${card.cost} ${lang === 'th' ? 'พลังงาน' : 'energy'}. ${lang === 'th' ? card.descriptionTh : card.description}`} onPointerDown={event => { if (!inspector || index == null || event.button !== 0) return; held.current = false; holdOrigin.current = { x: event.clientX, y: event.clientY }; holdTimer.current = setTimeout(() => { held.current = true; inspect(); }, 480); }} onPointerUp={() => clearTimeout(holdTimer.current)} onPointerCancel={() => { clearTimeout(holdTimer.current); holdOrigin.current = null; }} onContextMenu={event => { if (inspector && index != null) { event.preventDefault(); clearTimeout(holdTimer.current); inspect(); } }} onKeyDown={event => { if (inspector && index != null && (event.key.toLowerCase() === 'i' || event.key === 'ContextMenu')) { event.preventDefault(); inspect(); } }} onPointerEnter={() => onPeek?.(index)} onFocus={() => onPeek?.(index)} onBlur={() => onPeek?.(null)} onPointerMove={event => { if (holdOrigin.current && Math.hypot(event.clientX - holdOrigin.current.x, event.clientY - holdOrigin.current.y) > 10) clearTimeout(holdTimer.current); if (disabled || !onClick || event.pointerType === 'touch') return; const rect = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--tilt-x', `${(event.clientY - rect.top - rect.height / 2) / -28}deg`); event.currentTarget.style.setProperty('--tilt-y', `${(event.clientX - rect.left - rect.width / 2) / 22}deg`); }} onPointerLeave={event => { clearTimeout(holdTimer.current); holdOrigin.current = null; onPeek?.(null); event.currentTarget.style.setProperty('--tilt-x', '0deg'); event.currentTarget.style.setProperty('--tilt-y', '0deg'); }} style={{ '--card-angle': `${index == null ? 0 : (index - 2) * 2.3}deg`, '--card-offset': `${index == null ? 0 : Math.abs(index - 2) * 6}px`, '--deal-order': index || 0 }}>
    <span className="card-corner corner-tl" /><span className="card-corner corner-tr" />
    <span className="card-cost">{card.cost}</span>
    <span className="card-art"><img className="card-art-image" src={cardArtwork(card)} alt="" width={96} height={96} draggable={false} /><span className="art-shade" /><Icon size={24} className="card-type-icon" /></span>
    <span className="card-class-mark" style={{ color: collection.color }} title={card.classId === 'neutral' ? (lang === 'th' ? 'ไพ่ร่วม' : 'Shared technique') : (lang === 'th' ? collection.nameTh : collection.name)}>{card.classId === 'neutral' ? '◇' : ({ hanuman: '✦', rama: '↗', aphai: '♪', phaen: '♨', phisuea: '≈' })[card.classId]}</span>
    <span className="card-title">{lang === 'th' ? card.nameTh : card.name}</span>
    <span className="card-category">{lang === 'th' ? ({ attack: 'โจมตี', skill: 'ทักษะ', power: 'พลัง' })[card.type] : card.type}<span>◆</span>{card.upgraded ? '+' : 'I'}</span>
    <span className="card-description">{lang === 'th' ? card.descriptionTh : card.description}</span>
    <span className="card-base">✦</span>{index != null && <span className="card-key">{index + 1}</span>}
  </CardTag>;
}

function renderTechnique({ key, ...props }) { return <Card key={key || props.instance?.uid || props.instance?.id} {...props} />; }

function PowerStatuses({ powers, lang, onInspect }) {
  const labels = { nextAttack: ['Next attack', 'โจมตีถัดไป'], drawOnAttack: ['Draw on attack', 'จั่วเมื่อโจมตี'], blockOnAttack: ['Guard on attack', 'เกราะเมื่อโจมตี'], burnOnAttack: ['Burn on attack', 'ไฟเมื่อโจมตี'], dexterity: ['Dexterity', 'ความคล่อง'] };
  return <div className="statuses power-statuses">{Object.entries(powers || {}).filter(([key, value]) => labels[key] && value > 0).map(([key, value]) => <button type="button" className="status-token" key={key} onClick={event => { event.stopPropagation(); onInspect?.(key, value); }} aria-label={`${labels[key][lang === 'th' ? 1 : 0]} ${value}. ${lang === 'th' ? 'ดูคำอธิบาย' : 'Explain effect'}`}><Sparkles size={11} />{labels[key][lang === 'th' ? 1 : 0]} {value}</button>)}</div>;
}

function HealthBar({ hp, maxHp, block = 0, hero = false, onInspect, lang }) {
  const [trail, setTrail] = useState(hp);
  useEffect(() => { const timer = setTimeout(() => setTrail(hp), hp < trail ? 420 : 0); return () => clearTimeout(timer); }, [hp, trail]);
  return <div className={`unit-health ${hero ? 'hero-health' : ''}`}><div className="unit-health-trail" style={{ width: `${Math.max(0, trail / maxHp) * 100}%` }} /><div className="unit-health-fill" style={{ width: `${Math.max(0, hp / maxHp) * 100}%` }} /><span><Heart size={11} fill="currentColor" />{hp}<i>/ {maxHp}</i></span>{block > 0 && <button type="button" className="block-badge" onClick={event => { event.stopPropagation(); onInspect?.('block', block); }} aria-label={`${lang === 'th' ? 'เกราะ' : 'Block'} ${block}. ${lang === 'th' ? 'ดูคำอธิบาย' : 'Explain effect'}`}><Shield size={12} />{block}</button>}</div>;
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

function Statuses({ statuses, lang, onInspect }) {
  return <div className="statuses">{Object.entries(statuses || {}).filter(([, n]) => n > 0).map(([key, n]) => <button type="button" key={key} className="status-token" onClick={event => { event.stopPropagation(); onInspect?.(key, n); }} aria-label={`${lang === 'th' ? STATUS_RULES[key]?.nameTh : STATUS_RULES[key]?.name} ${n}. ${lang === 'th' ? 'ดูคำอธิบาย' : 'Explain effect'}`}>{key === 'strength' ? <Swords size={12} /> : key === 'poison' ? <Flame size={12} /> : <Wind size={12} />}{n}</button>)}</div>;
}

export default function Game({ practiceMode = false }) {
  const menuScreen = practiceMode ? 'solo-practice' : 'menu';
  const [state, dispatch] = useReducer((s, a) => a.type === 'RESTORE' ? a.state : gameReducer(s, a), undefined, () => createRun(111026));
  const [lang, setLang] = useState('en');
  const [muted, setMuted] = useState(false);
  const [musicVolume, setMusicVolume] = useState(.65);
  const [musicSource, setMusicSource] = useState('original');
  const [spotifyChoice, setSpotifyChoice] = useState(null);
  const [spotifyPlayerActive, setSpotifyPlayerActive] = useState(true);
  const [musicReturn, setMusicReturn] = useState(null);
  const [sfxVolume, setSfxVolume] = useState(.8);
  const [ready, setReady] = useState(false);
  const [modal, setModal] = useState(menuScreen);
  const [accessRequest, setAccessRequest] = useState(null);
  const [playerAuthorized, setPlayerAuthorized] = useState(false);
  const [runStarted, setRunStarted] = useState(false);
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
  const { outfits, changeOutfit, saved: wardrobeSaved } = useWardrobe();
  const [wardrobeClass, setWardrobeClass] = useState('hanuman');
  const [wardrobeReturn, setWardrobeReturn] = useState(null);
  const wardrobeButtonRef = useRef(null);
  const [libraryClass, setLibraryClass] = useState('all');
  const [hasProgress, setHasProgress] = useState(false);
  const gameActive = playerAuthorized && runStarted && hasProgress;
  const [seedText, setSeedText] = useState('');
  const [difficulty, setDifficulty] = useState('standard');
  const [archive, setArchive] = useState(() => loadArchive());
  const [archiveSection, setArchiveSection] = useState('index');
  const [archiveReturn, setArchiveReturn] = useState(null);
  const [archiveEntry, setArchiveEntry] = useState(null);
  const [practiceAdmin, setPracticeAdmin] = useState(false);
  const [playClock] = useState(createPlayClock);
  const [libraryReturn, setLibraryReturn] = useState(null);
  const [legendReturn, setLegendReturn] = useState(null);
  const [settingsReturn, setSettingsReturn] = useState(null);
  const [potionSlot, setPotionSlot] = useState(null);
  const [armedPotion, setArmedPotion] = useState(null);
  const [chestOpening, setChestOpening] = useState(false);
  const [peekCard, setPeekCard] = useState(null);
  const [forecastTarget, setForecastTarget] = useState(null);
  const [statusDetail, setStatusDetail] = useState(null);
  const [inspectedCard, setInspectedCard] = useState(null);
  const [inspectedEnemy, setInspectedEnemy] = useState(null);
  const [tutorialStep, setTutorialStep] = useState(null);
  const [tutorialDone, setTutorialDone] = useState(false);
  const [tutorialManual, setTutorialManual] = useState(false);
  const [statusReturn, setStatusReturn] = useState(null);
  const seenBossPhase = useRef(null);
  const archiveRef = useRef(archive);
  const settledRun = useRef(null);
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
  const audioScene = useRef(null);
  const navigationScreen = useRef(null);
  const t = (en, th) => lang === 'th' ? th : en;
  const statistics = useMemo(() => getArchiveStats(archive), [archive]);
  const mapNodes = getMapNodes(state);
  const currentNode = mapNodes.find(n => n.id === state.currentNode);
  const battle = state.phase === 'battle';
  const alive = state.enemies.filter(e => e.hp > 0);
  const act = getAct(state);
  const mapRegion = ACTS.find(region => region.id === mapAct) || act;
  const legend = getClass(state.classId);
  const outfit = outfits[legend.id];
  const actionSource = useWardrobeSpriteSource(legend.id, outfit, true);
  const usingActionArt = actionArtReady && casting && ['slash', 'heavy', 'wind', 'burn'].includes(casting.kind) && !reducedMotion;
  const turnStats = state.turnStats || {};
  const giftProgress = legend.id === 'hanuman' ? `${Math.min(3, turnStats.attacks || 0)}/3 ${t('attacks', 'โจมตี')}` : legend.id === 'rama' ? t(turnStats.ramaPrecisionUsed ? 'Precision used' : 'Precision ready', turnStats.ramaPrecisionUsed ? 'ใช้เล็งศรแล้ว' : 'เล็งศรพร้อม') : legend.id === 'aphai' ? t(turnStats.aphaiEchoUsed ? 'Echo used' : 'Echo ready', turnStats.aphaiEchoUsed ? 'ใช้เสียงสะท้อนแล้ว' : 'เสียงสะท้อนพร้อม') : legend.id === 'phaen' ? t(turnStats.phaenEmberUsed ? 'Ember used' : 'Ember ready', turnStats.phaenEmberUsed ? 'ใช้เพลิงแล้ว' : 'เพลิงพร้อม') : t('Retain ≤6 Block', 'เก็บเกราะ ≤6');
  const bossInfo = battle ? getBossInfo(state) : null;
  const previewIndex = armed ?? peekCard;
  const forecastCard = armedPotion != null ? POTIONS[state.potions?.[armedPotion]] : previewIndex != null ? getCard(state.hand[previewIndex]) : null;
  const forecasts = useMemo(() => {
    if (busy || state.phase !== 'battle') return [];
    const definition = armedPotion != null ? POTIONS[state.potions?.[armedPotion]] : previewIndex != null ? getCard(state.hand[previewIndex]) : null;
    if (!definition) return [];
    const make = target => armedPotion != null ? previewPotion(state, armedPotion, target) : previewCard(state, previewIndex, target);
    return (definition.target === 'enemy' ? state.enemies.filter(enemy => enemy.hp > 0).map(enemy => make(enemy.uid)) : [make()]).filter(result => result.valid);
  }, [state, previewIndex, armedPotion, busy]);
  const activeForecast = forecasts.find(result => result.targets.some(target => target.uid === forecastTarget)) || forecasts[0];
  const targetReadings = new Map(forecasts.flatMap(result => result.targets).map(target => [target.uid, target]));
  const turnForecast = useMemo(() => !busy && state.phase === 'battle' ? previewEndTurn(state) : null, [state, busy]);
  const tutorialVisible = gameActive && ready && !modal && battle && !busy && tutorialStep != null && (state.floor === 1 || tutorialManual);
  function inspectStatus(id, amount) { if (!STATUS_RULES[id]) return; setStatusReturn(modal === 'card-inspect' ? 'card-inspect' : null); setStatusDetail({ id, amount }); setModal('status'); }
  function inspectCard(instance, heroClass = legend.id) { if (busyRef.current || !getCard(instance)) return; setInspectedCard({ instance: typeof instance === 'string' ? { id: instance } : { ...instance }, heroClass }); setModal('card-inspect'); }
  function finishTutorial() { setTutorialStep(null); setTutorialDone(true); setTutorialManual(false); if (!practiceMode) { try { localStorage.setItem(TUTORIAL_KEY, 'complete'); } catch {} } }
  function replayTutorial() { if (!gameActive) return; setTutorialStep(0); setTutorialManual(true); setModal(null); }
  function openMainMenu() { audioManager.play('click'); setModal(menuScreen); }
  function requestPlayerAccess(next, record) {
    setAccessRequest({ next, previous: modal, record });
    setModal('player-access');
  }
  function chooseLegend(previous, record) {
    audioManager.play('click');
    setLegendReturn(previous);
    setLegendChoice(record?.classId || legend.id);
    setSeedText(record ? String(record.seed) : '');
    setDifficulty((record ? record.difficulty : state.difficulty) || 'standard');
    setModal('classes');
  }
  function openLegends() {
    if (practiceMode) { openMainMenu(); return; }
    requestPlayerAccess('new');
  }
  function openWardrobe(classId = legend.id) {
    audioManager.play('click');
    setWardrobeClass(classId);
    setWardrobeReturn(modal);
    setModal('wardrobe');
  }
  function closeWardrobe() {
    setModal(wardrobeReturn);
    if (wardrobeReturn === 'menu') requestAnimationFrame(() => wardrobeButtonRef.current?.focus({ preventScroll: true }));
  }
  function resumePlayerAction() {
    setAccessRequest(null);
    if (accessRequest.next === 'continue') {
      setRunStarted(true);
      setModal(null);
      wakeAudio();
      audioManager.play('start');
      return;
    }
    chooseLegend(accessRequest.previous, accessRequest.record);
  }
  function closePlayerAccess() {
    setModal(accessRequest.previous);
    setAccessRequest(null);
  }
  function closePracticeMenu() {
    if (gameActive) setModal(null);
    else window.location.assign('/');
  }
  const lockPlayerAccess = useCallback(() => {
    setPlayerAuthorized(false);
    setRunStarted(false);
    setAccessRequest(null);
    setPracticeAdmin(false);
    setModal(menuScreen);
  }, [menuScreen]);
  function openSettings() { audioManager.play('click'); setSettingsReturn(modal); setModal('settings'); }
  function openMusic() { audioManager.play('click'); setMusicReturn(modal); setModal('music'); }
  function changeMusicSource(source) { const next = source === 'spotify' ? 'spotify' : 'original'; audioManager.setMusicEnabled(next === 'original'); setMusicSource(next); wakeAudio(); audioManager.play('click'); }
  function loadSpotifyChoice(choice) {
    setSpotifyChoice(choice);
    const playable = Boolean(getSpotifyEmbedUrl(choice));
    setSpotifyPlayerActive(playable);
    if (playable && modal === 'music') setModal(musicReturn || (hasProgress ? null : 'menu'));
    if (playable && modal === 'settings') setModal(settingsReturn || (hasProgress ? null : 'menu'));
  }
  function openLibrary(collection = 'all') { audioManager.play('click'); setLibraryReturn(modal); setLibraryClass(collection); setModal('library'); }
  function openArchive(section = 'index', entry = null) {
    audioManager.play('click');
    setArchiveReturn(modal);
    setArchiveSection(section);
    setArchiveEntry(entry);
    setModal('archive');
  }
  function selectArchiveSection(section) {
    if (section === 'cards') { openLibrary(); return; }
    audioManager.play('click');
    setArchiveEntry(null);
    setArchiveSection(section);
  }
  function persistArchive(next) {
    if (practiceMode || next === archiveRef.current) return;
    try { next = saveArchive(localStorage, next); } catch { /* Keep the in-memory archive. */ }
    archiveRef.current = next;
    setArchive(next);
  }
  function recordRun(run, result = run.phase) {
    if (practiceMode) return;
    persistArchive(finishArchivedRun(archiveRef.current, run, result, Date.now(), playClock.pause()));
  }
  function replayRun(record) { requestPlayerAccess('new', record); }

  function later(fn, ms) { const timer = setTimeout(() => { timers.current.delete(timer); fn(); }, ms); timers.current.add(timer); return timer; }
  function pause(ms) { return new Promise(resolve => later(resolve, ms)); }
  function commit(next) { stateRef.current = next; dispatch({ type: 'RESTORE', state: next }); }
  function center(el) { if (!el) return { x: window.innerWidth / 2, y: window.innerHeight * .42 }; const box = el.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height * .48 }; }
  function burst(kind, source, target, amount = 0, impacts) { setFxEvent({ id: ++effectId.current, kind, source, target, amount, impacts }); }
  function floatText(point, label, kind = 'damage') { const id = ++effectId.current; setFloaters(list => [...list.slice(-10), { id, ...point, label, kind }]); later(() => setFloaters(list => list.filter(item => item.id !== id)), 1300); }
  function announce(text, kind = 'technique') { setAnnouncement({ id: ++effectId.current, text, kind }); }
  function openMap() { audioManager.play('click'); const nextNode = getAvailableNodes(stateRef.current)[0]; setMapAct(getAct(nextNode?.floor || stateRef.current).id); setModal('map'); }
  function wakeAudio() { void audioManager.unlock(); }
  function toggleMute() { wakeAudio(); const next = !muted; setMuted(next); audioManager.setMuted(next); if (!next) audioManager.play('click'); }
  function changeVolume(channel, value) {
    const volume = Number(value) / 100;
    wakeAudio();
    if (channel === 'music') setMusicVolume(volume); else setSfxVolume(volume);
    audioManager.setVolumes({ [channel]: volume });
  }

  useEffect(() => {
    let active = true;
    setActionArtReady(false);
    const image = new Image(); image.src = actionSource;
    image.decode().then(() => { if (active) setActionArtReady(true); }).catch(() => {});
    return () => { active = false; };
  }, [actionSource]);
  useEffect(() => {
    if (state.floor % 10 < 8) return;
    const nextAct = ACTS[act.id];
    if (nextAct) { const image = new Image(); image.src = `/art/pixel/${nextAct.background}`; }
  }, [state.floor, act.id]);

  useEffect(() => {
    if (!practiceMode) {
      let restored = null;
      for (const key of [SAVE_KEY, 'wanakhadi.run.v3', 'wanakhadi.run.v2', 'wanakhadi.run.v1']) {
        try { restored = migrateRun(JSON.parse(localStorage.getItem(key) || 'null')); } catch { /* Try the previous save format. */ }
        if (restored) break;
      }
      if (restored) { commit(restored); setLegendChoice(restored.classId || 'hanuman'); setHasProgress(true); }
      try { const completed = localStorage.getItem(TUTORIAL_KEY) === 'complete'; setTutorialDone(completed); if (!completed && (!restored || restored.floor === 1)) setTutorialStep(0); } catch { setTutorialStep(0); }
    }
    try { const restoredArchive = loadArchive(localStorage); archiveRef.current = restoredArchive; setArchive(restoredArchive); } catch {}
    try {
      const preferences = JSON.parse(localStorage.getItem('wanakhadi.preferences') || '{}');
      if (preferences.lang === 'th') setLang('th');
      setMuted(Boolean(preferences.muted)); audioManager.setMuted(Boolean(preferences.muted));
      const savedMusic = Number.isFinite(preferences.musicVolume) ? Math.max(0, Math.min(1, preferences.musicVolume)) : .65;
      const savedSfx = Number.isFinite(preferences.sfxVolume) ? Math.max(0, Math.min(1, preferences.sfxVolume)) : .8;
      const savedSource = preferences.musicSource === 'spotify' ? 'spotify' : 'original';
      setMusicSource(savedSource); audioManager.setMusicEnabled(savedSource === 'original');
      setSpotifyChoice(parseSpotifyChoice(preferences.spotifyChoice?.input));
      setMusicVolume(savedMusic); setSfxVolume(savedSfx);
      audioManager.setVolumes({ music: savedMusic, sfx: savedSfx });
      setSystemReducedMotion(prefersReducedMotion());
      setReducedMotion(prefersReducedMotion() || preferences.reducedMotion || false);
    } catch { setSystemReducedMotion(prefersReducedMotion()); setReducedMotion(prefersReducedMotion()); }
    setReady(true);
    return () => { actionToken.current += 1; clearTimeout(turnTimeout.current); clearTimeout(toastTimeout.current); for (const timer of timers.current) clearTimeout(timer); timers.current.clear(); audioManager.stop(); };
  }, []);
  useEffect(() => {
    if (!playerAuthorized) return;
    let pending;
    async function recheckRestoredSession(event) {
      if (!event.persisted) return;
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      try {
        const { user } = await playerRequest('/session', undefined, controller.signal);
        if (!controller.signal.aborted && !user) lockPlayerAccess();
      } catch {
        if (!controller.signal.aborted) lockPlayerAccess();
      }
    }
    window.addEventListener('pageshow', recheckRestoredSession);
    return () => {
      pending?.abort();
      window.removeEventListener('pageshow', recheckRestoredSession);
    };
  }, [playerAuthorized, lockPlayerAccess]);
  useEffect(() => {
    if (!playerAuthorized) return;
    let pending;
    async function refreshPracticeAccess() {
      pending?.abort();
      const request = new AbortController();
      pending = request;
      try {
        const practice = await playerRequest('/solo-practice', undefined, request.signal);
        if (!request.signal.aborted) setPracticeAdmin(practice?.admin === true);
      } catch {
        if (!request.signal.aborted) setPracticeAdmin(false);
      }
    }
    function recheckVisibility() {
      if (document.hidden) {
        pending?.abort();
        setPracticeAdmin(false);
      } else {
        void refreshPracticeAccess();
      }
    }
    function recheckRestored(event) {
      if (event.persisted) {
        setPracticeAdmin(false);
        void refreshPracticeAccess();
      }
    }
    if (!document.hidden) void refreshPracticeAccess();
    document.addEventListener('visibilitychange', recheckVisibility);
    window.addEventListener('pageshow', recheckRestored);
    return () => {
      pending?.abort();
      document.removeEventListener('visibilitychange', recheckVisibility);
      window.removeEventListener('pageshow', recheckRestored);
    };
  }, [playerAuthorized]);
  useEffect(() => {
    if (practiceMode || !ready || busy || !hasProgress) return;
    settledRun.current = state;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
    if (['victory', 'defeat'].includes(state.phase)) recordRun(state);
    else persistArchive(observeRun(archiveRef.current, state, playClock.take()));
  }, [state, ready, busy, hasProgress, playClock, practiceMode]);
  const playing = !practiceMode && ready && gameActive && !modal && !['victory', 'defeat'].includes(state.phase);
  useEffect(() => {
    if (!playing) return;
    const clock = playClock;
    const runId = state.runId;
    const checkpoint = ms => {
      const run = settledRun.current;
      if (ms > 0 && run?.runId === runId && !['victory', 'defeat'].includes(run.phase)) {
        persistArchive(observeRun(archiveRef.current, run, ms));
      }
    };
    const pauseClock = () => checkpoint(clock.pause());
    const syncClock = () => { if (document.hidden) pauseClock(); else clock.start(); };
    syncClock();
    const timer = setInterval(() => checkpoint(clock.take()), 15000);
    document.addEventListener('visibilitychange', syncClock);
    window.addEventListener('pagehide', pauseClock);
    window.addEventListener('pageshow', syncClock);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', syncClock);
      window.removeEventListener('pagehide', pauseClock);
      window.removeEventListener('pageshow', syncClock);
      pauseClock();
    };
  }, [playing, state.runId, playClock]);
  useEffect(() => {
    if (!ready) return;
    const screen = `${state.phase}:${state.currentNode || ''}`;
    const previous = navigationScreen.current;
    navigationScreen.current = screen;
    // Establish the restored screen first, then start each new room at its heading.
    if (previous == null || previous === screen) return;
    if (window.matchMedia('(max-width: 900px), (max-width: 1200px) and (max-height: 500px)').matches) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [ready, state.phase, state.currentNode]);
  useEffect(() => { if (ready) { try { localStorage.setItem('wanakhadi.preferences', JSON.stringify({ lang, muted, musicVolume, sfxVolume, musicSource, spotifyChoice: spotifyChoice ? { input: spotifyChoice.input } : null, reducedMotion })); } catch {} } }, [lang, muted, musicVolume, sfxVolume, musicSource, spotifyChoice, reducedMotion, ready]);
  useEffect(() => {
    if (!ready) return;
    // Keep the chosen score in sync before unlock; the first gesture starts this scene.
    const inMenu = !hasProgress || modal === menuScreen || modal === 'player-access' || modal === 'classes' || (modal === 'wardrobe' && ['menu', 'classes'].includes(wardrobeReturn)) || (modal === 'archive' && archiveReturn === 'menu') || (modal === 'music' && musicReturn === 'menu') || (modal === 'settings' && settingsReturn === 'menu') || (modal === 'library' && (libraryReturn === 'menu' || libraryReturn === 'archive' && archiveReturn === 'menu'));
    const scene = inMenu ? 'menu' : state.phase === 'defeat' ? 'defeat' : ['victory', 'relic', 'reward'].includes(state.phase) ? 'victory' : modal === 'map' ? 'explore' : state.phase === 'battle' ? currentNode?.type === 'boss' ? 'boss' : currentNode?.type === 'elite' ? 'elite' : 'battle' : state.phase === 'camp' ? 'rest' : 'explore';
    const signature = `${act.id}:${scene}`;
    if (audioScene.current !== signature) { audioScene.current = signature; audioManager.setScene({ act: act.id, scene }); }
  }, [ready, hasProgress, modal, menuScreen, settingsReturn, musicReturn, libraryReturn, archiveReturn, wardrobeReturn, state.phase, currentNode?.type, act.id]);
  useEffect(() => {
    function syncVisibility() { if (document.hidden) audioManager.pause(); else void audioManager.resume(); }
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);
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
  }, [act.id, ready]);
  useEffect(() => { setCombo({ count: 0, damage: 0 }); setArmed(null); setArmedPotion(null); setPeekCard(null); setForecastTarget(null); }, [state.currentNode]);
  useEffect(() => { if (!practiceMode && ready && hasProgress && !busy && !tutorialManual && state.floor === 1 && ['reward', 'map'].includes(state.phase) && !tutorialDone) finishTutorial(); }, [state.phase, busy, ready, hasProgress]);
  useEffect(() => {
    if (!bossInfo || busy) return;
    const signature = `${state.currentNode}:${bossInfo.phase}`;
    if (seenBossPhase.current === signature) return;
    const prior = seenBossPhase.current; seenBossPhase.current = signature;
    if (bossInfo.phase === 2 && prior?.startsWith(`${state.currentNode}:`)) { announce(t('PHASE II · A NEW THREAT', 'ระยะที่ ๒ · ภัยครั้งใหม่'), 'battle'); audioManager.play('boss'); }
  }, [bossInfo?.phase, state.currentNode, busy]);

  function notify(message) { setToast(message); clearTimeout(toastTimeout.current); toastTimeout.current = setTimeout(() => setToast(''), 2800); }
  function send(action) {
    if (busyRef.current) return;
    wakeAudio();
    const before = stateRef.current; const next = gameReducer(before, action);
    if (next === before) { audioManager.play('error'); return; }
    let effect = { CHOOSE_RELIC: 'relic', CHOOSE_BOON: 'relic', CLAIM_REWARD_POTION: 'potion', REMOVE_CARD: 'purchase', CAMP_HEAL: 'rest', CAMP_UPGRADE: 'upgrade', CHOOSE_NODE: 'travel', LEAVE: 'travel', CHOOSE_REWARD: 'card' }[action.type] || (action.type.startsWith('BUY_') ? 'purchase' : 'click');
    if (action.type === 'EVENT_CHOICE') effect = next.gold > before.gold ? 'coin' : next.hp > before.hp ? 'heal' : next.deck.length > before.deck.length ? 'card' : 'click';
    audioManager.play(effect);
    commit(next); setArmed(null); setArmedPotion(null);
    if (action.type === 'CHOOSE_NODE' && next.phase === 'battle') { announce(next.currentNode.endsWith('-boss') ? t('A legend stands in your way', 'ตำนานขวางทางอยู่เบื้องหน้า') : t('Battle begins', 'การต่อสู้เริ่มขึ้น'), 'battle'); if (next.currentNode.endsWith('-boss')) audioManager.play('boss'); }
  }
  function chooseCard(index, forceSelect = false) {
    if (!battle || busyRef.current) return;
    wakeAudio(); setArmedPotion(null);
    const card = getCard(state.hand[index]);
    if (!card) return;
    if (card.cost > state.energy) { audioManager.play('error'); notify(t('Not enough energy. End your turn to recharge.', 'พลังงานไม่พอ จบเทิร์นเพื่อฟื้นพลังงาน')); return; }
    if (card.target === 'enemy') { setArmed(forceSelect ? index : armed === index ? null : index); if (tutorialStep === 0) setTutorialStep(1); audioManager.play('card'); }
    else playTechnique(index);
  }
  function attack(enemy) {
    if (busyRef.current || enemy.hp <= 0) return;
    if (armedPotion != null) { activatePotion(armedPotion, enemy.uid); return; }
    if (armed == null) { audioManager.play('error'); notify(t('Select an attack card first, then choose your target.', 'เลือกไพ่โจมตีก่อน แล้วเลือกศัตรูเป้าหมาย')); return; }
    playTechnique(armed, enemy.uid);
  }
  function inspectPotion(slot) { if (busyRef.current) return; setPotionSlot(slot); setModal('potion'); }
  function preparePotion(slot) {
    const potion = POTIONS[stateRef.current.potions?.[slot]];
    if (!potion) return;
    if (potion.target === 'enemy') { setArmed(null); setArmedPotion(slot); setModal(null); notify(t('Choose an enemy for your potion. Esc cancels.', 'เลือกศัตรูเพื่อใช้ยา กด Esc เพื่อยกเลิก')); }
    else activatePotion(slot);
  }
  function activatePotion(slot, target) {
    if (busyRef.current) return;
    const before = stateRef.current, id = before.potions?.[slot], potion = POTIONS[id];
    if (!potion) return;
    const next = gameReducer(before, { type: 'USE_POTION', slot, target });
    if (next === before) { audioManager.play('error'); notify(t('This potion cannot be used here.', 'ไม่สามารถใช้ยานี้ที่นี่ได้')); return; }
    wakeAudio(); setModal(null); setArmed(null); setArmedPotion(null);
    const source = center(heroRef.current?.querySelector('.hero-figure'));
    const destination = target ? center(enemyRefs.current.get(target)?.querySelector('.enemy-art')) : source;
    const kind = next.hp > before.hp ? 'heal' : next.block > before.block ? 'block' : target ? 'burn' : 'wind';
    burst(kind, source, destination); audioManager.play('potion'); announce(t(potion.name, potion.nameTh));
    if (next.hp > before.hp) floatText(source, `+${next.hp - before.hp} HP`, 'heal');
    if (next.block > before.block) floatText(source, `+${next.block - before.block} ${t('BLOCK', 'เกราะ')}`, 'block');
    if (next.energy > before.energy) floatText(source, `+${next.energy - before.energy} ${t('ENERGY', 'พลังงาน')}`, 'power');
    for (const enemy of before.enemies) { const after = next.enemies.find(e => e.uid === enemy.uid); if (after && after.hp < enemy.hp) floatText(center(enemyRefs.current.get(enemy.uid)?.querySelector('.enemy-art')), `−${enemy.hp - after.hp}`, 'damage'); }
    commit(next);
  }
  async function openChest() {
    if (busyRef.current) return;
    const token = ++actionToken.current; busyRef.current = true; setBusy(true); setChestOpening(true); wakeAudio(); audioManager.play('chest');
    if (!reducedMotion) await pause(480);
    if (token !== actionToken.current) return;
    const next = gameReducer(stateRef.current, { type: 'OPEN_CHEST' });
    commit(next); setChestOpening(false); setBusy(false); busyRef.current = false;
    const point = center(stageRef.current); burst('reward', point, point); notify(t('Treasure claimed. Your journey continues.', 'ได้รับสมบัติแล้ว ออกเดินทางต่อได้'));
  }
  async function playTechnique(index, targetUid) {
    if (busyRef.current) return;
    const before = stateRef.current;
    const owned = before.hand[index]; const card = getCard(owned);
    if (!card || card.cost > before.energy) return;
    const action = { type: 'PLAY_CARD', index, target: targetUid };
    const next = gameReducer(before, action);
    if (next === before) return;
    if (tutorialStep != null && tutorialStep < 2) setTutorialStep(2);
    const token = ++actionToken.current;
    busyRef.current = true; setBusy(true); setArmed(null); setActIntro(null);
    const hero = heroRef.current?.querySelector('.hero-figure');
    const target = enemyRefs.current.get(targetUid || before.enemies.find(enemy => enemy.hp > 0)?.uid)?.querySelector('.enemy-art');
    const source = center(hero), destination = card.target === 'self' ? source : center(target);
    const kind = card.type === 'attack' ? card.poison ? 'burn' : (card.hits || 1) > 1 || card.cost > 1 ? 'heavy' : card.icon === 'wind' ? 'wind' : 'slash' : card.poison ? 'burn' : card.heal ? 'heal' : card.block ? 'block' : 'wind';
    const cardElement = shellRef.current?.querySelector(`[data-card-uid="${CSS.escape(owned.uid)}"]`);
    audioManager.play('card');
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
      } else if (card.block) floatText(source, `+${effect?.block ?? card.block} ${t('BLOCK', 'เกราะ')}`, 'block');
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
    if (tutorialStep != null) setTutorialStep(3);
    const token = ++actionToken.current;
    busyRef.current = true; setBusy(true); setEnemyTurn(true); setArmed(null); setArmedPotion(null); setCombo({ count: 0, damage: 0 });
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
  function beginRun(next, showTutorial) {
    if (!playerAuthorized) return;
    actionToken.current += 1;
    busyRef.current = false;
    clearTimeout(turnTimeout.current);
    setBusy(false);
    setEnemyTurn(false);
    setCasting(null);
    setFloaters([]);
    setCombo({ count: 0, damage: 0 });
    setHasProgress(true);
    setRunStarted(true);
    commit(next);
    setModal(null);
    setArmed(null);
    setArmedPotion(null);
    setChestOpening(false);
    setPeekCard(null);
    setForecastTarget(null);
    setTutorialStep(showTutorial ? 0 : null);
    setTutorialManual(false);
    wakeAudio();
    audioManager.play('start');
  }

  function startLegend(classId) {
    if (!playerAuthorized) return;
    if (hasProgress && !['victory', 'defeat'].includes(stateRef.current.phase)) recordRun(stateRef.current, 'abandoned');
    const enteredSeed = seedText.trim();
    const runSeed = /^\d+$/.test(enteredSeed) && Number.isSafeInteger(Number(enteredSeed)) ? Number(enteredSeed) : enteredSeed || Date.now();
    beginRun(createRun(runSeed, classId, { difficulty, chooseBoon: true, runId: crypto.randomUUID() }), !tutorialDone);
  }

  function restart() { openLegends(); }
  useEffect(() => {
    function keyboard(e) {
      if (!gameActive || modal || busyRef.current || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if ((e.code === 'Space' || e.key === 'Enter') && document.activeElement?.tagName === 'BUTTON') return;
      if (e.key === 'Escape') { setArmed(null); setArmedPotion(null); }
      if (e.key >= '1' && e.key <= '9') chooseCard(Number(e.key) - 1);
      if ((e.code === 'Space' || e.key.toLowerCase() === 'e') && battle) { e.preventDefault(); endTurn(); }
      if (e.key === 'Enter' && (armed != null || armedPotion != null) && alive[0]) attack(alive[0]);
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });
  const openDeck = (tab = 'deck') => { setDeckTab(tab); setModal('deck'); wakeAudio(); audioManager.play('card'); };
  const mapChoices = getAvailableNodes(state);
  const phaseIcon = { reward: Sparkles, relic: Crown, map: Compass, camp: Tent, event: ScrollText, shop: Coins, victory: Crown, defeat: Moon };
  const PhaseIcon = phaseIcon[state.phase] || Sparkles;
  const pileCards = deckTab === 'draw' ? state.drawPile : deckTab === 'discard' ? state.discard : deckTab === 'exhaust' ? state.exhaust : state.deck;
  const inspectedPotion = POTIONS[state.potions?.[potionSlot]];
  const pendingPotion = <PotionReward lang={lang} potion={POTIONS[state.pendingPotion]} slots={state.potions} onClaim={replaceSlot => send({ type: 'CLAIM_REWARD_POTION', replaceSlot })} onSkip={() => send({ type: 'SKIP_REWARD_POTION' })} />;
  const canUsePotion = Boolean(inspectedPotion && !busy && !['victory', 'defeat', 'boon'].includes(state.phase) && (battle || inspectedPotion.usableOutsideBattle) && (!inspectedPotion.heal || state.hp < state.maxHp));
  const inspectedDefinition = inspectedCard && getCard(inspectedCard.instance);
  const inspectedHandIndex = inspectedCard?.instance.uid ? state.hand.findIndex(card => card.uid === inspectedCard.instance.uid) : -1;
  const inspectedForecast = modal === 'card-inspect' && inspectedHandIndex >= 0 ? previewCard(state, inspectedHandIndex, alive[0]?.uid) : null;
  const intentEnemy = state.enemies.find(enemy => enemy.uid === inspectedEnemy);
  const detailIntent = intentEnemy && getIntent(intentEnemy, state.statuses);

  const wardrobeDialog = modal === 'wardrobe' && <Modal title={t('Wardrobe', 'ตู้เสื้อผ้า')} eyebrow={false} onClose={closeWardrobe} closeLabel={t('Close wardrobe', 'ปิดตู้เสื้อผ้า')} wide className="wardrobe-modal">
    <Wardrobe lang={lang} classId={wardrobeClass} outfit={outfits[wardrobeClass]} saved={wardrobeSaved} onSelectClass={setWardrobeClass} onChangeOutfit={changeOutfit} />
  </Modal>;
  const archiveDialogs = <>
    {modal === 'archive' && <Modal title={archiveTitle(archiveSection, lang)} eyebrow="TALEBREAKERS" onClose={() => setModal(archiveReturn)} className="archive-dialog">
      <Compendium lang={lang} section={archiveSection} onSection={selectArchiveSection} archive={playerAuthorized ? archive : undefined} statistics={playerAuthorized ? statistics : undefined} onReplay={practiceMode ? undefined : replayRun} renderCard={renderTechnique} initialEntry={archiveEntry} initialCharacter={legend.id} />
    </Modal>}
    {modal === 'library' && <Modal title={t('The book of techniques', 'คัมภีร์วิชา')} eyebrow={t('150 ORIGINAL CARDS · FIVE COLLECTIONS', '150 ไพ่ต้นฉบับ · ห้าชุดวิชา')} onClose={() => setModal(libraryReturn || (hasProgress ? null : 'menu'))} wide>
      <TechniqueLibrary key={libraryClass} lang={lang} initialClass={libraryClass} renderCard={renderTechnique} />
    </Modal>}
  </>;

  if (!playerAuthorized) {
    return <>
      <PlayerEntry lang={lang} onLanguageChange={setLang} onAccess={() => setPlayerAuthorized(true)} onWakeAudio={wakeAudio} backToTitle={practiceMode} onCompendium={practiceMode ? undefined : () => openArchive()} onWardrobe={() => openWardrobe()} />
      {archiveDialogs}
      {wardrobeDialog}
    </>;
  }

  return <ActiveLegendContext.Provider value={legend.id}><CardInspectionContext.Provider value={inspectCard}><main ref={shellRef} onPointerDownCapture={wakeAudio} onKeyDownCapture={event => { if (!event.repeat) wakeAudio(); }} style={{ '--class-color': legend.color, '--hero-action-art': `url('${actionSource}')` }} className={`game-shell phase-${state.phase} ${battle ? 'is-battle' : 'is-journey'} class-${legend.id} act-${act.id} ${lang === 'th' ? 'thai' : ''} ${armed != null || armedPotion != null ? 'targeting' : ''} ${state.phase === 'map' ? 'showing-route' : ''} ${bossInfo ? 'boss-encounter' : ''} ${tutorialVisible ? 'tutorial-active' : ''} ${busy ? 'action-in-progress' : ''} ${reducedMotion ? 'reduced-motion' : ''}`} onPointerMove={event => { if (reducedMotion || event.pointerType === 'touch') return; shellRef.current?.style.setProperty('--pan-x', `${(event.clientX / window.innerWidth - .5) * -8}px`); shellRef.current?.style.setProperty('--pan-y', `${(event.clientY / window.innerHeight - .5) * -5}px`); }}>
    <div className="world-background" ref={worldRef} style={{ backgroundImage: `url('/art/pixel/${act.background}')` }} /><div className="world-vignette" /><div className="paper-texture" aria-hidden="true" />
    <CombatFX event={fxEvent} reducedMotion={reducedMotion} />
    {ready && musicSource === 'spotify' && spotifyPlayerActive && <SpotifyPlayer choice={spotifyChoice} lang={lang} onChange={openMusic} onStop={() => setSpotifyPlayerActive(false)} />}
    <div className="combat-floaters" aria-hidden="true">{floaters.map(item => <span key={item.id} className={`floating-combat-text ${item.kind}`} style={{ left: item.x, top: item.y }}>{item.label}</span>)}</div>
    {actIntro && <div className="act-transition-overlay" key={actIntro.id} aria-hidden="true"><span className="act-transition-eyebrow">{t('A NEW LEGEND UNFOLDS', 'ตำนานบทใหม่เริ่มต้น')}</span><span className="act-transition-number">{t('ACT', 'บทที่')} {actIntro.act.id}</span><h2>{lang === 'th' ? actIntro.act.nameTh : actIntro.act.name}</h2><p>{lang === 'th' ? actIntro.act.subtitleTh : actIntro.act.subtitle}</p></div>}
    <div className="fireflies" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37 + 11) % 100}%`, '--delay': `${i * -.87}s`, '--duration': `${6 + i % 5}s`, '--drift': `${i % 2 ? -30 : 35}px` }} />)}</div>
    {gameActive && <>
    <header className="main-header">
      <button className="brand" onClick={openMainMenu} aria-label={practiceMode ? t('Test stages', 'ทดสอบด่าน') : t('Main menu', 'เมนูหลัก')}><span className="brand-emblem">✥</span><span><strong>TALEBREAKERS</strong><small>{practiceMode ? t('TEST STAGES', 'ทดสอบด่าน') : 'LEGENDS REAWAKENED'}</small></span></button>
      <nav aria-label="Main navigation"><button aria-label={t('The Journey', 'เส้นทาง')} className={modal === 'map' ? 'active' : ''} onClick={openMap}><Compass size={16} />{t('Journey', 'เส้นทาง')}</button><button aria-label={t('Your Deck', 'สำรับไพ่') + ' ' + state.deck.length} onClick={() => openDeck()}><Layers size={16} />{t('Deck', 'สำรับ')}<span className="nav-count">{state.deck.length}</span></button><button onClick={() => openLibrary()}><ScrollText size={16} />{t('Cards', 'ไพ่')}</button><button onClick={openLegends}><Crown size={16} />{t('Legends', 'ตัวละคร')}</button><button onClick={() => openArchive()}><BookOpen size={16} />{t('Compendium', 'สารานุกรม')}</button></nav>
      <div className="header-tools"><button className="language-button" onClick={() => { audioManager.play('click'); setLang(lang === 'en' ? 'th' : 'en'); }} title="Switch English / Thai">{lang === 'en' ? 'EN' : 'ไทย'}<span>⌄</span></button><span className="tool-divider" /><button className={`icon-button music-shortcut ${musicSource === 'spotify' ? 'is-external' : ''}`} onClick={openMusic} aria-label={t('Choose music', 'เลือกเพลง')} title={t('Choose music', 'เลือกเพลง')}><Music2 size={18} /></button><button className="icon-button" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? t('Unmute game audio', 'เปิดเสียงเกมทั้งหมด') : t('Mute game audio', 'ปิดเสียงเกมทั้งหมด')}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button><button className="icon-button" onClick={openSettings} aria-label="Game settings"><Settings2 size={18} /></button></div>
    </header>
    <div className="run-status">
      <div className="hero-identity"><button type="button" className="hero-avatar" onClick={() => openWardrobe()} title={t('Customize outfit', 'แต่งชุดตัวละคร')} aria-label={t('Customize outfit', 'แต่งชุดตัวละคร')}><HeroPortrait classId={legend.id} outfit={outfit} /></button><div><strong>{t(legend.name, legend.nameTh)}</strong><small className="hero-class-name">{t(legend.title, legend.titleTh)}</small><button className="class-gift" title={t(legend.passive, legend.passiveTh)} onClick={openLegends}><Sparkles size={10} /><span className="class-gift-progress">{giftProgress}</span></button></div></div>
      <div className="header-hp"><Heart size={17} fill="currentColor" /><span>{state.hp}<i> / {state.maxHp}</i></span><div><b style={{ width: `${state.hp / state.maxHp * 100}%` }} /></div></div>
      <div className="gold-stat"><Coins size={18} /><strong><AnimatedNumber value={state.gold} /></strong><small>{t('GOLD', 'ทอง')}</small></div>
      <RelicShelf relics={state.relics} definitions={RELICS} onInspect={id => openArchive('relics', id)} lang={lang} />
      <div className="act-status"><span>{t('ACT', 'บทที่')} {['I', 'II', 'III'][act.id - 1]}<i>◆</i>{lang === 'th' ? act.nameTh : act.name}</span><small><Compass size={12} />{t('STAGE', 'ด่าน')} {String(state.floor).padStart(2, '0')} <i>/ {MAX_FLOORS}</i></small><button className="act-progress" onClick={openMap} aria-label={t('View campaign progress', 'ดูความคืบหน้าการเดินทาง')}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={act.startFloor + i < state.floor ? 'complete' : act.startFloor + i === state.floor ? 'current' : ''}>{i === 9 && <Crown size={7} />}</i>)}</button></div>
    </div>
    <section ref={stageRef} className={`battle-stage ${!battle ? 'peaceful' : ''} ${state.phase === 'map' ? 'route-stage' : ''}`} aria-label="Battlefield" aria-busy={busy}>
      <div className="location-title"><span className="ornament-line" /><div><p>{t('A NEW CHAPTER UNFOLDS', 'บทใหม่แห่งตำนาน')}</p><h1>{(lang === 'th' ? currentNode?.nameTh : currentNode?.name)?.split(' · ')[0]}</h1>{lang === 'en' && <small className="location-native">{currentNode?.nameTh?.split(' · ')[0]}</small>}</div><span className="ornament-line" /></div>
      <div className="scene-label"><span>{['๑', '๒', '๓'][act.id - 1]}</span><div>{(lang === 'th' ? act.subtitleTh : act.subtitle).split(' · ')[0]}<small>{(lang === 'th' ? act.subtitleTh : act.subtitle).split(' · ')[1]}</small></div></div>
      <div className="hero-unit" ref={heroRef}>
        <div className="ground-aura hero-aura" />
        <div className={`hero-figure ${usingActionArt ? 'using-technique' : ''}`} style={{ '--pose-duration': casting?.kind === 'heavy' ? '760ms' : casting?.kind === 'wind' ? '660ms' : '600ms' }}>
          <HeroPortrait className="hero-art" classId={legend.id} outfit={outfit} alt={t(legend.name, legend.nameTh)} />
          <div className="hero-action-sheet" key={casting?.id || 'idle'} aria-hidden="true" />
        </div>
        <div className="unit-info"><strong>{t(legend.name, legend.nameTh)}<span>{t('LEGEND', 'ตัวละคร')}</span></strong><HealthBar hp={state.hp} maxHp={state.maxHp} block={state.block} hero lang={lang} onInspect={inspectStatus} /><Statuses statuses={state.statuses} lang={lang} onInspect={inspectStatus} /><PowerStatuses powers={state.powers} lang={lang} onInspect={inspectStatus} /></div>
      </div>
      {battle && <div className={`enemy-formation count-${state.enemies.length}`}>
        {state.enemies.map(enemy => { const intent = getIntent(enemy, state.statuses); const IntentIcon = ICONS[intent.icon] || Swords; const intentLabel = enemy.id === 'rootbud' ? t('Powers slam', 'เสริมการฟาด') : t(intent.label, intent.labelTh); const dead = enemy.hp <= 0; const reading = targetReadings.get(enemy.uid); return <article key={enemy.uid} ref={el => { if (el) enemyRefs.current.set(enemy.uid, el); else enemyRefs.current.delete(enemy.uid); }} className={`enemy-unit ${enemy.id} art-${enemy.art} ${dead ? 'defeated' : ''} ${enemy.boss?.phase === 2 ? 'phase-two' : ''} ${(armed != null || armedPotion != null) && !dead && !busy ? 'available-target' : ''}`} onPointerEnter={() => setForecastTarget(enemy.uid)} onPointerLeave={() => setForecastTarget(null)} onFocusCapture={() => setForecastTarget(enemy.uid)}>
          <button type="button" className="enemy-target-area" onClick={() => attack(enemy)} disabled={dead || busy} aria-label={`${lang === 'th' ? enemy.nameTh : enemy.name}, ${enemy.hp} HP, ${lang === 'th' ? intent.labelTh : intent.label}. ${armed != null || armedPotion != null ? t('Click to target', 'คลิกเลือกเป้าหมาย') : t('Enemy target', 'เป้าหมายศัตรู')}${reading ? `. ${t('Preview', 'คาดการณ์')}: ${reading.damage} HP ${t('damage', 'ความเสียหาย')}` : ''}`} />
          {!dead && <button type="button" className={`intent-chip ${intent.type} ${intent.danger ? 'danger' : ''}`} onClick={() => { setInspectedEnemy(enemy.uid); setModal('intent'); }} aria-label={`${t('Explain intent', 'อธิบายเจตนา')}: ${t(enemy.name, enemy.nameTh)}. ${t(intent.label, intent.labelTh)}`}><IntentIcon size={15} /><span>{intentLabel}</span><small>{enemy.boss ? t(intent.name || 'INTENT', intent.nameTh || 'เจตนา') : t('INTENT', 'เจตนา')}</small></button>}
          <div className="ground-aura enemy-aura" />{enemy.id === 'rootbud' ? <div className="enemy-art rootbud-art" role="img" aria-label={t('Living root', 'รากมีชีวิต')}><span /><i /><b /></div> : <img className="enemy-art" src={`/art/pixel/${enemy.id === 'rootwarden' ? 'rootwarden' : ({ wraith: 'wraith', naga: 'naga', boss: 'boss', tidequeen: 'tidequeen' })[enemy.art] || 'yaksha'}.png`} alt="" draggable="false" />}<span className="target-reticle"><i /><i /><i /><i /></span>
          <div className="unit-info">{reading && !busy && !dead && <div className={`enemy-damage-preview ${reading.defeated ? 'lethal' : ''}`} aria-label={t(`Preview: ${reading.damage} HP damage, ${reading.blocked} blocked`, `คาดการณ์: ชีวิตลด ${reading.damage} เกราะรับ ${reading.blocked}`)}><Swords size={12} /><strong>−{reading.damage} HP</strong>{reading.blocked > 0 && <span><Shield size={10} />{reading.blocked}</span>}{reading.defeated && <Skull size={12} />}{reading.burn > 0 && <span><Flame size={10} />+{reading.burn}</span>}{reading.weak > 0 && <span><Wind size={10} />+{reading.weak}</span>}</div>}<strong>{lang === 'th' ? enemy.nameTh : enemy.name}</strong><HealthBar hp={enemy.hp} maxHp={enemy.maxHp} block={enemy.block} lang={lang} onInspect={inspectStatus} /><Statuses statuses={enemy.statuses} lang={lang} onInspect={inspectStatus} /></div>
        </article>; })}
      </div>}
      {bossInfo && <BossBanner info={bossInfo} lang={lang} />}
      {battle && <div className="turn-banner"><span className="turn-dot" /><span>{enemyTurn ? t('ENEMY TURN', 'เทิร์นศัตรู') : t('YOUR TURN', 'เทิร์นของคุณ')}</span><i>·</i><small>{t('ROUND', 'รอบที่')} {state.turn}</small>{turnForecast?.valid && !enemyTurn && <button type="button" className={`incoming-preview ${turnForecast.damage > 0 ? 'at-risk' : ''}`} onClick={() => setModal('turn-preview')} aria-label={t(`End turn preview: lose ${turnForecast.damage} HP, ${turnForecast.blocked} blocked. Explain.`, `คาดการณ์จบเทิร์น: ชีวิตลด ${turnForecast.damage} เกราะรับ ${turnForecast.blocked} ดูรายละเอียด`)}><Heart size={11} />−{turnForecast.damage}<Shield size={11} />{turnForecast.blocked}</button>}</div>}
      {battle && announcement && <div className={`combat-announcement ${announcement.kind}`} key={announcement.id} aria-hidden="true">{announcement.text}</div>}
      {battle && combo.count >= 2 && <div className="combo-indicator" key={`${state.turn}-${combo.count}`} aria-live="polite"><strong>{combo.count}<i>×</i></strong><span>{t('TECHNIQUE CHAIN', 'วิชาต่อเนื่อง')}<small>{combo.damage} {t('DAMAGE', 'ความเสียหาย')}</small></span></div>}
      {battle && <button className="battle-log-button" onClick={() => setModal('log')}><ScrollText size={14} />{t('Battle log', 'บันทึกการต่อสู้')}<ChevronRight size={13} /></button>}

      {!battle && <div className="journey-panel">{state.phase !== 'map' && <div className="phase-symbol"><PhaseIcon /></div>}
        {state.phase === 'boon' && <><div className="eyebrow">{t('BEFORE THE FIRST FOOTSTEP', 'ก่อนก้าวแรกของการเดินทาง')}</div><h2>{t('A blessing for your legend.', 'พรแห่งตำนานของเจ้า')}</h2><p>{t('Choose one gift. Carry its power into the unknown.', 'เลือกพรหนึ่งข้อ แล้วนำพลังนั้นสู่ดินแดนที่รอคอย')}</p><StartingBlessing boons={(state.boonChoices || Object.keys(BOONS)).map(id => BOONS[id]).filter(Boolean)} onChoose={boonId => send({ type: 'CHOOSE_BOON', boonId })} lang={lang} /><small className="run-seed-note">{t('SEED', 'รหัส')}: {state.seed} · {t(DIFFICULTIES[state.difficulty]?.name, DIFFICULTIES[state.difficulty]?.nameTh)}</small></>}
        {state.phase === 'treasure' && <><div className="eyebrow">{t('A GIFT FROM A FORGOTTEN AGE', 'ของขวัญจากยุคที่เลือนหาย')}</div><h2>{t('The old world remembers.', 'โลกโบราณยังจดจำ')}</h2><p>{t('An ancient coffer waits beneath the roots.', 'หีบโบราณรออยู่ใต้รากไม้')}</p><div className={`treasure-panel ${chestOpening ? 'opening' : ''}`}><div className="pixel-chest" aria-hidden="true"><span /><b>✦</b></div><h3>{t('Treasures of the realm', 'ขุมทรัพย์แห่งแดนตำนาน')}</h3><p><Coins size={15} /> {state.treasure?.gold} {t('gold', 'ทอง')}{state.treasure?.relicId && <><br />✦ {t(RELICS[state.treasure.relicId]?.name, RELICS[state.treasure.relicId]?.nameTh)}</>}{state.treasure?.potionId && <><br />✧ {t(POTIONS[state.treasure.potionId]?.name, POTIONS[state.treasure.potionId]?.nameTh)} {state.potions.filter(Boolean).length >= 3 && t('(belt full)', '(ช่องยาเต็ม)')}</>}</p><button className="gold-button" disabled={busy} onClick={openChest}>{chestOpening ? t('Opening…', 'กำลังเปิด…') : t('Open the chest', 'เปิดหีบสมบัติ')}<Sparkles size={17} /></button></div></>}
        {state.phase === 'reward' && <><div className="eyebrow">{t('VICTORY IS YOURS', 'ชัยชนะเป็นของคุณ')}</div><h2>{t('A new power awaits.', 'วิชาใหม่กำลังรอเจ้า')}</h2><p>{t('Choose a technique to add to your deck.', 'เลือกวิชาใหม่หนึ่งใบเพื่อเพิ่มลงในสำรับ')}<span className="reward-gold"><Coins size={14} />+{state.rewardGold}</span></p><div className="reward-extras">{(state.rewardRelics || []).map(id => <button key={id} onClick={() => openArchive('relics', id)}><ItemArt kind="relic" id={id} size={28} /><span>{t('Relic acquired', 'ได้รับเครื่องราง')}: {t(RELICS[id]?.name, RELICS[id]?.nameTh)}</span></button>)}{state.rewardPotion && <div><ItemArt kind="potion" id={state.rewardPotion} size={28} /><span>{t('Potion acquired', 'ได้รับยา')}: {t(POTIONS[state.rewardPotion]?.name, POTIONS[state.rewardPotion]?.nameTh)}</span></div>}</div>{pendingPotion}<div className="reward-cards">{state.rewardCards.map(id => <Card key={id} instance={{ id, upgraded: state.rewardUpgraded }} lang={lang} onClick={() => send({ type: 'CHOOSE_REWARD', cardId: id })} />)}</div><button className="text-button" onClick={() => send({ type: 'SKIP_REWARD' })}>{t('Skip reward', 'ข้ามรางวัล')}<ArrowRight size={15} /></button></>}
        {state.phase === 'relic' && <><div className="eyebrow">{t('AN ACT CONQUERED · A GREATER POWER', 'พิชิตบทแห่งตำนาน · รับพลังใหม่')}</div><h2>{t('Carry a piece of the legend.', 'รับเครื่องรางแห่งตำนาน')}</h2><p>{t('Choose a permanent relic. Your vitality and energy have grown.', 'เลือกเครื่องรางถาวร พลังชีวิตและพลังงานของเจ้าเพิ่มขึ้นแล้ว')}</p>{pendingPotion}<div className="relic-choices">{(state.relicChoices || []).map(id => { const relic = RELICS[id]; if (!relic) return null; return <button className="relic-choice" key={id} onClick={() => send({ type: 'CHOOSE_RELIC', relicId: id })}><span className="relic-seal"><ItemArt kind="relic" id={id} size={64} /></span><small>{rarityLabel(relic.rarity, lang)}</small><h3>{lang === 'th' ? relic.nameTh : relic.name}</h3><p>{lang === 'th' ? relic.descriptionTh : relic.description}</p><span className="path-enter">{t('Claim this relic', 'รับเครื่องราง')}<ArrowRight size={14} /></span></button>; })}</div><div className="act-power-reward"><Heart size={14} />{state.maxHp} {t('MAX HEALTH', 'พลังชีวิตสูงสุด')}<span>◆</span><Zap size={14} />{state.maxEnergy} {t('ENERGY', 'พลังงาน')}</div></>}
        {state.phase === 'map' && <>{pendingPotion}<JourneyMap nodes={mapNodes} act={mapChoices.length ? getAct(mapChoices[0].floor) : act} state={state} availableIds={mapChoices.map(node => node.id)} onChoose={nodeId => send({ type: 'CHOOSE_NODE', nodeId })} lang={lang} readOnly={busy} /><button className="text-button" onClick={openMap}><Compass size={14} />{t('Explore all three acts', 'สำรวจทั้งสามบท')}</button></>}
        {state.phase === 'camp' && <><div className="eyebrow">{t('A MOMENT OF STILLNESS', 'ช่วงเวลาแห่งความสงบ')}</div><h2>{t('Rest beneath the stars.', 'พักกายใต้แสงดารา')}</h2><p>{t('The fire is warm. The road ahead is long.', 'ไออุ่นจากกองไฟ กับเส้นทางที่ยังอีกไกล')}</p><div className="path-choices"><button className="path-choice" onClick={() => send({ type: 'CAMP_HEAL' })}><Heart size={30} /><h3>{t('Rest & recover', 'พักฟื้น')}</h3><p>{t(`Restore ${Math.round(state.maxHp * .3)} health.`, `ฟื้นพลังชีวิต ${Math.round(state.maxHp * .3)} หน่วย`)}</p><span className="path-enter">{state.hp} → {Math.min(state.maxHp, state.hp + Math.round(state.maxHp * .3))} HP<ArrowRight size={15} /></span></button><button className="path-choice" onClick={() => setModal('upgrade')} disabled={!state.deck.some(c => !c.upgraded)}><Flame size={30} /><h3>{t('Refine your technique', 'ฝึกฝนวิชา')}</h3><p>{t('Permanently upgrade a card in your deck.', 'อัปเกรดไพ่หนึ่งใบในสำรับอย่างถาวร')}</p><span className="path-enter">{t('Choose a card', 'เลือกไพ่')}<ArrowRight size={15} /></span></button></div><button className="text-button" onClick={() => send({ type: 'LEAVE' })}>{t('Continue without resting', 'เดินทางต่อโดยไม่พัก')}<ArrowRight size={15} /></button></>}
        {state.phase === 'event' && <><div className="eyebrow">{t('AN ENCOUNTER WITH DESTINY', 'เมื่อโชคชะตาพานพบ')}</div><h2>{lang === 'th' ? state.event?.nameTh : state.event?.name}</h2><p className="event-description">{lang === 'th' ? state.event?.descriptionTh : state.event?.description}</p><div className="event-choices">{state.event?.choices.map(c => <button key={c.id} disabled={c.disabled} onClick={() => send({ type: 'EVENT_CHOICE', choiceId: c.id })}><div><strong>{lang === 'th' ? c.nameTh : c.name}</strong><span>{lang === 'th' ? c.descriptionTh : c.description}</span></div><ArrowRight size={18} /></button>)}</div></>}
        {state.phase === 'shop' && <><div className="eyebrow">{t('TREASURES FOR THE ROAD', 'ขุมทรัพย์แห่งการเดินทาง')}</div><h2>{t('The Moonlit Bazaar', 'ตลาดจันทรา')}</h2><p>{t('A rare technique may turn the tide.', 'วิชาหายากอาจพลิกชะตาการต่อสู้')}<span className="reward-gold"><Coins size={14} />{state.gold}</span></p><div className="shop-cards">{state.shopItems.map(item => <div className="shop-item" key={item.cardId}><Card instance={item.cardId} lang={lang} disabled={item.sold || state.gold < item.price} onClick={() => send({ type: 'BUY_CARD', cardId: item.cardId })} /><span>{item.sold ? <><Check size={15} />{t('Acquired', 'ซื้อแล้ว')}</> : <><Coins size={14} />{item.price} {t('gold', 'ทอง')}</>}</span></div>)}</div><MerchantExtras state={state} relics={RELICS} potions={POTIONS} onAction={send} onRemove={() => setModal('remove')} lang={lang} /><button className="gold-button" onClick={() => send({ type: 'LEAVE' })}>{t('Continue the journey', 'เดินทางต่อ')}<ArrowRight size={16} /></button></>}
        {['victory', 'defeat'].includes(state.phase) && <><div className="eyebrow">{state.phase === 'victory' ? t('A LEGEND IS WRITTEN', 'ตำนานได้ถูกจารึก') : t('EVERY LEGEND BEGINS AGAIN', 'ทุกตำนานเริ่มต้นใหม่ได้')}</div><h2>{state.phase === 'victory' ? t('The dawn is yours.', 'รุ่งอรุณเป็นของเจ้า') : t('Your story is not over.', 'เรื่องราวของเจ้ายังไม่จบ')}</h2><p>{state.phase === 'victory' ? t('The Tenfold King has fallen. Himmapan remembers your name.', 'ราชาทศพักตร์พ่ายแพ้แล้ว หิมพานต์จะจดจำนามของเจ้า') : t('Take what you have learned into a new journey.', 'นำสิ่งที่ได้เรียนรู้ไปสู่การเดินทางครั้งใหม่')}</p><div className="run-results"><span><strong>{state.floor}</strong>{t('FLOORS REACHED', 'ชั้นที่ไปถึง')}</span><span><strong>{state.stats.battlesWon}</strong>{t('BATTLES WON', 'ชัยชนะ')}</span><span><strong>{state.stats.cardsPlayed}</strong>{t('CARDS PLAYED', 'ไพ่ที่ใช้')}</span></div><button className="gold-button" onClick={restart}><RotateCcw size={16} />{practiceMode ? t('Test another stage', 'ทดสอบด่านอื่น') : t('Begin a new legend', 'เริ่มตำนานบทใหม่')}</button><button className="text-button" onClick={() => openArchive('history')}>{t('View run history', 'ดูบันทึกการเดินทาง')}<BookOpen size={15} /></button></>}
      </div>}
    </section>
    {battle && <section className="hand-area" aria-label="Your hand">
      <div className={`hand-topline combat-readout ${activeForecast ? 'has-forecast' : ''} ${tutorialVisible && !activeForecast ? 'has-tutorial' : ''}`}><div className="hand-reading">{activeForecast ? <CombatForecast preview={activeForecast} card={forecastCard} lang={lang} onCancel={() => { setArmed(null); setArmedPotion(null); setPeekCard(null); }} /> : tutorialVisible ? <BattleTutorial step={tutorialStep} lang={lang} onNext={step => step > 3 ? finishTutorial() : setTutorialStep(step)} onDismiss={finishTutorial} /> : <p>{enemyTurn ? t('The enemy makes its move…', 'ศัตรูกำลังลงมือ…') : t('Select a card · Hold or press I to inspect', 'เลือกไพ่ · กดค้างหรือปุ่ม I เพื่อดูไพ่')}</p>}</div><button type="button" className="inspect-hand" onClick={() => inspectCard(state.hand[previewIndex ?? 0])} disabled={busy || !state.hand.length} aria-label={t('Inspect a card in your hand', 'ดูรายละเอียดไพ่ในมือ')}><BookOpen size={16} /><span>{t('Inspect', 'ดูไพ่')}</span></button></div>
      <div className="hand-layout"><button className="pile draw-pile" onClick={() => openDeck('draw')} aria-label={`Draw pile: ${state.drawPile.length} cards`}><span className="card-back"><span>✥</span></span><b>{state.drawPile.length}</b><small>{t('DRAW PILE', 'กองจั่ว')}</small></button>
        <div className={`card-hand ${state.hand.length > 6 ? 'many-cards' : ''}`}>{state.hand.map((c, index) => <Card key={c.uid} instance={c} lang={lang} selected={armed === index} disabled={busy || getCard(c).cost > state.energy} onClick={() => chooseCard(index)} index={index} onPeek={setPeekCard} />)}{state.hand.length === 0 && <div className="empty-hand"><Wind /><p>{t('A breath between techniques.', 'พักหายใจระหว่างวิชา')}</p><small>{enemyTurn ? t('Your next hand is on its way.', 'ไพ่ชุดใหม่กำลังมา') : t('End your turn to draw a new hand.', 'จบเทิร์นเพื่อจั่วไพ่ชุดใหม่')}</small></div>}</div>
        <button className="pile discard-pile" onClick={() => openDeck('discard')} aria-label={`Discard pile: ${state.discard.length} cards`}><span className="card-back"><Layers size={25} /></span><b>{state.discard.length}</b><small>{t('DISCARD', 'กองทิ้ง')}</small></button></div>
    </section>}
    <footer className="game-footer"><div className="energy-display"><span className="energy-orb"><Zap size={19} fill="currentColor" /></span><strong>{battle ? state.energy : '—'}<i> / {state.maxEnergy}</i></strong><div><span>{t('ENERGY', 'พลังงาน')}</span><small>{t('Refills each turn', 'ฟื้นฟูทุกเทิร์น')}</small></div></div><PotionBelt potions={state.potions} definitions={POTIONS} onSelect={inspectPotion} busy={busy} lang={lang} /><div className="footer-actions"><button className="help-button" onClick={() => { audioManager.play('click'); setModal('help'); }} aria-label="How to play"><HelpCircle size={18} /></button>{battle ? <button className="end-turn gold-button" onClick={endTurn} disabled={busy}>{enemyTurn ? t('Enemy turn…', 'เทิร์นศัตรู…') : t('End turn', 'จบเทิร์น')}<ArrowRight size={17} /><kbd>E</kbd></button> : <span className="autosave"><Check size={12} />{practiceMode ? t('Practice run', 'การทดสอบ') : t('Journey saved', 'บันทึกแล้ว')}</span>}</div></footer>
    {toast && <div className="toast" role="status"><Sparkles size={16} />{toast}</div>}
    <span className="sr-only" role="status" aria-live="polite">{state.log.at(-1)}</span>
    </>}

    {modal === 'status' && statusDetail && <Modal title={t(STATUS_RULES[statusDetail.id]?.name, STATUS_RULES[statusDetail.id]?.nameTh)} eyebrow={t('UNDERSTAND THE BATTLE', 'เข้าใจการต่อสู้')} onClose={() => setModal(statusReturn)}><StatusExplanation rule={STATUS_RULES[statusDetail.id]} amount={statusDetail.amount} lang={lang} /></Modal>}
    {modal === 'card-inspect' && inspectedDefinition && <Modal title={t(inspectedDefinition.name, inspectedDefinition.nameTh)} eyebrow={t('TECHNIQUE DETAILS', 'รายละเอียดวิชา')} onClose={() => setModal(null)} wide><div className="card-inspection"><Card instance={inspectedCard.instance} lang={lang} heroClass={inspectedCard.heroClass} /><div className="card-inspection-rules"><span className="eyebrow">{t('EVERY WORD OF YOUR TECHNIQUE', 'ทุกถ้อยคำแห่งวิชา')}</span><p>{t(inspectedDefinition.description, inspectedDefinition.descriptionTh)}</p><div className="inspection-keywords">{Object.entries(STATUS_RULES).filter(([id]) => inspectedDefinition[id] || id === 'block' && inspectedDefinition.damagePerBlock).map(([id, rule]) => <button type="button" key={id} onClick={() => inspectStatus(id, null)}>{t(rule.name, rule.nameTh)}<HelpCircle size={12} /></button>)}</div>{inspectedForecast?.valid && <CombatForecast preview={inspectedForecast} card={inspectedDefinition} lang={lang} />}<p className="inspection-hint">{t('Hold a card, right-click, or focus it and press I to inspect. Inspection never spends Energy.', 'กดไพ่ค้าง คลิกขวา หรือโฟกัสแล้วกด I เพื่อดูไพ่ การดูไพ่ไม่ใช้พลังงาน')}</p>{inspectedHandIndex >= 0 && <button className="gold-button" disabled={busy || inspectedDefinition.cost > state.energy} onClick={() => { setModal(null); chooseCard(inspectedHandIndex, true); }}>{inspectedDefinition.target === 'enemy' ? t('Select this technique', 'เลือกวิชานี้') : t('Play this technique', 'ใช้วิชานี้')}<ArrowRight size={16} /></button>}</div></div></Modal>}
    {modal === 'intent' && intentEnemy && detailIntent && <Modal title={t(intentEnemy.name, intentEnemy.nameTh)} eyebrow={t('READ THE ENEMY', 'อ่านเจตนาศัตรู')} onClose={() => setModal(null)}><div className="intent-explanation"><Swords size={34} /><h3>{t(detailIntent.name || detailIntent.label, detailIntent.nameTh || detailIntent.labelTh)}</h3><p>{t(detailIntent.label, detailIntent.labelTh)}</p>{detailIntent.damage > 0 && <p>{t(`${detailIntent.damage} damage per hit × ${detailIntent.hits || 1} hit${detailIntent.hits > 1 ? 's' : ''}, before your Block.`, `สร้างความเสียหายครั้งละ ${detailIntent.damage} จำนวน ${detailIntent.hits || 1} ครั้ง ก่อนหักเกราะของเจ้า`)}</p>}{detailIntent.description && <p>{t(detailIntent.description, detailIntent.descriptionTh)}</p>}{bossInfo && <div className="intent-counterplay"><strong>{t(bossInfo.label, bossInfo.labelTh)}</strong><p>{t(bossInfo.counterplay, bossInfo.counterplayTh)}</p></div>}<button className="text-button" onClick={() => setModal('turn-preview')}>{t('See the full enemy turn', 'ดูเทิร์นศัตรูทั้งหมด')}<ArrowRight size={14} /></button><button className="text-button" onClick={() => openArchive('enemies', intentEnemy.id)}>{t('Read in the bestiary', 'อ่านในทำเนียบศัตรู')}<BookOpen size={14} /></button></div></Modal>}
    {modal === 'turn-preview' && turnForecast?.valid && <Modal title={t('If you end your turn now…', 'ถ้าเจ้าจบเทิร์นตอนนี้…')} eyebrow={t('EXACT ENEMY TURN FORECAST', 'คาดการณ์เทิร์นศัตรูตามกติกาจริง')} onClose={() => setModal(null)}><div className="turn-forecast-total"><span><Heart size={20} />−{turnForecast.damage} HP</span><span><Shield size={20} />{turnForecast.blocked} {t('absorbed', 'รับไว้')}</span></div><p className="modal-description">{t(`You will finish the turn with ${turnForecast.hpAfter} HP. Burn resolves before enemy actions.`, `เจ้าจะเหลือชีวิต ${turnForecast.hpAfter} หน่วย ไฟเผาไหม้ทำงานก่อนศัตรูลงมือ`)}</p><div className="turn-forecast-list">{turnForecast.sequence.map((step, index) => { const enemy = state.enemies.find(candidate => candidate.uid === step.uid); return <article key={`${step.uid}-${index}`}><strong>{t(enemy?.name || 'Enemy', enemy?.nameTh || 'ศัตรู')}</strong><span>{step.type === 'burn' ? t(`Loses ${step.damage} HP to Burn`, `ชีวิตลด ${step.damage} จากเผาไหม้`) : step.damage || step.blocked ? t(`${step.damage} HP damage · ${step.blocked} Block absorbed`, `ชีวิตลด ${step.damage} · เกราะรับ ${step.blocked}`) : step.heal ? t(`Restores ${step.heal} HP`, `ฟื้นชีวิต ${step.heal}`) : step.weak || step.vulnerable ? t('Applies a debuff', 'ทำให้ติดสถานะ') : step.block ? t(`Gains ${step.block} Block`, `ได้รับเกราะ ${step.block}`) : t('Prepares its next move', 'เตรียมการกระทำถัดไป')}</span></article>; })}</div><p className="modal-description">{t('This forecast updates whenever you play a card or use a potion.', 'คาดการณ์จะเปลี่ยนเมื่อใช้ไพ่หรือยา')}</p></Modal>}
    {modal === 'player-access' && accessRequest && <Modal title={accessRequest.next === 'account' ? t('Player account', 'บัญชีผู้เล่น') : t('Choose how to play', 'เลือกวิธีเข้าเล่น')} eyebrow={false} className="player-access-modal" onClose={closePlayerAccess}>
      <PlayerAccess lang={lang} onAccess={accessRequest.next === 'account' ? undefined : resumePlayerAction} onSessionMissing={lockPlayerAccess} />
    </Modal>}
    {modal === 'solo-practice' && <Modal title={t('Solo stage testing', 'ทดสอบด่านผู้เล่นคนเดียว')} eyebrow={t('Administrator access', 'สิทธิ์ผู้ดูแล')} onClose={closePracticeMenu}><SoloPracticePicker lang={lang} floor={state.floor} classId={state.classId} difficulty={state.difficulty} onStart={run => beginRun(run, false)} onPlayerAccessRequired={lockPlayerAccess} /></Modal>}
    {modal === 'menu' && <GameMenu lang={lang} state={state} hasProgress={hasProgress} outfits={outfits} hasSpotifyPlayer={musicSource === 'spotify' && spotifyPlayerActive && Boolean(getSpotifyEmbedUrl(spotifyChoice))} onContinue={() => requestPlayerAccess('continue')} onNew={openLegends} onCoop={() => window.location.assign('/coop')} onWardrobe={() => openWardrobe()} wardrobeButtonRef={wardrobeButtonRef} onPractice={practiceAdmin ? () => window.location.assign('/practice') : undefined} onCompendium={() => openArchive()} onTimeline={() => openArchive('timeline')} onAccount={() => requestPlayerAccess('account')} onSettings={openSettings} onMusic={openMusic} />}
    {wardrobeDialog}
    {modal === 'music' && <Modal title={t('Choose your soundtrack', 'เลือกเพลงประกอบการเดินทาง')} eyebrow={t('MUSIC', 'เสียงดนตรี')} onClose={() => setModal(musicReturn || (hasProgress ? null : 'menu'))}><MusicSettings lang={lang} source={musicSource} choice={spotifyChoice} onSourceChange={changeMusicSource} onChoiceChange={loadSpotifyChoice} /><button className="gold-button music-done" onClick={() => setModal(musicReturn || (hasProgress ? null : 'menu'))}>{t('Done', 'เสร็จสิ้น')}<Check size={16} /></button></Modal>}
    {archiveDialogs}
    {modal === 'potion' && inspectedPotion && <Modal title={t(inspectedPotion.name, inspectedPotion.nameTh)} eyebrow={t('BOTTLED BLESSING · NO ENERGY COST', 'พรในขวด · ไม่ใช้พลังงาน')} onClose={() => setModal(null)}><div className="potion-detail"><ItemArt kind="potion" id={inspectedPotion.id} size={88} /><p>{t(inspectedPotion.description, inspectedPotion.descriptionTh)}</p><small>{t('Consumed when used. You can carry three potions.', 'ใช้แล้วหมดไป พกยาได้สามขวด')}</small><div className="potion-detail-actions"><button className="gold-button" disabled={!canUsePotion} onClick={() => preparePotion(potionSlot)}>{inspectedPotion.target === 'enemy' ? t('Choose a target', 'เลือกเป้าหมาย') : t('Drink potion', 'ดื่มยา')}<ArrowRight size={16} /></button><button className="text-button" disabled={busy} onClick={() => { send({ type: 'DISCARD_POTION', slot: potionSlot }); setModal(null); }}>{t('Discard potion', 'ทิ้งยา')}</button></div>{!canUsePotion && <p className="modal-description">{inspectedPotion.heal && state.hp >= state.maxHp ? t('Your health is already full.', 'พลังชีวิตของเจ้าเต็มแล้ว') : t('Use this potion during your next battle.', 'ใช้ยานี้ระหว่างการต่อสู้ครั้งถัดไป')}</p>}</div></Modal>}
    {modal === 'remove' && <Modal title={t('A sharper, lighter deck', 'สำรับที่กระชับและเฉียบคม')} eyebrow={t('REMOVE ONE CARD', 'นำไพ่หนึ่งใบออก')} onClose={() => setModal(null)} wide><p className="modal-description">{t(`Choose a card to permanently remove for ${state.removalPrice} gold.`, `เลือกไพ่เพื่อนำออกอย่างถาวร ใช้ทอง ${state.removalPrice} เหรียญ`)} <Coins size={14} /> {state.gold}</p><div className="deck-grid">{state.deck.map(card => <Card key={card.uid} instance={card} lang={lang} compact disabled={busy || state.deck.length <= 5 || state.gold < state.removalPrice || state.shopRemovalUsed} onClick={() => { send({ type: 'REMOVE_CARD', cardUid: card.uid }); setModal(null); notify(t('Your deck feels a little sharper.', 'สำรับของเจ้าเฉียบคมขึ้นแล้ว')); }} />)}</div></Modal>}
    {modal === 'classes' && <Modal title={t('Choose your legend', 'เลือกตำนานของเจ้า')} eyebrow={t('FIVE LEGENDS · ONE ODYSSEY', 'ห้าตำนาน · หนึ่งมหากาพย์')} onClose={() => setModal(legendReturn || (hasProgress ? null : 'menu'))} wide><LegendRoster lang={lang} selected={legendChoice} onSelect={setLegendChoice} onStart={startLegend} onBrowse={openLibrary} onWardrobe={openWardrobe} outfits={outfits} hasProgress={hasProgress} renderCard={renderTechnique}><div className="seed-settings"><h3>{t('Shape your journey', 'กำหนดการเดินทาง')}</h3><div className="difficulty-options" role="group" aria-label={t('Difficulty', 'ระดับความยาก')}>{Object.values(DIFFICULTIES).map(entry => <button key={entry.id} aria-pressed={difficulty === entry.id} onClick={() => { audioManager.play('click'); setDifficulty(entry.id); }}><strong>{t(entry.name, entry.nameTh)}</strong><small>{t(entry.description, entry.descriptionTh)}</small></button>)}</div><label className="seed-input">{t('Journey seed', 'รหัสเส้นทาง')}<input value={seedText} onChange={event => setSeedText(event.target.value)} maxLength={80} placeholder={t('Random adventure', 'สุ่มการเดินทาง')} /><small>{t('Use the same seed, legend, difficulty and choices to replay a journey.', 'ใช้รหัส ตัวละคร ระดับความยาก และทางเลือกเดิมเพื่อเล่นซ้ำ')}</small></label></div></LegendRoster></Modal>}
    {modal === 'deck' && <Modal title={t('Your arsenal of legends', 'สำรับวิชาแห่งตำนาน')} onClose={() => setModal(null)} wide><div className="modal-tabs">{[['deck', 'Full deck', 'สำรับทั้งหมด'], ['draw', 'Draw pile', 'กองจั่ว'], ['discard', 'Discard', 'กองทิ้ง'], ['exhaust', 'Exhausted', 'ไพ่พัก']].map(([id, en, th]) => <button key={id} className={deckTab === id ? 'active' : ''} onClick={() => { audioManager.play('click'); setDeckTab(id); }}>{t(en, th)}<span>{(id === 'draw' ? state.drawPile : id === 'discard' ? state.discard : id === 'exhaust' ? state.exhaust : state.deck).length}</span></button>)}</div><p className="modal-description">{deckTab === 'draw' ? t('Your remaining cards, shown in no particular draw order.', 'ไพ่ที่เหลือในกองจั่ว ไม่ได้เรียงตามลำดับการจั่ว') : t('Inspect a technique and plan your next move.', 'สำรวจวิชาและวางแผนการเดินครั้งต่อไป')}</p><div className="deck-grid">{pileCards.map(c => <Card key={c.uid} instance={c} lang={lang} compact />)}</div>{!pileCards.length && <div className="empty-pile"><Layers /><p>{t('No cards in this pile yet.', 'ยังไม่มีไพ่ในกองนี้')}</p></div>}</Modal>}
    {modal === 'map' && <Modal title={t('An odyssey in three acts', 'มหากาพย์แห่งสามบท')} eyebrow={t('30 STAGES · YOUR JOURNEY', '30 ด่าน · การเดินทางของเจ้า')} onClose={() => setModal(null)} wide>
      <div className="region-tabs">{ACTS.map(region => <button key={region.id} className={mapAct === region.id ? 'selected' : ''} onClick={() => { audioManager.play('click'); setMapAct(region.id); }} style={{ '--region-art': `url('/art/pixel/${region.background}')` }}><span>{t('ACT', 'บทที่')} {region.id}<small>{region.startFloor}–{region.endFloor}</small></span><strong>{lang === 'th' ? region.nameTh : region.name}</strong>{state.floor > region.endFloor && <Check size={15} />}</button>)}</div>
      <p className="modal-description">{lang === 'th' ? mapRegion.subtitleTh : mapRegion.subtitle}</p><JourneyMap nodes={mapNodes} act={mapRegion} state={state} availableIds={mapChoices.map(node => node.id)} lang={lang} readOnly={busy || state.phase !== 'map'} onChoose={nodeId => { send({ type: 'CHOOSE_NODE', nodeId }); setModal(null); }} /></Modal>}
    {modal === 'help' && <Modal title={t('Write your own legend.', 'จารึกตำนานของเจ้า')} eyebrow={t('HOW TO PLAY', 'วิธีเล่น')} onClose={() => setModal(null)}><div className="help-steps"><div><Zap /><p><strong>{t('Spend your energy wisely', 'ใช้พลังงานอย่างชาญฉลาด')}</strong>{t('Start with 3 energy each turn. Defeating act bosses increases it. The number on a card is its cost.', 'เริ่มต้นด้วยพลังงาน 3 หน่วยต่อเทิร์น พิชิตบอสท้ายบทเพื่อเพิ่มพลังงาน ตัวเลขบนไพ่คือต้นทุน')}</p></div><div><Swords /><p><strong>{t('Choose a card, then a target', 'เลือกไพ่ แล้วเลือกเป้าหมาย')}</strong>{t('Cards that target an enemy ask you to choose one. Self-targeted techniques resolve immediately.', 'ไพ่ที่เลือกเป้าหมายศัตรูต้องคลิกศัตรูก่อน วิชาที่ใช้กับตนเองจะทำงานทันที')}</p></div><div><Shield /><p><strong>{t('Read the enemy’s intentions', 'อ่านเจตนาของศัตรู')}</strong>{t('The badge above an enemy shows its next action. Block absorbs damage and expires at the start of your next turn.', 'ป้ายเหนือศัตรูบอกการกระทำถัดไป เกราะดูดซับความเสียหายและหายไปเมื่อเริ่มเทิร์นถัดไป')}</p></div><div><Compass /><p><strong>{t('Build a deck. Choose a path.', 'สร้างสำรับ เลือกเส้นทาง')}</strong>{t('Follow connected trails through 30 floors. Elites and treasure grant relics; shops sell supplies and remove cards. Potions cost no Energy. Defeat act bosses for more Energy. Progress saves on this device.', 'เลือกเส้นทางที่เชื่อมต่อกันผ่าน 30 ชั้น รับเครื่องรางจากศัตรูชั้นสูงและสมบัติ ร้านค้าขายของและนำไพ่ออก ใช้ยาไม่เสียพลังงาน พิชิตบอสเพื่อเพิ่มพลังงาน บันทึกอัตโนมัติบนอุปกรณ์นี้')}</p></div></div><div className="keyboard-guide"><kbd>1–5</kbd>{t('Select card', 'เลือกไพ่')}<kbd>Enter</kbd>{t('First target', 'เป้าหมายแรก')}<kbd>E</kbd>{t('End turn', 'จบเทิร์น')}</div><button className="gold-button" onClick={() => setModal(null)}>{t('My legend begins', 'เริ่มตำนานของข้า')}<ArrowRight size={16} /></button></Modal>}
    {modal === 'log' && <Modal title={t('Echoes of the battle', 'เสียงสะท้อนแห่งการต่อสู้')} eyebrow={t('BATTLE LOG', 'บันทึกการต่อสู้')} onClose={() => setModal(null)}><div className="battle-log">{state.log.slice().reverse().map((entry, i) => <p key={i}><span>✦</span>{entry}</p>)}</div></Modal>}
    {modal === 'upgrade' && <Modal title={t('Perfect your technique', 'ฝึกวิชาให้สมบูรณ์')} eyebrow={t('SELECT A CARD TO UPGRADE', 'เลือกไพ่เพื่ออัปเกรด')} onClose={() => setModal(null)} wide><p className="modal-description">{t('Each card below shows the stronger technique you will receive.', 'ไพ่ด้านล่างแสดงวิชาที่แข็งแกร่งขึ้นหลังอัปเกรด')}</p><div className="deck-grid">{state.deck.filter(c => !c.upgraded).map(c => <Card key={c.uid} instance={{ ...c, upgraded: true }} lang={lang} compact onClick={() => { send({ type: 'CAMP_UPGRADE', cardUid: c.uid }); setModal(null); }} />)}</div></Modal>}
    {modal === 'settings' && <Modal title={t('A journey of your own', 'การเดินทางในแบบของเจ้า')} eyebrow={t('SETTINGS', 'การตั้งค่า')} onClose={() => setModal(settingsReturn || (hasProgress ? null : 'menu'))}><div className="settings-row"><span>{t('Language', 'ภาษา')}</span><button onClick={() => { audioManager.play('click'); setLang(lang === 'en' ? 'th' : 'en'); }}>{lang === 'en' ? 'English → ไทย' : 'ไทย → English'}</button></div><div className="settings-row"><span>{t('Audio', 'เสียงทั้งหมด')}</span><button onClick={toggleMute} aria-pressed={muted} aria-label={muted ? t('Unmute audio', 'เปิดเสียงทั้งหมด') : t('Mute audio', 'ปิดเสียงทั้งหมด')}>{muted ? <VolumeX size={14} /> : <Volume2 size={14} />}{muted ? t('Muted', 'ปิดเสียง') : t('On', 'เปิด')}</button></div>
      <MusicSettings lang={lang} source={musicSource} choice={spotifyChoice} onSourceChange={changeMusicSource} onChoiceChange={loadSpotifyChoice} />
      <div className={`audio-settings ${muted ? 'is-muted' : ''}`}>
        {musicSource === 'original' && <div className="audio-volume-row"><label htmlFor="music-volume">{t('Music', 'เสียงดนตรี')}<span>{t('The score follows your journey', 'ดนตรีเปลี่ยนตามการเดินทาง')}</span></label><output htmlFor="music-volume">{Math.round(musicVolume * 100)}%</output><input id="music-volume" type="range" min="0" max="100" step="1" value={Math.round(musicVolume * 100)} onChange={event => changeVolume('music', event.target.value)} aria-label={t('Music volume', 'ระดับเสียงดนตรี')} aria-valuetext={`${Math.round(musicVolume * 100)}%`} style={{ '--volume': `${Math.round(musicVolume * 100)}%` }} /></div>}
        <div className="audio-volume-row"><label htmlFor="sfx-volume">{t('Sound effects', 'เสียงเอฟเฟกต์')}<span>{t('Combat, cards & discoveries', 'การต่อสู้ ไพ่ และการค้นพบ')}</span></label><output htmlFor="sfx-volume">{Math.round(sfxVolume * 100)}%</output><input id="sfx-volume" type="range" min="0" max="100" step="1" value={Math.round(sfxVolume * 100)} onChange={event => changeVolume('sfx', event.target.value)} onPointerUp={() => audioManager.play('click')} onKeyUp={event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) audioManager.play('click'); }} aria-label={t('Sound effects volume', 'ระดับเสียงเอฟเฟกต์')} aria-valuetext={`${Math.round(sfxVolume * 100)}%`} style={{ '--volume': `${Math.round(sfxVolume * 100)}%` }} /></div>
        {muted && <p className="audio-muted-note"><VolumeX size={12} />{t('Audio is muted. Your levels are saved for when you turn it on.', 'ปิดเสียงอยู่ ระดับเสียงที่ตั้งไว้จะใช้เมื่อเปิดเสียงอีกครั้ง')}</p>}
      </div><div className="settings-row"><span>{t('Motion effects', 'เอฟเฟกต์การเคลื่อนไหว')}</span><button disabled={systemReducedMotion} onClick={() => { audioManager.play('click'); setReducedMotion(!reducedMotion); }}>{systemReducedMotion ? t('System: reduced', 'ตามระบบ: ลดการเคลื่อนไหว') : reducedMotion ? t('Reduced', 'ลดการเคลื่อนไหว') : t('Full', 'เต็มรูปแบบ')}</button></div><button className="text-button" disabled={!gameActive || !battle} onClick={replayTutorial}><HelpCircle size={15} />{t('Replay battle tutorial', 'ทบทวนวิธีต่อสู้')}</button><p className="save-note"><Check size={14} />{practiceMode ? t('Practice progress stays in this session.', 'ความคืบหน้าการทดสอบอยู่ในเซสชันนี้') : t('Your progress saves automatically in this browser.', 'ความคืบหน้าจะบันทึกอัตโนมัติในเบราว์เซอร์นี้')}</p><button className="text-button" onClick={openMainMenu}><Compass size={15} />{practiceMode ? t('Test stages', 'ทดสอบด่าน') : t('Return to main menu', 'กลับหน้าหลัก')}</button><div className="settings-row admin-access"><span>{t('Administrator access', 'สิทธิ์ผู้ดูแล')}</span><a target="_top" href={practiceAdmin ? '/signout-with-chatgpt?return_to=%2F' : '/signin-with-chatgpt?return_to=%2F'}>{practiceAdmin ? t('Admin sign-out', 'ออกจากระบบผู้ดูแล') : t('Admin sign-in', 'เข้าสู่ระบบผู้ดูแล')}</a></div>{!practiceMode && <div className="restart-zone"><h3>{t('A fresh beginning', 'การเริ่มต้นใหม่')}</h3><p>{t('Starting a new journey replaces your current run.', 'การเริ่มเดินทางใหม่จะลบการเดินทางปัจจุบัน')}</p><button className="text-button" onClick={restart}><RotateCcw size={15} />{t('Start a new journey', 'เริ่มการเดินทางใหม่')}</button></div>}</Modal>}
    {modal === 'about' && <Modal title="TALEBREAKERS" eyebrow="LEGENDS REAWAKENED" onClose={() => setModal(null)}><p className="about-thai">วรรณคดี · ตำนานบทใหม่</p><p className="modal-description">{t('A pixel art deck-building odyssey inspired by Thai literature. Five playable legends, 150 original techniques, thirty stages, and ancient relics. Shape a legend of your own.', 'เกมผจญภัยสร้างสำรับไพ่จากแรงบันดาลใจแห่งวรรณคดีไทย ห้าตัวละคร 150 วิชาต้นฉบับ สามสิบด่าน และเครื่องรางโบราณ จารึกตำนานในแบบของเจ้า')}</p><div className="about-divider">✦</div><p className="art-note">{t('Original AI-generated pixel art, directed toward a detailed 16-bit Thai fantasy style. Gameplay and this story are original adaptations.', 'ภาพพิกเซลสร้างด้วย AI ในแนวแฟนตาซีไทย 16 บิต ระบบการเล่นและเนื้อเรื่องเป็นการดัดแปลงขึ้นใหม่')}</p><button className="gold-button" onClick={() => { audioManager.play('click'); setModal('help'); }}>{t('Discover the game', 'ทำความรู้จักเกม')}<ArrowRight size={16} /></button></Modal>}
  </main></CardInspectionContext.Provider></ActiveLegendContext.Provider>;
}
