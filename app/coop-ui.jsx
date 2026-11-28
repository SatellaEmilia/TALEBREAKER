"use client";

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Crown, Flame, Gem, Heart, Link2, LogOut, Plus, Shield, Shirt, Swords, Users, Zap } from 'lucide-react';
import { cardArtwork } from '../src/game/card-artwork.js';
import { recordSharedSightings } from '../src/game/archive.js';
import { COOP_GUARD_BLOCK, COOP_GUARD_COST, UNIVERSAL_BOSS_FLOOR, UNIVERSAL_BOSS_ID, getCoopTarget } from '../src/game/coop.js';
import { CLASSES, MAX_FLOORS, RELICS, getAct, getBossInfo, getCard, getClass, getIntent, getPotion } from '../src/game/engine.js';
import { BossBanner } from './combat-guide';
import GameModal from './game-modal';
import GameSelect from './game-select';
import HeroPortrait from './hero-portrait';
import { ItemArt } from './item-art';
import { AuthForm, Button, Field, focusField, playerErrorText, playerRequest as request } from './player-auth';
import useWardrobe from './use-wardrobe';
import Wardrobe from './wardrobe';

const translate = lang => (en, th) => lang === 'th' ? th : en;
const invitePattern = /^[A-HJ-NP-Z2-9]{8}$/;
const cleanCode = value => value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 8);
const WORLD_BOSS_FEED_SIZE = 40;
const PRACTICE_STAGE_OPTIONS = Array.from({ length: MAX_FLOORS }, (_, index) => ({
  value: index + 1,
  label: String(index + 1),
}));
const errors = {
  code_required: ['Enter your friend’s invite code.', 'กรอกรหัสเชิญของเพื่อน'],
  invalid_code: ['Enter all 8 characters of the invite code.', 'กรอกรหัสเชิญให้ครบ 8 ตัวอักษร'],
  room_not_found: ['No room matches this invite code.', 'ไม่พบห้องที่ตรงกับรหัสเชิญนี้'],
  room_full: ['That room is full or has already started.', 'ห้องนี้เต็มหรือเริ่มเกมแล้ว'],
  friend_required: ['Wait for your friend to join.', 'รอเพื่อนเข้าร่วมก่อน'],
  stale_room: ['The room changed. Check the latest state and try again.', 'สถานะห้องเปลี่ยนแล้ว ตรวจสอบสถานะล่าสุดแล้วลองอีกครั้ง'],
  action_unavailable: ['You cannot take that action right now.', 'ยังไม่สามารถทำสิ่งนี้ได้ในตอนนี้'],
  sign_in_required: ['Sign in to play online.', 'เข้าสู่ระบบเพื่อเล่นออนไลน์'],
  admin_required: ['Sign in as an administrator to test stages.', 'เข้าสู่ระบบผู้ดูแลเพื่อทดสอบด่าน'],
  invalid_stage: ['Choose a stage from 1 to 30.', 'เลือกด่านตั้งแต่ 1 ถึง 30'],
  practice_room_required: ['Open a practice room to test stages.', 'เปิดห้องฝึกซ้อมเพื่อทดสอบด่าน'],
};

function coopErrorText(error, t) {
  if (Object.hasOwn(errors, error.code)) return t(...errors[error.code]);
  return playerErrorText(error, t);
}

function validateInviteCode(value) {
  if (!value) return 'code_required';
  return invitePattern.test(value) ? null : 'invalid_code';
}

function retryRevision(error, room, target) {
  const fresh = error.room;
  if (error.code !== 'stale_room' || fresh?.code !== room?.code || !fresh?.game || !room.game) return null;
  const { phase, floor, turn, enemies } = fresh.game;
  if (phase !== room.game.phase || floor !== room.game.floor || turn !== room.game.turn) return null;
  if (target && !enemies.some(enemy => enemy.uid === target && enemy.hp > 0)) return null;
  return fresh.revision;
}

function Gateway({ children, outfits, t }) {
  return <div className="coop-gateway">
    <div className="coop-intro">
      <h1>{t('Play with a friend', 'เล่นกับเพื่อน')}</h1>
      <p>{t('Journey through Himmapan, the Sea of Illusions, and Lanka together. Bring separate decks and plan each turn as a team.', 'ออกเดินทางผ่านหิมพานต์ สมุทรมายา และลงกาด้วยกัน ใช้สำรับของตนเองและวางแผนแต่ละเทิร์นเป็นทีม')}</p>
      <div className="coop-duo" aria-hidden="true">
        <HeroPortrait classId="hanuman" outfit={outfits.hanuman} className="coop-hero-art" width="200" height="200" />
        <HeroPortrait classId="aphai" outfit={outfits.aphai} className="coop-hero-art" width="200" height="200" />
      </div>
    </div>
    {children}
  </div>;
}

function PracticeStagePicker({ initialFloor = 1, inRoom = false, busy, onTest, t }) {
  const fieldId = useId();
  const titleId = useId();

  function submit(event) {
    event.preventDefault();
    if (!busy) onTest(Number(new FormData(event.currentTarget).get('floor')));
  }

  return <form className="coop-practice-controls" aria-labelledby={titleId} onSubmit={submit}>
    <div>
      <h2 id={titleId}>{inRoom ? t('Practice room', 'ห้องฝึกซ้อม') : t('Test stages', 'ทดสอบด่าน')}</h2>
      <p>{inRoom ? t('Start a fresh attempt at any stage.', 'เริ่มทดสอบด่านใดก็ได้อีกครั้ง')
        : t('Practice with an automatic companion and a separate boss health bar.', 'ฝึกซ้อมกับเพื่อนร่วมทีมอัตโนมัติและพลังชีวิตบอสเฉพาะห้อง')}</p>
    </div>
    <div className="coop-practice-fields">
      <label htmlFor={fieldId}>{t('Stage', 'ด่าน')}</label>
      <GameSelect id={fieldId} name="floor" defaultValue={initialFloor} disabled={busy} options={PRACTICE_STAGE_OPTIONS} />
      <Button type="submit" disabled={busy}>{t('Test stage', 'ทดสอบด่าน')}</Button>
    </div>
  </form>;
}

