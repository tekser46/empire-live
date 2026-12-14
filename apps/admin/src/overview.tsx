/** The screen for while on air: what needs attention, this broadcast's figures, who to thank, what viewers do. */
import { KINGDOMS, type AdminState, type Snapshot } from '@empire/shared';
import { worth } from './money';
import type { Mic } from './mic';
import type { Send } from './balance';
import { ActivityTable, Columns } from './charts';
import { Announcer, LiveFeed } from './live';
import { LOUD_GIFT } from './sound';

const number = (n: number) => n.toLocaleString('tr-TR');
/** this long without a single action, while connected, is worth a look */
const SILENCE_MS = 3 * 60_000;

interface Props {
  admin: AdminState;
  snapshot?: Snapshot;
  send: Send;
  sound: boolean;
  onSound(): void;
  mic: Mic;
  onPick(userId: string): void;
  onTab(tab: 'stream' | 'viewers'): void;
}

function Alerts({ admin, onTab }: Pick<Props, 'admin' | 'onTab'>) {
  const silent = admin.lastEventAt ? Date.now() - admin.lastEventAt : 0;
  const alerts: { level: 'critical' | 'warning' | 'good'; icon: string; text: string; tab?: 'stream' | 'viewers' }[] = [];
  if (admin.flagged.length) alerts.push({ level: 'critical', icon: '⛔', text: `${admin.flagged.length} kişi uygunsuz yazdı`, tab: 'viewers' });
  if (admin.connection.state !== 'connected') alerts.push({ level: 'warning', icon: '⚠', text: 'TikTok’a bağlı değil', tab: 'stream' });
  else if (silent > SILENCE_MS)
    alerts.push({ level: 'warning', icon: '⚠', text: `${Math.floor(silent / 60_000)} dakikadır TikTok’tan bir şey gelmiyor`, tab: 'stream' });
  if (admin.ending) alerts.push({ level: 'warning', icon: '⚠', text: 'Ekranda yayın sonu açık', tab: 'stream' });
  if (!alerts.length) alerts.push({ level: 'good', icon: '✓', text: 'Her şey yolunda' });
  return (
    <div className="alerts">
      {alerts.map((a) => (
        <button type="button" key={a.text} className={`alert ${a.level}`} disabled={!a.tab} onClick={() => a.tab && onTab(a.tab)}>
          <i aria-hidden>{a.icon}</i> {a.text}
        </button>
      ))}
    </div>
  );
}

function Tiles({ admin }: Pick<Props, 'admin'>) {
  const s = admin.stream;
  const minutes = Math.max(0, Math.round((Date.now() - s.startedAt) / 60_000));
  const tiles: [string, string, string?][] = [
    ['Şu an izleyen', admin.watching === undefined ? '—' : number(admin.watching), s.peak ? `en çok ${number(s.peak)}` : undefined],
    ['Yayın süresi', minutes >= 60 ? `${Math.floor(minutes / 60)} sa ${minutes % 60} dk` : `${minutes} dk`],
    ['Katılan', number(s.viewers)],
    ['Beğeni', number(s.likes)],
    ['Hediye', number(s.gifts)],
    ['Takip', number(s.follows)],
    ['Yorum', number(s.comments)],
    ['Paylaşım', number(s.shares)],
  ];
  return (
    <div className="tiles">
      <div className="tile hero">
        <span>Bu yayında jeton</span>
        <strong>{number(s.coins)}</strong>
      </div>
      {admin.money && (
        <div className="tile">
          <span>Size kalan (tahmini)</span>
          <strong className="yours">{Math.round(worth(admin.money.coins.broadcast, admin.money.rates).yours).toLocaleString('tr-TR')} TL</strong>
          <small>gerçek hediyeler</small>
        </div>
      )}
      {tiles.map(([label, value, note]) => (
        <div className="tile" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
          {note && <small>{note}</small>}
        </div>
      ))}
    </div>
  );
}

