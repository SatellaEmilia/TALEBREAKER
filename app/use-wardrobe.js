'use client';

import { useSyncExternalStore } from 'react';
import { readWardrobe, updateWardrobe, WARDROBE_STORAGE_KEY } from '../src/game/wardrobe.js';

const initial = { outfits: {}, saved: true };
const listeners = new Set();
let current = initial;
let stored;

function snapshot() {
  if (!current.saved) return current;
  try {
    const value = localStorage.getItem(WARDROBE_STORAGE_KEY);
    if (stored !== value) {
      stored = value;
      current = { outfits: readWardrobe(value), saved: true };
    }
  } catch {
    current = { ...current, saved: false };
  }
  return current;
}

function subscribe(listener) {
  function sync(event) {
    if (event.key === WARDROBE_STORAGE_KEY || event.key === null) listener();
  }
  listeners.add(listener);
  window.addEventListener('storage', sync);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', sync);
  };
}

function changeOutfit(classId, outfit) {
  const previous = snapshot().outfits;
  const outfits = updateWardrobe(previous, classId, outfit);
  if (outfits === previous) return;

  let saved = true;
  try {
    const value = JSON.stringify(outfits);
    localStorage.setItem(WARDROBE_STORAGE_KEY, value);
    stored = value;
  } catch {
    saved = false;
  }
  current = { outfits, saved };
  for (const notify of listeners) notify();
}

export default function useWardrobe() {
  const state = useSyncExternalStore(subscribe, snapshot, () => initial);
  return { ...state, changeOutfit };
}
