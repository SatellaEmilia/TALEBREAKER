"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Heart, Search, Shirt, Sparkles, Zap } from 'lucide-react';
import { CARDS, CLASSES, getClass } from '../src/game/engine';
import GameSelect from './game-select';
import HeroPortrait from './hero-portrait';

export { heroImage } from './hero-portrait';

export function LegendRoster({ lang, selected, onSelect, onStart, onBrowse, onWardrobe, outfits = {}, hasProgress, renderCard, children }) {
  const t = (en, th) => lang === 'th' ? th : en;
  const hero = getClass(selected);
  const starter = [...new Set(hero.starter || [])];
  return <div className="legend-roster">
    <p className="modal-description">{t('Five legends. Five ways to shape the same journey. Choose a hero to see their starting techniques and unique gift.', 'ห้าตัวละคร ห้ารูปแบบการเดินทาง เลือกตัวละครเพื่อดูวิชาเริ่มต้นและความสามารถเฉพาะตัว')}</p>
    <div className="legend-choices" role="group" aria-label={t('Choose your legend', 'เลือกตัวละคร')}>
      {Object.values(CLASSES).map(entry => <button key={entry.id} aria-pressed={entry.id === hero.id} className={`legend-choice ${entry.id === hero.id ? 'selected' : ''}`} style={{ '--legend-color': entry.color }} onClick={event => { onSelect(entry.id); event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }); }}>
        <span className="legend-portrait"><HeroPortrait classId={entry.id} outfit={outfits[entry.id]} /></span>
        <span className="legend-choice-name">{lang === 'th' ? entry.nameTh : entry.name}</span>
        <small>{lang === 'th' ? entry.titleTh : entry.title}</small>
        {entry.id === hero.id && <Check size={15} className="legend-check" />}
      </button>)}
    </div>
    <section className="legend-details" style={{ '--legend-color': hero.color }} aria-live="polite">
      <div className="legend-overview">
        <span className="eyebrow">{t('YOUR LEGEND', 'ตำนานของเจ้า')}</span><h3>{lang === 'th' ? hero.nameTh : hero.name}</h3><p>{lang === 'th' ? hero.descriptionTh : hero.description}</p>
        <div className="legend-stats"><span><Heart size={15} />{hero.hp} {t('HEALTH', 'พลังชีวิต')}</span><span><Zap size={15} />3 {t('ENERGY', 'พลังงาน')}</span></div>
        <div className="legend-passive"><Sparkles size={20} /><p><strong>{t('Signature gift', 'พลังเฉพาะตัว')}</strong>{lang === 'th' ? hero.passiveTh : hero.passive}</p></div>
        {onWardrobe && <button type="button" className="text-button" onClick={() => onWardrobe(hero.id)}><Shirt size={16} />{t('Customize outfit', 'แต่งชุดตัวละคร')}</button>}
        <button className="text-button" onClick={() => onBrowse(hero.id)}>{t('Explore this card collection', 'ดูไพ่ของตัวละครนี้')}<ArrowRight size={14} /></button>
      </div>
      <div className="legend-starter"><h4>{t('Starting techniques', 'วิชาเริ่มต้น')}</h4><p>{t('10 cards · four Strikes, four Guards, two signature techniques.', 'ไพ่ 10 ใบ · โจมตี 4 ป้องกัน 4 และวิชาเฉพาะตัว 2 ใบ')}</p><div className="starter-cards">{starter.map(id => <div key={id}>{renderCard({ instance: { id }, lang, compact: true, heroClass: hero.id })}<span className="starter-quantity">×{hero.starter.filter(c => c === id).length}</span></div>)}</div></div>
    </section>
    {children}
    <div className="legend-start"><p>{hasProgress ? t('Starting a new journey replaces this browser’s current run. Finished and played runs stay in your history.', 'เริ่มการเดินทางใหม่จะแทนที่การเดินทางปัจจุบัน บันทึกการเดินทางที่เล่นแล้วเก็บไว้ในประวัติ') : t('Your journey saves automatically on this device. No account needed.', 'บันทึกการเดินทางอัตโนมัติบนอุปกรณ์นี้ ไม่ต้องสมัครบัญชี')}</p><button className="gold-button" onClick={() => onStart(hero.id)}>{t('Begin as', 'เริ่มเล่นเป็น')} {lang === 'th' ? hero.nameTh : hero.name}<ArrowRight size={16} /></button></div>
  </div>;
}

const KEYWORDS = [
  ['Retain', 'เก็บไว้', 'Stays in your hand at the end of your turn.', 'เก็บไพ่ไว้ในมือเมื่อจบเทิร์น'],
  ['Ethereal', 'สลาย', 'Exhausts if you leave it unplayed at the end of your turn.', 'พักไพ่หากไม่ได้ใช้เมื่อจบเทิร์น'],
  ['Innate', 'ติดมือ', 'Starts each battle in your opening hand.', 'เริ่มต้นการต่อสู้ด้วยไพ่ใบนี้ในมือ'],
  ['Exhaust', 'พักไพ่', 'Leaves your draw cycle for the rest of this battle.', 'นำไพ่ออกจากวงจรจั่วจนจบการต่อสู้นี้'],
  ['Burn', 'เผาไหม้', 'Deals damage at the start of the enemy turn, then decreases by one.', 'สร้างความเสียหายตอนเริ่มเทิร์นศัตรู จากนั้นลดลงหนึ่งหน่วย'],
  ['Weak', 'อ่อนแรง', 'Attacks deal 25% less damage.', 'สร้างความเสียหายจากการโจมตีลดลง 25%'],
  ['Vulnerable', 'เปราะบาง', 'Takes 50% more attack damage.', 'ได้รับความเสียหายจากการโจมตีเพิ่มขึ้น 50%'],
  ['Dexterity', 'ความคล่อง', 'Adds Block whenever a card directly grants Block.', 'เพิ่มเกราะเมื่อไพ่มอบเกราะโดยตรง'],
];

