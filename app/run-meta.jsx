"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, Coins, Compass, Crown, Flag, Heart, History, Layers, Music2, Play, RotateCcw, ScrollText, Settings2, Shield, Skull, Sparkles, Swords } from 'lucide-react';
import { CARDS, CLASSES, MAX_FLOORS, RELICS, getAct, getCard, getClass, getDifficulty } from '../src/game/engine';
import { heroImage } from './legend-ui';

const text = (lang, en, th) => lang === 'th' ? th : en;
const count = value => Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
const terminal = phase => phase === 'victory' || phase === 'defeat';

export function GameMenu({ lang, state, hasProgress, history = [], onContinue, onNew, onLibrary, onHistory, onSettings, onMusic, hasSpotifyPlayer = false }) {
  const t = (en, th) => text(lang, en, th);
  const canContinue = Boolean(hasProgress && state && !terminal(state.phase));
  const hero = getClass(state?.classId);
  const act = getAct(state || 1);
  const difficulty = getDifficulty(state?.difficulty);
  const heroes = ['rama', 'phaen', 'hanuman', 'aphai', 'phisuea'].map(id => CLASSES[id]);
  const historyCount = Array.isArray(history) ? Math.min(20, history.length) : 0;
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
      <div className="menu-quick-settings"><button className="menu-settings-shortcut" onClick={onMusic} aria-label={t('Choose music', 'เลือกเพลง')}><Music2 size={19} /><span>{t('Music', 'เพลง')}</span></button><button className="menu-settings-shortcut" onClick={onSettings} aria-label={t('Settings', 'ตั้งค่า')}><Settings2 size={19} /><span>{t('Settings', 'ตั้งค่า')}</span></button></div>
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
          <div className="menu-save-portrait"><img src={heroImage(hero.id)} alt="" /></div>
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
          <div className="menu-secondary-grid">
            <button onClick={onLibrary}><Layers size={19} /><span>{t('Card collection', 'คลังไพ่วิชา')}</span><small>{Object.keys(CARDS).length}</small></button>
            <button onClick={onHistory}><History size={19} /><span>{t('Run history', 'บันทึกการเดินทาง')}</span>{historyCount > 0 && <small>{historyCount}</small>}</button>
          </div>
        </nav>
        <p className="menu-save-note"><Shield size={13} />{t('Play instantly. Progress saves on this device.', 'เข้าเล่นได้ทันที บันทึกความคืบหน้าบนอุปกรณ์นี้')}</p>
      </div>

      <aside className="menu-illustration" aria-label={t('Five Thai literary legends', 'ห้าตัวละครจากวรรณคดีไทย')}>
        <div className="menu-illustration-frame" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="menu-scene-top"><span>{t('THE BOOK OF LEGENDS', 'คัมภีร์แห่งตำนาน')}</span><BookOpen size={24} /></div>
        <div className="menu-moon-mark" aria-hidden="true"><span>◆</span></div>
        <div className="menu-party">{heroes.map((entry, index) => <div key={entry.id} className={`menu-party-hero hero-${index}`} style={{ '--menu-hero-color': entry.color }}><img src={heroImage(entry.id)} alt={lang === 'th' ? entry.nameTh : entry.name} /><span aria-hidden="true" /></div>)}</div>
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
          [Coins, count(stats.goldEarned), t('Gold earned', 'ทองที่ได้รับ')],
          [Compass, count(stats.actsCleared), t('Acts cleared', 'บทที่ผ่าน')],
          [Heart, `${count(record.hp)} / ${count(record.maxHp)}`, t('Final health', 'ชีวิตเมื่อจบ')],
        ].map(([Icon, value, label]) => <div key={label}><Icon size={15} /><strong>{value}</strong><span>{label}</span></div>)}
      </div>
      <div className="history-seed-row"><p><span>{t('JOURNEY SEED', 'รหัสเส้นทาง')}</span><code>{String(record.seed ?? '—')}</code></p><button className="history-replay" onClick={() => onReplay?.(record)} disabled={!onReplay}><RotateCcw size={15} />{t('Replay this seed', 'เล่นรหัสนี้อีกครั้ง')}<ArrowRight size={15} /></button></div>
      <p className="history-replay-note">{t('Replay opens legend selection with this seed. Your recorded journey stays in the archive.', 'การเล่นซ้ำจะเปิดหน้าเลือกตัวละครพร้อมรหัสนี้ บันทึกเดิมยังคงอยู่ในคลัง')}</p>

      <section className="history-relic-section"><h3><Sparkles size={16} />{t('Relics', 'วัตถุตำนาน')}<span>{relics.length}</span></h3>{relics.length ? <div className="history-relic-list">{relics.map(relic => <div key={relic.id}><Sparkles size={17} /><p><strong>{lang === 'th' ? relic.nameTh : relic.name}</strong><span>{lang === 'th' ? relic.descriptionTh : relic.description}</span></p></div>)}</div> : <p className="history-empty-detail">{t('No relics recorded.', 'ไม่มีวัตถุตำนานที่บันทึกไว้')}</p>}</section>
      <section className="history-deck-section"><h3><Layers size={16} />{t('Final deck', 'สำรับเมื่อจบ')}<span>{Array.isArray(record.deck) ? record.deck.length : 0}</span></h3><div className="history-deck-grid">{deck.map(entry => <div key={entry.key} className="history-deck-card">{renderCard ? renderCard({ instance: entry.instance, lang, compact: true, heroClass: hero.id }) : <article className="history-card-fallback">{lang === 'th' ? getCard(entry.instance)?.nameTh || entry.instance.id : getCard(entry.instance)?.name || entry.instance.id}</article>}<span className="history-card-quantity">×{entry.quantity}</span></div>)}</div>{!deck.length && <p className="history-empty-detail">{t('No deck recorded.', 'ไม่มีสำรับที่บันทึกไว้')}</p>}</section>
    </div>}
  </details>;
}

