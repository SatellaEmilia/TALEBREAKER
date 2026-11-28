'use client';

import { useEffect, useState } from 'react';
import Coop from '../coop-ui';

const PREFERENCES_KEY = 'wanakhadi.preferences';

export default function CoopPage() {
  const [lang, setLang] = useState('en');

  useEffect(() => {
    try {
      const preferences = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}');
      if (preferences?.lang === 'th') setLang('th');
    } catch { /* The language setting is optional. */ }
  }, []);

  function changeLanguage(value) {
    const next = value === 'en' || value === 'th' ? value : lang === 'en' ? 'th' : 'en';
    setLang(next);
    try {
      const preferences = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}');
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ ...preferences, lang: next }));
    } catch { /* Keep the selected language for this visit. */ }
  }

  return <Coop lang={lang} onLanguageChange={changeLanguage} onBack={() => window.location.assign('/')} />;
}
