/** 2D overlay: header, tournament clock, announcements, cards and the live leaderboard. */
import {
  BEYLIK_COINS,
  fortName,
  isCastle,
  CASTLE_GARRISONS,
  KINGDOMS,
  KINGDOM_IDS,
  UNITS,
  UNIT_PRICES,
  WALL_BREACHES,
  armyCount,
  armyTotal,
  armyStrength,
  dative,
  genitive,
  kingdomTitle,
  rulerTitle,
  stageName,
  type Commander,
  type Fx,
  type KingdomId,
  type LiveUser,
  type PriceRow,
  type WarSnapshot,
  CYCLE_SECONDS,
  SCREEN_DEFAULTS,
} from '@empire/shared';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flagCanvas } from '../scene/flags';
import { broadcastHostVoice, speakWritten, watchHostAudio } from '../hostVoice';
import { duck } from '../sound';
import { Avatar } from './Avatar';
import { Covered } from './Covered';
import { isTroopNews } from './news';
import { PREVIEW, Sound } from './Sound';
import { CameraFrame, Finale, Heroes, WarHour } from './Stream';
import { live, onFx, serverNow, useSnapshot } from '../store';

const number = (n: number) => n.toLocaleString('tr-TR');

function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function useNow(): number {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(serverNow()), 250);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Shows items one after another for `ms` each. */
function useQueue<T extends { id: number }>(pick: (fx: Fx) => T | null, ms: number): T | null {
  const queue = useRef<T[]>([]);
  const [current, setCurrent] = useState<T | null>(null);
  useEffect(
    () =>
      onFx((fx) => {
        const item = pick(fx);
        if (!item) return;
        const { live: passing, minor } = item as { live?: boolean; minor?: boolean };
        // talk about a siege is stale in seconds: it is shown only when nothing else is waiting
        if (passing && queue.current.length) return;
        // a full queue loses everyday news before anything else
        if (queue.current.length >= 6) {
          if (minor) return;
          const spare = queue.current.findIndex((q) => (q as { minor?: boolean }).minor);
          queue.current.splice(spare < 0 ? 0 : spare, 1);
        }
        queue.current.push(item);
        setCurrent((now) => now ?? queue.current.shift() ?? null);
      }),
    [],
  );
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(queue.current.shift() ?? null), ms);
    return () => clearTimeout(timer);
  }, [current, ms]);
  return current;
}

function Emblem({ id, width }: { id: KingdomId; width: number }) {
  const src = useMemo(() => flagCanvas(id).toDataURL(), [id]);
  return <img className="emblem" src={src} style={{ width, height: width * 0.625 }} alt="" />;
}

/** "2026-12" → "ARALIK" */
const monthName = (month: string): string =>
  new Date(`${month}-15T12:00:00`).toLocaleDateString('tr-TR', { month: 'long' }).toLocaleUpperCase('tr-TR');

function Header() {
  const now = useNow();
  const season = useSnapshot((s) => s?.season);
  const tournament = useSnapshot((s) => s?.tournament);
  const weather = useSnapshot((s) => s?.env.weather);
  // TikTok asks that AI-made content be told apart: shown for as long as a synthetic voice may speak
  const aiVoice = useSnapshot((s) => s?.aiVoice);
  // the ruler of the strongest state that has one stands where the month's name stood
  const kingdoms = useSnapshot((s) => s?.kingdoms);
  const first = [...(kingdoms ?? [])].sort((a, b) => b.power - a.power).find((k) => k.king && !k.landless);
  const day = `Gün ${season?.day ?? 1}/${season?.days ?? 30}`;
  const leader = tournament && [...KINGDOM_IDS].sort((a, b) => tournament.scores[b] - tournament.scores[a])[0];
  const labels = { clear: '☀ Açık', cloudy: '☁ Bulutlu', rain: '🌧 Yağmur', fog: '🌫 Sis', sandstorm: '🌪 Kum fırtınası' };
  return (
    <header>
      {first?.king ? (
        <div className="side emperor" style={{ borderColor: KINGDOMS[first.id].color }}>
          <Avatar user={first.king} size={64} color={KINGDOMS[first.id].color} />
          <div>
            <small>👑 Lider</small>
            <strong>{first.king.nickname}</strong>
            <em>
              {KINGDOMS[first.id].short} · Gün {season?.day ?? 1}
            </em>
          </div>
        </div>
      ) : (
        <div className="side">
          <small>{season ? `${monthName(season.month)} AYI` : 'SEZON'}</small>
          <strong>{day}</strong>
          <span>{weather ? labels[weather] : ''}</span>
        </div>
      )}
      <div className="logo">
        <img src="/brand/logo.webp" alt="Empire Live" />
      </div>
      <div className="side right">
        <small>{tournament?.title ?? 'Turnuva'}</small>
        <strong className="timer">{tournament ? clock(tournament.endsAt - now) : '--:--'}</strong>
        <span>
          {leader && tournament!.scores[leader] > 0 ? (
            <>
              <i style={{ background: KINGDOMS[leader].color }} /> {KINGDOMS[leader].short} önde
            </>
          ) : (
            'Yarış başladı'
          )}
        </span>
      </div>
      {aiVoice && <span className="aitag">🤖 Yapay zekâ sesi</span>}
    </header>
  );
}

