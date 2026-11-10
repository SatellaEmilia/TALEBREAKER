"use client";

import { AlertTriangle, ArrowRight, Check, FlaskConical, Heart, Layers, Shield, Skull, Sparkles, Swords, Wind, X, Zap } from 'lucide-react';

const numeric = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const positive = value => Math.max(0, numeric(value));
const local = (value, lang, key = 'name') => value?.[lang === 'th' ? `${key}Th` : key] || value?.[key] || '';
const counted = value => Array.isArray(value) ? value.length : positive(value);

function forecastNotes(preview, targets, lang) {
  const t = (en, th) => lang === 'th' ? th : en;
  const notes = [];
  for (const [key, en, th] of [['burn', 'Burn', 'เผาไหม้'], ['weak', 'Weak', 'อ่อนแรง'], ['vulnerable', 'Vulnerable', 'เปราะบาง']]) {
    const amount = Math.max(0, ...targets.map(target => positive(target[key])));
    if (amount) notes.push(`${t(en, th)} ${amount}`);
  }
  const powerNames = { strength: ['Strength', 'พลังโจมตี'], dexterity: ['Dexterity', 'ความคล่อง'], nextAttack: ['Next attack', 'โจมตีถัดไป'], drawOnAttack: ['Draw on attack', 'จั่วเมื่อโจมตี'], blockOnAttack: ['Block on attack', 'เกราะเมื่อโจมตี'], burnOnAttack: ['Burn on attack', 'เผาไหม้เมื่อโจมตี'] };
  const powers = Array.isArray(preview.powers) ? preview.powers.map(power => [power.id, power.amount]) : Object.entries(preview.powers || {});
  for (const [key, amount] of powers) if (positive(amount) && powerNames[key]) notes.push(`+${amount} ${powerNames[key][lang === 'th' ? 1 : 0]}`);
  const passiveNames = { hanuman: ["Hanuman's gift", 'พลังหนุมาน'], rama: ['Celestial precision', 'ความแม่นยำแห่งศรทิพย์'], aphai: ['Echo of the tide', 'เสียงสะท้อนสมุทร'], phaen: ['Ember seal', 'ยันต์สะเก็ดเพลิง'], phisuea: ['Heart of the tide', 'หัวใจเกลียวคลื่น'] };
  for (const passive of Array.isArray(preview.passives) ? preview.passives : []) {
    if (typeof passive === 'string') notes.push(passiveNames[passive]?.[lang === 'th' ? 1 : 0] || t('Signature gift activated', 'พลังเฉพาะตัวทำงาน'));
    else if (passive && passive.triggered !== false) notes.push(local(passive, lang, 'description') || local(passive, lang));
  }
  const extra = lang === 'th' ? preview.noteTh || preview.note : preview.note;
  if (extra) notes.push(extra);
  return notes.filter(Boolean).join(' · ');
}

