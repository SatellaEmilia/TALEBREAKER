"use client";

import { useId, useState } from 'react';
import { BarChart3, BookOpen, ChevronRight, Compass, FlaskConical, Gem, History, Layers, ScrollText, Search, Skull, Trophy } from 'lucide-react';
import { CARDS, CLASSES, DIFFICULTIES, ENEMIES, POTIONS, RELICS } from '../src/game/engine';
import { formatPlaytime } from '../src/game/archive';
import { CHARACTER_TIMELINES, ENEMY_LORE, isChapterUnlocked } from '../src/game/lore';
import { heroImage } from './legend-ui';
import { RunHistory } from './run-meta';
import { ItemArt } from './item-art';
import GameSelect from './game-select';

const label = (lang, pair) => pair[lang === 'th' ? 1 : 0];
const field = (lang, entry, key) => entry?.[lang === 'th' ? `${key}Th` : key] ?? entry?.[key];
const sections = {
  index: { icon: BookOpen, title: ['Compendium', 'สารานุกรม'] },
  cards: { icon: Layers, title: ['Card Library', 'คลังไพ่วิชา'], description: ['Browse techniques from all five legends.', 'สำรวจวิชาของตัวละครทั้งห้า'] },
  relics: { icon: Gem, title: ['Relic Collection', 'คลังเครื่องราง'], description: ['Discover artifacts and the powers they grant.', 'ค้นหาเครื่องรางและพลังที่อยู่ในนั้น'] },
  potions: { icon: FlaskConical, title: ['Potion Lab', 'ห้องปรุงยา'], description: ['Study elixirs and when to use them.', 'ศึกษาน้ำยาและจังหวะการใช้'] },
  enemies: { icon: Skull, title: ['Bestiary', 'ทำเนียบศัตรู'], description: ['Read the stories behind the enemies of Talebreakers.', 'อ่านเรื่องราวเบื้องหลังเหล่าศัตรูใน Talebreakers'] },
  stats: { icon: BarChart3, title: ['Statistics', 'สถิติ'], description: ['See your progress across journeys and legends.', 'ดูความคืบหน้าของการเดินทางและตัวละคร'] },
  history: { icon: History, title: ['Run History', 'บันทึกการเดินทาง'], description: ['Revisit routes, final decks and relics.', 'ย้อนดูเส้นทาง สำรับ และเครื่องราง'] },
  timeline: { icon: ScrollText, title: ['Timelines', 'ลำดับเหตุการณ์'], description: ['Read each legend’s story from Thai literature.', 'อ่านเรื่องราวของตัวละครแต่ละตัวจากวรรณคดีไทย'] },
};
const rarities = {
  starter: ['Starter', 'เครื่องรางประจำตัว'], common: ['Common', 'ทั่วไป'], uncommon: ['Uncommon', 'พบไม่บ่อย'], rare: ['Rare', 'หายาก'],
  shop: ['Merchant', 'ร้านค้า'], event: ['Event', 'เหตุการณ์'], boss: ['Boss', 'บอส'], ancient: ['Ancient', 'โบราณ'],
};
const collectionSizes = { cards: Object.keys(CARDS).length, relics: Object.keys(RELICS).length, potions: Object.keys(POTIONS).length, enemies: Object.keys(ENEMIES).length };
const referenceSections = ['cards', 'relics', 'potions', 'enemies'];
const itemArt = { cards: 'arena.png', relics: 'lanka.png', potions: 'sea.png', enemies: 'arena.png' };

export function archiveTitle(section, lang) {
  return label(lang, (sections[section] || sections.index).title);
}

export function rarityLabel(rarity, lang) {
  return label(lang, rarities[rarity] || rarities.common);
}