/** Off in the panel: the screen asks for nothing but the state a newcomer has to name to play. */
const useAsking = () => useSnapshot((s) => (s?.screen?.calls ?? SCREEN_DEFAULTS.calls) !== 'off');

/** An army is out against somebody: the battle is the show, and the ranking and the boards step aside. */
const useFighting = () => useSnapshot((s) => s?.wars.some((w) => w.kind !== 'relief' && w.attacker !== w.target) ?? false);

/** The game greets a first-time viewer with a card that asks for their state: it gets a notification of its own. */
const isWelcome = (fx: Extract<Fx, { kind: 'card' }>) => fx.title.startsWith('Hoş geldin ');

/** Slides in from the top when somebody new arrives, big enough to be read on a phone. */
function Welcome() {
  const asking = useAsking();
  const card = useQueue((fx) => (fx.kind === 'card' && isWelcome(fx) ? fx : null), 8000);
  if (!card) return null;
  return (
    <div key={card.id} className="welcome">
      <p className="hello">
        👋 Hoş geldin <b>{card.user?.nickname}</b>
      </p>
      <p className="ask">Yoruma ülkeni yaz!</p>
      <div className="words">
        {KINGDOM_IDS.map((id) => (
          <span key={id} style={{ borderColor: KINGDOMS[id].color }}>
            <Emblem id={id} width={38} />
            {KINGDOMS[id].word}
          </span>
        ))}
      </div>
      {asking && <p className="then">sonra ❤️ beğen · 🌹 gül at</p>}
    </div>
  );
}

function Banners() {
  const now = useNow();
  const announce = useQueue((fx) => (fx.kind === 'announce' ? (isTroopNews(fx.text) ? null : fx) : fx.kind === 'celebrate' ? { id: fx.id, text: `🏆 ${KINGDOMS[fx.kingdom].short}: ${fx.title}`, kingdom: fx.kingdom } : null), 4500);
  const quest = useSnapshot((s) => s?.quest);
  const watching = useSnapshot((s) => s?.spectator);
  const goal = useSnapshot((s) => s?.likeGoal);
  const calls = useSnapshot((s) => s?.screen?.calls ?? SCREEN_DEFAULTS.calls);
  const fighting = useFighting();
  const thanks = useQueue((fx) => (fx.kind === 'thanks' ? fx : null), 6000);
  return (
    <>
      <div className="banners">
        {/* only on the web copy: the broadcast never carries it, nor any address */}
        {watching && (
          <div className="watching">
            👁 Canlı izliyorsunuz · oynamak için TikTok yayınına katılın
            <a href="/sampiyonlar" target="_blank" rel="noreferrer">
              Şampiyonlar
            </a>
            <a href="/kurallar" target="_blank" rel="noreferrer">
              Kurallar
            </a>
          </div>
        )}
        {goal && calls !== 'off' && (
          <div className="likegoal">
            <i style={{ width: `${Math.min(100, (goal.count / goal.target) * 100)}%` }} />
            <span>
              ❤️ Beğeni hedefi <b>{number(goal.count)} / {number(goal.target)}</b> · dolunca her devlete {goal.soldiers} asker
            </span>
            <span>➕ Takip et, savaşları kaçırma</span>
          </div>
        )}
        <WarHour />
        {!fighting && <Heroes />}
        {thanks && (
          <div key={thanks.id} className="thanks">
            💙 Takip için teşekkürler{thanks.names.length ? ', ' : ''}
            <b>{thanks.names.join(', ')}</b>
            {thanks.count > thanks.names.length && thanks.names.length ? ` ve ${thanks.count - thanks.names.length} kişi` : ''}!
          </div>
        )}
        <WarBoard />
        {announce && (
          <div key={announce.id} className="announce" style={{ borderColor: announce.kingdom ? KINGDOMS[announce.kingdom].color : '#f2c14e' }}>
            <span>📜</span> {announce.text}
          </div>
        )}
        {!fighting && quest && (
          <div className="quest" style={{ borderColor: KINGDOMS[quest.kingdom].color }}>
            Toparlanma görevi · <b>{KINGDOMS[quest.kingdom].short}</b> · {quest.progress}/{quest.goal} katkı · {clock(quest.endsAt - now)}
          </div>
        )}
      </div>
    </>
  );
}

type Note = { id: number; title: string; lines: string[]; user?: LiveUser; kingdom?: KingdomId };