export function CombatForecast({ preview, card, lang = 'en', onCancel }) {
  if (!preview) return null;
  const t = (en, th) => lang === 'th' ? th : en;
  const valid = preview.valid !== false;
  const targets = Array.isArray(preview.targets) ? preview.targets : [];
  const damage = preview.damage == null ? targets.reduce((total, target) => total + (target.damage == null ? Math.max(0, numeric(target.beforeHp) - numeric(target.afterHp)) : positive(target.damage)), 0) : positive(preview.damage);
  const absorbed = preview.totalBlocked == null ? targets.reduce((total, target) => total + positive(target.blocked), 0) : positive(preview.totalBlocked);
  const name = local(card, lang) || t('Technique forecast', 'ผลลัพธ์ของวิชา');
  const single = targets.length === 1 ? targets[0] : null;
  const targetName = single ? local(single, lang) : targets.length ? `${targets.length} ${t('enemies', 'ศัตรู')}` : t('Your legend', 'ตัวละครของเจ้า');
  const healthChange = single && Number.isFinite(single.beforeHp) && Number.isFinite(single.afterHp) ? ` · ${single.beforeHp} → ${single.afterHp} HP` : '';
  const warnings = (Array.isArray(preview.warnings) ? preview.warnings : []).map(warning => local(warning, lang, 'description')).filter(Boolean);
  const warningText = warnings.join(' · ');
  const note = warningText || forecastNotes(preview, targets, lang);
  const reasons = { 'choose-target': ['Choose a living target to preview.', 'เลือกเป้าหมายที่ยังมีชีวิตเพื่อดูผล'], 'invalid-target': ['Choose another living target.', 'เลือกเป้าหมายอื่นที่ยังมีชีวิต'], 'not-enough-energy': ['Not enough energy.', 'พลังงานไม่เพียงพอ'], 'not-battle': ['Available during battle.', 'ใช้ได้ระหว่างการต่อสู้'], 'missing-card': ['This card is no longer in your hand.', 'ไพ่ใบนี้ไม่ได้อยู่ในมือแล้ว'], 'missing-potion': ['This potion slot is empty.', 'ช่องยานี้ว่างอยู่'], 'cannot-heal': ['Your health is already full.', 'พลังชีวิตเต็มแล้ว'], unavailable: ['This action is not available now.', 'ยังทำสิ่งนี้ในตอนนี้ไม่ได้'] };
  const invalidReason = (lang === 'th' ? preview.reasonTh : null) || reasons[preview.reason]?.[lang === 'th' ? 1 : 0] || (lang === 'th' ? null : preview.reason) || t('This technique cannot be played yet.', 'ยังไม่สามารถใช้วิชานี้ได้');
  const commitHint = card?.target === 'enemy' ? t('After Block. Select your target to commit.', 'หักเกราะแล้ว เลือกเป้าหมายเพื่อใช้วิชา') : t('Outcome when played · preview only', 'ผลลัพธ์เมื่อใช้ · ตัวอย่างเท่านั้น');
  const metrics = [];
  if (targets.length || damage > 0) metrics.push({ id: 'damage', Icon: Swords, value: damage, label: t('HP damage', 'ชีวิตลด'), aria: t('Actual health damage', 'ความเสียหายต่อพลังชีวิตจริง') });
  if (absorbed > 0) metrics.push({ id: 'absorbed', Icon: Shield, value: absorbed, label: t('absorbed', 'เกราะรับ'), aria: t('Damage absorbed by enemy Block', 'ความเสียหายที่เกราะศัตรูดูดซับ') });
  if (positive(preview.block)) metrics.push({ id: 'block', Icon: Shield, value: `+${positive(preview.block)}`, label: t('Block', 'เกราะ'), aria: t('Block gained', 'เกราะที่ได้รับ') });
  if (positive(preview.heal)) metrics.push({ id: 'heal', Icon: Heart, value: `+${positive(preview.heal)}`, label: t('HP', 'ชีวิต'), aria: t('Health restored', 'พลังชีวิตที่ฟื้นฟู') });
  if (counted(preview.drawn)) metrics.push({ id: 'draw', Icon: Layers, value: `+${counted(preview.drawn)}`, label: t('draw', 'จั่ว'), aria: t('Cards drawn', 'ไพ่ที่จั่ว') });
  if (positive(preview.energySpent) || card?.cost === 0) metrics.push({ id: 'cost', Icon: Zap, value: positive(preview.energySpent) ? `−${positive(preview.energySpent)}` : '0', label: t('cost', 'ใช้พลัง'), aria: t('Energy spent', 'พลังงานที่ใช้') });
  if (positive(preview.energyGained)) metrics.push({ id: 'energy', Icon: Zap, value: `+${positive(preview.energyGained)}`, label: t('energy', 'พลัง'), aria: t('Energy gained', 'พลังงานที่ได้รับ') });
  const lethal = targets.some(target => target.defeated);

  return <section className={`combat-forecast ${valid ? '' : 'invalid'} ${warningText ? 'has-warning' : ''} ${lang === 'th' ? 'forecast-thai' : ''}`} aria-live="polite" aria-label={t('Actual outcome preview', 'ตัวอย่างผลลัพธ์จริง')}>
    <div className="forecast-identity"><strong className="forecast-card-name" title={name}>{name}</strong><span className="forecast-target" title={`${targetName}${healthChange}`}>{targetName}{healthChange}</span>{warningText && <span className="forecast-mobile-warning" title={warningText}><AlertTriangle size={12} /><span>{warningText}</span></span>}</div>
    <div className="forecast-metrics">{valid ? metrics.map(({ id, Icon, value, label, aria }) => <span key={id} className={`forecast-metric ${id}`} title={`${aria}: ${value}`} aria-label={`${aria}: ${value}`}><Icon size={13} /><b>{value}</b><small>{label}</small></span>) : <span className="forecast-invalid-reason"><AlertTriangle size={14} />{invalidReason}</span>}{valid && !metrics.length && <span className="forecast-effect"><Sparkles size={13} />{t('Effect activates on play', 'เอฟเฟกต์ทำงานเมื่อใช้')}</span>}{valid && lethal && <span className="forecast-lethal"><Skull size={12} />{t('Lethal', 'ปราบได้')}</span>}</div>
    <span className={`forecast-note ${warningText ? 'warning' : ''}`} title={note}>{warningText && <AlertTriangle size={11} />}{note || (valid ? commitHint : '')}</span>
    {onCancel && <button type="button" className="forecast-cancel" onClick={onCancel} aria-label={t('Cancel selected technique', 'ยกเลิกวิชาที่เลือก')} title={t('Cancel · Escape', 'ยกเลิก · Escape')}><X size={15} /></button>}
  </section>;
}