function RoomMenu({ code, setCode, create, join, practice, busy, t }) {
  const [issue, setIssue] = useState(null);
  function changeCode(event) {
    const value = cleanCode(event.target.value);
    setCode(value);
    if (issue) setIssue(validateInviteCode(value));
  }
  function submit(event) {
    event.preventDefault();
    const result = validateInviteCode(code);
    setIssue(result);
    if (result) focusField(event.currentTarget, 'code');
    else join();
  }
  return <section className="coop-panel coop-room-menu">
    <h2>{t('Find your party', 'รวมทีม')}</h2>
    <p>{t('Create a private room or join one with your friend’s invite code.', 'สร้างห้องส่วนตัวหรือเข้าร่วมด้วยรหัสเชิญของเพื่อน')}</p>
    <Button variant="primary" onClick={create} disabled={busy}><Plus />{t('Create room', 'สร้างห้อง')}</Button>
    <form className="coop-form" noValidate onSubmit={submit}>
      <Field className="coop-code-input" name="code" value={code} label={t('Invite code', 'รหัสเชิญ')} onChange={changeCode}
        autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder={t('8-character code', 'รหัส 8 ตัวอักษร')} issue={issue ? t(...errors[issue]) : undefined} />
      <Button type="submit" disabled={busy}><Users />{t('Join room', 'เข้าห้อง')}</Button>
    </form>
    {practice && <PracticeStagePicker busy={busy} onTest={practice} t={t} />}
  </section>;
}

function PlayerList({ players, userId, hostId, phase, lang, outfits }) {
  const t = translate(lang);
  return <div className="coop-party" aria-label={t('Your party', 'ทีมของคุณ')}>
    {players.map(player => {
      const hero = getClass(player.legendId);
      const game = player.run;
      return <article key={player.id} className={`coop-member ${player.id === userId ? 'you' : ''}`}>
        <div className="coop-member-portrait"><HeroPortrait classId={hero.id} outfit={player.id === userId ? outfits[hero.id] : undefined} className="coop-hero-art" width="66" height="66" /></div>
        <div>
          <strong className="coop-member-name">{player.name}</strong>
          <p>{t(hero.name, hero.nameTh)}</p>
          {game ? <div className="coop-member-stats">
            <span title={t('HP', 'พลังชีวิต')}><Heart size={13} />{game.hp}/{game.maxHp}</span>
            {phase === 'battle' && <>
              <span title={t('Block', 'เกราะ')}><Shield size={13} />{game.block}</span>
              <span title={t('Energy', 'พลังงาน')}><Zap size={13} />{game.energy}/{game.maxEnergy}</span>
            </>}
            {game.hp <= 0 && phase === 'battle' ? <span>{t('Downed', 'ล้มลง')}</span> : player.ready && ['battle', 'reward', 'camp', 'relic'].includes(phase) && <span className="coop-ready"><Check size={13} />{t('Ready', 'พร้อม')}</span>}
          </div> : <div className="coop-badges">
            {player.id === userId && <span>{t('You', 'คุณ')}</span>}
            {player.id === hostId && <span>{t('Host', 'เจ้าของห้อง')}</span>}
          </div>}
        </div>
      </article>;
    })}
    {players.length < 2 && <article className="coop-member empty">
      <div className="coop-member-portrait"><Users size={23} /></div>
      <div><strong className="coop-member-name">{t('Invite a friend', 'เชิญเพื่อน')}</strong><p>{t('Waiting for a second player', 'รอผู้เล่นคนที่สอง')}</p></div>
    </article>}
  </div>;
}

function BossHealthMeter({ hp, maxHp, label, number }) {
  const health = `${number.format(hp)} / ${number.format(maxHp)} HP`;
  return <>
    <span className="coop-world-boss-hp">{health}</span>
    <div className="coop-world-boss-meter" role="progressbar" aria-label={label}
      aria-valuemin={0} aria-valuemax={maxHp} aria-valuenow={hp} aria-valuetext={health}>
      <span style={{ width: `${100 * hp / maxHp}%` }} />
    </div>
  </>;
}

function WorldBossPanel({ boss, offline, lang, id, inEncounter }) {
  const t = translate(lang);
  const number = new Intl.NumberFormat(lang === 'th' ? 'th-TH' : 'en-US');
  return <section className="coop-world-boss" id={id} aria-labelledby={`${id}-title`}>
    <div className="coop-world-boss-health">
      <div className="coop-world-boss-title">
        <Crown size={23} aria-hidden="true" />
        {inEncounter ? <h2 id={`${id}-title`}>{t('Shared boss health', 'พลังชีวิตบอสที่ใช้ร่วมกัน')}</h2>
          : <div><p>{t('Room 30 world boss', 'บอสโลกห้อง 30')}</p><h2 id={`${id}-title`} lang="th">สังข์ทอง</h2></div>}
      </div>
      {boss ? <>
        <BossHealthMeter hp={boss.hp} maxHp={boss.maxHp} number={number} label={t('Shared boss health', 'พลังชีวิตบอสที่ใช้ร่วมกัน')} />
        <p>{boss.hp === 0 ? t('The world boss has fallen.', 'บอสโลกพ่ายแพ้แล้ว') : t('Every party fights the same boss.', 'ทุกทีมร่วมกันต่อสู้กับบอสตัวเดียวกัน')}</p>
      </> : <p role="status">{offline ? t('Reconnecting to the world boss…', 'กำลังเชื่อมต่อกับบอสโลกอีกครั้ง…') : t('Loading shared health…', 'กำลังโหลดพลังชีวิตบอส…')}</p>}
    </div>
    <div className="coop-world-boss-feed">
      <h3 id={`${id}-feed-title`}><Swords size={16} aria-hidden="true" />{t('Live hits', 'การโจมตีล่าสุด')}</h3>
      {offline && boss && <p role="status">{t('Reconnecting…', 'กำลังเชื่อมต่อใหม่…')}</p>}
      <div role="log" aria-labelledby={`${id}-feed-title`}>
        {boss && (boss.hits.length ? <ol>
          {boss.hits.slice().reverse().map(hit => <li key={hit.id}>
            <strong dir="auto">{hit.playerName}</strong><span>{number.format(hit.damage)} {t('damage', 'ความเสียหาย')}</span>
          </li>)}
        </ol> : <p>{t('No hits yet.', 'ยังไม่มีการโจมตี')}</p>)}
      </div>
    </div>
  </section>;
}

