"use client";

import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { CLASSES, getClass } from '../src/game/engine.js';
import { DEFAULT_OUTFIT, WARDROBE_COLLECTIONS, WARDROBE_PRESETS, WARDROBE_SLOTS, createWardrobePreset, getWardrobeOptions } from '../src/game/wardrobe.js';
import HeroPortrait from './hero-portrait';
import { WardrobeItem } from './wardrobe-art';

const COLLECTION_NAMES = {
  classic: ['Royal', 'ราชสำนัก'],
  dawn: ['Dawn', 'อรุณ'],
  moon: ['Moon', 'จันทรา'],
  jade: ['Jade', 'หยก'],
};

export default function Wardrobe({ lang, classId, outfit, onSelectClass, onChangeOutfit, saved = true }) {
  const [slotId, setSlotId] = useState(WARDROBE_SLOTS[0].id);
  const [browsingFamily, setBrowsingFamily] = useState(null);
  const t = (en, th) => lang === 'th' ? th : en;
  const name = entry => t(entry.name, entry.nameTh);
  const hero = getClass(classId);
  const gear = outfit || DEFAULT_OUTFIT;
  const slot = WARDROBE_SLOTS.find(entry => entry.id === slotId);
  const options = getWardrobeOptions(slotId, hero.id);
  const equipped = outfit ? options.find(option => option.id === gear[slotId]) : null;
  const family = browsingFamily ?? equipped?.family ?? 'classic';
  const visibleOptions = options.filter(option => option.family === family);
  const emptyOption = options.find(option => option.id === 'none');
  const pieceCount = options.length - (emptyOption ? 1 : 0);
  const activePreset = outfit && WARDROBE_PRESETS.find(preset => WARDROBE_SLOTS.every(entry => outfit[entry.id] === preset.id));
  let previewCaption = t('Choose a piece or a full outfit.', 'เลือกอุปกรณ์หรือชุดทั้งตัว');
  if (equipped) {
    previewCaption = equipped === emptyOption
      ? t('No piece equipped', 'ยังไม่ได้สวม')
      : t(`Equipped · ${name(equipped)}`, `สวมอยู่ · ${name(equipped)}`);
  }

  function equip(option) {
    setBrowsingFamily(family);
    onChangeOutfit(hero.id, { ...gear, [slotId]: option.id });
  }

  return <div className="wardrobe" lang={lang} style={{ '--wardrobe-hero': hero.color }}>
    <div className="wardrobe-heroes" role="group" aria-label={t('Choose a legend', 'เลือกตัวละคร')}>
      {Object.values(CLASSES).map(entry => <button
        key={entry.id}
        type="button"
        aria-pressed={entry.id === hero.id}
        style={{ '--wardrobe-class': entry.color }}
        onClick={() => { setBrowsingFamily(null); onSelectClass(entry.id); }}
      >
        <HeroPortrait classId={entry.id} className="wardrobe-hero-icon" alt="" />
        <span>{name(entry)}</span>
      </button>)}
    </div>

    <div className="wardrobe-workspace">
      <figure className="wardrobe-preview">
        <div className="wardrobe-stage">
          <span className="wardrobe-stage-frame" aria-hidden="true" />
          <span className="wardrobe-stage-floor" aria-hidden="true" />
          <HeroPortrait classId={hero.id} outfit={outfit} className="wardrobe-preview-hero" alt={name(hero)} />
        </div>
        <figcaption>
          <strong>{name(hero)}</strong>
          <small>{previewCaption}</small>
        </figcaption>
      </figure>

      <section className="wardrobe-equipment" aria-label={t('Equipment slots', 'ช่องอุปกรณ์')}>
        <h3>{t('Equipment', 'อุปกรณ์')}</h3>
        <div className="wardrobe-slots" role="group" aria-label={t('Choose an equipment slot', 'เลือกช่องอุปกรณ์')}>
          {WARDROBE_SLOTS.map(entry => <button
            key={entry.id}
            type="button"
            aria-pressed={slotId === entry.id}
            onClick={() => { setBrowsingFamily(null); setSlotId(entry.id); }}
          >
            <WardrobeItem classId={hero.id} slot={entry.id} variant={gear[entry.id]} className="wardrobe-slot-icon" />
            <span>{name(entry)}</span>
          </button>)}
        </div>
      </section>

      <section className="wardrobe-pieces" aria-label={name(slot)}>
        <div className="wardrobe-pieces-heading">
          <h3>{name(slot)} <span>{t(`${pieceCount} pieces`, `${pieceCount} ชิ้น`)}</span></h3>
          {emptyOption && <button
            className="wardrobe-none"
            type="button"
            aria-pressed={equipped?.id === emptyOption.id}
            onClick={() => equip(emptyOption)}
          >
            <WardrobeItem classId={hero.id} slot={slotId} variant="none" className="wardrobe-none-icon" />
            {name(emptyOption)}
          </button>}
        </div>
        <div className="wardrobe-collections" role="group" aria-label={t('Gear collections', 'ชุดอุปกรณ์')}>
          {WARDROBE_COLLECTIONS.map(collection => <button
            key={collection.id}
            type="button"
            aria-pressed={family === collection.id}
            style={{ '--wardrobe-accent': collection.color }}
            onClick={() => setBrowsingFamily(collection.id)}
          >
            <span className="wardrobe-collection-chip" aria-hidden="true" />
            {t(...COLLECTION_NAMES[collection.id])}
          </button>)}
        </div>
        <div className="wardrobe-options" role="group" aria-label={t('Choose a piece', 'เลือกอุปกรณ์')}>
          {visibleOptions.map(option => <button
            key={option.id}
            type="button"
            aria-pressed={equipped?.id === option.id}
            style={{ '--wardrobe-item': option.color }}
            onClick={() => equip(option)}
          >
            <WardrobeItem classId={hero.id} slot={slotId} variant={option.id} className="wardrobe-option-icon" />
            <span>{name(option)}</span>
            {equipped?.id === option.id && <Check className="wardrobe-equipped-mark" size={14} aria-hidden="true" />}
          </button>)}
        </div>
      </section>
    </div>

    <footer className="wardrobe-footer">
      <div className="wardrobe-preset-panel">
        <h3>{t('Full outfits', 'ชุดทั้งตัว')}</h3>
        <div className="wardrobe-presets" role="group" aria-label={t('Choose a full outfit', 'เลือกชุดทั้งตัว')}>
          {WARDROBE_PRESETS.map(preset => <button
            key={preset.id}
            type="button"
            aria-pressed={activePreset?.id === preset.id}
            style={{ '--wardrobe-preset': preset.color }}
            onClick={() => { setBrowsingFamily(null); onChangeOutfit(hero.id, createWardrobePreset(preset.id)); }}
          >
            <span className="wardrobe-preset-chip" aria-hidden="true" />
            {name(preset)}
          </button>)}
        </div>
      </div>
      <div className="wardrobe-save-panel">
        <button type="button" className="wardrobe-reset" aria-disabled={!outfit} onClick={() => {
          if (!outfit) return;
          setBrowsingFamily(null);
          onChangeOutfit(hero.id, null);
        }}>
          <RotateCcw size={14} aria-hidden="true" />{t('Restore original look', 'คืนรูปลักษณ์ดั้งเดิม')}
        </button>
        <span className="wardrobe-save-status" role="status" data-saved={saved}>
          {saved ? t('Changes save on this device.', 'บันทึกการเปลี่ยนแปลงบนอุปกรณ์นี้') : t('Could not save on this device.', 'บันทึกบนอุปกรณ์นี้ไม่ได้')}
        </span>
      </div>
    </footer>
  </div>;
}