export function BossBanner({ info, lang = 'en' }) {
  if (!info) return null;
  const t = (en, th) => lang === 'th' ? th : en;
  const phase = Math.max(1, numeric(info.phase) || 1);
  const phaseName = local(info, lang, 'phaseName') || local(info, lang, 'label') || local(info, lang) || t('Boss encounter', 'เผชิญหน้าบอส');
  const counterplay = local(info, lang, 'counterplay') || local(info, lang, 'description');
  const description = local(info, lang, 'description');
  const danger = Boolean(info.danger);
  const awakening = Boolean(info.awakening);
  const phaseWarning = local(info, lang, 'phaseWarning');
  const warning = local(info, lang, 'warning') || (awakening ? phaseWarning : '') || (typeof info.danger === 'string' ? info.danger : t('Dangerous intent', 'เจตนาอันตราย'));
  const goal = info.goal;
  const goalMax = Math.max(1, positive(goal?.max));
  const goalValue = numeric(goal?.value);
  const signedGoal = info.blockModifier != null || goalValue < 0;
  const progress = Math.max(0, Math.min(100, Math.abs(goalValue) / goalMax * 100));
  const mechanic = local(info, lang, 'label');
  const counterText = awakening && phaseWarning ? phaseWarning : [mechanic, counterplay].filter(Boolean).join(' — ');

  return <aside className={`boss-banner ${danger ? 'danger' : ''} ${awakening ? 'awakening' : ''} phase-${phase} ${lang === 'th' ? 'boss-thai' : ''}`} aria-label={`${t('Boss phase', 'ช่วงการต่อสู้บอส')} ${phase}. ${phaseName}`} title={[description, phaseWarning].filter(Boolean).join(' ')}>
    <div className="boss-banner-heading"><span className="boss-phase-badge">{t('PHASE', 'ช่วง')} {phase}</span><strong>{phaseName}</strong>{(danger || awakening) && <AlertTriangle className="boss-danger-mark" size={15} aria-label={warning}><title>{warning}</title></AlertTriangle>}{goal && <div className="boss-goal" title={`${local(goal, lang, 'label')}: ${signedGoal && goalValue > 0 ? '+' : ''}${goalValue}${signedGoal ? '' : ` / ${goalMax}`}`}><span>{local(goal, lang, 'label')}</span><b className={goalValue < 0 ? 'negative' : ''}>{signedGoal && goalValue > 0 ? '+' : ''}{goalValue}{!signedGoal && <i>/{goalMax}</i>}</b><span className="boss-goal-track"><i style={{ width: `${progress}%` }} /></span></div>}</div>
    <p className="boss-counterplay" title={counterText}>{danger || awakening ? <AlertTriangle size={13} /> : <Shield size={13} />}<span>{counterText}</span></p>
  </aside>;
}

