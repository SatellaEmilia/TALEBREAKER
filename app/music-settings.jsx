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
    if (parsed?.kind === 'search') { setError(false); window.open(parsed.href, '_blank', 'noopener,noreferrer'); return; }
    saveSelection();
  }

  return <section className="music-settings" aria-label={t('Music source', 'แหล่งเสียงดนตรี')}>
    <div className="music-heading"><Headphones size={20} /><div><h3>{t('Your music. Your journey.', 'เพลงของเจ้า การเดินทางของเจ้า')}</h3><p>{t('Choose what you listen to while you play.', 'เลือกเพลงที่อยากฟังระหว่างการผจญภัย')}</p></div></div>
    <div className="music-source-options" role="group" aria-label={t('Choose music source', 'เลือกแหล่งเสียงดนตรี')}>
      <button type="button" aria-pressed={source === 'original'} onClick={() => onSourceChange('original')}><Music2 size={19} /><span><strong>{t('Original score', 'ดนตรีของเกม')}</strong><small>{t('Follows your adventure', 'เปลี่ยนตามการผจญภัย')}</small></span>{source === 'original' && <Check size={16} className="music-source-check" />}</button>
      <button type="button" aria-pressed={source === 'spotify'} onClick={() => onSourceChange('spotify')}><Headphones size={19} /><span><strong>Spotify</strong><small>{t('Play on this page', 'ฟังเพลงในหน้านี้')}</small></span>{source === 'spotify' && <Check size={16} className="music-source-check" />}</button>
    </div>
    {source === 'spotify' && <div className="spotify-listening">
      <p className="music-listening-note">{t('Paste a Spotify link to load the player, then press Play to listen while you explore. The original soundtrack stays off.', 'วางลิงก์ Spotify เพื่อเปิดเครื่องเล่น แล้วกดเล่นเพื่อฟังเพลงระหว่างผจญภัย ดนตรีเดิมของเกมจะปิดอยู่')}</p>
      <form onSubmit={openSelection} className="spotify-choice-form">
        <label htmlFor="spotify-choice">{t('Spotify song, album, or playlist link', 'ลิงก์เพลง อัลบั้ม หรือเพลย์ลิสต์ Spotify')}</label>
        <input ref={inputRef} id="spotify-choice" type="text" value={draft} onChange={event => { setDraft(event.target.value); setError(false); }} maxLength={SPOTIFY_CHOICE_MAX_LENGTH} placeholder={t('Search a song or paste a song / playlist link', 'ค้นหาเพลง หรือวางลิงก์เพลง / เพลย์ลิสต์')} autoComplete="off" spellCheck={false} aria-invalid={error || undefined} aria-describedby={error ? 'spotify-choice-error' : 'spotify-choice-hint'} />
        {error ? <p id="spotify-choice-error" className="music-input-error" role="alert">{t('Paste a valid Spotify song, album, or playlist link to play it here.', 'วางลิงก์เพลง อัลบั้ม หรือเพลย์ลิสต์ Spotify ที่ถูกต้องเพื่อฟังในหน้านี้')}</p> : <p id="spotify-choice-hint" className="music-input-hint">{t('Copy a link from Spotify → Share. You can also enter a song name to find its link on Spotify.', 'คัดลอกลิงก์จาก Spotify → แชร์ หรือพิมพ์ชื่อเพลงเพื่อค้นหาลิงก์ใน Spotify')}</p>}
        <div className="spotify-actions"><button type="submit" className="spotify-open-button">{parsed?.kind === 'search' ? <>{t('Find on Spotify', 'ค้นหาใน Spotify')}<ExternalLink size={15} /></> : <>{t('Load player', 'เปิดเครื่องเล่น')}<Music2 size={15} /></>}</button><a href="https://open.spotify.com/" target="_blank" rel="noopener noreferrer">{t('Browse Spotify', 'เลือกเพลงใน Spotify')}<ExternalLink size={12} /></a></div>
      </form>
      {saved && <div className="saved-spotify-choice"><Check size={15} /><div><small>{t('SAVED FOR NEXT TIME', 'บันทึกไว้ใช้ครั้งหน้า')}</small><a href={saved.href} target="_blank" rel="noopener noreferrer">{saved.kind === 'search' ? saved.label : kindName(saved.kind)}<ExternalLink size={12} /></a>{saved.kind !== 'search' && <span>{saved.href}</span>}</div><button type="button" onClick={() => { inputRef.current?.focus(); onChoiceChange(null); setDraft(''); setError(false); }} aria-label={t('Forget saved Spotify choice', 'ล้างเพลง Spotify ที่บันทึกไว้')}><X size={15} /></button></div>}
      <p className="music-external-note">{t('Playback stays in the Spotify player on this page. Spotify may offer a preview or ask you to sign in for full playback. Game sound effects keep their own settings.', 'เล่นเพลงผ่านเครื่องเล่น Spotify ในหน้านี้ Spotify อาจเปิดตัวอย่างเพลงหรือให้เข้าสู่ระบบเพื่อฟังเต็มเพลง เสียงเอฟเฟกต์ของเกมยังใช้การตั้งค่าเดิม')}</p>
    </div>}
  </section>;
}
