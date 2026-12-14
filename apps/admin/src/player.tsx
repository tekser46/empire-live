/** One player, in full: opened by clicking their name anywhere in the panel. */
import { KINGDOMS, RANK_NAMES, type PlayerProfile } from '@empire/shared';
import { useEffect, useState } from 'react';
import type { Send } from './balance';
import type { Ask } from './viewers';

const number = (n: number) => n.toLocaleString('tr-TR');
const when = (t: number) => new Date(t).toLocaleString('tr-TR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });

export function PlayerCard({ id, ask, send, onClose }: { id: string; ask: Ask; send: Send; onClose(): void }) {
  const [player, setPlayer] = useState<PlayerProfile>();
  const [missing, setMissing] = useState('');
  useEffect(() => {
    setPlayer(undefined);
    setMissing('');
    void ask<PlayerProfile>('admin:player', { id }).then(setPlayer, (e: Error) => setMissing(e.message));
  }, [id]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const rows: [string, string][] = player
    ? [
        ['Devlet', player.kingdom ? KINGDOMS[player.kingdom].short : 'seçmedi'],
        ['Rütbe', RANK_NAMES[player.rank]],
        ['Seviye', `${player.level} (${number(player.xp)} XP)`],
        ['Gönderdiği jeton', number(player.coins)],
        ['Hediye sayısı', number(player.gifts)],
        ['Beğeni', number(player.likes)],
        ['Takip', player.followed ? 'etti' : 'etmedi'],
        ['İlk görülme', when(player.firstSeen)],
        ['Son görülme', when(player.lastSeen)],
        ['Adını taşıyan kaleler', player.castles.join(', ') || 'yok'],
        ['Başarılar', player.achievements.join(', ') || 'yok'],
      ]
    : [];
  return (
    <div className="veil" onClick={onClose}>
      <div className="playercard" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{player?.nickname ?? 'Oyuncu'}</h2>
        {player && <p className="note">@{player.uniqueId}</p>}
        {missing && <p className="note">{missing}</p>}
        <dl>
          {rows.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="buttons">
          <button type="button" autoFocus onClick={onClose}>
            Kapat
          </button>
          {player && (
            <button
              type="button"
              className="danger"
              onClick={() => confirm(`“${player.nickname}” oyundan engellensin mi?`) && send('admin:block', { id: player.id }, onClose)}
            >
              Engelle
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
