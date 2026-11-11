"use client";

import { useEffect, useId, useMemo, useRef } from 'react';
import { ArrowRight, Check, Coins, Compass, Crown, FlaskConical, Flame, Footprints, Gem, Gift, Heart, LockKeyhole, ScrollText, Shield, ShoppingBag, Skull, Sparkles, Swords, Tent, Trash2, Wind, Zap } from 'lucide-react';

const ROOM_ICONS = { battle: Swords, elite: Skull, camp: Tent, shop: ShoppingBag, event: ScrollText, treasure: Gem, boss: Crown };
const ROOM_NAMES = { battle: ['Battle', 'ต่อสู้'], elite: ['Elite', 'ศัตรูชั้นสูง'], camp: ['Rest', 'ที่พัก'], shop: ['Merchant', 'ร้านค้า'], event: ['Mystery', 'เหตุการณ์'], treasure: ['Treasure', 'สมบัติ'], boss: ['Act boss', 'บอสท้ายบท'] };
const ITEM_ICONS = { sword: Swords, shield: Shield, heart: Heart, heal: Heart, wind: Wind, flame: Flame, burn: Flame, sun: Sparkles, moon: Sparkles, music: Wind, energy: Zap, gold: Coins, potion: FlaskConical, gem: Gem, crown: Crown };
const textFor = (value, lang, field = 'name') => value?.[lang === 'th' ? `${field}Th` : field] || value?.[field] || value?.id || '';
const itemId = item => typeof item === 'string' ? item : item?.id || item?.relicId || item?.potionId;
const lookup = (definitions, id) => (Array.isArray(definitions) ? definitions.find(item => item.id === id) : definitions?.[id]) || { id, name: id || '', description: '' };
const records = value => Array.isArray(value) ? value : Object.entries(value || {}).map(([id, definition]) => ({ id, ...definition }));
const scrollRouteToNode = (viewport, element, smooth = false) => {
  if (!viewport || !element) return;
  const top = Math.max(0, element.offsetTop - viewport.clientHeight * .65);
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typeof viewport.scrollTo === 'function') viewport.scrollTo({ top, behavior: smooth && !reduced ? 'smooth' : 'instant' });
  else viewport.scrollTop = top;
};