export function RunHistory({ lang, history = [], onReplay, renderCard }) {
  const t = (en, th) => text(lang, en, th);
  const records = useMemo(() => (Array.isArray(history) ? [...history] : []).filter(record => record && typeof record === 'object').sort((a, b) => endedDate(b.endedAt, lang).timestamp - endedDate(a.endedAt, lang).timestamp).slice(0, 20), [history, lang]);
  const victories = records.filter(record => record.result === 'victory').length;

  return <div className={`run-history ${lang === 'th' ? 'history-thai' : ''}`}>
    <p className="modal-description">{t('The last 20 journeys on this device. Open a record to inspect its final deck and relics, or walk the same seeded path with a new legend.', 'บันทึกการเดินทางล่าสุด 20 ครั้งบนอุปกรณ์นี้ เปิดดูสำรับและวัตถุตำนานเมื่อจบ หรือกลับไปเดินเส้นทางรหัสเดิมด้วยตัวละครใหม่')}</p>
    {records.length > 0 && <div className="history-summary-strip"><span><ScrollText size={16} /><b>{records.length}</b>{t('recorded', 'บันทึก')}</span><span><Crown size={16} /><b>{victories}</b>{t('victories', 'สำเร็จตำนาน')}</span><small>{t('Most recent first', 'เรียงจากครั้งล่าสุด')}</small></div>}
    {records.length ? <div className="history-list">{records.map((record, index) => <HistoryEntry key={record.id || `${record.endedAt}-${index}`} record={record} lang={lang} onReplay={onReplay} renderCard={renderCard} />)}</div> : <div className="history-empty"><ScrollText size={43} /><h3>{t('Your story starts here.', 'เรื่องราวของเจ้าเริ่มที่นี่')}</h3><p>{t('Completed and ended journeys will appear here, along with their cards, relics, and seed.', 'การเดินทางที่สิ้นสุดแล้วจะปรากฏที่นี่ พร้อมไพ่ วัตถุตำนาน และรหัสเส้นทาง')}</p></div>}
    <p className="history-device-note"><Shield size={13} />{t('History is saved in this browser on this device.', 'บันทึกเก็บไว้ในเบราว์เซอร์บนอุปกรณ์นี้')}</p>
  </div>;
}
