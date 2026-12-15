/** What belongs to the broadcast rather than the game: its heroes, the war hour, the camera, the goodbye. */
import { KINGDOMS, SCREEN_DEFAULTS, WAR_HOUR_PURCHASE, WAR_HOUR_RECRUITS, kingdomTitle, type Supporter } from '@empire/shared';
import { lazy, Suspense, useEffect, useState } from 'react';
import { serverNow, useSnapshot } from '../store';
import { Avatar } from './Avatar';

// the 3D model code is only fetched once the presenter is switched on
const Presenter = lazy(() => import('./Presenter'));

const number = (n: number) => n.toLocaleString('tr-TR');

function useTick(ms: number): number {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(serverNow()), ms);
    return () => clearInterval(timer);
  }, [ms]);
  return now;
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export function WarHour() {
  const until = useSnapshot((s) => s?.warHour?.until ?? 0);
  const next = useSnapshot((s) => s?.warHour?.next ?? 0);
  const now = useTick(500);
  if (until > now)
    return (
      <div className="warhour">
        ⚔ SAVAŞ SAATİ <b>{clock(until - now)}</b>
        <span>
          beğeni ve paylaşım {WAR_HOUR_RECRUITS} kat asker · alınan asker {WAR_HOUR_PURCHASE} kat
        </span>
      </div>
    );
  if (next && next - now < 60_000 && next > now)
    return (
      <div className="warhour soon">
        ⏳ Savaş saatine <b>{clock(next - now)}</b>
      </div>
    );
  return null;
}

/** The three who have given this stream the most, gifts and likes by turns. */
export function Heroes() {
  const supporters = useSnapshot((s) => s?.supporters);
  const turn = Math.floor(useTick(1000) / 8000);
  if (!supporters) return null;
  const pages = [
    { mark: '🎁', list: supporters.gifts },
    { mark: '❤️', list: supporters.likes },
  ].filter((p) => p.list.length);
  const page = pages[turn % (pages.length || 1)];
  if (!page) return null;
  return (
    <div className="heroes">
      <em>Bu yayının kahramanları {page.mark}</em>
      {page.list.map((s, i) => (
        <span key={s.id}>
          {['🥇', '🥈', '🥉'][i]}
          <Avatar user={s} size={26} />
          <b>{s.nickname}</b>
        </span>
      ))}
    </div>
  );
}

/** A frame kept free for the streamer's own camera, laid over it in OBS or TikTok LIVE Studio. */
export function CameraFrame() {
  const side = useSnapshot((s) => (s?.spectator ? 'off' : (s?.screen?.camera ?? 'off')));
  const presenter = useSnapshot((s) => !s?.spectator && (s?.screen?.presenter ?? SCREEN_DEFAULTS.presenter));
  return side === 'off' ? null : (
    <div className={`camera ${side}${presenter ? ' presented' : ''}`}>
      {presenter && (
        <Suspense fallback={null}>
          <Presenter />
        </Suspense>
      )}
    </div>
  );
}

function Podium({ title, list }: { title: string; list: Supporter[] }) {
  if (!list.length) return null;
  return (
    <div className="podium">
      <h3>{title}</h3>
      {list.map((s, i) => (
        <p key={s.id}>
          <em>{['🥇', '🥈', '🥉'][i]}</em>
          <Avatar user={s} size={72} />
          <b>{s.nickname}</b>
        </p>
      ))}
    </div>
  );
}

export function Finale() {
  const finale = useSnapshot((s) => s?.finale);
  const level = useSnapshot((s) => (s?.finale ? (s.kingdoms.find((k) => k.id === s.finale!.champion)?.level ?? 1) : 1));
  const asking = useSnapshot((s) => s?.screen?.calls !== 'off');
  const aiVoice = useSnapshot((s) => s?.aiVoice);
  if (!finale) return null;
  const { stats, top, champion, next } = finale;
  return (
    <div className="finale">
      <h2>🌙 Bu gecenin kahramanları</h2>
      <div className="podiums">
        <Podium title="🎁 En cömert" list={top.gifts} />
        <Podium title="❤️ En çok beğenen" list={top.likes} />
      </div>
      <p className="tally">
        ❤️ {number(stats.likes)} beğeni · ➕ {number(stats.follows)} yeni takipçi · 👥 {number(stats.viewers)} savaşçı
      </p>
      <p className="champion" style={{ color: KINGDOMS[champion].accent }}>
        👑 Gecenin en güçlü devleti: <b>{kingdomTitle(champion, level)}</b>
      </p>
      {next && (
        <p className="next">
          📅 Sonraki yayın: <b>{next}</b>
        </p>
      )}
      <p className="bye">{asking ? 'Takip et, sıradaki savaşı kaçırma. İyi geceler!' : 'İyi geceler, sıradaki savaşta görüşelim!'}</p>
      {aiVoice && <p className="tally">🤖 Spiker sesi yapay zekâdır</p>}
      {/* the licences ask for the makers' names; no address on the broadcast */}
      <p className="credit">
        Müzik: Kevin MacLeod (CC BY 4.0) – Old Road, Return of the Mummy, Mystery Bazaar, Ibn Al-Noor, Song of the Volga
        Boatmen, Angevin B, The Britons · Bach, Brandenburg 2: Vince DiMartino ve Lexington Bach Choir Orchestra (CC BY
        3.0) · Tezahürat: Gregor Quendel (CC BY 4.0)
      </p>
    </div>
  );
}