function CollectionSearch({ lang, query, setQuery, filter, setFilter, filters, filterLabel }) {
  const t = (en, th) => label(lang, [en, th]);
  return <div className="archive-toolbar">
    <label className="archive-search"><Search size={17} /><input aria-label={t('Search by name', 'ค้นหาตามชื่อ')} placeholder={t('Search by name', 'ค้นหาตามชื่อ')} value={query} onChange={event => setQuery(event.target.value)} /></label>
    <GameSelect aria-label={filterLabel} value={filter} onValueChange={setFilter} options={[
      { value: 'all', label: filterLabel },
      ...filters.map(([value, label]) => ({ value, label })),
    ]} />
  </div>;
}

function Gallery({ lang, section, enemyStats, initialEntry }) {
  const t = (en, th) => label(lang, [en, th]);
  const isEnemy = section === 'enemies', isPotion = section === 'potions';
  const kind = isPotion ? 'potion' : 'relic';
  const entries = Object.values(isEnemy ? ENEMIES : isPotion ? POTIONS : RELICS);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(initialEntry);
  const detailId = useId();
  const category = entry => isEnemy ? ENEMY_LORE[entry.id]?.region : entry.rarity || (entry.starting ? 'starter' : 'common');
  const categoryLabel = entry => isEnemy ? field(lang, ENEMY_LORE[entry.id], 'region') : rarityLabel(category(entry), lang);
  const filters = [...new Map(entries.filter(entry => category(entry)).map(entry => [category(entry), categoryLabel(entry)]))];
  const term = query.trim().toLowerCase();
  const visible = entries.filter(entry => (filter === 'all' || category(entry) === filter)
    && `${entry.name} ${entry.nameTh}`.toLowerCase().includes(term));
  const current = visible.find(entry => entry.id === selected) || visible[0];
  const Icon = sections[section].icon;
  const lore = isEnemy && current ? ENEMY_LORE[current.id] : null;
  const encounter = current && enemyStats?.[current.id];

  return <>
    <div className="archive-section-intro"><p>{label(lang, sections[section].description)}</p><span>{entries.length} {t('entries', 'รายการ')}</span></div>
    <CollectionSearch lang={lang} query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} filters={filters} filterLabel={isEnemy ? t('All regions', 'ทุกดินแดน') : t('All rarities', 'ทุกระดับความหายาก')} />
    <div className="archive-gallery">
      <ul className="archive-entries" aria-label={archiveTitle(section, lang)}>
        {visible.map(entry => <li key={entry.id}><button type="button" aria-pressed={current?.id === entry.id} aria-controls={detailId} onClick={() => setSelected(entry.id)} style={{ '--item-tint': entry.color || 'var(--archive-gold)' }}>
          {isEnemy ? <Icon size={19} /> : <ItemArt kind={kind} id={entry.id} size={26} lazy />}
          <span><strong>{field(lang, entry, 'name')}</strong><small>{categoryLabel(entry)}</small></span><ChevronRight size={15} />
        </button></li>)}
        {!visible.length && <li className="archive-inline-empty">{t('No entries match your search.', 'ไม่พบรายการที่ตรงกับการค้นหา')}</li>}
      </ul>
      {current ? <article id={detailId} className="archive-artifact" key={current.id} style={{ '--item-tint': current.color || 'var(--archive-gold)' }}>
        <div className="archive-artifact-illustration with-sprite" style={{ backgroundImage: `linear-gradient(0deg, #112823 2%, transparent 95%), url('/art/pixel/${itemArt[section]}')` }}>
          {isEnemy ? lore?.image ? <img src={`/art/pixel/${lore.image}`} alt="" /> : <span><Icon size={45} strokeWidth={1.4} /></span> : <ItemArt kind={kind} id={current.id} size={140} />}
        </div>
        <div className="archive-artifact-copy">
          <span className="archive-kicker">{categoryLabel(current)}</span><h3>{field(lang, current, 'name')}</h3>
          <p>{field(lang, lore || current, 'description')}</p>
          {isEnemy && enemyStats && <dl className="archive-enemy-tally"><div><dt>{t('Solo encounters', 'เผชิญหน้าคนเดียว')}</dt><dd>{encounter?.encountered ?? 0}</dd></div><div><dt>{t('Defeated in solo', 'ปราบได้คนเดียว')}</dt><dd>{encounter?.slain ?? 0}</dd></div></dl>}
          {field(lang, lore, 'literaryContext') && <div className="archive-source"><h4>{t('Literary roots', 'ที่มาในวรรณคดี')}</h4><p>{field(lang, lore, 'literaryContext')}</p>{lore.sourceUrl && <a href={lore.sourceUrl} target="_blank" rel="noreferrer">{field(lang, lore, 'source') || t('Read the source', 'อ่านต้นเรื่อง')}</a>}</div>}
          {!isEnemy && field(lang, current, 'lore') && <div className="archive-source"><p>{field(lang, current, 'lore')}</p>{field(lang, current, 'source') && <small>{field(lang, current, 'source')}</small>}</div>}
          {isPotion && <small className="archive-potion-use">{current.usableOutsideBattle ? t('Usable during or between battles', 'ใช้ได้ระหว่างหรือหลังการต่อสู้') : current.target === 'enemy' ? t('Battle only · select an enemy', 'ใช้ในการต่อสู้ · เลือกศัตรู') : t('Battle only', 'ใช้ในการต่อสู้')}</small>}
        </div>
      </article> : <div id={detailId} className="archive-empty"><Icon size={34} /><p>{t('Try a different search or filter.', 'ลองเปลี่ยนคำค้นหรือตัวกรอง')}</p></div>}
    </div>
  </>;
}