export function TechniqueLibrary({ lang, initialClass, renderCard }) {
  const [collection, setCollection] = useState(initialClass || 'all');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [rarity, setRarity] = useState('all');
  const [upgraded, setUpgraded] = useState(false);
  const [inspected, setInspected] = useState(null);
  const inspector = useRef(null);
  useEffect(() => { if (inspected) inspector.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); }, [inspected]);
  const t = (en, th) => lang === 'th' ? th : en;
  const cards = useMemo(() => {
    const term = query.trim().toLowerCase();
    return Object.values(CARDS).filter(card => (collection === 'all' || card.classId === collection || card.classId === 'neutral')
      && (type === 'all' || card.type === type)
      && (rarity === 'all' || card.rarity === rarity)
      && `${card.name} ${card.nameTh} ${card.description} ${card.descriptionTh}`.toLowerCase().includes(term));
  }, [collection, query, type, rarity]);
  const detail = cards.find(card => card.id === inspected);
  const types = [
    { value: 'all', label: t('All types', 'ทุกประเภท') },
    { value: 'attack', label: t('Attacks', 'โจมตี') },
    { value: 'skill', label: t('Skills', 'ทักษะ') },
    { value: 'power', label: t('Powers', 'พลัง') },
  ];
  const rarities = [
    { value: 'all', label: t('All rarities', 'ทุกระดับ') },
    { value: 'common', label: t('Common', 'ทั่วไป') },
    { value: 'uncommon', label: t('Uncommon', 'พิเศษ') },
    { value: 'rare', label: t('Rare', 'หายาก') },
  ];
  return <div className="technique-library">
    <div className="collection-tabs" role="group" aria-label={t('Card collections', 'ชุดไพ่')}><button aria-pressed={collection === 'all'} onClick={() => { setCollection('all'); setInspected(null); }}>{t('All legends', 'ทั้งหมด')}</button>{Object.values(CLASSES).map(hero => <button key={hero.id} aria-pressed={collection === hero.id} style={{ '--legend-color': hero.color }} onClick={() => { setCollection(hero.id); setInspected(null); }}>{lang === 'th' ? hero.nameTh : hero.name}</button>)}</div>
    <div className="library-filters">
      <label className="library-search"><Search size={16} /><input type="search" placeholder={t('Search cards or effects…', 'ค้นหาชื่อไพ่หรือเอฟเฟกต์…')} value={query} onChange={e => { setQuery(e.target.value); setInspected(null); }} aria-label={t('Search techniques', 'ค้นหาวิชา')} /></label>
      <GameSelect aria-label={t('Card type', 'ประเภทไพ่')} value={type} onValueChange={setType} options={types} />
      <GameSelect aria-label={t('Card rarity', 'ความหายาก')} value={rarity} onValueChange={setRarity} options={rarities} />
      <button className="upgrade-toggle" aria-pressed={upgraded} onClick={() => setUpgraded(!upgraded)}><Sparkles size={14} />{t('Upgraded', 'อัปเกรด')}{upgraded && <Check size={13} />}</button>
    </div>
    <div className="library-result-count" role="status">{cards.length} {t('techniques', 'วิชา')}<span>{t('Click a card to inspect', 'คลิกไพ่เพื่อดูรายละเอียด')}</span></div>
    {detail && <section ref={inspector} className="card-inspector" aria-label={t('Card details', 'รายละเอียดไพ่')}>{renderCard({ instance: { id: detail.id, upgraded }, lang, compact: true, heroClass: collection === 'all' ? 'hanuman' : collection })}<div><span className="eyebrow">{t('TECHNIQUE DETAILS', 'รายละเอียดวิชา')}</span><h3>{lang === 'th' ? detail.nameTh : detail.name}</h3><p>{t('Compare both forms. Upgrades last for the rest of your current journey.', 'เปรียบเทียบไพ่ทั้งสองแบบ การอัปเกรดคงอยู่จนจบการเดินทางปัจจุบัน')}</p><button className="text-button" onClick={() => setUpgraded(!upgraded)}>{upgraded ? t('View base card', 'ดูไพ่พื้นฐาน') : t('View upgraded card', 'ดูไพ่อัปเกรด')}<ArrowRight size={14} /></button><button className="text-button" onClick={() => setInspected(null)}>{t('Close details', 'ปิดรายละเอียด')}</button></div></section>}
    <div className="card-library-grid">{cards.map(card => renderCard({ key: card.id, instance: { id: card.id, upgraded }, lang, compact: true, heroClass: collection === 'all' ? 'hanuman' : collection, onClick: () => setInspected(card.id) }))}</div>
    {!cards.length && <p className="library-empty">{t('No techniques match these filters.', 'ไม่พบวิชาที่ตรงกับตัวกรองนี้')}</p>}
    <details className="keyword-guide"><summary>{t('Card keywords & rules', 'คำสำคัญและกฎของไพ่')}</summary><dl>{KEYWORDS.map(([en, th, description, descriptionTh]) => <div key={en}><dt>{t(en, th)}</dt><dd>{t(description, descriptionTh)}</dd></div>)}</dl></details>
  </div>;
}