function note(fx: Fx): Note | null {
  if (fx.kind === 'card') return isWelcome(fx) ? null : fx;
  if (fx.kind === 'announce' && isTroopNews(fx.text))
    return { id: fx.id, title: '⚔ Asker takviyesi!', lines: [fx.text], kingdom: fx.kingdom };
  return null;
}

/** Answers to commands, warnings and arriving soldiers: big in the middle, to be read on a phone. */
function Notice() {
  const card = useQueue(note, 6500);
  if (!card) return null;
  const { user } = card;
  // a price list is many short lines: two columns keep the box off the ranking
  const columns = card.lines.length > 3 && card.lines.every((line) => line.length <= 30);
  return (
    <div key={card.id} className="notice" style={{ borderColor: card.kingdom ? KINGDOMS[card.kingdom].color : '#f2c14e' }}>
      {user && !card.title.includes(user.nickname) && <small>{user.nickname}</small>}
      <h3>
        {user ? <Avatar user={user} size={70} /> : card.kingdom && <Emblem id={card.kingdom} width={84} />}
        <span>{card.title}</span>
      </h3>
      <div className={columns ? 'two' : undefined}>
        {card.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </div>
  );
}

type WarNews = { id: number; attacker: KingdomId; target: KingdomId; headline: string; line: string; win?: boolean };

/** War is declared, or a siege ends: said in big letters so nobody misses it. */
function warNews(fx: Fx): WarNews | null {
  if (fx.kind === 'war') {
    const attacker = kingdomTitleNow(fx.attacker);
    const target = kingdomTitleNow(fx.target);
    const who = fx.user?.nickname ?? 'Hükümdar';
    const base = { id: fx.id, attacker: fx.attacker, target: fx.target };
    if (fx.joins) return { ...base, headline: '🤝 MÜTTEFİK ORDUSU', line: `${attacker}, ${genitive(kingdomTitleNow(fx.joins))} yanında yürüyor` };
    if (fx.war === 'relief') return { ...base, headline: '🛡 YARDIM ORDUSU YOLDA', line: `${attacker}, ${dative(target)} yardıma koşuyor` };
    if (fx.camp) return { ...base, headline: '⛺ ORDUGÂH KURULDU', line: `${attacker}, ${dative(target)} büyük taarruz hazırlığında` };
    if (fx.assault) return { ...base, headline: '🔥 BÜYÜK TAARRUZ!', line: `${attacker} ordugâhtan ${genitive(target)} üzerine yürüyor` };
    if (fx.charge) return { ...base, headline: '🐎 AKIN!', line: `${who} ${attacker} askerlerini ${genitive(target)} üzerine sürdü` };
    return {
      ...base,
      headline: fx.war === 'conquest' ? '🔥 FETİH HAREKÂTI' : fx.tent ? '⛺ ÇADIR SAVAŞI!' : '⚔ SAVAŞ!',
      line: `${attacker}, ${dative(target)} savaş başlattı!`,
    };
  }
  if (fx.kind === 'battle' && fx.war !== 'relief') {
    const post = live.snapshot?.kingdoms.flatMap((k) => k.castles).find((c) => c.code === fx.code);
    const garrisons = post?.garrisons ?? CASTLE_GARRISONS;
    // an ally who broke through did it for the ruler who led the campaign
    const victor = fx.winner === fx.attacker ? (fx.leader ?? fx.attacker) : fx.attacker;
    const attacker = kingdomTitleNow(victor);
    const defender = kingdomTitleNow(fx.defender);
    const won = fx.winner === fx.attacker;
    const headline = !won ? '🛡 SALDIRI PÜSKÜRTÜLDÜ' : fx.levied ? '💰 HARACA BAĞLANDI' : fx.code ? (isCastle(garrisons) ? '🏯 KALE DÜŞTÜ' : '⛺ GARNİZON DÜŞTÜ') : fx.war === 'conquest' ? `👑 PAYİTAHT ${(fx.city ?? '').toLocaleUpperCase('tr-TR')} DÜŞTÜ` : '🏆 ZAFER';
    const line = !won
      ? `${defender} surlarını korudu`
      : fx.levied
        ? `${genitive(defender)} ${fortName(fx.code!, garrisons)} artık ${dative(attacker)} vergi verecek`
        : fx.code
        ? `${attacker}, ${fortName(fx.code, garrisons, 'acc')} topraklarına kattı`
        : fx.war === 'conquest'
          ? `${attacker}, ${dative(defender)} son verdi!`
          : `${defender} artık ${dative(attacker)} haraç ödeyecek`;
    return { id: fx.id, attacker: victor, target: fx.defender, headline, line, win: true };
  }
  return null;
}

function WarBanner() {
  const news = useQueue(warNews, 6500);
  if (!news) return null;
  return (
    <div key={news.id} className={news.win ? 'warbanner over' : 'warbanner'} style={{ borderColor: KINGDOMS[news.attacker].color }}>
      <strong>{news.headline}</strong>
      <div>
        <Emblem id={news.attacker} width={132} />
        <i>➜</i>
        <Emblem id={news.target} width={132} />
      </div>
      <b>{news.line}</b>
    </div>
  );
}

const steps: [string, string, string][] = [
  ['1', 'Ülkenin adını yorum yaz', 'ayda bir seçilir, ay sonu sıfırlanır'],
  ['2', '❤️ beğen · 💬 yaz · ↗ paylaş · 🎁 hediye', 'hepsi nüfuz · 3 beğeni 1 asker · 1 jeton 1 altın'],
  ['3', `⛺ ${BEYLIK_COINS} jeton: adına garnizon`, '10 garnizon = senin adınla kale'],
  ['4', '👑 En çok nüfuz: hükümdar', '!asker 100 ile asker alır, !savaş irak ile savaş açar'],
];

/** "10 asker", "1 top": what one purchase brings */
const bundle = (row: PriceRow) => `${number(row.per)} ${UNITS[row.kind].name.toLocaleLowerCase('tr-TR')}`;

const ORDERS: [string, [string, string][]][] = [
  [
    '👑 Hükümdar',
    [
      ['!süvari 100', 'hazineden asker al'],
      ['!savaş irak', 'kaleyi haraca bağla'],
      ['!fetih irak', 'kaleyi al (4. seviye)'],
      ['!ordugah irak', 'büyük taarruz hazırla'],
      ['saldır', 'ordugâhtan hücum · takviye'],
      ['geri çekil', 'orduyu döndür'],
      ['teslim', 'büyük devlete kan dökmeden bırak'],
      ['!destek', 'müttefiki çağır'],
    ],
  ],
  [
    '🧍 Herkes',
    [
      ['irak', 'ülkeni seç (bir kez)'],
      ['savunma', 'kuşatmada divan takviye yollar'],
      ['!fiyat', 'hazine ve fiyatlar'],
      ['ankara', 'askerini o kaleye yolla'],
      ['!ittifak irak', 'ittifak oyu'],
      ['!beylik', 'beyliğin ne durumda'],
      ['!yardim', 'nasıl oynanır'],
    ],
  ],
];

/** The guide takes turns: the states every other time, the prices and the orders in between. */
// one thing to a page: on a phone the words must be big
const PAGES = ['states', 'all', 'steps', 'prices', 'states', 'king'] as const;
type Page = (typeof PAGES)[number];

/** How long the how-to stays up, and how often it returns. */
const HOWTO_FOR = 12_000;
const HOWTO_EVERY = 30_000;

/** The ten states and how to make one your own: at the start, every half minute, and whenever someone asks. */
function HowTo() {
  const [shown, setShown] = useState<Page | null>(null);
  const prices = useSnapshot((s) => s?.prices) ?? UNIT_PRICES;
  const asking = useAsking();
  const asks = useRef(asking);
  asks.current = asking;
  const fighting = useFighting();
  // the streamer's "tabela 0" shuts the guide until "tabela 1"
  const open = useSnapshot((s) => s?.screen?.board ?? SCREEN_DEFAULTS.board);
  useEffect(() => {
    if (!open) {
      setShown(null);
      return;
    }
    let hide: ReturnType<typeof setTimeout>;
    let turn = 0;
    const show = (page: Page) => {
      setShown(page);
      clearTimeout(hide);
      hide = setTimeout(() => setShown(null), HOWTO_FOR);
    };
    // the page on growing is all likes and gifts: left out when the screen asks for nothing
    const next = () => {
      const pages = asks.current ? PAGES : PAGES.filter((p) => p !== 'steps');
      show(pages[turn++ % pages.length]!);
    };
    const first = setTimeout(next, 1500);
    const every = setInterval(next, HOWTO_EVERY);
    // and at once when a viewer asks how it is played
    const stop = onFx((fx) => fx.kind === 'help' && show('states'));
    return () => {
      stop();
      clearTimeout(first);
      clearTimeout(hide);
      clearInterval(every);
    };
  }, [open]);
  if (!shown || fighting) return null;
  if (shown === 'prices')
    return (
      <div className="howto">
        <h2>{asking ? 'Hediye altın olur, hükümdar asker alır' : 'Hükümdar altınla asker alır'}</h2>
        <div className="gifts">
          {prices.map((row) => (
            <div key={row.kind}>
              <h4>{UNITS[row.kind].name}</h4>
              <p>
                <b>{number(row.gold)} altın</b>
                <span>{bundle(row)}</span>
              </p>
              <p className="free">
                !{row.command} {row.per * 10}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  if (shown === 'all' || shown === 'king') {
    const [who, list] = ORDERS[shown === 'king' ? 0 : 1]!;
    return (
      <div className="howto">
        <h2>{who} komutları</h2>
        <div className="orders">
          {list.map(([order, what]) => (
            <p key={order}>
              <kbd>{order}</kbd>
              <span>{what}</span>
            </p>
          ))}
        </div>
      </div>
    );
  }
  if (shown === 'steps')
    return (
      <div className="howto">
        <h2>Nasıl büyünür?</h2>
        <div className="steps">
          {steps.map(([n, title, note]) => (
            <p key={n}>
              <em>{n}</em>
              <b>{title}</b>
              <span>{note}</span>
            </p>
          ))}
        </div>
      </div>
    );
  return (
    <div className="howto">
      <h2>Ülkeni seç, devletini kur!</h2>
      <p className="how">
        💬 Sohbete ülkenin adını yaz · örnek: <b>türk</b>
      </p>
      <div className="states">
        {KINGDOM_IDS.map((id) => (
          <div key={id} style={{ borderColor: KINGDOMS[id].color }}>
            <Emblem id={id} width={36} />
            <b>{KINGDOMS[id].word}</b>
          </div>
        ))}
      </div>
      <p className="hint">Ayda bir seçilir</p>
    </div>
  );
}

/** The host's voice. Its words are also written on screen, for viewers who watch with the sound off. */
function Narrator() {
  const [line, setLine] = useState('');
  const [blocked, setBlocked] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const audio = (player.current = new Audio());
    // the game's own music and noise step back while the host is heard
    audio.addEventListener('play', () => duck('spiker', true));
    for (const over of ['ended', 'pause', 'error']) audio.addEventListener(over, () => duck('spiker', false));
    const unwatch = watchHostAudio(audio);
    // the presenter's own window (if one is open) moves its mouth with this
    const unbroadcast = broadcastHostVoice();
    let hide: ReturnType<typeof setTimeout>;
    const stop = onFx((fx) => {
      if (fx.kind !== 'speech') return;
      // the game's own news is already in the banners: only the host's remarks are written out
      if (fx.comment) {
        setLine(fx.text);
        clearTimeout(hide);
        hide = setTimeout(() => setLine(''), 3000 + fx.text.length * 70);
        // the presenter's mouth follows the recording; a remark nobody hears is read by the mouth instead
        if (!(fx.audio && !PREVIEW)) speakWritten(fx.text);
      }
      // the panel's silent preview stays silent, the host's voice included
      if (fx.audio && !PREVIEW) {
        audio.src = fx.audio;
        audio.play().then(
          () => setBlocked(false),
          (error) => error.name === 'NotAllowedError' && setBlocked(true),
        );
      }
    });
    return () => {
      stop();
      unwatch();
      unbroadcast();
      clearTimeout(hide);
      audio.pause();
    };
  }, []);
  return (
    <>
      {blocked && (
        <button className="unmute" onClick={() => void player.current?.play().then(() => setBlocked(false))}>
          🔊 Sesi aç
        </button>
      )}
      {line && (
        <div className="narrator">
          <span>🎙</span> {line}
        </div>
      )}
    </>
  );
}

/** The moment a throne changes hands, centre screen. */
function Throne() {
  const throne = useQueue((fx) => (fx.kind === 'throne' ? fx : null), 8000);
  if (!throne) return null;
  const color = KINGDOMS[throne.kingdom].color;
  return (
    <div key={throne.id} className="throne" style={{ borderColor: color }}>
      <small>{throne.deposed ? '👑 TAHT DEVRİLDİ' : '👑 TAHTA ÇIKIŞ'}</small>
      <Avatar user={throne.user} size={150} color="#ffd76a" />
      <b>{genitive(kingdomTitleNow(throne.kingdom))} yeni hükümdarı</b>
      <strong>
        {throne.title} {throne.user.nickname}
      </strong>
      {throne.deposed && <span>{throne.deposed.nickname} artık vezir</span>}
    </div>
  );
}

/** A viewer has founded a principality: their picture and its name. */
function Lordship() {
  const founded = useQueue((fx) => (fx.kind === 'castle' && fx.bey ? fx : null), 6000);
  if (!founded?.bey) return null;
  const color = KINGDOMS[founded.kingdom].color;
  return (
    <div key={founded.id} className="lordship" style={{ borderColor: color }}>
      <Avatar user={founded.bey} size={104} color={color} />
      <div>
        <small>{isCastle(founded.garrisons ?? CASTLE_GARRISONS) ? '🏰 KALE ADINI ALDI' : '⛺ YENİ GARNİZON'}</small>
        <strong>
          {founded.bey.nickname} {isCastle(founded.garrisons ?? CASTLE_GARRISONS) ? 'Kalesi' : 'Garnizonu'}
        </strong>
        <span>
          {founded.code} · {kingdomTitleNow(founded.kingdom)}
        </span>
      </div>
    </div>
  );
}

/** A gift is only a line of text: no show, no sound, no shouting (TikTok restricts those). */
function Spotlights() {
  const gift = useQueue((fx) => (fx.kind === 'gift' ? fx : null), 3500);
  return (
    <div className="spotlights">
      {gift && (
        <div key={gift.id} className="gift">
          <b>{gift.user.nickname}</b>
          <span>
            {gift.giftName}
            {gift.count > 1 && ` × ${gift.count}`} gönderdi{gift.gold ? ` · 🪙 +${number(gift.gold)}` : ''}
          </span>
        </div>
      )}
    </div>
  );
}


const kingdomTitleNow = (id: KingdomId) => kingdomTitle(id, live.snapshot?.kingdoms.find((k) => k.id === id)?.level ?? 1);

function WarRow({ war }: { war: WarSnapshot }) {
  const now = useNow();
  const marching = war.phase !== 'battle';
  const gathering = war.phase === 'muster' && now < war.arrivesAt;
  const stage =
    war.phase === 'muster'
      ? gathering ? '⛺ ORDU TOPLANIYOR' : '⛺ HÜCUM EMRİ BEKLİYOR'
      : war.kind === 'conquest' ? 'FETİH HAREKÂTI' : war.kind === 'relief' ? (war.attacker === war.target ? 'ORDU DÖNÜYOR' : 'YARDIM ORDUSU') : war.tent ? '⛺ ÇADIR SAVAŞI' : marching ? 'SEFERDE' : 'KUŞATMA';
  const until = gathering ? war.arrivesAt : war.endsAt;
  const travelled = Math.min(1, Math.max(0, (now - war.startedAt) / Math.max(1, war.arrivesAt - war.startedAt)));
  const strength = Math.round(armyStrength(war.army));
  const side = (id: KingdomId, figure: string, right?: boolean) => (
    <div className={right ? 'host right' : 'host'}>
      <b>{KINGDOMS[id].short}</b>
      <span>{figure}</span>
    </div>
  );
  return (
    <div className="war">
      <Emblem id={war.attacker} width={48} />
      {side(war.attacker, `⚔ ${number(war.attack)}`)}
      <div className="clash">
        <small>
          {stage}
          {war.support && ' · MÜTTEFİK'}
          {war.castle && ` · ${war.castle}`}
          {war.kind !== 'relief' && (war.bonus === 1 ? ' · sur yıkıldı' : ` · sur ×${war.bonus}`)}
          {war.kind !== 'relief' && war.bonus > 1 && !marching && ` · gedik ${Math.floor((1 - war.walls) * WALL_BREACHES + 1e-6)}/${WALL_BREACHES}`}
          {until && ` · ${Math.max(0, Math.ceil((until - now) / 1000))} sn`}
        </small>
        <div className="bar">
          <i style={{ width: `${(marching ? travelled : Math.min(1, strength / Math.max(1, war.initial))) * 100}%`, background: KINGDOMS[war.attacker].color }} />
        </div>
        <div className="bar walls" title="surlar">
          <i style={{ width: `${war.walls * 100}%` }} />
        </div>
        {war.convoys.length > 0 && (
          <small className="convoys">
            {war.convoys.map((c) => (
              <span key={`${c.defending}${c.startedAt}`}>
                {c.defending ? '🛡' : '⚔'} +{number(armyCount(c.army))} · {Math.max(1, Math.ceil((c.arrivesAt - now) / 1000))} sn
              </span>
            ))}
          </small>
        )}
      </div>
      {side(war.target, `🛡 ${number(war.defence)}`, true)}
      <Emblem id={war.target} width={48} />
    </div>
  );
}

function WarBoard() {
  const wars = useSnapshot((s) => s?.wars);
  if (!wars?.length) return null;
  const shown = [...wars].sort((a, b) => Number(b.phase === 'battle') - Number(a.phase === 'battle') || b.id - a.id).slice(0, 3);
  return (
    <div className="wars">
      {shown.map((war) => (
        <WarRow key={war.id} war={war} />
      ))}
    </div>
  );
}

/** How many states the leaderboard shows in full. */
const LEADERS = 3;

function Leaderboard() {
  const kingdoms = useSnapshot((s) => s?.kingdoms);
  const alliances = useSnapshot((s) => s?.alliances);
  const wars = useSnapshot((s) => s?.wars);
  const ranked = [...(kingdoms ?? [])].sort((a, b) => b.power - a.power);
  const best = ranked[0]?.power || 1;
  return (
    <div className="board">
      {ranked.map((k, i) => {
        const info = KINGDOMS[k.id];
        const ally = alliances?.find((a) => a.a === k.id || a.b === k.id);
        if (i >= LEADERS) {
          const place = i - LEADERS;
          // two columns on the wide and plain screens, four in the narrow TikTok panel (hud.css)
          const cell = { '--c2': place % 2, '--l2': Math.floor(place / 2), '--c3': place % 3, '--l3': Math.floor(place / 3) } as CSSProperties;
          return (
            <div className="row mini" key={k.id} style={cell}>
              <div className="fill" style={{ width: `${(k.power / best) * 100}%`, background: `linear-gradient(90deg, ${info.color}22, ${info.color}88)` }} />
              <span className="rank">{i + 1}</span>
              <Emblem id={k.id} width={34} />
              <b>
                <span className="full">{kingdomTitle(k.id, k.level)}</span>
                <span className="brief">{info.short}</span>
              </b>
              <span className="ruler">
                {k.king && (
                  <>
                    <Avatar user={k.king} size={20} color="#ffd76a" />
                    {k.king.nickname}
                  </>
                )}
              </span>
              <strong>{number(k.power)}</strong>
            </div>
          );
        }
        return (
          <div className="row" key={k.id} style={{ '--i': i } as CSSProperties}>
            <div className="fill" style={{ width: `${(k.power / best) * 100}%`, background: `linear-gradient(90deg, ${info.color}22, ${info.color}88)` }} />
            <span className={`rank r${i + 1}`}>{i + 1}</span>
            <Emblem id={k.id} width={62} />
            <div className="who">
              <div className="head">
                <b>{kingdomTitle(k.id, k.level)}</b>
                {k.king ? (
                  <span className="ruler">
                    <Avatar user={k.king} size={28} color="#ffd76a" />
                    {rulerTitle(k.id, k.level)} {k.king.nickname}
                  </span>
                ) : (
                  <span className="ruler vacant">👑 Taht boş</span>
                )}
              </div>
              <small>
                {k.viziers.map((v) => (
                  <span className="vizier" key={v.id}>
                    <Avatar user={v} size={18} color={info.color} />
                    {v.nickname}
                  </span>
                ))}
                {stageName(k.id, k.level)} · <em>🪙 {number(k.treasury)}</em> · ⚔ {number(armyTotal({ wars: wars ?? [] }, k))} · 🏯 {k.castles.filter((c) => isCastle(c.garrisons)).length} · ⛺ {k.castles.reduce((sum, c) => sum + c.garrisons, 0)} · <em>👥 {number(k.folk)}</em>
                {k.castles.some((c) => c.tributeTo) && ` · 💰 ${k.castles.filter((c) => c.tributeTo).length} kale haraçta`}
                {k.nextAt !== undefined && ` · ⬆ ${number(k.nextAt)}`}
                {k.overlord && ` · ⛓ ${KINGDOMS[k.overlord].short}${k.annexed ? ' toprağında' : ' haraçgüzarı'}`}
                {ally && ` · 🤝 ${KINGDOMS[ally.a === k.id ? ally.b : ally.a].short}`}
                {k.helpUntil > serverNow() && ' · 🆘 yardım istiyor'}
                {k.abandoned ? ' · ⚠ korumasız' : k.shieldUntil > serverNow() && ' · 🛡 dokunulmaz'}
              </small>
            </div>
            <strong>{number(k.power)}</strong>
          </div>
        );
      })}
    </div>
  );
}

/** Alternates between the best players and the court of each state that has a ruler. */
function Council() {
  const players = useSnapshot((s) => s?.topPlayers);
  const kingdoms = useSnapshot((s) => s?.kingdoms);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTurn((n) => n + 1), 7000);
    return () => clearInterval(timer);
  }, []);
  const courts = kingdoms?.filter((k) => k.king) ?? [];
  const page = turn % (courts.length + 1);
  const court = page > 0 ? courts[page - 1] : undefined;

  if (!court) {
    return (
      <section>
        <h3>En iyi oyuncular</h3>
        {players?.length ? (
          players.slice(0, 3).map((p, i) => (
            <div className="player" key={p.id}>
              <em>{['🥇', '🥈', '🥉'][i]}</em>
              <Avatar user={p} size={34} color={p.kingdom && KINGDOMS[p.kingdom].color} />
              <b>{p.nickname}</b>
              <span>
                Sv.{p.level} · {number(p.xp)} XP
              </span>
            </div>
          ))
        ) : (
          <p className="empty">İlk kahraman sen ol!</p>
        )}
      </section>
    );
  }
  const color = KINGDOMS[court.id].color;
  const names = (list: Commander[]) => list.map((c) => c.nickname).join(', ');
  return (
    <section style={{ borderColor: color }}>
      <h3>Divan · {kingdomTitle(court.id, court.level)}</h3>
      <div className="player">
        <em>👑</em>
        <Avatar user={court.king!} size={34} color={color} />
        <b>
          {rulerTitle(court.id, court.level)} {court.king!.nickname}
        </b>
        <span>⭐ {number(court.king!.standing)}</span>
      </div>
      <div className="player">
        <em>💰</em>
        <b>
          <small>Hazine:</small> {number(court.treasury)} altın
        </b>
      </div>
      <div className="player">
        <em>📜</em>
        <b>
          <small>Vezir:</small> {names(court.viziers) || 'boş'}
        </b>
      </div>
      <div className="player">
        <em>🛡</em>
        <b>
          <small>Serasker:</small> {court.serasker?.nickname ?? 'boş'}
          {court.commanders.length > 0 && (
            <>
              {' '}
              <small>· Komutan:</small> {names(court.commanders)}
            </>
          )}
        </b>
      </div>
    </section>
  );
}