function statsRows(lang, stats) {
  const t = (en, th) => label(lang, [en, th]);
  const number = new Intl.NumberFormat(lang === 'th' ? 'th-TH' : 'en');
  const n = value => number.format(value || 0);
  return [
    [t('Journeys started', 'เริ่มเดินทาง'), n(stats.runs)],
    [t('Victories', 'ชนะ'), n(stats.wins)],
    [t('Defeats', 'พ่ายแพ้'), n(stats.losses)],
    [t('Abandoned', 'ยุติการเดินทาง'), n(stats.abandoned)],
    [t('Playtime', 'เวลาเล่น'), formatPlaytime(stats.playtimeMs || 0)],
    [t('Fastest victory', 'ชัยชนะเร็วที่สุด'), stats.fastestWinMs == null ? '—' : formatPlaytime(stats.fastestWinMs)],
    [t('Current win streak', 'ชนะต่อเนื่องปัจจุบัน'), n(stats.currentStreak)],
    [t('Best win streak', 'ชนะต่อเนื่องสูงสุด'), n(stats.bestStreak)],
    [t('Furthest stage', 'ด่านที่ไปไกลที่สุด'), n(stats.furthestFloor)],
    [t('Enemies defeated', 'ศัตรูที่ปราบได้'), n(stats.totalSlain)],
    [t('Battles won', 'การต่อสู้ที่ชนะ'), n(stats.battlesWon)],
    [t('Cards played', 'ไพ่ที่ใช้'), n(stats.cardsPlayed)],
    [t('Damage dealt', 'ความเสียหายที่ทำ'), n(stats.damageDealt)],
    [t('Gold earned', 'ทองที่ได้รับ'), n(stats.goldEarned)],
    [t('Potions used', 'ยาที่ใช้'), n(stats.potionsUsed)],
  ];
}

function StatList({ rows }) {
  return <dl className="archive-stat-list">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}

