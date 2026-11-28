"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, Clock3, Coins, Compass, Crown, Flag, FlaskConical, Heart, Layers, Music2, Play, RotateCcw, ScrollText, Settings2, Shield, Shirt, Skull, Sparkles, Swords, UserRound, UsersRound } from 'lucide-react';
import { ACTS, CARDS, CLASSES, MAX_FLOORS, POTIONS, RELICS, getAct, getCard, getClass, getDifficulty } from '../src/game/engine';
import { formatPlaytime } from '../src/game/archive';
import GameSelect from './game-select';
import HeroPortrait, { heroImage } from './hero-portrait';
import { ItemArt } from './item-art';

const text = (lang, en, th) => lang === 'th' ? th : en;
const count = value => Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
const terminal = phase => phase === 'victory' || phase === 'defeat';

export function GameMenu({ lang, state, hasProgress, outfits = {}, onContinue, onNew, onCoop, onWardrobe, wardrobeButtonRef, onPractice, onCompendium, onTimeline, onAccount, onSettings, onMusic, hasSpotifyPlayer = false }) {
  const t = (en, th) => text(lang, en, th);
  const canContinue = Boolean(hasProgress && state && !terminal(state.phase));
  const hero = getClass(state?.classId);
  const act = getAct(state || 1);
  const difficulty = getDifficulty(state?.difficulty);
  const heroes = ['rama', 'phaen', 'hanuman', 'aphai', 'phisuea'].map(id => CLASSES[id]);
  const menu = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const panel = menu.current;
    const getPlayer = () => hasSpotifyPlayer ? document.getElementById('spotify-player-region') : null;
    const inScope = element => panel?.contains(element) || getPlayer()?.contains(element);
    const focusable = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),iframe,[tabindex="0"]';
    function getControls() {
      const controls = [...(panel?.querySelectorAll(focusable) || []), ...(getPlayer()?.querySelectorAll(focusable) || [])]
        .filter(element => element.getClientRects().length > 0);
      // The persistent player precedes the menu in the document. Respect that
      // order while skipping the game controls between the two owned regions.
      return controls.sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1);
    }
    panel?.querySelector('.menu-primary')?.focus({ preventScroll: true });
    function focusKey(event) {
      if (event.key !== 'Tab') return;
      const buttons = getControls();
      if (!buttons.length) return;
      if (hasSpotifyPlayer) {
        // Events within the cross-origin iframe stay in its own document. On
        // this page, explicitly advance between the menu and player controls.
        const index = buttons.indexOf(document.activeElement);
        const next = index < 0 ? (event.shiftKey ? buttons.length - 1 : 0)
          : (index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
        event.preventDefault();
        buttons[next].focus({ preventScroll: true });
        return;
      }
      const first = buttons[0]; const last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    }
    function keepFocus(event) {
      if (!hasSpotifyPlayer || inScope(event.target)) return;
      // Native focus can leave an iframe without a key event in this document.
      // Keep that transition from reaching the game behind the menu.
      (panel?.querySelector('.menu-primary') || getControls()[0])?.focus({ preventScroll: true });
    }
    document.addEventListener('keydown', focusKey);
    document.addEventListener('focusin', keepFocus);
    return () => {
      document.removeEventListener('keydown', focusKey);
      document.removeEventListener('focusin', keepFocus);
      if (panel?.contains(document.activeElement) && previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [hasSpotifyPlayer]);

  return <section ref={menu} role="dialog" aria-modal="true" aria-owns={hasSpotifyPlayer ? 'spotify-player-region' : undefined} aria-labelledby="wanakhadi-menu-title" className={`game-menu ${lang === 'th' ? 'menu-thai' : ''}`}>
    <div className="menu-world" aria-hidden="true" />
    <div className="menu-screen-grain" aria-hidden="true" />
    <header className="menu-masthead">
      <span className="menu-edition"><BookOpen size={16} />{t('A THAI LITERARY ADVENTURE', 'การผจญภัยในโลกวรรณคดีไทย')}</span>
      <div className="menu-quick-settings">
        <button className="menu-settings-shortcut" onClick={onAccount} aria-label={t('Player account', 'บัญชีผู้เล่น')}><UserRound size={19} /><span>{t('Account', 'บัญชี')}</span></button>
        <button className="menu-settings-shortcut" onClick={onMusic} aria-label={t('Choose music', 'เลือกเพลง')}><Music2 size={19} /><span>{t('Music', 'เพลง')}</span></button>
        <button className="menu-settings-shortcut" onClick={onSettings} aria-label={t('Settings', 'ตั้งค่า')}><Settings2 size={19} /><span>{t('Settings', 'ตั้งค่า')}</span></button>
      </div>
    </header>

    <div className="menu-content">
      <div className="legend-menu-actions">
        <div className="menu-title-block">
          <span className="menu-title-ornament" aria-hidden="true">◆ ━━━━━ ◆ ━━━━━ ◆</span>
          <h1 id="wanakhadi-menu-title">TALEBREAKERS</h1>
          <p className="menu-subtitle">{t('LEGENDS REAWAKENED', 'ปลุกตำนานบทใหม่')}</p>
          <p className="menu-introduction">{t('Choose your legend. Forge your deck. Follow a new path through the stories of Thailand.', 'เลือกตัวละคร สร้างสำรับวิชา และออกเดินทางบนเส้นทางใหม่ในโลกแห่งวรรณคดีไทย')}</p>
        </div>

        {canContinue && <section className="menu-save" aria-label={t('Saved journey', 'การเดินทางที่บันทึกไว้')} style={{ '--menu-hero-color': hero.color }}>
          <div className="menu-save-portrait"><HeroPortrait classId={hero.id} outfit={outfits[hero.id]} /></div>
          <div className="menu-save-info">
            <span className="menu-small-label">{t('YOUR JOURNEY AWAITS', 'การเดินทางยังรอเจ้า')}</span>
            <h2>{lang === 'th' ? hero.nameTh : hero.name}</h2>
            <p>{t('Act', 'บทที่')} {act.id} · {lang === 'th' ? act.nameTh : act.name}</p>
            <div className="menu-save-stats"><span><Compass size={13} />{count(state.floor)} / {MAX_FLOORS}</span><span><Heart size={13} />{count(state.hp)} / {count(state.maxHp)}</span><span><Coins size={13} />{count(state.gold)}</span></div>
          </div>
          <div className="menu-save-metadata"><span>{lang === 'th' ? difficulty.nameTh : difficulty.name}</span><span>{t('Seed', 'รหัสเส้นทาง')} <b>{String(state.seed ?? '—')}</b></span></div>
        </section>}

        <nav className="menu-buttons" aria-label={t('Game options', 'ตัวเลือกเกม')}>
          {canContinue && <button className="menu-primary" onClick={onContinue}><Play size={19} fill="currentColor" /><span>{t('Continue journey', 'เดินทางต่อ')}</span><ArrowRight size={20} /></button>}
          <button className={canContinue ? 'menu-new-secondary' : 'menu-primary'} onClick={onNew}><Compass size={20} /><span>{t('New journey', 'เริ่มการเดินทางใหม่')}</span><ArrowRight size={20} /></button>
          {onWardrobe && <button type="button" className="menu-wardrobe" ref={wardrobeButtonRef} aria-haspopup="dialog" onClick={onWardrobe}><Shirt size={20} aria-hidden="true" /><span>{t('Wardrobe', 'ตู้เสื้อผ้า')}</span><ArrowRight size={20} aria-hidden="true" /></button>}
          <button onClick={onCoop}><UsersRound size={20} /><span>{t('Play with a friend', 'เล่นกับเพื่อน')}</span></button>
          {onPractice && <button onClick={onPractice}><Swords size={20} /><span>{t('Solo stage testing', 'ทดสอบด่านผู้เล่นคนเดียว')}</span></button>}
          <div className="menu-secondary-grid">
            <button onClick={onCompendium}><BookOpen size={19} /><span>{t('Compendium', 'สารานุกรม')}</span></button>
            <button onClick={onTimeline}><ScrollText size={19} /><span>{t('Timelines', 'ลำดับเหตุการณ์')}</span></button>
          </div>
        </nav>
        <p className="menu-save-note"><Shield size={13} />{t('Solo progress saves on this device.', 'บันทึกความคืบหน้าโหมดเล่นคนเดียวบนอุปกรณ์นี้')}</p>
      </div>

      <aside className="menu-illustration" aria-label={t('Five Thai literary legends', 'ห้าตัวละครจากวรรณคดีไทย')}>
        <div className="menu-illustration-frame" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="menu-scene-top"><span>{t('THE BOOK OF LEGENDS', 'คัมภีร์แห่งตำนาน')}</span><BookOpen size={24} /></div>
        <div className="menu-moon-mark" aria-hidden="true"><span>◆</span></div>
        <div className="menu-party">{heroes.map((entry, index) => <div key={entry.id} className={`menu-party-hero hero-${index}`} style={{ '--menu-hero-color': entry.color }}><HeroPortrait classId={entry.id} outfit={outfits[entry.id]} alt={lang === 'th' ? entry.nameTh : entry.name} /><span aria-hidden="true" /></div>)}</div>
        <div className="menu-scene-caption"><span className="menu-small-label">{t('A NEW PATH. AN UNWRITTEN LEGEND.', 'เส้นทางใหม่ ตำนานที่รอเจ้าเขียน')}</span><p>{t('The next chapter is yours.', 'บทต่อไปเป็นของเจ้า')}</p></div>
      </aside>
    </div>

    <footer className="menu-footer"><div><span>{Object.keys(CLASSES).length}<small>{t('LEGENDS', 'ตัวละคร')}</small></span><i>◆</i><span>{MAX_FLOORS}<small>{t('STAGES', 'ด่าน')}</small></span><i>◆</i><span>{Object.keys(CARDS).length}<small>{t('TECHNIQUES', 'วิชา')}</small></span></div><p>{t('An original deck-building adventure inspired by Thai literature.', 'เกมผจญภัยสร้างสำรับที่ได้รับแรงบันดาลใจจากวรรณคดีไทย')}</p></footer>
  </section>;
}

function endedDate(value, lang) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return { label: text(lang, 'Date unavailable', 'ไม่มีข้อมูลวันที่'), iso: undefined, timestamp: 0 };
  return { label: new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date), iso: date.toISOString(), timestamp: date.getTime() };
}