export function JourneyMap({ nodes = [], act, state = {}, availableIds = [], onChoose, lang = 'en', readOnly = false }) {
  const scrollRef = useRef(null);
  const nodeRefs = useRef(new Map());
  const guidanceId = useId();
  const t = (en, th) => lang === 'th' ? th : en;
  const availableKey = Array.from(availableIds || []).map(item => typeof item === 'string' ? item : item?.id).filter(Boolean).join('|');
  const available = useMemo(() => new Set(availableKey.split('|').filter(Boolean)), [availableKey]);
  const path = Array.isArray(state.path) ? state.path : [];
  const visited = new Set(path);
  const start = Number(act?.startFloor) || Math.floor((Math.max(1, Number(state.floor) || 1) - 1) / 10) * 10 + 1;
  const end = Number(act?.endFloor) || start + 9;
  const geometry = useMemo(() => {
    const region = nodes.filter(node => node.floor >= start && node.floor <= end);
    const floors = Array.from({ length: end - start + 1 }, (_, i) => start + i);
    const rows = floors.map(floor => region.filter(node => node.floor === floor));
    rows.forEach(row => row.sort((a, b) => (Number(a.lane) || 0) - (Number(b.lane) || 0)));
    const width = 700, height = Math.max(680, floors.length * 66 + 48);
    const yFor = floor => 55 + (end - floor) * (height - 110) / Math.max(1, end - start);
    const positioned = region.map(node => {
      const row = rows[node.floor - start];
      const index = row.findIndex(item => item.id === node.id);
      // Spread the occupied lanes across each row so four 44px touch targets
      // still fit on a 320px phone without horizontal scrolling.
      const fraction = row.length > 1 ? index / (row.length - 1) : .5;
      return { ...node, x: 145 + fraction * 470, y: yFor(node.floor) };
    });
    const byId = new Map(positioned.map(node => [node.id, node]));
    const edges = positioned.flatMap(node => {
      const nextIds = Array.isArray(node.next) ? node.next.map(next => typeof next === 'string' ? next : next?.id) : positioned.filter(next => next.floor === node.floor + 1).map(next => next.id);
      return nextIds.filter(id => byId.has(id)).map(id => ({ from: node, to: byId.get(id), id: `${node.id}:${id}` }));
    });
    return { positioned, floors, edges, width, height, yFor };
  }, [nodes, start, end]);

  const choices = geometry.positioned.filter(node => available.has(node.id)).sort((a, b) => a.x - b.x);
  const choiceNumbers = new Map(choices.map((node, index) => [node.id, index + 1]));
  const currentRoom = geometry.positioned.find(node => node.id === state.currentNode);
  const focusRoom = (readOnly ? currentRoom : choices[0]) || currentRoom || choices[0] || geometry.positioned.find(node => node.floor === start);
  const focusId = focusRoom?.id;
  const centerRoute = () => scrollRouteToNode(scrollRef.current, nodeRefs.current.get(focusId), true);

  useEffect(() => {
    const viewport = scrollRef.current;
    const center = () => scrollRouteToNode(viewport, nodeRefs.current.get(focusId));
    center();
    if (!viewport || typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(center);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [focusId]);

  return <section className="route-map" aria-label={t('Journey route map', 'แผนที่เส้นทางการเดินทาง')}>
    {!readOnly && choices.length > 0 && <div className="route-choices" role="group" aria-label={t('Choose your next room', 'เลือกห้องถัดไป')}>
      <div className="route-choices-heading"><strong>{t('Choose your next room', 'เลือกห้องถัดไป')}</strong><span>{t(`Floor ${choices[0].floor}`, `ชั้น ${choices[0].floor}`)}</span></div>
      <div className="route-choice-list">{choices.map((node, index) => {
        const Icon = ROOM_ICONS[node.type] || ScrollText;
        const names = ROOM_NAMES[node.type] || ROOM_NAMES.event;
        return <button type="button" className="route-choice" key={node.id} onClick={() => onChoose?.(node.id)}>
          <span className="route-choice-icon"><Icon size={24} /><small>{index + 1}</small></span>
          <span className="route-choice-copy"><small>{names[lang === 'th' ? 1 : 0]}</small><strong>{textFor(node, lang)}</strong><span>{textFor(node, lang, 'description')}</span><span className="route-choice-enter">{t('Enter room', 'เข้าห้องนี้')}<ArrowRight size={14} /></span></span>
        </button>;
      })}</div>
    </div>}
    {readOnly && <p className="route-readonly-note"><LockKeyhole size={15} /><span>{currentRoom && <strong>{t('You are here: ', 'เจ้าอยู่ที่นี่: ')}{textFor(currentRoom, lang)}</strong>}{t('Finish your current encounter to choose the next path.', 'ผ่านเหตุการณ์ปัจจุบันก่อนเลือกเส้นทางถัดไป')}</span></p>}
    {!readOnly && !choices.length && <p className="route-browse-note">{available.size ? t('Your next room is in another act. Use the act tabs to find it.', 'ห้องถัดไปอยู่ในบทอื่น เลือกแท็บบทเพื่อดูเส้นทาง') : t('No rooms to choose here yet. Explore the route below.', 'ยังไม่มีห้องให้เลือกที่นี่ สำรวจเส้นทางด้านล่างได้')}</p>}
    <div className="route-map-heading"><div><Compass size={16} /><span>{t('PLAN YOUR ROUTE', 'วางแผนเส้นทาง')}</span></div><button type="button" className="route-recenter" disabled={!focusRoom} onClick={() => centerRoute()}><Footprints size={14} />{!readOnly && choices.length ? t('Next room', 'ห้องถัดไป') : currentRoom ? t('You are here', 'เจ้าอยู่ที่นี่') : t('Act entrance', 'จุดเริ่มบท')}</button></div>
    <p className="route-map-guidance" id={guidanceId}>{t('Rooms ahead are above. Scroll to explore the bright paths.', 'ห้องข้างหน้าอยู่ด้านบน เลื่อนเพื่อสำรวจเส้นทางสว่าง')}<ArrowRight size={12} /></p>
    <div className="route-map-scroll" ref={scrollRef} tabIndex={0} aria-label={t('Scrollable route graph, journey moves upward', 'แผนผังเส้นทางเลื่อนได้ เดินทางจากล่างขึ้นบน')} aria-describedby={guidanceId}>
      <div className="route-board" style={{ height: geometry.height }}>
        <svg className="route-connectors" viewBox={`0 0 ${geometry.width} ${geometry.height}`} preserveAspectRatio="none" aria-hidden="true">
          {geometry.edges.map(edge => {
            const traversed = path.some((id, index) => id === edge.from.id && path[index + 1] === edge.to.id);
            const reachable = edge.from.id === state.currentNode && available.has(edge.to.id);
            const middleY = (edge.from.y + edge.to.y) / 2;
            return <path key={edge.id} className={`route-link ${traversed ? 'traversed' : ''} ${reachable ? 'reachable' : ''}`} d={`M ${edge.from.x} ${edge.from.y} L ${edge.from.x} ${middleY} L ${edge.to.x} ${middleY} L ${edge.to.x} ${edge.to.y}`} vectorEffect="non-scaling-stroke" />;
          })}
        </svg>
        <span className="route-summit-label"><Crown size={12} />{t('THE SUMMIT', 'จุดหมายปลายทาง')}</span>
        {geometry.floors.map(floor => <span key={floor} className={`route-floor-label ${floor === state.floor ? 'current' : ''}`} style={{ top: `${geometry.yFor(floor) / geometry.height * 100}%` }}>{String(floor).padStart(2, '0')}</span>)}
        {geometry.positioned.map(node => {
          const Icon = ROOM_ICONS[node.type] || ScrollText;
          const current = node.id === state.currentNode;
          const completed = visited.has(node.id);
          const canChoose = available.has(node.id) && !readOnly;
          const roomName = ROOM_NAMES[node.type] || ROOM_NAMES.event;
          const stateLabel = current ? t('Current location', 'ตำแหน่งปัจจุบัน') : completed ? t('Visited', 'เดินทางแล้ว') : available.has(node.id) ? readOnly ? t('Next room, finish your encounter first', 'ห้องถัดไป ผ่านเหตุการณ์ปัจจุบันก่อน') : t('Available path', 'เลือกเส้นทางนี้ได้') : t('Locked path', 'ยังเลือกเส้นทางนี้ไม่ได้');
          return <button type="button" key={node.id} ref={element => { if (element) nodeRefs.current.set(node.id, element); else nodeRefs.current.delete(node.id); }} className={`route-node ${node.type} ${current ? 'current' : ''} ${completed ? 'visited' : ''} ${available.has(node.id) ? 'available' : 'locked'}`} style={{ left: `${node.x / geometry.width * 100}%`, top: `${node.y / geometry.height * 100}%` }} disabled={!canChoose} aria-current={current ? 'location' : undefined} aria-label={`${textFor(node, lang)}, ${roomName[lang === 'th' ? 1 : 0]}. ${stateLabel}`} title={`${textFor(node, lang)} · ${stateLabel}`} onClick={() => { if (canChoose) onChoose?.(node.id); }}>
            <Icon size={node.type === 'boss' ? 28 : 24} />{completed && !current && <Check size={10} className="route-visited-mark" />}{current && <span className="route-current-mark" />}
            {choiceNumbers.has(node.id) && <span className="route-choice-number" aria-hidden="true">{choiceNumbers.get(node.id)}</span>}
          </button>;
        })}
        {!geometry.positioned.length && <p className="route-empty">{t('This chapter has yet to be written.', 'บทนี้ยังรอให้จารึก')}</p>}
        <span className="route-entry-label"><Footprints size={13} />{t('YOUR JOURNEY BEGINS', 'จุดเริ่มต้นการเดินทาง')}</span>
      </div>
    </div>
    <div className="route-map-key">{Object.entries(ROOM_NAMES).map(([type, names]) => { const Icon = ROOM_ICONS[type]; return <span key={type}><Icon size={13} />{names[lang === 'th' ? 1 : 0]}</span>; })}<span className="route-key-available"><i />{t('Next rooms', 'ห้องถัดไป')}</span><span className="route-key-current"><i />{t('You are here', 'เจ้าอยู่ที่นี่')}</span></div>
  </section>;
}

export function PotionBelt({ potions = [], definitions = {}, onSelect, busy = false, lang = 'en' }) {
  const t = (en, th) => lang === 'th' ? th : en;
  return <div className="potion-belt" role="group" aria-label={t('Potion belt, three slots', 'เข็มขัดยา สามช่อง')}><span className="potion-belt-label">{t('ELIXIRS', 'น้ำทิพย์')}</span><div className="potion-slots">{Array.from({ length: 3 }, (_, index) => {
    const id = itemId(potions[index]);
    const potion = id ? lookup(definitions, id) : null;
    const Icon = potion ? ITEM_ICONS[potion.icon] || FlaskConical : FlaskConical;
    const name = potion ? textFor(potion, lang) : t('Empty slot', 'ช่องว่าง');
    return <button type="button" key={index} className={`potion-slot ${potion ? 'filled' : 'empty'}`} style={{ '--item-color': potion?.color || '#b9cf9c' }} disabled={busy || !potion} onClick={() => onSelect?.(index)} aria-label={`${index + 1}. ${name}${potion ? `. ${textFor(potion, lang, 'description')}` : ''}`} title={potion ? `${name} · ${textFor(potion, lang, 'description')}` : name}><Icon size={18} /><small>{index + 1}</small></button>;
  })}</div></div>;
}

export function RelicShelf({ relics = [], definitions = {}, onInspect, lang = 'en' }) {
  const t = (en, th) => lang === 'th' ? th : en;
  return <div className="relic-shelf" role="group" aria-label={t('Owned relics', 'เครื่องรางที่ครอบครอง')}><span className="relic-shelf-label">{t('RELICS', 'เครื่องราง')}</span><div className="relic-shelf-items">{relics.map((item, index) => {
    const id = itemId(item), relic = lookup(definitions, id);
    const Icon = ITEM_ICONS[relic.icon] || Sparkles;
    return <button type="button" key={`${id}-${index}`} className="relic-token" onClick={() => onInspect?.(id)} title={`${textFor(relic, lang)} · ${textFor(relic, lang, 'description')}`} aria-label={`${textFor(relic, lang)}. ${textFor(relic, lang, 'description')}`}><Icon size={18} /></button>;
  })}{!relics.length && <span className="relic-shelf-empty">{t('None yet', 'ยังไม่มี')}</span>}</div></div>;
}

export function MerchantExtras({ state = {}, relics = {}, potions = {}, onAction, onRemove, lang = 'en' }) {
  const t = (en, th) => lang === 'th' ? th : en;
  const gold = Number(state.gold) || 0;
  const inventory = Array.isArray(state.potions) ? state.potions.filter(Boolean) : [];
  const full = inventory.length >= (state.potionCapacity || 3);
  const owned = new Set((state.relics || []).map(itemId));
  const removalPrice = Number(state.removalPrice ?? state.shopRemovalPrice ?? 50 + 25 * (state.cardRemovals || 0));
  const removalUnavailable = Boolean(state.shopRemovalUsed) || gold < removalPrice || (state.deck?.length || 0) <= 5;
  const sections = [
    { type: 'relic', title: t('Relics from distant realms', 'เครื่องรางจากแดนไกล'), items: state.shopRelics || [], definitions: relics },
    { type: 'potion', title: t('Bottled blessings', 'พรที่บรรจุขวด'), items: state.shopPotions || [], definitions: potions },
  ];
  return <div className="merchant-extras">{sections.filter(section => section.items.length).map(section => <section className="merchant-section" key={section.type}><h3>{section.title}</h3><div className="merchant-item-grid">{section.items.map((offer, index) => {
    const id = typeof offer === 'string' ? offer : offer[`${section.type}Id`] || offer.id;
    const definition = lookup(section.definitions, id);
    const Icon = ITEM_ICONS[definition.icon] || (section.type === 'relic' ? Sparkles : FlaskConical);
    const price = Number(offer.price ?? definition.price ?? 0);
    const acquired = Boolean(offer.sold) || section.type === 'relic' && owned.has(id);
    const capacityBlocked = section.type === 'potion' && full;
    const unavailable = acquired || gold < price || capacityBlocked;
    return <button type="button" key={`${id}-${index}`} className={`merchant-item ${section.type} ${acquired ? 'acquired' : ''}`} disabled={unavailable} onClick={() => onAction?.(section.type === 'relic' ? { type: 'BUY_RELIC', relicId: id } : { type: 'BUY_POTION', potionId: id })}><span className="merchant-item-icon"><Icon size={25} /></span><strong>{textFor(definition, lang)}</strong><p>{textFor(definition, lang, 'description')}</p><span className="merchant-item-price">{acquired ? <><Check size={13} />{t('Acquired', 'รับแล้ว')}</> : capacityBlocked ? <>{t('Potion belt full', 'ช่องยาเต็มแล้ว')}</> : <><Coins size={13} />{price}<small>{t('GOLD', 'ทอง')}</small></>}</span></button>;
  })}</div></section>)}<div className="merchant-removal"><span className="merchant-removal-icon"><Trash2 size={23} /></span><div><h3>{t('Travel a little lighter', 'เดินทางให้เบากว่าเดิม')}</h3><p>{t('Remove one card from your deck. Once per merchant.', 'นำไพ่หนึ่งใบออกจากสำรับ ใช้ได้หนึ่งครั้งต่อร้านค้า')}</p></div><button type="button" className="text-button" disabled={removalUnavailable} onClick={() => onRemove?.()}>{state.shopRemovalUsed ? <><Check size={14} />{t('Already refined', 'ปรับสำรับแล้ว')}</> : <><Coins size={13} />{removalPrice}<span>{t('Remove a card', 'นำไพ่ออก')}</span><ArrowRight size={13} /></>}</button></div></div>;
}

export function StartingBlessing({ boons = [], onChoose, lang = 'en' }) {
  const t = (en, th) => lang === 'th' ? th : en;
  const choices = records(boons);
  return <div className="starting-blessings" role="group" aria-label={t('Choose a starting blessing', 'เลือกพรเริ่มต้น')}>{choices.map((boon, index) => {
    const Icon = ITEM_ICONS[boon.icon] || Gift;
    return <button type="button" className="boon-choice" key={boon.id || index} onClick={() => onChoose?.(boon.id)} disabled={Boolean(boon.disabled)}><span className="boon-number">{String(index + 1).padStart(2, '0')}</span><span className="boon-symbol"><Icon size={31} /></span><small>{t('A GIFT FOR THE ROAD', 'พรสำหรับการเดินทาง')}</small><h3>{textFor(boon, lang)}</h3><p>{textFor(boon, lang, 'description')}</p>{(boon.cost || boon.tradeoff || boon.tradeoffTh) && <span className="boon-tradeoff">{lang === 'th' ? boon.tradeoffTh || boon.tradeoff || boon.cost : boon.tradeoff || boon.cost}</span>}<span className="boon-accept">{t('Accept this blessing', 'รับพรนี้')}<ArrowRight size={14} /></span></button>;
  })}</div>;
}