function Stats({ lang, statistics }) {
  const t = (en, th) => label(lang, [en, th]);
  const [character, setCharacter] = useState('all');
  const { overall = {}, byCharacter = {} } = statistics;
  const stats = character === 'all' ? overall : byCharacter[character] || {};
  const hero = CLASSES[character];
  const title = hero ? field(lang, hero, 'name') : t('Overall Stats', 'สถิติรวม');
  const timelines = hero ? [[hero.id, CHARACTER_TIMELINES[hero.id]]] : Object.entries(CHARACTER_TIMELINES);
  const reachedMilestones = timelines.reduce((sum, [id, timeline]) => sum + timeline.chapters.filter(chapter => isChapterUnlocked(chapter, byCharacter[id] || {})).length, 0);
  const chapters = timelines.reduce((sum, [, timeline]) => sum + timeline.chapters.length, 0);
  return <>
    <div className="archive-stats-tabs" role="group" aria-label={t('Overall and character statistics', 'สถิติรวมและสถิติรายตัวละคร')}>
      <button type="button" aria-pressed={character === 'all'} onClick={() => setCharacter('all')}><BarChart3 size={19} />{t('Overall', 'ภาพรวม')}</button>
      {Object.values(CLASSES).map(entry => <button key={entry.id} type="button" aria-pressed={character === entry.id} onClick={() => setCharacter(entry.id)}><img src={heroImage(entry.id)} alt="" />{field(lang, entry, 'name')}</button>)}
    </div>
    <section className="archive-stat-panel">
      <header><h3>{title}</h3><span>{t('Solo journeys', 'การเดินทางคนเดียว')}</span></header>
      <StatList rows={[...statsRows(lang, stats), [t('Timeline milestones reached', 'จุดสำคัญในลำดับเหตุการณ์ที่ทำได้'), `${reachedMilestones} / ${chapters}`]]} />
      <h4><Trophy size={17} />{t('Wins by difficulty', 'ชัยชนะแยกตามความยาก')}</h4>
      <StatList rows={Object.values(DIFFICULTIES).map(difficulty => [field(lang, difficulty, 'name'), stats.difficultyWins?.[difficulty.id] ?? 0])} />
      {character === 'all' && <><h4><Compass size={17} />{t('Discoveries', 'การค้นพบ')}</h4><StatList rows={[
        ...Object.entries(collectionSizes).map(([id, total]) => [archiveTitle(id, lang), `${overall.discovered?.[id] || 0} / ${total}`]),
        [t('Events discovered', 'เหตุการณ์ที่ค้นพบ'), overall.discovered?.events || 0],
        [t('Events visited', 'ครั้งที่พบเหตุการณ์'), overall.eventsEncountered || 0],
      ]} /></>}
    </section>
  </>;
}

function Timeline({ lang, initialCharacter }) {
  const t = (en, th) => label(lang, [en, th]);
  const [character, setCharacter] = useState(initialCharacter && CHARACTER_TIMELINES[initialCharacter] ? initialCharacter : 'hanuman');
  const timeline = CHARACTER_TIMELINES[character];
  return <>
    <div className="archive-stats-tabs" role="group" aria-label={t('Choose a legend', 'เลือกตัวละคร')}>
      {Object.values(CLASSES).map(hero => <button key={hero.id} type="button" aria-pressed={character === hero.id} onClick={() => setCharacter(hero.id)}><img src={heroImage(hero.id)} alt="" />{field(lang, hero, 'name')}</button>)}
    </div>
    <header className="archive-timeline-heading"><div><span className="archive-kicker">{t('From Thai literature', 'จากวรรณคดีไทย')}</span><h3>{field(lang, timeline, 'title')}</h3>{timeline.sourceUrl && <a href={timeline.sourceUrl} target="_blank" rel="noreferrer">{t('Read about the source work', 'อ่านเกี่ยวกับต้นเรื่อง')}</a>}</div><span>{timeline.chapters.length} {t('chapters', 'ตอน')}</span></header>
    <ol className="archive-timeline">
      {timeline.chapters.map(chapter => <li key={chapter.id}><span className="archive-timeline-dot" aria-hidden="true" /><article>
        {chapter.image && <img src={`/art/pixel/${chapter.image}`} alt="" />}
        <div><h4>{field(lang, chapter, 'title')}</h4><p>{field(lang, chapter, 'description')}</p></div>
      </article></li>)}
    </ol>
  </>;
}