function PracticeBossHealth({ enemy, lang }) {
  const t = translate(lang);
  const number = new Intl.NumberFormat(lang === 'th' ? 'th-TH' : 'en-US');
  const label = t('Practice boss health', 'พลังชีวิตบอสฝึกซ้อม');
  return <section className="coop-practice-boss">
    <h2>{label}</h2>
    <BossHealthMeter hp={enemy.hp} maxHp={enemy.maxHp} number={number} label={label} />
  </section>;
}

function Lobby({ room, user, busy, send, lang, report, outfits }) {
  const t = translate(lang);
  const host = user.id === room.hostId;
  const member = room.players.find(player => player.id === user.id);
  const hero = getClass(member?.legendId);
  async function copyInvite() {
    const inviteUrl = new URL('/coop', window.location.origin);
    inviteUrl.searchParams.set('join', room.code);
    try {
      await navigator.clipboard.writeText(inviteUrl.href);
      report(t('Invite link copied.', 'คัดลอกลิงก์เชิญแล้ว'));
    } catch {
      report(t('Share the invite code above with your friend.', 'ส่งรหัสเชิญด้านบนให้เพื่อน'));
    }
  }
  return <div className="coop-lobby">
    <div className="coop-lobby-head">
      <div><h1>{t('Private room', 'ห้องส่วนตัว')}</h1><p>{t('Send the invite link or code to one friend.', 'ส่งลิงก์หรือรหัสเชิญให้เพื่อนหนึ่งคน')}</p></div>
      <div className="coop-invite">
        <strong aria-label={`${t('Invite code', 'รหัสเชิญ')} ${room.code}`}>{room.code}</strong>
        <Button onClick={copyInvite}><Link2 />{t('Copy invite link', 'คัดลอกลิงก์เชิญ')}</Button>
      </div>
    </div>
    <PlayerList players={room.players} userId={user.id} hostId={room.hostId} lang={lang} outfits={outfits} />
    <section className="coop-panel">
      <h2>{t('Choose your legend', 'เลือกตัวละคร')}</h2>
      <div className="coop-legend-grid" role="group" aria-label={t('Choose your legend', 'เลือกตัวละคร')}>
        {Object.values(CLASSES).map(legend => <button
          type="button"
          key={legend.id}
          className="coop-legend"
          style={{ '--legend-color': legend.color }}
          aria-pressed={hero.id === legend.id}
          disabled={busy}
          onClick={() => { if (hero.id !== legend.id) send('legend', { legendId: legend.id }); }}
        >
          <HeroPortrait classId={legend.id} outfit={outfits[legend.id]} className="coop-hero-art" width="94" height="94" />
          <strong>{t(legend.name, legend.nameTh)}</strong>
        </button>)}
      </div>
      <p className="coop-legend-detail" aria-live="polite">{t(hero.passive, hero.passiveTh)}</p>
      <div className="coop-lobby-actions">
        <Button variant="quiet" disabled={busy} onClick={() => send('leave')}><LogOut />{t('Leave room', 'ออกจากห้อง')}</Button>
        {host ? <Button variant="primary" disabled={busy || room.players.length !== 2} onClick={() => send('start')}>{t('Start adventure', 'เริ่มการผจญภัย')}<ArrowRight /></Button>
          : <p>{t('Waiting for the host to start.', 'รอเจ้าของห้องเริ่มเกม')}</p>}
      </div>
    </section>
  </div>;
}

const enemyArt = enemy => {
  if (enemy.id === 'rootwarden' || enemy.id === 'rootbud') return 'rootwarden';
  if (enemy.id === UNIVERSAL_BOSS_ID) return UNIVERSAL_BOSS_ID;
  return ({ wraith: 'wraith', naga: 'naga', boss: 'boss', tidequeen: 'tidequeen' })[enemy.art] || 'yaksha';
};

function StatusCounts({ statuses, t }) {
  const effects = [
    ['strength', t('Strength', 'พลังโจมตี')],
    ['dexterity', t('Dexterity', 'ความคล่องตัว')],
    ['weak', t('Weak', 'อ่อนแรง')],
    ['vulnerable', t('Vulnerable', 'เปราะบาง')],
    ['poison', t('Burn', 'เผาไหม้')],
  ].filter(([key]) => statuses?.[key] > 0);
  return effects.length ? <span className="coop-enemy-effects">{effects.map(([key, label]) => <span key={key}>{label} {statuses[key]}</span>)}</span> : null;
}