function Thanks({ admin, send, onPick }: Pick<Props, 'admin' | 'send' | 'onPick'>) {
  return (
    <section>
      <h2>
        Teşekkür bekleyenler <small>{admin.thanks.length}</small>
      </h2>
      {admin.thanks.length ? (
        <div className="thanksqueue">
          {admin.thanks.map((t) => (
            <div key={t.userId} className={t.coins >= LOUD_GIFT ? 'big' : ''}>
              <span aria-hidden>🎁</span>
              <button type="button" className="name" onClick={() => onPick(t.userId)}>
                {t.nickname}
              </button>
              <span className="text">
                {t.gifts} · <b>{number(t.coins)}</b> jeton
              </span>
              <button type="button" className="small" onClick={() => send('admin:thanked', { id: t.userId })}>
                Teşekkür ettim
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="note">Hediye gelince burada sıraya girer; adıyla teşekkür edip işaretleyin.</p>
      )}
    </section>
  );
}

function Standings({ snapshot }: { snapshot: Snapshot }) {
  const ranked = [...snapshot.kingdoms].sort((a, b) => b.power - a.power);
  const top = Math.max(1, ranked[0]?.power ?? 0);
  return (
    <section>
      <h2>Devletlerin gücü</h2>
      <div className="standings">
        {ranked.map((k) => (
          <div key={k.id} title={`${KINGDOMS[k.id].short}: ${number(k.power)} güç, ${k.members} üye`}>
            <span className="name">
              <i style={{ background: KINGDOMS[k.id].color }} />
              {KINGDOMS[k.id].short}
            </span>
            <span className="track">
              <i style={{ width: `${(k.power / top) * 100}%`, minWidth: k.power ? 2 : 0 }} />
            </span>
            <span className="value">{number(k.power)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** How loud the microphone is, and from where on it counts as talking. */
function MicBar({ mic }: { mic: Mic }) {
  return (
    <>
      {mic.error && <p className="error">{mic.error}</p>}
      {mic.on && (
        <div className="micbar">
          <div className="meter">
            <i style={{ width: `${mic.level}%` }} />
            <b style={{ left: `${mic.threshold}%` }} />
          </div>
          <label>
            Eşik
            <input type="range" min={5} max={90} value={mic.threshold} onChange={(e) => mic.setThreshold(Number(e.target.value))} />
          </label>
          <span>{mic.talking ? '🎙 konuşuyorsunuz: sesler kısık' : 'sessiz'}</span>
          <p className="note">Konuşurken çubuk çizgiyi geçmeli, susunca altında kalmalı. Kulaklık takın; hoparlörden çıkan ses mikrofona girmesin. Ses kaydedilmez.</p>
        </div>
      )}
    </>
  );
}

export function Overview({ admin, snapshot, send, sound, onSound, mic, onPick, onTab }: Props) {
  return (
    <>
      <Alerts admin={admin} onTab={onTab} />
      <Tiles admin={admin} />
      <div className="buttons quick">
        <button type="button" className={admin.aiVoice ? 'on' : 'ghost'} onClick={() => send('admin:voice', { on: !admin.aiVoice })}>
          Yapay zekâ sesi: {admin.aiVoice ? 'açık' : 'kapalı'}
        </button>
        <button type="button" className="ghost" onClick={() => send('admin:warHourNow')}>
          Savaş saati başlat
        </button>
        <button type="button" className={sound ? 'on' : 'ghost'} onClick={onSound} title="Yayına bilgisayar sesini de veriyorsanız izleyiciler de duyar">
          🔔 Sesli uyarı: {sound ? 'açık' : 'kapalı'}
        </button>
        <button type="button" className={mic.on ? 'on' : 'ghost'} onClick={mic.toggle}>
          🎙 Konuşurken sesleri kıs: {mic.on ? 'açık' : 'kapalı'}
        </button>
      </div>
      <MicBar mic={mic} />
      <Thanks admin={admin} send={send} onPick={onPick} />
      <LiveFeed admin={admin} send={send} onPick={onPick} />
      <Announcer send={send} />
      <section>
        <h2>Son 30 dakika</h2>
        <Columns title="Jeton / dakika" data={admin.activity} of="coins" />
        <Columns title="Beğeni / dakika" data={admin.activity} of="likes" />
        <Columns title="Yorum / dakika" data={admin.activity} of="comments" />
        <ActivityTable data={admin.activity} />
      </section>
      {snapshot && <Standings snapshot={snapshot} />}
    </>
  );
}