/** Up for a few seconds, away for as many, by the server's clock so that every screen agrees. */
function useComeAndGo(on: boolean): boolean {
  const [up, setUp] = useState(true);
  useEffect(() => {
    if (!on) return setUp(true);
    const look = () => setUp(Math.floor(serverNow() / (CYCLE_SECONDS * 1000)) % 2 === 0);
    look();
    const timer = setInterval(look, 250);
    return () => clearInterval(timer);
  }, [on]);
  return up;
}

function Footer() {
  const asking = useAsking();
  const feed = useSnapshot((s) => s?.feed);
  const prices = useSnapshot((s) => s?.prices) ?? UNIT_PRICES;
  // coming and going is for the TikTok stream, where room is short: a wide window keeps it (hud.css), and so do web watchers
  const up = useComeAndGo(useSnapshot((s) => (s?.screen?.cycle ?? SCREEN_DEFAULTS.cycle) && !s?.spectator));
  const fighting = useFighting();
  // shut from the panel together with the guide
  const open = useSnapshot((s) => s?.screen?.board ?? SCREEN_DEFAULTS.board);
  return (
    <footer className={up && open && !fighting ? undefined : 'away'}>
      <div className="title">GÜÇ SIRALAMASI</div>
      <Leaderboard />
      <div className="columns">
        <Council />
        <section>
          <h3>Son olaylar</h3>
          {feed?.slice(0, 3).map((item) => (
            <div className="event" key={item.id} style={{ borderColor: item.kingdom ? KINGDOMS[item.kingdom].color : '#f2c14e' }}>
              {item.text}
            </div>
          ))}
        </section>
      </div>
      <div className="commands">
        <div>
          {KINGDOM_IDS.map((id) => (
            <kbd key={id} style={{ background: KINGDOMS[id].color }}>
              {KINGDOMS[id].command}
            </kbd>
          ))}
        </div>
        <p>
          {asking ? (
            <>
              Ülkeni yaz → <b>❤️ beğen: halk büyür</b> → <b>↗ paylaş: 1 top</b> → <b>🎁 hediye: hazineye altın</b> → <b>⛺ {BEYLIK_COINS} jeton: garnizon</b> → en nüfuzlu: <b>👑 hükümdar</b>
            </>
          ) : (
            <>
              Ülkeni yaz → <b>👑 en aktif olan hükümdar</b> → <b>⚔ savaş</b> → <b>🏯 toprak al</b>
            </>
          )}
        </p>
        <p>
          Hükümdar <kbd>!savaş</kbd> <kbd>!fetih</kbd> <kbd>!ordugah</kbd> · Kuşatmada <kbd>saldır</kbd> <kbd>savunma</kbd> <kbd>geri çekil</kbd> <kbd>teslim</kbd> · Müttefik <kbd>!katıl</kbd>
        </p>
        {/* the one line the narrow TikTok panel has room for */}
        <p className="brief">
          {asking ? (
            <>
              Ülkeni yaz → <b>❤️ beğen</b> → <b>🎁 hediye gönder</b> → <b>👑 en cömert hükümdar olur</b>
            </>
          ) : (
            <>
              Ülkeni yaz → <b>⚔ savaş</b> → <b>🏯 toprak al</b> → <b>👑 imparator ol</b>
            </>
          )}
        </p>
        <p className="legend">
          <em>Hükümdar asker alır:</em>{' '}
          {prices.map((row, i) => (
            <span key={row.kind}>
              {i > 0 && ' · '}
              <b>!{row.command}</b> {bundle(row)} = {number(row.gold)} altın
            </span>
          ))}
        </p>
      </div>
    </footer>
  );
}

export function Hud() {
  const ready = useSnapshot((s) => s !== null);
  return (
    <div className="hud">
      <Header />
      <Banners />
      <Welcome />
      <Notice />
      <WarBanner />
      <HowTo />
      <Narrator />
      <Throne />
      <Lordship />
      <Spotlights />
      <Footer />
      <CameraFrame />
      <Finale />
      <Sound />
      <Covered />
      {!ready && <div className="waiting">Sunucuya bağlanılıyor…</div>}
    </div>
  );
}
