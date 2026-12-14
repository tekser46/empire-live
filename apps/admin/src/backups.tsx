/** Saved copies of the game: taking one, and going back to one. */
import type { BackupInfo } from '@empire/shared';
import { useEffect, useState } from 'react';
import type { Send } from './balance';
import type { Ask } from './viewers';

export function Backups({ ask, send, active, month }: { ask: Ask; send: Send; active: boolean; month?: string }) {
  const [list, setList] = useState<BackupInfo[]>([]);
  const refresh = () => void ask<BackupInfo[]>('admin:backups').then(setList, () => {});
  useEffect(() => {
    if (active) refresh();
  }, [active]);
  const restore = (b: BackupInfo) => {
    const old = month && b.month < month ? '\n\nDİKKAT: bu yedek geçen bir aydan. Geri yüklenirse ay sonu gibi devletler hemen sıfırlanır.' : '';
    const when = new Date(b.savedAt).toLocaleString('tr-TR');
    if (confirm(`Oyun ${when} tarihli yedeğe dönsün mü? Şimdiki hali de yedeklenecek.${old}`)) send('admin:restore', { name: b.name }, refresh);
  };
  return (
    <section>
      <h2>Yedekler</h2>
      <div className="buttons">
        <button type="button" onClick={() => send('admin:backupNow', {}, refresh)}>
          Şimdi yedek al
        </button>
      </div>
      <div className="scroll backups">
        <table className="numbers">
          <thead>
            <tr>
              <th>Tarih</th>
              <th>Tür</th>
              <th>Ay</th>
              <th>Oyuncu</th>
              <th>Kale</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((b) => (
              <tr key={b.name}>
                <td>{new Date(b.savedAt).toLocaleString('tr-TR')}</td>
                <td>{b.name.startsWith('auto') ? 'Otomatik' : 'Elle'}</td>
                <td>{b.month}</td>
                <td>{b.players.toLocaleString('tr-TR')}</td>
                <td>{b.castles.toLocaleString('tr-TR')}</td>
                <td>
                  <button type="button" className="small ghost" onClick={() => restore(b)}>
                    Geri yükle
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">Sunucu açılışta ve saatte bir kendisi yedek alır (son 24 otomatik yedek saklanır). Elle aldıklarınız silinmez.</p>
    </section>
  );
}
