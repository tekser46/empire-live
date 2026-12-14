/** What the streamer watches while on air: what viewers do, and a line of their own for the screen. */
import { FLAG_NAMES, type AdminState } from '@empire/shared';
import { useState } from 'react';
import type { Send } from './balance';

const ICONS = { comment: '💬', like: '❤️', gift: '🎁', follow: '➕', share: '↗', join: '👋' };

export function LiveFeed({ admin, send, onPick }: { admin: AdminState; send: Send; onPick(userId: string): void }) {
  return (
    <section>
      <h2>Canlı akış</h2>
      <p className="note">
        İzleyicilerin yaptıkları, en yenisi üstte. Yorumları ve hediyeleri yayında adıyla yanıtlayın: TikTok, yayıncının başında olmadığı ve izleyiciyle
        konuşmadığı yayınları para kazanma dışında bırakıyor.
      </p>
      <div className="feed">
        {admin.feed.length ? (
          admin.feed.map((e) => (
            <div key={e.id} className={e.flag ? 'flagged' : e.type}>
              <time>{new Date(e.ts).toLocaleTimeString('tr-TR')}</time>
              <span>{ICONS[e.type]}</span>
              <button type="button" className="name" onClick={() => onPick(e.userId)}>
                {e.nickname}
              </button>
              <span className="text">
                {e.text}
                {e.flag && <em className="flag">⚠ {FLAG_NAMES[e.flag]}</em>}
              </span>
              <button
                type="button"
                className="small ghost"
                onClick={() => confirm(`“${e.nickname}” oyundan engellensin mi?`) && send('admin:block', { id: e.userId, nickname: e.nickname })}
              >
                Engelle
              </button>
            </div>
          ))
        ) : (
          <p className="note">Henüz bir şey yok.</p>
        )}
      </div>
    </section>
  );
}

export function Announcer({ send }: { send: Send }) {
  const [text, setText] = useState('');
  const [read, setRead] = useState(false);
  return (
    <section>
      <h2>Ekrana duyuru</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send('admin:announce', { text, read }, () => setText(''));
        }}
      >
        <input placeholder="Örn. Saat 22.00’de büyük savaş!" maxLength={80} value={text} onChange={(e) => setText(e.target.value)} />
        <label>
          <input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} /> Spiker de okusun
        </label>
        <button disabled={!text.trim()}>Ekrana yaz</button>
      </form>
      <p className="note">Bağlantı, @adres ve başka platform adları kabul edilmez.</p>
    </section>
  );
}