function EnemyTile({ enemy, game, active, onTarget, t }) {
  const worldBoss = enemy.id === UNIVERSAL_BOSS_ID;
  const target = game.players.find(player => player.id === getCoopTarget(game, enemy));
  const intent = getIntent(enemy, target?.run?.statuses);
  const attacking = intent.lethal || intent.damage > 0;
  const Icon = enemy.id === 'rootbud' ? Flame : attacking ? Swords : Shield;
  return <button type="button" className={`coop-enemy ${worldBoss ? 'coop-world-boss-enemy' : ''} ${active ? 'targetable' : ''}`} disabled={!active} onClick={() => onTarget(enemy.uid)}>
    <span className={`coop-enemy-intent ${attacking ? 'attack' : ''}`}>
      <Icon size={12} />
      {enemy.id === 'rootbud' ? t('Powers slam', 'เสริมการฟาด') : t(intent.label, intent.labelTh)}
      {intent.targetsParty && <span>· {t('Entire party', 'ทั้งทีม')}</span>}
      {attacking && target && <span>→ {target.name}</span>}
    </span>
    {enemy.id === 'rootbud' ? <span className="coop-rootbud" aria-hidden="true"><Flame size={35} /></span> : <img src={`/art/pixel/${enemyArt(enemy)}.png`} alt="" width="140" height="140" />}
    <strong lang={worldBoss ? 'th' : undefined}>{t(enemy.name, enemy.nameTh)}</strong>
    {!worldBoss && <>
      <span className="coop-healthbar" aria-hidden="true"><span style={{ width: `${100 * enemy.hp / enemy.maxHp}%` }} /></span>
      <span className="coop-enemy-hp">
        <span><Heart size={11} />{enemy.hp}/{enemy.maxHp}</span>
        {enemy.block > 0 && <span><Shield size={11} />{enemy.block}</span>}
      </span>
    </>}
    <StatusCounts statuses={enemy.statuses} t={t} />
  </button>;
}

function Technique({ instance, onClick, selected, disabled, t }) {
  const card = getCard(instance);
  if (!card) return null;
  return <button type="button" className={`coop-card ${card.type}`} onClick={onClick} disabled={disabled} aria-pressed={selected}>
    <img src={cardArtwork(card)} alt="" width="96" height="96" draggable="false" />
    <span className="coop-card-cost" aria-label={`${card.cost} ${t('Energy', 'พลังงาน')}`}><Zap size={10} />{card.cost}</span>
    <strong>{t(card.name, card.nameTh)}</strong>
    <small>{t(card.description, card.descriptionTh)}</small>
  </button>;
}

function Potions({ run, busy, onUse, onDiscard, selection, inBattle = false, t }) {
  if (!run.potions?.some(Boolean)) return null;
  return <details className="coop-potions">
    <summary>{t('Potions', 'โอสถ')} · {run.potions.filter(Boolean).length}</summary>
    <div>
      {run.potions.map((entry, slot) => {
        const potion = getPotion(entry);
        const key = `potion-${slot}`;
        if (!potion) return null;
        const canUse = (inBattle || potion.usableOutsideBattle) && (!potion.heal || run.hp < run.maxHp);
        return <article key={key}>
          <div className="coop-potion-info"><ItemArt kind="potion" id={potion.id} size={35} /><div><strong>{t(potion.name, potion.nameTh)}</strong><p>{t(potion.description, potion.descriptionTh)}</p></div></div>
          <Button disabled={busy || !canUse} aria-pressed={selection?.key === key} onClick={() => onUse(potion, slot, key)}>{t('Use', 'ใช้')}</Button>
          <Button variant="quiet" disabled={busy} onClick={() => onDiscard(slot)}>{t('Discard', 'ทิ้ง')}</Button>
        </article>;
      })}
    </div>
  </details>;
}