export function StatusExplanation({ rule, amount, lang = 'en' }) {
  if (!rule) return null;
  const t = (en, th) => lang === 'th' ? th : en;
  const Icon = ({ shield: Shield, heart: Heart, sword: Swords, wind: Wind, energy: Zap })[rule.icon] || Sparkles;
  return <div className="status-explanation"><span className="status-rule-symbol"><Icon size={31} /></span><h3>{local(rule, lang)}</h3>{amount != null && <div className="status-rule-amount"><strong>{numeric(amount)}</strong><span>{t('CURRENT AMOUNT', 'ค่าปัจจุบัน')}</span></div>}<p>{local(rule, lang, 'description')}</p>{local(rule, lang, 'duration') && <div className="status-rule-duration"><span>{t('DURATION & EXPIRY', 'ระยะเวลาและการสิ้นสุด')}</span><p>{local(rule, lang, 'duration')}</p></div>}{local(rule, lang, 'counterplay') && <div className="status-rule-advice"><Shield size={15} /><span>{local(rule, lang, 'counterplay')}</span></div>}</div>;
}

const TUTORIAL = [
  { Icon: Swords, title: ['Read their next move', 'อ่านการเคลื่อนไหวถัดไป'], body: ['The symbol above each foe shows its next action. Select a card to inspect its actual outcome.', 'สัญลักษณ์เหนือศัตรูบอกการกระทำถัดไป เลือกไพ่เพื่อดูผลลัพธ์ที่จะเกิดขึ้นจริง'] },
  { Icon: Sparkles, title: ['Preview, then commit', 'ดูก่อน แล้วค่อยลงมือ'], body: ['Choose an enemy to play your selected attack. The forecast shows health damage after Block.', 'เลือกศัตรูเพื่อใช้ไพ่โจมตีที่เลือกไว้ ตัวอย่างแสดงความเสียหายต่อชีวิตหลังหักเกราะแล้ว'] },
  { Icon: Shield, title: ['Defend before you pass', 'ป้องกันก่อนจบเทิร์น'], body: ['Block protects you this turn. End Turn draws your next hand and refills your energy.', 'เกราะป้องกันเจ้าในเทิร์นนี้ จบเทิร์นเพื่อจั่วไพ่ชุดใหม่และฟื้นฟูพลังงาน'] },
  { Icon: FlaskConical, title: ['Keep another possibility', 'เก็บทางเลือกไว้ในขวด'], body: ['Potions cost no energy. Your current run and journey history save on this device.', 'ยาไม่ใช้พลังงาน การเดินทางปัจจุบันและประวัติจะบันทึกไว้บนอุปกรณ์นี้'] },
];

export function BattleTutorial({ step = 0, lang = 'en', onDismiss, onNext }) {
  if (!Number.isFinite(Number(step)) || step < 0 || step >= TUTORIAL.length) return null;
  const index = Math.floor(Number(step));
  const entry = TUTORIAL[index], Icon = entry.Icon;
  const t = (en, th) => lang === 'th' ? th : en;
  const last = index === TUTORIAL.length - 1;
  const canAdvance = !last && typeof onNext === 'function';
  const advance = () => canAdvance ? onNext(index + 1) : onDismiss ? onDismiss() : onNext?.(TUTORIAL.length);
  return <aside className={`battle-tutorial ${lang === 'th' ? 'tutorial-thai' : ''}`} aria-label={t('Battle guide', 'คำแนะนำการต่อสู้')}>
    <span className="tutorial-symbol"><Icon size={19} /></span><div className="tutorial-copy"><strong>{entry.title[lang === 'th' ? 1 : 0]}<small>{index + 1}/{TUTORIAL.length}</small></strong><p>{entry.body[lang === 'th' ? 1 : 0]}</p></div><div className="tutorial-actions">{(onNext || onDismiss) && <button type="button" className="tutorial-next" onClick={advance}>{canAdvance ? t('Next tip', 'ต่อไป') : t('Got it', 'เข้าใจแล้ว')}{canAdvance ? <ArrowRight size={12} /> : <Check size={12} />}</button>}{onDismiss && <button type="button" className="tutorial-dismiss" onClick={onDismiss} aria-label={t('Dismiss battle tips', 'ปิดคำแนะนำ')} title={t('Dismiss tips', 'ปิดคำแนะนำ')}><X size={13} /></button>}</div>
  </aside>;
}
