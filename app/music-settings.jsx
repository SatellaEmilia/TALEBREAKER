"use client";

import { useRef, useState } from 'react';
import { Check, ExternalLink, Headphones, Music2, X } from 'lucide-react';
import { parseSpotifyChoice, SPOTIFY_CHOICE_MAX_LENGTH } from '../src/game/external-music';

export default function MusicSettings({ lang, source, choice, onSourceChange, onChoiceChange }) {
  const t = (en, th) => lang === 'th' ? th : en;
  const [draft, setDraft] = useState(choice?.input || '');
  const [error, setError] = useState(false);
  const inputRef = useRef(null);
  const parsed = parseSpotifyChoice(draft);
  const saved = choice && parseSpotifyChoice(choice.input);
  const kindName = kind => ({ track: t('Song link', 'ลิงก์เพลง'), album: t('Album link', 'ลิงก์อัลบั้ม'), playlist: t('Playlist link', 'ลิงก์เพลย์ลิสต์'), search: t('Song search', 'ค้นหาเพลง') })[kind];

  function saveSelection() {
    if (!parsed) { setError(true); return false; }
    onChoiceChange(parsed);
    setDraft(parsed.input);
    setError(false);
    return true;
  }

  function openSelection(event) {
    event.preventDefault();
    if (saveSelection()) window.open(parsed.href, '_blank', 'noopener,noreferrer');
  }

  return <section className="music-settings" aria-label={t('Music source', 'แหล่งเสียงดนตรี')}>
    <div className="music-heading"><Headphones size={20} /><div><h3>{t('Your music. Your journey.', 'เพลงของเจ้า การเดินทางของเจ้า')}</h3><p>{t('Choose what you listen to while you play.', 'เลือกเพลงที่อยากฟังระหว่างการผจญภัย')}</p></div></div>
    <div className="music-source-options" role="group" aria-label={t('Choose music source', 'เลือกแหล่งเสียงดนตรี')}>
      <button type="button" aria-pressed={source === 'original'} onClick={() => onSourceChange('original')}><Music2 size={19} /><span><strong>{t('Original score', 'ดนตรีของเกม')}</strong><small>{t('Follows your adventure', 'เปลี่ยนตามการผจญภัย')}</small></span>{source === 'original' && <Check size={16} className="music-source-check" />}</button>
      <button type="button" aria-pressed={source === 'spotify'} onClick={() => onSourceChange('spotify')}><Headphones size={19} /><span><strong>Spotify <ExternalLink size={12} /></strong><small>{t('Listen in Spotify', 'ฟังผ่าน Spotify')}</small></span>{source === 'spotify' && <Check size={16} className="music-source-check" />}</button>
    </div>
    {source === 'spotify' && <div className="spotify-listening">
      <p className="music-listening-note">{t('Play your music in Spotify, then return to your adventure. The game soundtrack is off; sound effects stay on.', 'เปิดเพลงใน Spotify แล้วกลับมาผจญภัย ดนตรีของเกมจะปิด ส่วนเสียงเอฟเฟกต์ยังเปิดอยู่')}</p>
      <form onSubmit={openSelection} className="spotify-choice-form">
        <label htmlFor="spotify-choice">{t('Song, artist, or Spotify link', 'ชื่อเพลง ศิลปิน หรือลิงก์ Spotify')}</label>
        <input ref={inputRef} id="spotify-choice" type="text" value={draft} onChange={event => { setDraft(event.target.value); setError(false); }} maxLength={SPOTIFY_CHOICE_MAX_LENGTH} placeholder={t('Search a song or paste a song / playlist link', 'ค้นหาเพลง หรือวางลิงก์เพลง / เพลย์ลิสต์')} autoComplete="off" spellCheck={false} aria-invalid={error || undefined} aria-describedby={error ? 'spotify-choice-error' : 'spotify-choice-hint'} />
        {error ? <p id="spotify-choice-error" className="music-input-error" role="alert">{t('Enter a song name or a valid Spotify song, album, or playlist link.', 'กรอกชื่อเพลง หรือลิงก์เพลง อัลบั้ม หรือเพลย์ลิสต์จาก Spotify ที่ถูกต้อง')}</p> : <p id="spotify-choice-hint" className="music-input-hint">{t('Song names open Spotify search. Links open that song, album, or playlist.', 'ชื่อเพลงจะเปิดหน้าค้นหาใน Spotify ลิงก์จะเปิดเพลง อัลบั้ม หรือเพลย์ลิสต์นั้น')}</p>}
        <div className="spotify-actions"><button type="submit" className="spotify-open-button">{parsed?.kind === 'search' ? t('Find on Spotify', 'ค้นหาใน Spotify') : t('Open in Spotify', 'เปิดใน Spotify')}<ExternalLink size={15} /></button><a href="https://open.spotify.com/" target="_blank" rel="noopener noreferrer">{t('Browse Spotify', 'เลือกเพลงใน Spotify')}<ExternalLink size={12} /></a></div>
      </form>
      {saved && <div className="saved-spotify-choice"><Check size={15} /><div><small>{t('SAVED FOR NEXT TIME', 'บันทึกไว้ใช้ครั้งหน้า')}</small><a href={saved.href} target="_blank" rel="noopener noreferrer">{saved.kind === 'search' ? saved.label : kindName(saved.kind)}<ExternalLink size={12} /></a>{saved.kind !== 'search' && <span>{saved.href}</span>}</div><button type="button" onClick={() => { inputRef.current?.focus(); onChoiceChange(null); setDraft(''); setError(false); }} aria-label={t('Forget saved Spotify choice', 'ล้างเพลง Spotify ที่บันทึกไว้')}><X size={15} /></button></div>}
      <p className="music-external-note">{t('Playback, sign-in, and volume are controlled in Spotify. This game does not connect to your Spotify account.', 'ควบคุมการเล่นเพลง เข้าสู่ระบบ และปรับระดับเสียงใน Spotify เกมนี้ไม่ได้เชื่อมบัญชี Spotify ของคุณ')}</p>
    </div>}
  </section>;
}