function Combat({ game, player, busy, send, lang }) {
  const [selection, setSelection] = useState(null);
  const t = translate(lang);
  const run = player.run;
  const inactive = busy || player.ready || run.hp <= 0;
  const ally = game.players.find(member => member.id !== player.id);
  const boss = getBossInfo(game);
  const worldBoss = game.enemies.some(enemy => enemy.id === UNIVERSAL_BOSS_ID);
  const background = game.location?.background || getAct(game).background;
  const turnInstruction = game.practice
    ? t('Your practice companion takes its turn automatically.', 'เพื่อนร่วมทีมฝึกซ้อมจะเล่นเทิร์นโดยอัตโนมัติ')
    : t('Enemies act after both players finish.', 'ศัตรูจะลงมือเมื่อผู้เล่นทั้งสองจบเทิร์น');
  const bossInstruction = game.practice
    ? t('Deal as much damage as you can before ending your turn.', 'สร้างความเสียหายให้มากที่สุดก่อนจบเทิร์น')
    : t('Deal as much damage as you can before both players end their turn.', 'สร้างความเสียหายให้มากที่สุดก่อนที่ผู้เล่นทั้งสองจะจบเทิร์น');
  const play = (action, name, needsTarget) => {
    if (needsTarget) setSelection(current => current?.key === action.key ? null : { ...action, name });
    else {
      setSelection(null);
      send(action.move);
    }
  };
  function target(uid) {
    if (inactive || !selection) return;
    send({ ...selection.move, target: uid });
    setSelection(null);
  }
  return <>
    {boss && <div className="coop-boss"><BossBanner info={boss} lang={lang} /></div>}
    <section className="coop-field" aria-label={t('Enemies', 'ศัตรู')} style={{ '--coop-field': `url('/art/pixel/${background}')` }}>
      {game.enemies.filter(enemy => enemy.hp > 0).map(enemy => <EnemyTile key={enemy.uid} enemy={enemy} game={game} active={Boolean(!inactive && selection)} onTarget={target} t={t} />)}
    </section>
    <div className="coop-turn-actions">
      <div>
        <h2>{t('Your hand', 'ไพ่ในมือ')}</h2>
        <span className="coop-energy"><Zap size={15} />{run.energy}/{run.maxEnergy} {t('Energy', 'พลังงาน')}</span>
        <StatusCounts statuses={run.statuses} t={t} />
      </div>
      <div>
        <Button disabled={inactive || run.energy < COOP_GUARD_COST || !ally || ally.run.hp <= 0 || player.guardUsed}
          title={t(`Spend ${COOP_GUARD_COST} Energy to give your ally ${COOP_GUARD_BLOCK} Block, once per turn.`, `ใช้พลังงาน ${COOP_GUARD_COST} หน่วยเพื่อมอบเกราะ ${COOP_GUARD_BLOCK} หน่วยให้เพื่อน หนึ่งครั้งต่อเทิร์น`)}
          onClick={() => { setSelection(null); send({ type: 'GUARD_ALLY' }); }}><Shield />{t('Guard ally', 'มอบเกราะ')} ({COOP_GUARD_COST})</Button>
        <Button variant="primary" disabled={inactive} onClick={() => { setSelection(null); send({ type: 'END_TURN' }); }}><Check />{t('End turn', 'จบเทิร์น')}</Button>
      </div>
    </div>
    <div className="coop-combat-status" role="status">
      {run.hp <= 0 ? <p>{t('You are downed. Your ally can still win this fight.', 'คุณล้มลง เพื่อนยังสามารถเอาชนะศัตรูได้')}</p>
        : player.ready ? <p>{t('Ready. Waiting for your ally to end their turn.', 'พร้อมแล้ว รอเพื่อนจบเทิร์น')}</p>
          : selection ? <><p>{t('Choose an enemy for', 'เลือกศัตรูสำหรับ')} <strong>{selection.name}</strong>.</p><Button variant="quiet" onClick={() => setSelection(null)}>{t('Cancel', 'ยกเลิก')}</Button></>
            : <p>{worldBoss ? bossInstruction : turnInstruction}</p>}
    </div>
    <div className="coop-hand">
      {(run.hand || []).map(instance => {
        const card = getCard(instance);
        if (!card) return null;
        return <Technique key={instance.uid} instance={instance} t={t} disabled={inactive || run.energy < card.cost} selected={selection?.key === instance.uid} onClick={() => play({ key: instance.uid, move: { type: 'PLAY_CARD', uid: instance.uid } }, t(card.name, card.nameTh), card.target === 'enemy')} />;
      })}
    </div>
    <Potions run={run} busy={inactive} selection={selection} inBattle t={t}
      onUse={(potion, slot, key) => play({ key, move: { type: 'USE_POTION', slot } }, t(potion.name, potion.nameTh), potion.target === 'enemy')}
      onDiscard={slot => { setSelection(null); send({ type: 'DISCARD_POTION', slot }); }} />
  </>;
}

function RelicsOwned({ relics, t }) {
  if (!relics?.length) return null;
  return <details className="coop-potions">
    <summary>{t('Relics', 'เครื่องราง')} · {relics.length}</summary>
    <div>
      {relics.map(id => RELICS[id] && <article key={id} className="coop-owned-relic">
        <Gem size={16} />
        <div><strong>{t(RELICS[id].name, RELICS[id].nameTh)}</strong><p>{t(RELICS[id].description, RELICS[id].descriptionTh)}</p></div>
      </article>)}
    </div>
  </details>;
}

function RelicReward({ player, busy, send, t }) {
  const run = player.run;
  return <section className="coop-panel coop-stage-message">
    <Gem size={34} />
    <h2>{t('Claim an act relic', 'รับเครื่องรางประจำบท')}</h2>
    {player.ready ? <p role="status">{t('Waiting for your ally to claim a relic.', 'รอเพื่อนรับเครื่องราง')}</p> : <>
      <p>{t('Your maximum HP and Energy have increased. Choose a relic for the rest of the journey.', 'พลังชีวิตสูงสุดและพลังงานเพิ่มขึ้นแล้ว เลือกเครื่องรางสำหรับการเดินทางที่เหลือ')}</p>
      <div className="coop-hand coop-rewards coop-relic-choices">
        {run.relicChoices?.map(id => {
          const relic = RELICS[id];
          return relic && <button type="button" key={id} className="coop-card coop-relic-choice" disabled={busy} onClick={() => send({ type: 'CHOOSE_RELIC', relicId: id })}>
            <ItemArt kind="relic" id={id} size={49} />
            <strong>{t(relic.name, relic.nameTh)}</strong>
            <small>{t(relic.description, relic.descriptionTh)}</small>
          </button>;
        })}
      </div>
    </>}
  </section>;
}