function ArchiveIndex({ lang, onSection, sectionIds }) {
  const t = (en, th) => label(lang, [en, th]);
  return <>
    <div className="archive-banner"><div><BookOpen size={28} strokeWidth={1.3} /><h3>{t('The Book of Legends', 'คัมภีร์แห่งตำนาน')}</h3><p>{t('Explore the artifacts, creatures, and stories of your journeys through Thai literature.', 'สำรวจเครื่องราง อสูร และเรื่องราวจากการเดินทางในโลกวรรณคดีไทย')}</p></div></div>
    <div className="archive-index-grid">{sectionIds.map(id => {
      const Icon = sections[id].icon;
      const total = collectionSizes[id];
      return <button type="button" key={id} onClick={() => onSection(id)}><Icon size={22} strokeWidth={1.6} /><span><strong>{archiveTitle(id, lang)}</strong><small>{label(lang, sections[id].description)}</small></span>{total && <b>{total}</b>}<ChevronRight size={17} /></button>;
    })}</div>
  </>;
}

export function Compendium({ lang, section, onSection, archive, statistics, onReplay, renderCard, initialEntry, initialCharacter }) {
  const t = (en, th) => label(lang, [en, th]);
  const sectionIds = archive ? [...referenceSections, 'stats', 'history', 'timeline'] : [...referenceSections, 'timeline'];
  return <div className="archive-layout">
    <nav className="archive-navigation" aria-label={t('Compendium sections', 'หมวดสารานุกรม')}>
      {['index', ...sectionIds].map(id => {
        const Icon = sections[id].icon;
        return <button type="button" key={id} aria-current={section === id ? 'page' : undefined} onClick={() => onSection(id)}><Icon size={17} /><span>{archiveTitle(id, lang)}</span></button>;
      })}
    </nav>
    <div className="archive-content" key={section}>
      {section === 'index' && <ArchiveIndex lang={lang} onSection={onSection} sectionIds={sectionIds} />}
      {['relics', 'potions', 'enemies'].includes(section) && <Gallery lang={lang} section={section} enemyStats={statistics?.enemyStats} initialEntry={initialEntry} />}
      {section === 'stats' && statistics && <Stats lang={lang} statistics={statistics} />}
      {section === 'history' && archive && <RunHistory lang={lang} history={archive.records} onReplay={onReplay} renderCard={renderCard} />}
      {section === 'timeline' && <Timeline lang={lang} initialCharacter={initialCharacter} />}
    </div>
  </div>;
}

export function PotionReward({ lang, potion, slots, onClaim, onSkip }) {
  const t = (en, th) => label(lang, [en, th]);
  if (!potion) return null;
  const empty = slots.some(slot => !slot);
  return <section className="pending-potion" aria-label={t('Potion reward', 'รางวัลน้ำยา')}>
    <ItemArt kind="potion" id={potion.id} size={44} />
    <div><strong>{field(lang, potion, 'name')}</strong><p>{field(lang, potion, 'description')}</p>{!empty && <p>{t('Your belt is full. Choose a potion to replace.', 'เข็มขัดยาเต็ม เลือกขวดที่จะแทนที่')}</p>}</div>
    <div className="pending-potion-actions">
      {empty ? <button type="button" className="gold-button" onClick={() => onClaim()}>{t('Take potion', 'รับน้ำยา')}</button> : slots.map((id, index) => <button type="button" key={index} className="text-button" onClick={() => onClaim(index)}>{t('Replace', 'แทนที่')} {field(lang, POTIONS[id], 'name')}</button>)}
      <button type="button" className="text-button" onClick={onSkip}>{t('Leave potion', 'ไม่รับน้ำยา')}</button>
    </div>
  </section>;
}
