/** The players: who wrote what they should not, finding them, putting one out, and the words kept off the screen. */
import { FLAG_NAMES, KINGDOMS, RANK_NAMES, type AdminState, type RosterRow } from '@empire/shared';
import { useEffect, useState } from 'react';
import type { Send } from './balance';

export type Ask = <T>(event: string, payload?: object) => Promise<T>;

export function Players({ ask, send, active, onPick }: { ask: Ask; send: Send; active: boolean; onPick(userId: string): void }) {
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<RosterRow[]>([]);
  const search = (text = query) => void ask<RosterRow[]>('admin:players', { query: text }).then(setRows, () => {});
  // fresh every time the tab is opened
  useEffect(() => {
    if (active) search();
  }, [active]);
  return (
    <section>
      <h2>Oyuncular</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <input placeholder="Ad ya da @kullanıcı ara" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button>Ara</button>
      </form>
      <div className="scroll">
        <table className="numbers">
          <thead>
            <tr>
              <th>Oyuncu</th>
              <th>Devlet</th>
              <th>Rütbe</th>
              <th>Seviye</th>
              <th>Jeton</th>
              <th>Beğeni</th>
              <th>Son görülme</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td title={`@${p.uniqueId}`}>
                  <button type="button" className="name" onClick={() => onPick(p.id)}>
                    {p.nickname}
                  </button>
                </td>
                <td style={p.kingdom && { color: KINGDOMS[p.kingdom].color }}>{p.kingdom ? KINGDOMS[p.kingdom].short : '—'}</td>
                <td>{RANK_NAMES[p.rank]}</td>
                <td>{p.level}</td>
                <td>{p.coins.toLocaleString('tr-TR')}</td>
                <td>{p.likes.toLocaleString('tr-TR')}</td>
                <td>{new Date(p.lastSeen).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                <td>
                  <button
                    type="button"
                    className="small ghost"
                    onClick={() => confirm(`“${p.nickname}” oyundan engellensin mi?`) && send('admin:block', { id: p.id }, () => search())}
                  >
                    Engelle
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">{rows.length ? 'En çok jeton gönderenler üstte; en çok 60 kişi gösterilir.' : 'Oyuncu bulunamadı.'}</p>
    </section>
  );
}

export function Flagged({ admin, send, onPick }: { admin: AdminState; send: Send; onPick(userId: string): void }) {
  return (
    <section>
      <h2>
        Uygunsuz yazanlar <small>{admin.flagged.length}</small>
      </h2>
      {admin.flagged.length ? (
        <>
          <div className="scroll flaggedlist">
            <table>
              <thead>
                <tr>
                  <th>İzleyici</th>
                  <th>Ne</th>
                  <th>Son yazdığı</th>
                  <th>Kez</th>
                  <th>Ne zaman</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {admin.flagged.map((f) => (
                  <tr key={f.userId}>
                    <td>
                      <button type="button" className="name" onClick={() => onPick(f.userId)}>
                        {f.nickname}
                      </button>
                    </td>
                    <td>
                      <span className={`kind ${f.kind}`}>{FLAG_NAMES[f.kind]}</span>
                    </td>
                    <td>
                      <code>{f.text}</code>
                    </td>
                    <td>{f.count}</td>
                    <td>{new Date(f.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="act">
                      <button
                        type="button"
                        className="small"
                        onClick={() => confirm(`“${f.nickname}” oyundan engellensin mi?`) && send('admin:block', { id: f.userId, nickname: f.nickname })}
                      >
                        Engelle
                      </button>
                      <button type="button" className="small ghost" onClick={() => send('admin:flagDrop', { id: f.userId })}>
                        Geç
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="ghost" onClick={() => confirm('Uyarı listesi temizlensin mi?') && send('admin:flagDrop')}>
            Listeyi temizle
          </button>
        </>
      ) : (
        <p className="note">Şimdilik kimse yok.</p>
      )}
      <p className="note">
        Yorumlarda küfür, hakaret, siyaset ya da nefret sözü, bağlantı ve aşağıdaki kendi sözcükleriniz aranır. Sistem kimseyi kendiliğinden engellemez; yanlış
        yakalayabilir, karar sizindir. TikTok yayınından da çıkarmak için TikTok’ta adına dokunun.
      </p>
    </section>
  );
}

export function Words({ admin, send }: { admin: AdminState; send: Send }) {
  const [text, setText] = useState(admin.words.join('\n'));
  const [saved, setSaved] = useState(false);
  return (
    <section>
      <h2>Ekrandan uzak tutulan sözcükler</h2>
      <textarea
        rows={5}
        value={text}
        placeholder="Her satıra bir sözcük"
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
      />
      <div className="buttons">
        <button type="button" onClick={() => send('admin:words', { words: text.split(/[\n,]/) }, () => setSaved(true))}>
          Kaydet
        </button>
        {saved && <span className="status connected">Kaydedildi</span>}
      </div>
      <p className="note">
        Adında bu sözcüklerden biri geçen izleyici ekranda “Gizli Yurttaş” görünür; yorumunda geçen de “Uygunsuz yazanlar” listesine düşer. Yaygın küfür ve
        nefret sözcükleri zaten tanınır; buraya kendi ekleriniz yazılır. Kısa sözcükler yalnız tek başına geçerse sayılır.
      </p>
    </section>
  );
}
