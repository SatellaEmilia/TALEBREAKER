"use client";

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Shirt } from 'lucide-react';
import { AuthForm, playerErrorText, playerRequest } from './player-auth';

export function PlayerEntry({ lang, onLanguageChange, onAccess, onWakeAudio, backToTitle, onCompendium, onWardrobe }) {
  const thai = lang === 'th';
  return <main className="game-menu player-entry" lang={lang} onPointerDownCapture={onWakeAudio} onKeyDownCapture={onWakeAudio}>
    <div className="menu-world" aria-hidden="true" />
    <div className="menu-screen-grain" aria-hidden="true" />
    <section className="player-entry-content" aria-labelledby="player-entry-title">
      <div className="player-entry-language">
        <button type="button" className="menu-settings-shortcut" onClick={() => onLanguageChange(thai ? 'en' : 'th')}>
          {thai ? 'English' : 'ภาษาไทย'}
        </button>
      </div>
      <header className="menu-title-block">
        <h1 id="player-entry-title">TALEBREAKERS</h1>
      </header>
      {onWardrobe && <div className="menu-buttons">
        <button type="button" className="menu-wardrobe" aria-haspopup="dialog" onClick={onWardrobe}><Shirt size={20} aria-hidden="true" /><span>{thai ? 'ตู้เสื้อผ้า' : 'Wardrobe'}</span><ArrowRight size={20} aria-hidden="true" /></button>
      </div>}
      <h2 className="player-entry-play-heading">{thai ? 'เลือกวิธีเข้าเล่น' : 'Choose how to play'}</h2>
      <PlayerAccess lang={lang} onAccess={onAccess} />
      {onCompendium && <button type="button" className="player-entry-compendium menu-settings-shortcut" onClick={onCompendium}><BookOpen size={16} />{thai ? 'เปิดสารานุกรม' : 'Browse Compendium'}</button>}
      {backToTitle && <button type="button" className="player-entry-back" onClick={() => window.location.assign('/')}>{thai ? 'กลับหน้าเกม' : 'Back to title'}</button>}
    </section>
  </main>;
}

export default function PlayerAccess({ lang, onAccess, onSessionMissing }) {
  const t = (en, th) => lang === 'th' ? th : en;
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(null);
  function applySession(data) {
    if (data.user && onAccess) onAccess();
    else if (!data.user && onSessionMissing) onSessionMissing();
    else setSession(data);
  }
  const onSessionLoaded = useEffectEvent(applySession);

  useEffect(() => {
    const controller = new AbortController();
    playerRequest('/session', undefined, controller.signal).then(data => {
      if (!controller.signal.aborted) onSessionLoaded(data);
    }).catch(issue => {
      if (!controller.signal.aborted) setError(issue);
    });
    return () => {
      controller.abort();
      pending.current?.abort();
    };
  }, [attempt]);

  async function changeSession(action, body) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError(null);
    try {
      const data = await playerRequest(`/${action}`, body, controller.signal);
      if (controller.signal.aborted) return;
      applySession(data);
    } catch (issue) {
      if (!controller.signal.aborted) setError(issue);
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function retry() {
    setError(null);
    setAttempt(value => value + 1);
  }

  const user = session?.user;
  return <div className="player-access">
    {error && <p className="coop-notice error" role="alert">{playerErrorText(error, t)}</p>}
    {!session ? error
      ? <button className="coop-button primary" type="button" onClick={retry}>{t('Try again', 'ลองอีกครั้ง')}</button>
      : <p role="status">{t('Checking your player session…', 'กำลังตรวจสอบเซสชันผู้เล่น…')}</p>
      : user
        ? <div className="player-session">
          <div>
            <small>{user.isGuest ? t('Guest session', 'เซสชันผู้เล่นชั่วคราว') : t('Signed in as', 'เข้าสู่ระบบในชื่อ')}</small>
            <p>{user.name}</p>
          </div>
          <button className="coop-button" type="button" disabled={busy} onClick={() => changeSession('logout', {})}>
            {user.isGuest ? t('End guest session', 'จบเซสชันผู้เล่นชั่วคราว') : t('Sign out', 'ออกจากระบบ')}
          </button>
        </div>
        : <AuthForm onSubmit={changeSession} busy={busy} t={t} clearError={() => setError(null)} />}
  </div>;
}