function groupedDeck(deck) {
  const grouped = new Map();
  for (const card of Array.isArray(deck) ? deck : []) {
    if (!card || typeof card.id !== 'string') continue;
    const key = `${card.id}:${Boolean(card.upgraded)}`;
    if (grouped.has(key)) grouped.get(key).quantity += 1;
    else grouped.set(key, { key, instance: card, quantity: 1 });
  }
  return [...grouped.values()];
}

const roomLabels = {
  battle: ['Battle', 'ต่อสู้'], elite: ['Elite', 'ศัตรูชั้นสูง'], boss: ['Boss', 'บอส'], camp: ['Camp', 'ที่พัก'],
  shop: ['Merchant', 'ร้านค้า'], event: ['Event', 'เหตุการณ์'], treasure: ['Treasure', 'สมบัติ'],
  cleared: ['Cleared', 'ผ่านแล้ว'], defeated: ['Defeated', 'พ่ายแพ้'], visited: ['Visited', 'แวะแล้ว'],
};

function RecordedRoute({ rooms, lang }) {
  const t = (en, th) => text(lang, en, th);
  const roomLabel = id => roomLabels[id] ? t(...roomLabels[id]) : '';
  return <section className="history-relic-section"><h3><Compass size={16} />{t('Route taken', 'เส้นทางที่เดิน')}<span>{rooms.length}</span></h3>
    {rooms.length ? <div className="history-room-groups">{ACTS.map(act => {
      const visited = rooms.filter(room => room.act === act.id);
      if (!visited.length) return null;
      return <details key={act.id} open={act.id === rooms.at(-1)?.act}><summary>{lang === 'th' ? act.nameTh : act.name} · {visited.length}</summary><ol>{visited.map(room => <li key={room.id}><span>{room.floor}</span><span>{(lang === 'th' ? room.nameTh : room.name) || roomLabel(room.type)}</span><span>{roomLabel(room.type)} · {roomLabel(room.outcome)}</span></li>)}</ol></details>;
    })}</div> : <p className="history-empty-detail">{t('No route recorded.', 'ไม่มีเส้นทางที่บันทึกไว้')}</p>}
  </section>;
}

