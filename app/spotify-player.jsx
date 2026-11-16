"use client";

import { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Headphones, Settings2, X } from 'lucide-react';
import { getSpotifyEmbedUrl, parseSpotifyChoice } from '../src/game/external-music';

// Keep this outside the game's transient dialogs. Closing a dialog must not
// replace the iframe document or interrupt the Spotify-owned audio player.
export default function SpotifyPlayer({ choice, lang, onChange, onStop }) {
  const [collapsed, setCollapsed] = useState(false);
  const t = (en, th) => lang === 'th' ? th : en;
  const selected = parseSpotifyChoice(choice?.input);
  const embedUrl = getSpotifyEmbedUrl(selected);
  if (!embedUrl) return null;

  return <aside id="spotify-player-region" className={`spotify-player ${collapsed ? 'is-collapsed' : ''}`} aria-label={t('Spotify music player', 'เครื่องเล่นเพลง Spotify')}>
    <div className="spotify-player-toolbar"><span><Headphones size={15} />Spotify</span><div>
      <button type="button" onClick={onChange} aria-label={t('Change Spotify song', 'เปลี่ยนเพลง Spotify')} title={t('Change song', 'เปลี่ยนเพลง')}><Settings2 size={15} /></button>
      <button type="button" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-controls="spotify-player-content" aria-label={collapsed ? t('Show Spotify player', 'แสดงเครื่องเล่น Spotify') : t('Minimize Spotify player', 'ย่อเครื่องเล่น Spotify')} title={collapsed ? t('Show player', 'แสดงเครื่องเล่น') : t('Minimize player', 'ย่อเครื่องเล่น')}>{collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>
      <button type="button" onClick={onStop} aria-label={t('Stop and close Spotify player', 'หยุดและปิดเครื่องเล่น Spotify')} title={t('Stop and close', 'หยุดและปิด')}><X size={16} /></button>
    </div></div>
    <div id="spotify-player-content" className="spotify-player-content" hidden={collapsed}>
      <iframe key={embedUrl} src={embedUrl} title={t('Spotify song and playlist playback', 'เล่นเพลงและเพลย์ลิสต์ Spotify')} width="100%" height={selected.kind === 'track' ? 152 : 352} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      <div className="spotify-player-help"><span>{t('Press Play above to listen here.', 'กดเล่นด้านบนเพื่อฟังเพลงที่นี่')}</span><a href={selected.href} target="_blank" rel="noopener noreferrer" aria-label={t('Open this selection in Spotify', 'เปิดเพลงนี้ใน Spotify')}><ExternalLink size={13} /></a></div>
    </div>
  </aside>;
}
