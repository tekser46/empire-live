/** The panel's side of a broadcast: its counters, the closing screen, the layout, the sounds. */
import { CYCLE_SECONDS, SCREEN_DEFAULTS, WAR_HOUR_EVERY, type AdminState, type ScreenSettings, type StreamStats } from '@empire/shared';
import { useEffect, useState } from 'react';
import type { Send } from './balance';

const number = (n: number) => n.toLocaleString('tr-TR');
const minutes = (s: StreamStats) => Math.max(0, Math.round(((s.endedAt ?? Date.now()) - s.startedAt) / 60_000));

const COLUMNS: [string, (s: StreamStats) => string][] = [
  ['Süre', (s) => `${number(minutes(s))} dk`],
  ['En çok izleyen', (s) => (s.peak ? number(s.peak) : '—')],
  ['Katılan', (s) => number(s.viewers)],
  ['Beğeni', (s) => number(s.likes)],
  ['Takip', (s) => number(s.follows)],
  ['Paylaşım', (s) => number(s.shares)],
  ['Yorum', (s) => number(s.comments)],
  ['Hediye', (s) => number(s.gifts)],
  ['Jeton', (s) => number(s.coins)],
];

export function StreamPanel({ admin, send }: { admin: AdminState; send: Send }) {
  const [next, setNext] = useState('');
  const rows = [admin.stream, ...admin.streams];
  return (
    <section>
      <h2>Yayın sayaçları</h2>
      <div className="scroll">
        <table className="numbers">
          <thead>
            <tr>
              <th>Yayın</th>
              {COLUMNS.map(([name]) => (
                <th key={name}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s, i) => (
              <tr key={s.startedAt} className={i ? '' : 'now'}>
                <td>{i ? new Date(s.startedAt).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Şimdiki'}</td>
                {COLUMNS.map(([name, value]) => (
                  <td key={name}>{value(s)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send('admin:streamEnd', { next });
        }}
      >
        <input placeholder="Sonraki yayın, örn. Cuma 21.00" maxLength={60} value={next} onChange={(e) => setNext(e.target.value)} />
        <button>{admin.ending ? 'Yayın sonu ekranını yenile' : 'Yayını bitir: kahramanlar ekranı'}</button>
        <button type="button" className={admin.ending ? 'on' : 'ghost'} onClick={() => confirm('Sayaçlar sıfırlanıp yeni yayın başlasın mı?') && send('admin:streamNew')}>
          Yeni yayın
        </button>
      </form>
      <p className="note">
        Yayına başlarken “Yeni yayın”a basın: sayaçlar ve yayının kahramanları sıfırdan başlar, biten yayın bu tabloda kalır. Oyun ve devletler etkilenmez.
      </p>
    </section>
  );
}

export function ScreenPanel({ admin, send }: { admin: AdminState; send: Send }) {
  const screen: ScreenSettings = { ...SCREEN_DEFAULTS, ...admin.screen };
  const set = (part: Partial<ScreenSettings>) => send('admin:screen', part);
  const level = (name: string, value: number, key: 'effects' | 'music') => (
    <label>
      {name}
      <input type="range" min={0} max={1} step={0.1} value={value} onChange={(e) => set({ [key]: Number(e.target.value) })} />
      <output>%{Math.round(value * 100)}</output>
    </label>
  );
  return (
    <section>
      <h2>Ekran, ses ve savaş saati</h2>
      <div className="buttons">
        <button type="button" className={screen.safe ? 'on' : 'ghost'} onClick={() => set({ safe: !screen.safe })}>
          TikTok yerleşimi: {screen.safe ? 'açık' : 'kapalı'}
        </button>
        <button type="button" className={screen.cycle ? 'on' : 'ghost'} onClick={() => set({ cycle: !screen.cycle })}>
          Sıralama ve komutlar (dikey yayında): {screen.cycle ? `${CYCLE_SECONDS} sn görünür, ${CYCLE_SECONDS} sn gizli` : 'sürekli görünür'}
        </button>
        <label>
          Beğeni, takip ve hediye çağrıları
          <select value={screen.calls} onChange={(e) => set({ calls: e.target.value as ScreenSettings['calls'] })}>
            <option value="rare">Seyrek (önerilen)</option>
            <option value="normal">Sık</option>
            <option value="off">Hiç</option>
          </select>
        </label>
        <label>
          Kamera alanı
          <select value={screen.camera} onChange={(e) => set({ camera: e.target.value as ScreenSettings['camera'] })}>
            <option value="off">Yok</option>
            <option value="left">Solda</option>
            <option value="right">Sağda</option>
          </select>
        </label>
        <button
          type="button"
          className={screen.presenter ? 'on' : 'ghost'}
          disabled={!admin.presenterFile && !screen.presenter}
          title={admin.presenterFile ? undefined : 'data/avatar/sunucu.vrm dosyası yok'}
          onClick={() => set(screen.presenter ? { presenter: false } : { presenter: true, camera: screen.camera === 'off' ? 'left' : screen.camera })}
        >
          🤖 Sunucu oyunun içinde de dursun: {screen.presenter ? 'açık' : admin.presenterFile ? 'kapalı' : 'model dosyası yok'}
        </button>
      </div>
      <p className="note">
        Seyrek: spiker en çok 10 dakikada bir bir şey ister. TikTok, tekrar tekrar hediye ya da etkileşim isteyen yayınları para kazanma dışında bırakıyor. Hiç:
        spiker ve anlatıcı bir şey istemez, ekrandaki beğeni hedefi, “Takip et” ve “beğen, hediye gönder” yazıları kalkar. TikTok uyarı verdiyse bunu seçin.
      </p>
      <p className="note">
        Yapay zekâ sunucu 3B bir karakterdir: spikerin sesiyle ağzını oynatır, göz kırpar, önemli anlarda güler. Önerilen yol: <b>yayin-sunucu.cmd</b> ile ayrı
        bir pencerede açın, LIVE Studio’da “Pencere yakalama” kaynağı olarak ekleyip kamera çerçevesinin üstüne koyun (oyunun içinde görünmez). Düğme
        karakteri oyunun kendi kamera çerçevesine de koyar. Modeli siz verirsiniz: VRoid Studio’da (ücretsiz) yapıp VRM olarak <b>data/avatar/sunucu.vrm</b> adıyla koyun
        (klasör GitHub’a gitmez). Karakterin altında “Yapay zekâ sunucu” yazar; TikTok yapay zekâ ürünlerinin belirtilmesini ister.
      </p>
      <p className="note">
        TikTok yerleşimi açıkken sıralama ve komutlar, sohbetin örtmediği kısma alınır. Kamera alanı boş bir çerçevedir: kameranızı OBS ya da TikTok LIVE Studio’da
        onun üstüne koyun.
      </p>
      <div className="buttons">
        {level('Oyun sesleri', screen.effects, 'effects')}
        {level('Fon müziği', screen.music, 'music')}
      </div>
      <div className="buttons">
        <label>
          Savaş saati
          <select value={admin.warHour} onChange={(e) => send('admin:warHour', { every: Number(e.target.value) })}>
            {WAR_HOUR_EVERY.map((every) => (
              <option key={every} value={every}>
                {every ? `${every} dakikada bir` : 'Kapalı'}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="ghost" onClick={() => send('admin:warHourNow')}>
          Savaş saatini şimdi başlat
        </button>
      </div>
      <p className="note">5 dakika sürer: beğeni ve paylaşım 3 kat, altınla alınan asker 2 kat. Bir dakika önceden haber verilir.</p>
    </section>
  );
}