function HistoryEntry({ record, lang, onReplay, renderCard }) {
  const [expanded, setExpanded] = useState(false);
  const t = (en, th) => text(lang, en, th);
  const hero = getClass(record.classId);
  const difficulty = getDifficulty(record.difficulty);
  const date = endedDate(record.endedAt, lang);
  const result = record.result === 'victory' ? 'victory' : record.result === 'defeat' ? 'defeat' : 'abandoned';
  const ResultIcon = result === 'victory' ? Crown : result === 'defeat' ? Skull : Flag;
  const resultText = { victory: t('Victory', 'สำเร็จตำนาน'), defeat: t('Defeated', 'พ่ายแพ้'), abandoned: t('Journey ended', 'ยุติการเดินทาง') }[result];
  const stats = record.stats || {};
  const deck = groupedDeck(record.deck);
  const relics = [...new Set((Array.isArray(record.relics) ? record.relics : []).filter(id => typeof id === 'string' && Object.hasOwn(RELICS, id)))].map(id => RELICS[id]);
  const potions = record.potions || [];

  return <details className={`history-entry ${result}`} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary>
      <span className="history-result-mark"><ResultIcon size={23} /></span>
      <span className="history-hero-image"><img src={heroImage(hero.id)} alt="" /></span>
      <span className="history-entry-title"><strong>{lang === 'th' ? hero.nameTh : hero.name}</strong><time dateTime={date.iso}>{date.label}</time></span>
      <span className="history-entry-outcome"><b>{resultText}</b><span>{t('Stage', 'ด่าน')} {Math.min(MAX_FLOORS, count(record.floor))} / {MAX_FLOORS}<i>·</i>{lang === 'th' ? difficulty.nameTh : difficulty.name}</span></span>
      <ChevronDown className="history-entry-chevron" size={18} />
    </summary>

    {expanded && <div className="history-entry-body">
      <div className="history-stat-grid">
        {[
          [Swords, count(stats.battlesWon), t('Battles won', 'การต่อสู้ที่ชนะ')],
          [Layers, count(stats.cardsPlayed), t('Cards played', 'ไพ่ที่ใช้')],
          [Sparkles, count(stats.damageDealt), t('Damage dealt', 'ความเสียหาย')],
          [Coins, record.gold ?? '—', t('Final gold', 'ทองเมื่อจบ')],
          [Compass, count(stats.actsCleared), t('Acts cleared', 'บทที่ผ่าน')],
          [Heart, `${count(record.hp)} / ${count(record.maxHp)}`, t('Final health', 'ชีวิตเมื่อจบ')],
          [Clock3, formatPlaytime(record.elapsedMs), t('Playtime', 'เวลาเล่น')],
          [Skull, Object.values(record.enemyStats || {}).reduce((sum, enemy) => sum + enemy.slain, 0), t('Enemies defeated', 'ศัตรูที่ปราบได้')],
          [FlaskConical, count(stats.potionsUsed), t('Potions used', 'ยาที่ใช้')],
        ].map(([Icon, value, label]) => <div key={label}><Icon size={15} /><strong>{value}</strong><span>{label}</span></div>)}
      </div>
      <div className="history-seed-row"><p><span>{t('JOURNEY SEED', 'รหัสเส้นทาง')}</span><code>{String(record.seed ?? '—')}</code></p><button className="history-replay" onClick={() => onReplay?.(record)} disabled={!onReplay}><RotateCcw size={15} />{t('Replay this seed', 'เล่นรหัสนี้อีกครั้ง')}<ArrowRight size={15} /></button></div>
      <p className="history-replay-note">{t('Replay opens legend selection with this seed. Your recorded journey stays in the archive.', 'การเล่นซ้ำจะเปิดหน้าเลือกตัวละครพร้อมรหัสนี้ บันทึกเดิมยังคงอยู่ในคลัง')}</p>

      <RecordedRoute rooms={record.rooms || []} lang={lang} />
      <section className="history-relic-section"><h3><FlaskConical size={16} />{t('Final potion belt', 'เข็มขัดยาเมื่อจบ')}<span>{potions.filter(Boolean).length}</span></h3>{potions.length ? <div className="history-relic-list">{potions.map((id, index) => <div key={index}>{id ? <ItemArt kind="potion" id={id} size={31} /> : <FlaskConical size={17} />}<p><strong>{id ? lang === 'th' ? POTIONS[id].nameTh : POTIONS[id].name : t('Empty slot', 'ช่องว่าง')}</strong>{id && <span>{lang === 'th' ? POTIONS[id].descriptionTh : POTIONS[id].description}</span>}</p></div>)}</div> : <p className="history-empty-detail">{t('No potion belt recorded.', 'ไม่มีข้อมูลเข็มขัดยา')}</p>}</section>
      <section className="history-relic-section"><h3><Sparkles size={16} />{t('Relics', 'วัตถุตำนาน')}<span>{relics.length}</span></h3>{relics.length ? <div className="history-relic-list">{relics.map(relic => <div key={relic.id}><ItemArt kind="relic" id={relic.id} size={31} /><p><strong>{lang === 'th' ? relic.nameTh : relic.name}</strong><span>{lang === 'th' ? relic.descriptionTh : relic.description}</span></p></div>)}</div> : <p className="history-empty-detail">{t('No relics recorded.', 'ไม่มีวัตถุตำนานที่บันทึกไว้')}</p>}</section>
      <section className="history-deck-section"><h3><Layers size={16} />{t('Final deck', 'สำรับเมื่อจบ')}<span>{Array.isArray(record.deck) ? record.deck.length : 0}</span></h3><div className="history-deck-grid">{deck.map(entry => <div key={entry.key} className="history-deck-card">{renderCard ? renderCard({ instance: entry.instance, lang, compact: true, heroClass: hero.id }) : <article className="history-card-fallback">{lang === 'th' ? getCard(entry.instance)?.nameTh || entry.instance.id : getCard(entry.instance)?.name || entry.instance.id}</article>}<span className="history-card-quantity">×{entry.quantity}</span></div>)}</div>{!deck.length && <p className="history-empty-detail">{t('No deck recorded.', 'ไม่มีสำรับที่บันทึกไว้')}</p>}</section>
    </div>}
  </details>;
}