function Downtime({ game, player, busy, send, leave, t }) {
  const [chooseUpgrade, setChooseUpgrade] = useState(false);
  if (game.phase === 'victory' || game.phase === 'defeat') {
    const won = game.phase === 'victory';
    const worldBoss = game.enemies.some(enemy => enemy.id === UNIVERSAL_BOSS_ID);
    let title = t('Your party has fallen', 'ทีมของคุณพ่ายแพ้');
    let message = worldBoss ? t('Your damage counts toward the shared fight.', 'ความเสียหายที่คุณทำยังคงนับในการต่อสู้ร่วมกัน') : t('Your journey ends here. Gather your party for another attempt.', 'การเดินทางสิ้นสุดลงที่นี่ รวมทีมเพื่อลองใหม่อีกครั้ง');
    if (game.practice) {
      title = won ? t('Practice complete', 'ฝึกซ้อมสำเร็จ') : t('Your practice party has fallen', 'ทีมฝึกซ้อมของคุณพ่ายแพ้');
      message = t('Choose a stage to start another attempt.', 'เลือกด่านเพื่อเริ่มทดสอบอีกครั้ง');
    } else if (won && worldBoss) {
      title = t('The world boss has fallen', 'บอสโลกพ่ายแพ้แล้ว');
      message = t('Players across all rooms defeated สังข์ทอง together.', 'ผู้เล่นจากทุกห้องร่วมกันปราบสังข์ทองสำเร็จ');
    } else if (won) {
      title = t('Lanka is free', 'ลงกาเป็นอิสระแล้ว');
      message = t('Together, you defeated the Tenfold King and completed all three acts.', 'คุณร่วมมือกันเอาชนะราชาทศพักตร์และเล่นครบทั้งสามบท');
    }
    return <section className="coop-panel coop-stage-message">
      {won ? <Crown size={35} /> : <Swords size={35} />}
      <h2>{title}</h2>
      <p>{message}</p>
      <Button variant="primary" disabled={busy} onClick={leave}>
        {game.practice ? t('Leave practice', 'ออกจากห้องฝึกซ้อม') : t('Return to rooms', 'กลับไปหน้าห้อง')}<ArrowRight />
      </Button>
    </section>;
  }
  if (game.phase === 'relic') return <RelicReward player={player} busy={busy} send={send} t={t} />;
  const waiting = player.ready;
  const run = player.run;
  if (game.phase === 'reward') return <section className="coop-panel coop-stage-message">
    <h2>{t('Choose a technique', 'เลือกไพ่วิชา')}</h2>
    {waiting ? <p role="status">{t('Waiting for your ally to choose.', 'รอเพื่อนเลือกไพ่')}</p> : <>
      <div className="coop-hand coop-rewards">
        {(run.rewardCards || []).map(cardId => <Technique key={cardId} instance={{ id: cardId, upgraded: run.rewardUpgraded }} t={t} disabled={busy}
          onClick={() => send({ type: 'CHOOSE_REWARD', cardId })} />)}
      </div>
      <Button variant="quiet" disabled={busy} onClick={() => send({ type: 'SKIP_REWARD' })}>{t('Skip reward', 'ข้ามรางวัล')}</Button>
    </>}
  </section>;
  return <section className="coop-panel coop-stage-message">
    <h2>{t('Rest at the camp', 'พักที่ค่าย')}</h2>
    {waiting ? <p role="status">{t('Waiting for your ally to finish.', 'รอเพื่อนเลือกเสร็จ')}</p> : <>
      <p>{t('Restore HP or upgrade one technique before continuing.', 'ฟื้นพลังชีวิตหรืออัปเกรดไพ่หนึ่งใบก่อนเดินทางต่อ')}</p>
      <div className="coop-camp-actions">
        <Button disabled={busy} onClick={() => send({ type: 'CAMP_HEAL' })}><Heart />{t('Rest', 'พักฟื้น')}</Button>
        <Button disabled={busy || !run.deck?.some(card => !card.upgraded)} aria-expanded={chooseUpgrade} onClick={() => setChooseUpgrade(value => !value)}><Flame />{t('Upgrade a card', 'อัปเกรดไพ่')}</Button>
        <Button variant="quiet" disabled={busy} onClick={() => send({ type: 'LEAVE' })}>{t('Skip camp', 'ข้ามค่าย')}</Button>
      </div>
      {chooseUpgrade && <div className="coop-hand coop-rewards">
        {run.deck.filter(card => !card.upgraded).map(instance => <Technique key={instance.uid} instance={{ ...instance, upgraded: true }}
          t={t} disabled={busy} onClick={() => send({ type: 'CAMP_UPGRADE', uid: instance.uid })} />)}
      </div>}
    </>}
  </section>;
}

function Adventure({ room, user, admin, busy, send, lang, worldBossPanel, outfits }) {
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [practiceAttempt, setPracticeAttempt] = useState(0);
  const t = translate(lang);
  const game = room.game;
  const player = game.players.find(member => member.id === user.id);
  const act = getAct(game);
  const location = game.location || act;
  const action = move => send('action', { action: move, revision: room.revision });
  const practiceBoss = game.practice && game.enemies.find(enemy => enemy.id === UNIVERSAL_BOSS_ID);

  async function testStage(floor) {
    if (await send('jump', { floor, revision: room.revision })) setPracticeAttempt(attempt => attempt + 1);
  }

  return <div className="coop-run">
    <div className="coop-heading">
      <div><h1 lang={location.name === 'สังข์ทอง' ? 'th' : undefined}>{t(location.name, location.nameTh)}</h1><p>{t('Act', 'บทที่')} {act.id} · {t(act.name, act.nameTh)} · {t('Stage', 'ด่าน')} {game.floor}/{game.maxFloors}</p></div>
      {game.phase === 'battle' && <span className="coop-turn">{t('Round', 'รอบที่')} {game.turn}</span>}
    </div>
    {game.practice && admin && <PracticeStagePicker key={game.floor} initialFloor={game.floor} inRoom busy={busy} onTest={testStage} t={t} />}
    <PlayerList players={game.players} userId={user.id} hostId={room.hostId} phase={game.phase} lang={lang} outfits={outfits} />
    {practiceBoss ? <PracticeBossHealth enemy={practiceBoss} lang={lang} /> : worldBossPanel}
    {player && (game.phase === 'battle'
      ? <Combat key={`${game.floor}-${game.turn}-${practiceAttempt}`} game={game} player={player} busy={busy} send={action} lang={lang} />
      : <Downtime key={`${game.floor}-${game.phase}-${practiceAttempt}`} game={game} player={player} busy={busy} send={action} leave={() => send('leave')} t={t} />)}
    {player && !player.ready && ['reward', 'camp', 'relic'].includes(game.phase) && <Potions run={player.run} busy={busy} t={t}
      onUse={(_, slot) => action({ type: 'USE_POTION', slot })}
      onDiscard={slot => action({ type: 'DISCARD_POTION', slot })} />}
    {player && <RelicsOwned relics={player.run.relics} t={t} />}
    {game.phase !== 'victory' && game.phase !== 'defeat' && <div className="coop-leave">
      {game.practice ? <Button variant="quiet" disabled={busy} onClick={() => send('leave')}><LogOut />{t('Leave practice', 'ออกจากห้องฝึกซ้อม')}</Button> : confirmLeave ? <>
        <p>{t('Leaving ends this adventure for both players.', 'การออกจากห้องจะจบการผจญภัยของผู้เล่นทั้งสอง')}</p>
        <Button disabled={busy} onClick={() => setConfirmLeave(false)}>{t('Keep playing', 'เล่นต่อ')}</Button>
        <Button variant="quiet" disabled={busy} onClick={() => send('leave')}><LogOut />{t('End adventure', 'จบการผจญภัย')}</Button>
      </> : <Button variant="quiet" disabled={busy} onClick={() => setConfirmLeave(true)}><LogOut />{t('Leave adventure', 'ออกจากการผจญภัย')}</Button>}
    </div>}
  </div>;
}

