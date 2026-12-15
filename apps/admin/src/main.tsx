import { KINGDOMS, KINGDOM_IDS, isCastle, MAX_LEVEL, PACES, TROOP_GROUPS, GIFTS as GIFT_LIST, WEATHERS, armyAway, armyByKind, armyTotal, inGroup, stageName, troopsText, type AdminDenial, type AdminState, type Snapshot } from '@empire/shared';
import { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';
import { Backups } from './backups';
import { PriceEditor, UnitEditor, type Send } from './balance';
import { Checklist } from './checklist';
import { CameraBar, Steer } from './camera';
import { useMic } from './mic';
import { MoneyPanel } from './money';
import { Overview } from './overview';
import { PlayerCard } from './player';
import { useAlertSound } from './sound';
import { ScreenPanel, StreamPanel } from './stream';
import { Flagged, Players, Words, type Ask } from './viewers';
import './admin.css';

/** the password is kept only while this tab is open */
const PASSWORD_KEY = 'panel-parola';
const TAB_KEY = 'panel-sekme';
const TABS = { live: 'Canlı', stream: 'Yayın', game: 'Oyun', viewers: 'İzleyiciler', money: 'Kazanç', test: 'Test', system: 'Sistem' };
type Tab = keyof typeof TABS;
const DENIALS: AdminDenial[] = ['ask', 'wrong', 'locked'];
// opened once the listeners stand, so that a refusal is not missed
const socket = io({ autoConnect: false, auth: (send) => send({ role: 'admin', password: sessionStorage.getItem(PASSWORD_KEY) ?? '' }) });
const GIFTS = GIFT_LIST.map((g) => g.gift);
const COMMANDS = [
  '!asker hepsi', '!okçu hepsi', '!süvari hepsi', '!tüfekli hepsi', '!mızraklı hepsi', '!topçu 10', '!fiyat',
  '!savaş irak', '!savaş turk', '!fetih irak', 'savunma', 'saldır', '!geri', '!insaat', '!ticaret', '!savunma', '!destek', '!katil', '!profil', '!siralamam', '!yardim',
];
const STATES: Record<string, string> = { idle: 'Bağlı değil', connecting: 'Bağlanıyor…', connected: 'Bağlı', reconnecting: 'Yeniden deneniyor', error: 'Hata' };

function useServer() {
  const [admin, setAdmin] = useState<AdminState>();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [online, setOnline] = useState(socket.connected);
  const [denial, setDenial] = useState<AdminDenial>();
  useEffect(() => {
    socket.on('connect', () => {
      setDenial(undefined);
      setOnline(true);
    });
    socket.on('connect_error', (error) => {
      const refused = DENIALS.find((d) => d === error.message);
      if (refused) setDenial(refused);
    });
    socket.on('disconnect', () => setOnline(false));
    socket.on('admin:state', setAdmin);
    socket.on('snapshot', setSnapshot);
    setOnline(socket.connected);
    socket.connect();
    return () => void socket.off().disconnect();
  }, []);
  return { admin, snapshot, online, denial };
}

function Login({ denial }: { denial: AdminDenial }) {
  const [password, setPassword] = useState('');
  return (
    <form
      className="login"
      onSubmit={(e) => {
        e.preventDefault();
        sessionStorage.setItem(PASSWORD_KEY, password);
        setPassword('');
        socket.disconnect().connect();
      }}
    >
      <h1>
        <img src="/brand/logo.webp" alt="Empire Live" /> Yönetim Paneli
      </h1>
      <label>
        Panel parolası
        <input type="password" autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <button type="submit" disabled={!password}>
        Giriş
      </button>
      {denial === 'wrong' && <p className="error">Parola yanlış.</p>}
      {denial === 'locked' && <p className="error">Çok fazla yanlış deneme: 1 dakika sonra yeniden deneyin.</p>}
    </form>
  );
}

function App() {
  const { admin, snapshot, online, denial } = useServer();
  const [username, setUsername] = useState('');
  const [viewer, setViewer] = useState('Ayşe');
  const [comment, setComment] = useState('!turk');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>(() => {
    const kept = sessionStorage.getItem(TAB_KEY);
    return kept && kept in TABS ? (kept as Tab) : 'live';
  });
  const [sound, toggleSound] = useAlertSound(admin);
  /** whose card is open */
  const [picked, setPicked] = useState<string>();
  const open = (next: Tab) => {
    sessionStorage.setItem(TAB_KEY, next);
    setTab(next);
  };

  const send: Send = (event, payload = {}, done) =>
    socket.emit(event, payload, (r: { ok: boolean; error?: string }) => {
      setError(r.ok ? '' : (r.error ?? 'Hata'));
      if (r.ok) done?.();
    });
  const sim = (type: string, extra: object = {}) => send('admin:sim', { type, user: viewer.trim() || undefined, ...extra });
  /** a command that answers with something */
  const ask: Ask = <T,>(event: string, payload: object = {}) =>
    new Promise<T>((resolve, reject) =>
      socket.emit(event, payload, (r: { ok: boolean; data?: T; error?: string }) => {
        setError(r.ok ? '' : (r.error ?? 'Hata'));
        if (r.ok) resolve(r.data as T);
        else reject(new Error(r.error));
      }),
    );

  const connection = admin?.connection;
  const gameUrl = location.port === '5174' ? 'http://localhost:5173' : location.origin;
  const [listen, setListen] = useState(false);
  const [steer, setSteer] = useState(false);
  const mic = useMic((on) => socket.emit('admin:talking', { on }));
  const preview = useRef<HTMLIFrameElement>(null);
  const rulesUrl = location.port === '5174' ? 'http://localhost:3001/kurallar' : '/kurallar';

  if (denial) return <Login denial={denial} />;

  return (
    <div className="layout">
      <header>
        <h1>
          <img src={`${gameUrl}/brand/logo.webp`} alt="Empire Live" /> Yönetim Paneli
        </h1>
        <span className={`pill ${online ? 'ok' : 'bad'}`}>{online ? 'Sunucu çalışıyor' : 'Sunucu kapalı'}</span>
        <a className="site" href={rulesUrl} target="_blank" rel="noreferrer">
          Kurallar sitesi ↗
        </a>
        <a className="site" href={rulesUrl.replace('kurallar', 'sampiyonlar')} target="_blank" rel="noreferrer">
          Şampiyonlar ↗
        </a>
        {admin && (
          <span className="stats">
            Çalışma {Math.floor(admin.uptimeSec / 60)} dk · Bellek {admin.memoryMb} MB · Ekran {admin.clients}{admin.spectators !== undefined && ` · İzleyen ${admin.spectators}`} · Oyuncu {snapshot?.totals.players ?? 0}
          </span>
        )}
      </header>
      {error && <div className="error">{error}</div>}

      <nav className="tabs">
        {(Object.keys(TABS) as Tab[]).map((id) => (
          <button type="button" key={id} className={tab === id ? 'on' : 'ghost'} onClick={() => open(id)}>
            {TABS[id]}
            {/* seen from any tab: somebody wrote what they should not */}
            {id === 'viewers' && Boolean(admin?.flagged?.length) && <b className="badge">{admin!.flagged.length}</b>}
          </button>
        ))}
        {/* up here, so that it is in sight on every tab and window size during the broadcast */}
        {admin?.screen && (
          <button type="button" className={`board-switch ${admin.screen.board ? '' : 'on'}`} disabled={!online} onClick={() => send('admin:screen', { board: !admin.screen.board })}>
            📋 {admin.screen.board ? 'Ekrandaki tabelayı kapat' : 'Tabela kapalı · aç'}
          </button>
        )}
      </nav>

      <fieldset className="controls" disabled={!online}>
        {/* every tab stays in place, so that what was typed in one is still there */}
        <div className="tab" hidden={tab !== 'live'}>
          {admin?.activity && (
            <Overview admin={admin} snapshot={snapshot} send={send} sound={sound} onSound={toggleSound} mic={mic} onPick={setPicked} onTab={open} />
          )}
        </div>

        <div className="tab" hidden={tab !== 'stream'}>
        <section>
          <h2>Yapay zekâ spikeri</h2>
          <p className={`status ${admin?.aiVoice ? 'connected' : 'idle'}`}>
            {admin?.aiVoice ? 'Sesli anlatım açık' : 'Sesli anlatım kapalı: yayına kendi sesinizle girebilirsiniz'}
          </p>
          <button type="button" onClick={() => send('admin:voice', { on: !admin?.aiVoice })}>
            {admin?.aiVoice ? 'Yapay zekâ sesini kapat' : 'Yapay zekâ sesini aç'}
          </button>
          <p className="note">Kapalıyken haberler yalnız ekrana yazılır; ses ve sohbet yorumu üretilmez, ücreti de oluşmaz.</p>
        </section>

        <section>
          <h2>TikTok bağlantısı</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send('admin:connect', { username });
            }}
          >
            <input placeholder="@kullanici_adi" value={username} onChange={(e) => setUsername(e.target.value)} />
            <button disabled={!username.trim()}>Bağlan</button>
            <button type="button" className="ghost" onClick={() => send('admin:disconnect')}>
              Kes
            </button>
          </form>
          <p className={`status ${connection?.state}`}>
            {STATES[connection?.state ?? 'idle']}
            {connection?.username && ` · @${connection.username}`}
            {connection?.message && <small>{connection.message}</small>}
          </p>
          <p className="note">
            Bağlantı resmi olmayan <code>tiktok-live-connector</code> ile yapılır; TikTok şartları otomatik erişimi yasaklar. Ayrıntı: docs/TIKTOK.md
          </p>
        </section>

        {admin?.screen && <Checklist admin={admin} />}
        {admin?.stream && <StreamPanel admin={admin} send={send} />}
        {admin?.screen && <ScreenPanel admin={admin} send={send} />}

        <section>
          <h2>Küçük yayın hızı</h2>
          <p className="note">
            İzleyicilerin kazandığı puan (beğeni, paylaşım, hediye) bu sayıyla çarpılır; az izleyicili yayında kale ve seviyeler daha erken gelir. Altın ve asker
            fiyatları değişmez.
          </p>
          <div className="buttons">
            {PACES.map((pace) => (
              <button type="button" key={pace} className={admin?.pace === pace ? 'on' : 'ghost'} onClick={() => send('admin:pace', { pace })}>
                ×{pace}
              </button>
            ))}
          </div>
        </section>

        </div>

        <div className="tab" hidden={tab !== 'test'}>
        <section>
          <h2>Test simülatörü</h2>
          <div className="buttons">
            <button className={admin?.simulator.auto ? 'on' : ''} onClick={() => send('admin:auto', { on: !admin?.simulator.auto })}>
              {admin?.simulator.auto ? '■ Otomatik izleyiciyi durdur' : '▶ Otomatik izleyici başlat'}
            </button>
            <label>
              Olay/sn
              <select value={admin?.simulator.rate ?? 2} onChange={(e) => send('admin:auto', { on: admin?.simulator.auto, rate: Number(e.target.value) })}>
                {[0.5, 1, 2, 5, 10, 20].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            Test izleyicisi
            <input value={viewer} onChange={(e) => setViewer(e.target.value)} placeholder="boşsa rastgele" />
          </label>
          <p className="note">
            Canlıdaki ya da oyundaki gerçek bir izleyicinin adını yazarsanız (emoji gerekmez; aynı ad birden fazlaysa @kullanıcıadı) olay o kişi
            adına işlenir, aynı adlı yeni biri oluşmaz. Başka bir ad yazarsanız sahte test izleyicisi olur.
          </p>
          <div className="buttons">
            {KINGDOM_IDS.map((id) => (
              <button key={id} style={{ background: KINGDOMS[id].color }} onClick={() => sim('comment', { text: KINGDOMS[id].command })}>
                {KINGDOMS[id].command}
              </button>
            ))}
          </div>
          <div className="buttons">
            {COMMANDS.map((c) => (
              <button key={c} className="ghost" onClick={() => sim('comment', { text: c })}>
                {c}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sim('comment', { text: comment });
            }}
          >
            <input value={comment} onChange={(e) => setComment(e.target.value)} />
            <button>Yorum gönder</button>
          </form>
          <div className="buttons">
            <button className="ghost" onClick={() => sim('like', { count: 30 })}>
              ❤ 30 beğeni
            </button>
            <button className="ghost" onClick={() => sim('follow')}>
              Takip
            </button>
            <button className="ghost" onClick={() => sim('share')}>
              Paylaş
            </button>
            <button className="ghost" onClick={() => sim('join')}>
              Katıl
            </button>
          </div>
          <div className="buttons">
            {GIFTS.map((g) => (
              <button key={g} className="gift" onClick={() => sim('gift', { giftName: g })}>
                🎁 {g}
              </button>
            ))}
          </div>
        </section>

        </div>

        <div className="tab" hidden={tab !== 'game'}>
        <section>
          <h2>Devletler</h2>
          <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Devlet</th>
                <th>Hükümdar</th>
                <th>Vezirler</th>
                <th>Seviye</th>
                <th>Puan</th>
                <th>Sonraki seviye</th>
                <th>Hazine (altın)</th>
                <th>Toplam ordu</th>
                {TROOP_GROUPS.map((g) => (
                  <th key={g.name}>
                    {g.icon} {g.name}
                  </th>
                ))}
                <th>Kale</th>
                <th>Üye</th>
                <th>Halk</th>
                <th>Test</th>
              </tr>
            </thead>
            <tbody>
              {snapshot?.kingdoms.map((k) => (
                <tr key={k.id}>
                  <td style={{ color: KINGDOMS[k.id].color }}>{KINGDOMS[k.id].short}</td>
                  <td>
                    {k.king ? (
                      <>
                        👑 {k.king.nickname} <small>(⭐ {k.king.standing.toLocaleString('tr-TR')} · {k.king.coins.toLocaleString('tr-TR')} jeton)</small>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    {k.viziers.length
                      ? k.viziers.map((v) => (
                          <div key={v.id}>
                            {v.nickname} <small>(⭐ {v.standing.toLocaleString('tr-TR')} · {v.coins.toLocaleString('tr-TR')} jeton)</small>
                          </div>
                        ))
                      : '—'}
                  </td>
                  <td>{stageName(k.id, k.level)}</td>
                  <td>{k.power.toLocaleString('tr-TR')}</td>
                  <td>{k.nextAt?.toLocaleString('tr-TR') ?? '—'}</td>
                  <td>{k.treasury.toLocaleString('tr-TR')}</td>
                  <td>
                    {armyTotal(snapshot, k).toLocaleString('tr-TR')}
                    {armyAway(snapshot, k.id) > 0 && <small> ({armyAway(snapshot, k.id).toLocaleString('tr-TR')} seferde)</small>}
                  </td>
                  {TROOP_GROUPS.map((g) => {
                    const army = armyByKind(snapshot, k);
                    return (
                      <td key={g.name} title={troopsText(Object.fromEntries(g.units.map((unit) => [unit, army[unit]])))}>
                        {inGroup(army, g.units).toLocaleString('tr-TR')}
                      </td>
                    );
                  })}
                  <td>{k.castles.filter((c) => isCastle(c.garrisons)).length}</td>
                  <td>{k.members}</td>
                  <td>{k.folk.toLocaleString('tr-TR')}</td>
                  <td>
                    <button className="ghost small" disabled={k.level >= MAX_LEVEL} onClick={() => send('admin:levelUp', { kingdom: k.id })}>
                      ⬆ Seviye
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <div className="buttons">
            <label>
              Kuşatma hızı (deneme)
              <select value={admin?.speed ?? 1} onChange={(e) => send('admin:speed', { speed: Number(e.target.value) })}>
                {[1, 3, 5, 10, 20].map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hava
              <select value={snapshot?.env.weather ?? 'clear'} onChange={(e) => send('admin:weather', { weather: e.target.value })}>
                {WEATHERS.map((w) => (
                  <option key={w} value={w}>
                    {{ clear: 'Açık', cloudy: 'Bulutlu', rain: 'Yağmur', fog: 'Sis', sandstorm: 'Kum fırtınası' }[w]}
                  </option>
                ))}
              </select>
            </label>
            <button className="ghost" onClick={() => send('admin:endTournament')}>
              Turnuvayı şimdi bitir
            </button>
          </div>
        </section>

        {snapshot?.prices && <PriceEditor prices={snapshot.prices} stats={snapshot.units} send={send} />}
        {snapshot?.units && <UnitEditor stats={snapshot.units} send={send} />}
        </div>

        <div className="tab" hidden={tab !== 'money'}>{admin?.money && <MoneyPanel admin={admin} send={send} />}</div>

        <div className="tab" hidden={tab !== 'viewers'}>
        {admin?.flagged && <Flagged admin={admin} send={send} onPick={setPicked} />}
        <Players ask={ask} send={send} active={online && tab === 'viewers'} onPick={setPicked} />
        {admin?.words && <Words admin={admin} send={send} />}
        <section>
          <h2>Engellenenler</h2>
          <p className="note">
            Adında ya da yorumunda kod yazan izleyici oyundan kendiliğinden engellenir; sizin engelledikleriniz de buradadır. Beğenisi, yorumu ve hediyesi sayılmaz.
            TikTok yayınından da çıkarmak için TikTok’ta adına dokunup engelleyin.
          </p>
          {admin?.banned.length ? (
            <table>
              <tbody>
                {admin.banned.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <time>{new Date(b.at).toLocaleString('tr-TR')}</time>
                    </td>
                    <td>{b.nickname}</td>
                    <td>
                      <code>{b.text}</code>
                    </td>
                    <td>
                      <button type="button" className="small ghost" onClick={() => send('admin:unban', { id: b.id })}>
                        Engeli kaldır
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="note">Engellenen yok.</p>
          )}
        </section>

        </div>

        <div className="tab" hidden={tab !== 'system'}>
        <Backups ask={ask} send={send} active={online && tab === 'system'} month={snapshot?.season.month} />
        <section>
          <h2>Oyunu sıfırla</h2>
          <p className="note">Bütün devletler, kaleler ve katkılar baştan başlar. Önce yedek alınır; yukarıdaki listeden geri dönebilirsiniz.</p>
          <div className="buttons">
            <button className="danger" onClick={() => confirm('Tüm oyun sıfırlansın mı? Yedek alınacak.') && send('admin:reset')}>
              Oyunu sıfırla
            </button>
          </div>
        </section>
        <section>
          <h2>Kayıtlar</h2>
          <div className="logs">
            {admin?.logs.map((l, i) => (
              <div key={i} className={l.level}>
                <time>{new Date(l.ts).toLocaleTimeString('tr-TR')}</time> [{l.source}] {l.message}
              </div>
            ))}
          </div>
        </section>
        </div>
      </fieldset>
      {picked && <PlayerCard id={picked} ask={ask} send={send} onClose={() => setPicked(undefined)} />}

      <aside>
        <h2>Yayın önizlemesi</h2>
        <div className="preview">
          {/* silent unless asked: the panel is not the broadcast */}
          <iframe ref={preview} key={String(listen)} title="Yayın ekranı" allow="autoplay" src={`${gameUrl}/?${[listen ? '' : 'onizleme', admin?.screen?.safe ? 'tiktok' : ''].filter(Boolean).join('&')}`} />
          {steer && <Steer frame={preview} send={send} />}
        </div>
        {admin && <CameraBar held={admin.camera} steer={steer} onSteer={() => setSteer(!steer)} send={send} />}
        <div className="buttons listen">
          <button type="button" className={listen ? 'on' : 'ghost'} onClick={() => setListen(!listen)}>
            {listen ? '🔊 Önizlemede ses açık' : '🔇 Önizleme sessiz · sesi aç'}
          </button>
        </div>
        <p className="note">
          {listen
            ? 'Oyun sesleri ve yapay zekâ sesi buradan da çıkıyor. Yayın ekranı ya da OBS de açıksa sesler üst üste biner; yayındayken kapatın.'
            : 'Yayına gidecek ses aşağıdaki adresteki oyun ekranından çıkar; o ekrana bir kez tıklamanız gerekir.'}
        </p>
        <p className="note">
          OBS Browser Source: <code>{gameUrl}</code> · 1080 × 1920
        </p>
        {admin?.screen?.safe && <p className="note">Önizlemedeki gri kutular, izleyicinin telefonunda TikTok’un örttüğü yerlerdir; yayında görünmez.</p>}
      </aside>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