export function RunHistory({ lang, history = [], onReplay, renderCard }) {
  const t = (en, th) => text(lang, en, th);
  const [character, setCharacter] = useState('all');
  const [outcome, setOutcome] = useState('all');
  const [page, setPage] = useState(0);
  const records = useMemo(() => history.filter(record => (character === 'all' || record.classId === character) && (outcome === 'all' || record.result === outcome)), [history, character, outcome]);
  const victories = records.filter(record => record.result === 'victory').length;
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(records.length / pageSize));
  const visiblePage = Math.min(page, pageCount - 1);
  const visible = records.slice(visiblePage * pageSize, (visiblePage + 1) * pageSize);
  const characters = [
    { value: 'all', label: t('All characters', 'ทุกตัวละคร') },
    ...Object.values(CLASSES).map(hero => ({ value: hero.id, label: t(hero.name, hero.nameTh) })),
  ];
  const outcomes = [
    { value: 'all', label: t('All outcomes', 'ทุกผลลัพธ์') },
    { value: 'victory', label: t('Victory', 'ชนะ') },
    { value: 'defeat', label: t('Defeat', 'พ่ายแพ้') },
    { value: 'abandoned', label: t('Abandoned', 'ยุติการเดินทาง') },
  ];

  return <div className={`run-history ${lang === 'th' ? 'history-thai' : ''}`}>
    {history.length > 0 && <><div className="history-summary-strip"><span><ScrollText size={16} /><b>{records.length}</b>{t('recorded', 'บันทึก')}</span><span><Crown size={16} /><b>{victories}</b>{t('victories', 'สำเร็จตำนาน')}</span><small>{t('Most recent first', 'เรียงจากครั้งล่าสุด')}</small></div>
      <div className="history-filters">
        <GameSelect aria-label={t('Filter by character', 'กรองตามตัวละคร')} value={character} onValueChange={value => { setCharacter(value); setPage(0); }} options={characters} />
        <GameSelect aria-label={t('Filter by outcome', 'กรองตามผลการเดินทาง')} value={outcome} onValueChange={value => { setOutcome(value); setPage(0); }} options={outcomes} />
      </div></>}
    {visible.length ? <div className="history-list">{visible.map(record => <HistoryEntry key={record.id} record={record} lang={lang} onReplay={onReplay} renderCard={renderCard} />)}</div> : <div className="history-empty"><ScrollText size={36} /><h3>{history.length ? t('No journeys match these filters.', 'ไม่มีการเดินทางตรงกับตัวกรอง') : t('No finished journeys yet', 'ยังไม่มีการเดินทางที่สิ้นสุด')}</h3>{!history.length && <p>{t('A run appears here once you win, lose, or start a new journey in its place.', 'บันทึกจะปรากฏเมื่อชนะ พ่ายแพ้ หรือเริ่มการเดินทางใหม่แทนครั้งเดิม')}</p>}</div>}
    {pageCount > 1 && <div className="history-pagination"><button type="button" disabled={visiblePage === 0} onClick={() => setPage(visiblePage - 1)}>{t('Previous', 'ก่อนหน้า')}</button><span aria-live="polite">{visiblePage + 1} / {pageCount}</span><button type="button" disabled={visiblePage === pageCount - 1} onClick={() => setPage(visiblePage + 1)}>{t('Next', 'ถัดไป')}</button></div>}
    <p className="history-device-note"><Shield size={13} />{t('History is saved in this browser on this device.', 'บันทึกเก็บไว้ในเบราว์เซอร์บนอุปกรณ์นี้')}</p>
  </div>;
}