export default function CoopScreen({ lang, onBack, onLanguageChange }) {
  const t = translate(lang);
  const { outfits, changeOutfit, saved } = useWardrobe();
  const [wardrobeClass, setWardrobeClass] = useState(null);
  const [session, setSession] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [offline, setOffline] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [watchBoss, setWatchBoss] = useState(false);
  const [bossFeed, setBossFeed] = useState(null);
  const [bossOffline, setBossOffline] = useState(false);
  const bossPanelId = useId();
  const wardrobeTrigger = useRef(null);
  const pending = useRef(false);
  const sequence = useRef(0);
  const checkedInvite = useRef(false);
  const alive = useRef(true);
  const room = session?.room;
  const user = session?.user;
  const admin = session?.admin === true;
  const userId = user?.id;
  const roomCode = room?.code;
  const background = room?.game?.location?.background || getAct(room?.game).background;
  const practice = room?.game?.practice === true;
  const atWorldBoss = !practice && room?.game?.floor === UNIVERSAL_BOSS_FLOOR;
  const showWorldBoss = Boolean(userId && !practice && (atWorldBoss || watchBoss));
  const roomBoss = atWorldBoss ? session.boss : null;
  const worldBoss = bossFeed && roomBoss ? { ...bossFeed, hp: Math.min(bossFeed.hp, roomBoss.hp) } : bossFeed || roomBoss;

  useEffect(() => {
    const game = room?.game;
    if (!userId || game?.practice || !game?.enemies?.length || !game.players.some(player => player.id === userId)) return;
    try { recordSharedSightings(localStorage, game.enemies.map(enemy => enemy.id)); } catch { /* Browser storage may be unavailable. */ }
  }, [room?.game, userId]);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    if (checkedInvite.current) return;
    checkedInvite.current = true;
    const invite = new URL(window.location.href).searchParams.get('join')?.toUpperCase();
    if (invitePattern.test(invite || '')) setCode(invite);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    request('/session', undefined, controller.signal).then(data => setSession(data)).catch(error => {
      if (!controller.signal.aborted) setNotice({ error });
    });
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    if (!userId || !roomCode) return;
    const controller = new AbortController();
    let timer;
    async function sync() {
      const version = sequence.current;
      try {
        if (pending.current) return;
        const data = await request('/room', undefined, controller.signal);
        if (controller.signal.aborted || version !== sequence.current) return;
        setOffline(false);
        if (!data.room) setNotice({ closed: true });
        setSession(current => current?.user?.id === userId && current.room?.code === roomCode ? { ...current, ...data, boss: data.boss } : current);
      } catch (error) {
        if (controller.signal.aborted || version !== sequence.current) return;
        if (error.status === 401) setSession({ user: null, room: null });
        else setOffline(true);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(sync, 1000);
      }
    }
    timer = setTimeout(sync, 800);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [roomCode, userId]);

  useEffect(() => {
    if (!showWorldBoss) return;
    const controller = new AbortController();
    let timer;
    let cursor;
    async function syncBoss() {
      let nextPoll = 1000;
      try {
        const { boss } = await request(cursor === undefined ? '/boss' : `/boss?after=${cursor}`, undefined, controller.signal);
        if (controller.signal.aborted) return;
        const initial = cursor === undefined;
        cursor = boss.hits.at(-1)?.id ?? cursor ?? 0;
        setBossOffline(false);
        setBossFeed(current => initial || !current ? boss : {
          ...boss, hits: [...current.hits, ...boss.hits].slice(-WORLD_BOSS_FEED_SIZE),
        });
        if (!initial && boss.hits.length === WORLD_BOSS_FEED_SIZE) nextPoll = 0;
      } catch {
        if (!controller.signal.aborted) setBossOffline(true);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(syncBoss, nextPoll);
      }
    }
    syncBoss();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [showWorldBoss]);

  async function mutate(path, body) {
    if (pending.current) return false;
    pending.current = true;
    sequence.current += 1;
    setBusy(true);
    setNotice(null);
    try {
      const data = await request(path, body).catch(error => {
        const revision = path === '/room/action' ? retryRevision(error, room, body.action.target) : null;
        if (revision == null || !alive.current) throw error;
        return request(path, { ...body, revision });
      });
      if (!alive.current) return false;
      setOffline(false);
      setSession(current => ({ ...current, ...data }));
      return true;
    } catch (error) {
      if (!alive.current) return false;
      if (error.room !== undefined) setSession(current => ({ ...current, room: error.room, boss: error.boss }));
      if (error.status === 401 && userId) setSession({ user: null, room: null });
      setNotice({ error });
      return false;
    } finally {
      pending.current = false;
      if (alive.current) setBusy(false);
    }
  }

  function send(command, body = {}) {
    return mutate(`/room/${command}`, { ...body, code: roomCode });
  }

  async function join() {
    if (await mutate('/room/join', { code })) {
      setCode('');
      const url = new URL(window.location.href);
      url.searchParams.delete('join');
      window.history.replaceState(window.history.state, '', url);
    }
  }

  function openWardrobe() {
    const players = room?.game?.players || room?.players;
    setWardrobeClass(getClass(players?.find(player => player.id === userId)?.legendId).id);
  }

  function closeWardrobe() {
    setWardrobeClass(null);
    requestAnimationFrame(() => wardrobeTrigger.current?.focus({ preventScroll: true }));
  }

  const inEncounter = atWorldBoss && room.game.enemies.some(enemy => enemy.id === UNIVERSAL_BOSS_ID);
  const worldBossPanel = showWorldBoss && <WorldBossPanel boss={worldBoss} offline={bossOffline} lang={lang} id={bossPanelId} inEncounter={inEncounter} />;
  const wardrobeTitle = t('Wardrobe', 'ตู้เสื้อผ้า');
  return <>
  <main className={`coop-screen ${lang === 'th' ? 'coop-thai' : ''}`} inert={Boolean(wardrobeClass)} style={{ '--coop-background': `url('/art/pixel/${background}')` }}>
    <div className="coop-frame">
      <header className="coop-topbar">
        <Button variant="quiet" onClick={onBack}><ArrowLeft />{t('Title menu', 'เมนูหลัก')}</Button>
        <span className="coop-brand">TALEBREAKERS</span>
        <div className="coop-account">
          {user && <span title={user.name}>{user.name}</span>}
          <Button ref={wardrobeTrigger} className="coop-button quiet coop-wardrobe-trigger" onClick={openWardrobe} aria-haspopup="dialog" aria-label={wardrobeTitle} title={wardrobeTitle}><Shirt aria-hidden="true" /><span>{wardrobeTitle}</span></Button>
          {user && !(user.isGuest && room) && <Button variant="quiet" disabled={busy} onClick={() => mutate('/logout', {})}>{t('Sign out', 'ออกจากระบบ')}</Button>}
          {onLanguageChange && <Button variant="quiet" aria-label={t('Switch to Thai', 'เปลี่ยนเป็นภาษาอังกฤษ')} onClick={() => onLanguageChange(lang === 'th' ? 'en' : 'th')}>{t('ไทย', 'EN')}</Button>}
        </div>
      </header>
      {notice && <p className={`coop-notice ${notice.error ? 'error' : ''}`} role={notice.error ? 'alert' : 'status'}>{notice.error ? coopErrorText(notice.error, t) : notice.closed ? t('Your room has closed.', 'ห้องของคุณปิดแล้ว') : notice.message}</p>}
      {offline && user && room && <p className="coop-notice" role="status">{t('Connection interrupted. Trying to reconnect…', 'การเชื่อมต่อขัดข้อง กำลังเชื่อมต่อใหม่…')}</p>}
      {user && !practice && !atWorldBoss && <div className="coop-world-boss-watch">
        <Button variant="quiet" aria-expanded={watchBoss} aria-controls={watchBoss ? bossPanelId : undefined}
          onClick={() => setWatchBoss(current => !current)}><Crown />{t('World boss', 'บอสโลก')}</Button>
        {worldBossPanel}
      </div>}
      {!session ? <Gateway t={t} outfits={outfits}><section className="coop-panel" aria-label={t('Account connection', 'การเชื่อมต่อบัญชี')}>
        {notice?.error ? <Button variant="primary" onClick={() => { setNotice(null); setRefresh(value => value + 1); }}>{t('Retry', 'ลองอีกครั้ง')}</Button> : <p role="status">{t('Connecting…', 'กำลังเชื่อมต่อ…')}</p>}
      </section></Gateway>
        : !user ? <Gateway t={t} outfits={outfits}><AuthForm onSubmit={(mode, body) => mutate(`/${mode}`, body)} t={t} busy={busy} clearError={() => setNotice(null)}
          label={t('Multiplayer access', 'การเข้าเล่นหลายคน')} /></Gateway>
          : !room ? <Gateway t={t} outfits={outfits}><RoomMenu code={code} setCode={setCode} create={() => mutate('/room/create', {})} join={join}
            practice={admin ? floor => mutate('/room/practice', { floor }) : undefined} busy={busy} t={t} /></Gateway>
            : room.phase === 'lobby' ? <Lobby key={room.code} room={room} user={user} busy={busy} send={send} lang={lang} outfits={outfits} report={message => setNotice({ message })} />
              : room.game && <Adventure key={room.code} room={room} user={user} admin={admin} busy={busy} send={send} lang={lang} outfits={outfits} worldBossPanel={atWorldBoss ? worldBossPanel : null} />}
      {session && !admin && <footer className="coop-admin-access">
        <a href="/signin-with-chatgpt?return_to=%2Fcoop" target="_top">{t('Admin sign-in', 'เข้าสู่ระบบผู้ดูแล')}</a>
      </footer>}
    </div>
  </main>
  {wardrobeClass && <GameModal title={wardrobeTitle} eyebrow={false} onClose={closeWardrobe} closeLabel={t('Close wardrobe', 'ปิดตู้เสื้อผ้า')} wide className="wardrobe-modal">
    <Wardrobe lang={lang} classId={wardrobeClass} outfit={outfits[wardrobeClass]} onSelectClass={setWardrobeClass} onChangeOutfit={changeOutfit} saved={saved} />
  </GameModal>}
  </>;
}
