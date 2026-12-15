import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JsonFileStore } from '@empire/database';
import { GameEngine, isOffensive, leadsAway, type EngineState } from '@empire/game-engine';
import { CAMERA_IDLE_MS, CAMERA_LIMITS, KINGDOM_IDS, CALLS, MONEY_DEFAULTS, SCREEN_DEFAULTS, SHOUT_DEFAULTS, SERVER_PORT, WEATHERS, type AdminState, type Finale, type FlaggedViewer, type CameraHold, type LiveEvent, type MoneySettings, type ScreenSettings, type ShoutSettings, type Snapshot, type LogEntry, type PriceRow, type UnitStats, type Weather } from '@empire/shared';
import { Simulator, TikTokLiveAdapter, type SimRequest } from '@empire/tiktok-connector';
import { Server, type Socket } from 'socket.io';
import { createAdminGate, ownHost } from './admin-gate';
import { createBackups } from './backups';
import { createFeed } from './feed';
import { createFlags } from './flags';
import { createInsights } from './insights';
import { createEarnings, type EarningsData } from './earnings';
import { createShouter } from './shout';
import { ollamaWriter, startHost } from './host';
import { createOpenAiVoice, openAiWriter } from './openai';
import { championsPage } from './champions-page';
import { createSession, type SessionData } from './session';
import { rulesPage } from './rules-page';
import { startSpectator, type Page } from './spectator';
import { MIME, sendFile, serveFile } from './static';
import { createVoice, silent } from './voice';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
await readEnv(join(root, '.env'));

const port = Number(process.env.SERVER_PORT) || SERVER_PORT;
const host = process.env.SERVER_HOST || '127.0.0.1';
const adminPassword = process.env.ADMIN_PASSWORD || '';
const gate = createAdminGate(adminPassword);
const logFile = join(root, 'logs', 'server.log');
const startedAt = Date.now();
const logs: LogEntry[] = [];

function log(level: LogEntry['level'], source: string, message: string): void {
  const entry = { ts: Date.now(), level, source, message };
  logs.unshift(entry);
  logs.length = Math.min(logs.length, 200);
  const line = `${new Date(entry.ts).toISOString()} ${level.toUpperCase()} [${source}] ${message}`;
  console.log(line);
  void appendFile(logFile, `${line}\n`).catch(() => {});
}
await mkdir(dirname(logFile), { recursive: true });
// the game's own port carries the panel and the paid voice: it stays on this machine unless guarded
if (!['127.0.0.1', 'localhost', '::1'].includes(host) && !adminPassword) {
  log('error', 'sunucu', 'SERVER_HOST yalnız bu bilgisayar değil: önce .env dosyasına ADMIN_PASSWORD yazın');
  process.exit(1);
}

// ---- game -------------------------------------------------------------------

const stateFile = process.env.STATE_FILE || join(root, 'data', 'state.json');
const store = new JsonFileStore<EngineState>(stateFile);
/** what the panel switches, kept beside the save */
type Settings = { aiVoice: boolean; prices?: PriceRow[]; units?: UnitStats; pace?: number; screen?: ScreenSettings; warHour?: number; words?: string[]; shout?: ShoutSettings; money?: MoneySettings };
const settingsStore = new JsonFileStore<Settings>(join(dirname(stateFile), 'settings.json'));
const settings: Settings = { aiVoice: true, ...(await settingsStore.load().catch(() => undefined)) };
let saved: EngineState | undefined;
try {
  saved = await store.load();
} catch (error) {
  log('error', 'kayıt', (error as Error).message);
}
// Windows' own voice is free; with an OpenAI key the paid, natural voice takes over
const openAiKey = process.env.OPENAI_API_KEY || '';
const logVoice = (level: LogEntry['level'], message: string) => log(level, 'ses', message);
const windowsVoice =
  process.env.TTS === '0' ? silent : createVoice(join(root, 'apps', 'server', 'voice.ps1'), process.env.TTS_LANGUAGE || 'tr', logVoice);
const voice =
  openAiKey && process.env.TTS !== '0'
    ? createOpenAiVoice({
        key: openAiKey,
        model: process.env.OPENAI_SPEECH_MODEL || 'gpt-live-1.1',
        voice: process.env.OPENAI_VOICE || 'ash',
        dailyChars: Number(process.env.OPENAI_DAILY_CHARS) || 60_000,
        log: logVoice,
        fallback: windowsVoice,
      })
    : windowsVoice;
let aiHost: ReturnType<typeof startHost> | undefined;
let speechId = 0;
const backups = createBackups(dirname(stateFile));
// the save as it was found, before anything touches it
if (saved) void backups.save(saved, 'auto').catch((error) => log('warn', 'kayıt', `Yedek alınamadı: ${error.message}`));
let spectators: ReturnType<typeof startSpectator> | undefined;
let engine = createEngine(saved);
log('info', 'oyun', saved ? `Kayıt yüklendi: ${saved.players.length} oyuncu` : 'Yeni sezon başlatıldı');

function createEngine(state?: EngineState): GameEngine {
  const next = new GameEngine({
    state,
    prices: settings.prices,
    units: settings.units,
    pace: settings.pace,
    warHourEvery: settings.warHour,
    blockedWords: settings.words,
    // the game's data lives a month: the one just ended is kept until the next one ends
    onMonthEnd: (ending, record) => {
      void new JsonFileStore<EngineState>(join(dirname(stateFile), 'gecen-ay.json')).save(ending);
      log('info', 'oyun', `${record.month} bitti: devletler sıfırlandı, ay kaydı /sampiyonlar sayfasında`);
    },
  });
  next.asking = (settings.screen?.calls ?? SCREEN_DEFAULTS.calls) !== 'off';
  next.onFx((fx) => {
    io?.to('viewers').emit('fx', fx);
    spectators?.send(fx);
    aiHost?.hear(fx);
  });
  return next;
}

// ---- the broadcast being run ----------------------------------------------------

const sessionStore = new JsonFileStore<SessionData>(join(dirname(stateFile), 'yayin.json'));
const earningsStore = new JsonFileStore<EarningsData>(join(dirname(stateFile), 'kazanc.json'));
const earnings = createEarnings(await earningsStore.load().catch(() => undefined));
const rates = (): MoneySettings => ({ ...MONEY_DEFAULTS, ...settings.money });
const session = createSession(await sessionStore.load().catch(() => undefined), (id) => engine.getPlayer(id));
/** the closing screen, while it is up */
let finale: Finale | undefined;
const screen = (): ScreenSettings => ({ ...SCREEN_DEFAULTS, ...settings.screen });

/** the picture the screens get: the game, and what the broadcast adds to it */
const view = (): Snapshot => ({ ...engine.snapshot(), screen: screen(), supporters: session.top(), finale, aiVoice: speaking(), camera: heldCamera() });
let camera: CameraHold | null = null;
let cameraUntil = 0;
const heldCamera = (): CameraHold | null => (camera && Date.now() < cameraUntil ? camera : (camera = null));
/** is a synthetic voice on the broadcast? the screen then says so, as TikTok asks of AI content */
const speaking = () => Boolean(aiHost) && settings.aiVoice && (openAiKey !== '' || process.env.TTS !== '0');
const feed = createFeed();
const insights = createInsights();
/** how many TikTok last said are watching */
let watching: number | undefined;
const flagStore = new JsonFileStore<FlaggedViewer[]>(join(dirname(stateFile), 'uyarilar.json'));
const flags = createFlags(await flagStore.load().catch(() => undefined));

/** an event goes to the game first, which decides who is let in, and is then counted */
function receive(event: LiveEvent): void {
  engine.handle(event);
  session.add(event);
  if (engine.banned().some((b) => b.id === event.user.userId)) return;
  feed.add(event, flags.add(event, settings.words));
  insights.add(event);
  if (event.type !== 'gift') return;
  // as the game knows them: the name already cleaned, the state already chosen
  const giver = engine.getPlayer(event.user.userId);
  if (giver) {
    const coins = (Number(event.coins) || 0) * (Number(event.count) || 0);
    shouter.add({ userId: giver.id, nickname: giver.nickname, avatarUrl: giver.avatarUrl, kingdom: giver.kingdom, coins, gift: String(event.giftName) });
  }
}
const shoutSettings = (): ShoutSettings => ({ ...SHOUT_DEFAULTS, ...settings.shout });
const shouter = createShouter({
  settings: shoutSettings,
  voice,
  publish: (fx) => {
    io.to('viewers').emit('fx', fx);
    spectators?.send(fx);
  },
  hold: (ms) => aiHost?.hold(ms),
});

let speed = 1;
setInterval(() => {
  try {
    engine.tick(speed);
  } catch (error) {
    log('error', 'oyun', (error as Error).stack ?? String(error));
  }
}, 1000);
setInterval(() => io.to('viewers').emit('snapshot', view()), 500);
setInterval(() => void save(), 10_000);
setInterval(() => void backups.save(engine.serialize(), 'auto').catch((error) => log('warn', 'kayıt', `Yedek alınamadı: ${error.message}`)), 60 * 60_000);

async function save(): Promise<void> {
  try {
    await store.save(engine.serialize());
    await sessionStore.save(session.data());
    await flagStore.save(flags.list());
    await earningsStore.save(earnings.data());
  } catch (error) {
    log('error', 'kayıt', (error as Error).message);
  }
}

// ---- live audience -------------------------------------------------------------

const simulator = new Simulator(receive);
const tiktok = new TikTokLiveAdapter(
  {
    onEvent: (event) => {
      receive(event);
      // only what TikTok sends is money; a banned giver's coins were paid all the same
      if (event.type === 'gift') earnings.add((Number(event.coins) || 0) * (Number(event.count) || 0));
    },
    onViewers: (count) => {
      session.watching(count);
      watching = count;
    },
    onStatus: (status) => {
      if (status.state !== 'connected') watching = undefined;
      log('info', 'tiktok', `${status.state}${status.username ? ` @${status.username}` : ''}`);
      io.to('admins').emit('admin:state', adminState());
    },
    onError: (message) => log('warn', 'tiktok', message),
  },
  { apiKey: process.env.EULER_API_KEY || undefined },
);

// ---- http: built frontends ----------------------------------------------------

/** The two pages anyone may read, on the game's own port and on the watching one. */
function page(pathname: string): Page | undefined {
  const headers = { 'content-type': MIME['.html']!, 'cache-control': 'no-store' };
  // the players' rules, written afresh so that they always show the prices now in force
  if (pathname === '/kurallar' || pathname === '/kurallar/') return { headers, body: rulesPage(engine.priceRows(), engine.unitStats(), settings.pace) };
  if (pathname === '/sampiyonlar' || pathname === '/sampiyonlar/')
    // viewers' names are on it: no script may run on the panel's own origin
    return { headers: { ...headers, 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'" }, body: championsPage(engine.monthRecord(), engine.records()) };
  return undefined;
}

function serve(req: IncomingMessage, res: ServerResponse): void {
  if (!ownHost(req.headers.host, adminPassword)) return void res.writeHead(403).end();
  let url: URL;
  try {
    url = new URL(req.url ?? '/', 'http://localhost');
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, uptimeSec: Math.round((Date.now() - startedAt) / 1000) }));
    return;
  }
  const readable = page(url.pathname);
  if (readable) {
    res.writeHead(200, readable.headers);
    res.end(readable.body);
    return;
  }
  if (url.pathname.startsWith('/tts/')) {
    const spoken = voice.file(url.pathname.slice('/tts/'.length));
    if (!spoken) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': 'audio/wav' });
    sendFile(spoken, res);
    return;
  }
  const admin = url.pathname === '/admin' || url.pathname.startsWith('/admin/');
  if (url.pathname === '/admin') {
    res.writeHead(301, { location: '/admin/' });
    res.end();
    return;
  }
  serveFile(join(root, 'apps', admin ? 'admin' : 'game', 'dist'), admin ? url.pathname.slice('/admin'.length) : url.pathname, res);
}

const httpServer = createServer(serve);

// ---- sockets -------------------------------------------------------------------

/** Only pages served from this machine may talk to the server. */
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const io = new Server(httpServer, {
  cors: { origin: LOCAL_ORIGIN },
  allowRequest: (req, done) => done(null, ownHost(req.headers.host, adminPassword) && (!req.headers.origin || LOCAL_ORIGIN.test(req.headers.origin))),
});

function adminState(): AdminState {
  return {
    connection: tiktok.status(),
    simulator: { auto: simulator.auto, rate: simulator.rate },
    speed,
    logs: logs.slice(0, 60),
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    memoryMb: Math.round(process.memoryUsage().rss / 1048576),
    aiVoice: settings.aiVoice,
    spectators: spectators?.count(),
    banned: engine.banned().slice(0, 100),
    pace: settings.pace ?? 1,
    screen: screen(),
    warHour: settings.warHour ?? 0,
    stream: session.stats(),
    streams: session.history().slice(0, 8),
    ending: finale !== undefined,
    feed: feed.list(),
    words: settings.words ?? [],
    flagged: flags.list(),
    activity: insights.activity(),
    thanks: insights.thanks(),
    watching,
    lastEventAt: insights.lastEventAt(),
    shout: shoutSettings(),
    camera: heldCamera(),
    money: { rates: rates(), coins: earnings.coins() },
    clients: (io.sockets.adapter.rooms.get('viewers')?.size ?? 0) - (io.sockets.adapter.rooms.get('admins')?.size ?? 0),
  };
}

setInterval(() => io.to('admins').emit('admin:state', adminState()), 2000);

// whoever calls itself the panel has to know the password, if one is set
io.use((socket, next) => {
  if (socket.handshake.auth?.role !== 'admin') return next();
  const denial = gate.check(socket.handshake.auth.password);
  if (!denial) return next();
  if (denial !== 'ask') log('warn', 'panel', denial === 'locked' ? 'Çok fazla yanlış parola: panel 1 dakika kilitli' : 'Yanlış panel parolası');
  next(new Error(denial));
});

io.on('connection', (socket: Socket) => {
  socket.join('viewers');
  socket.emit('snapshot', view());

  // The panel names itself in the handshake, so it is an admin before its first command arrives.
  if (socket.handshake.auth?.role === 'admin') {
    socket.join('admins');
    socket.emit('admin:state', adminState());
  }

  const command = (name: string, run: (payload: any) => unknown) =>
    socket.on(name, async (payload: unknown, ack?: (r: { ok: boolean; error?: string }) => void) => {
      try {
        if (!socket.rooms.has('admins')) throw new Error('Yetkisiz');
        await run(payload ?? {});
        ack?.({ ok: true });
      } catch (error) {
        log('warn', 'panel', `${name}: ${(error as Error).message}`);
        ack?.({ ok: false, error: (error as Error).message });
      }
      io.to('admins').emit('admin:state', adminState());
    });

  /** a command that answers with something */
  const ask = (name: string, run: (payload: any) => unknown) =>
    socket.on(name, async (payload: unknown, ack?: (r: { ok: boolean; data?: unknown; error?: string }) => void) => {
      try {
        if (!socket.rooms.has('admins')) throw new Error('Yetkisiz');
        ack?.({ ok: true, data: await run(payload ?? {}) });
      } catch (error) {
        log('warn', 'panel', `${name}: ${(error as Error).message}`);
        ack?.({ ok: false, error: (error as Error).message });
      }
    });
  ask('admin:players', (p) => engine.roster(String(p.query ?? '').slice(0, 40), 60));
  ask('admin:backups', () => backups.list());
  ask('admin:player', (p) => {
    const found = engine.profile(String(p.id ?? ''));
    if (!found) throw new Error('Bu izleyici oyuncu listesinde yok');
    return found;
  });
  command('admin:thanked', (p) => insights.thanked(String(p.id ?? '')));
  command('admin:backupNow', async () => {
    await backups.save(engine.serialize());
    log('info', 'oyun', 'Yedek alındı');
  });
  command('admin:restore', async (p) => {
    const state = await backups.load(String(p.name ?? ''));
    // what is there now is kept first, so that a wrong choice can be undone
    await backups.save(engine.serialize());
    const records = engine.records();
    const banned = engine.banned();
    engine = createEngine(state);
    engine.keepRecords(records);
    engine.keepBans([...banned, ...engine.banned().filter((b) => !banned.some((other) => other.id === b.id))]);
    finale = undefined;
    await save();
    log('info', 'oyun', 'Oyun yedekten geri yüklendi (önceki hali de yedeklendi)');
  });
  command('admin:block', (p) => {
    const id = String(p.id ?? '');
    engine.block(id, p.nickname === undefined ? undefined : String(p.nickname));
    feed.drop(id);
    flags.drop(id);
    insights.thanked(id);
    log('info', 'oyun', 'Bir izleyici panelden engellendi');
  });
  command('admin:flagDrop', (p) => {
    // without a name the whole list is cleared
    if (p.id === undefined) flags.clear();
    else flags.drop(String(p.id));
  });
  command('admin:shout', async (p) => {
    const now = shoutSettings();
    settings.shout = {
      on: typeof p.on === 'boolean' ? p.on : now.on,
      voice: typeof p.voice === 'boolean' ? p.voice : now.voice,
      coins: Number.isFinite(Number(p.coins)) && Number(p.coins) >= 1 ? Math.min(100_000, Math.floor(Number(p.coins))) : now.coins,
    };
    await settingsStore.save(settings);
  });
  // a made-up giver, so that the look and the voice can be tried
  command('admin:shoutTest', () =>
    shouter.add({ userId: 'deneme', nickname: 'Deneme Yurttaş', kingdom: 'turk', coins: shoutSettings().coins, gift: 'Galaxy' }, true),
  );
  // sent every couple of seconds while the streamer talks: no answer and no news to the panel
  socket.on('admin:talking', (p: { on?: unknown }) => {
    if (!socket.rooms.has('admins')) return;
    io.to('viewers').emit('fx', { kind: 'talking', id: -1, ts: Date.now(), on: Boolean(p?.on) });
  });
  command('admin:camera', (p) => {
    if (p.auto) camera = null;
    else {
      const within = (value: unknown, low: number, high: number) => Math.min(high, Math.max(low, Number(value)));
      const distance = Number.isFinite(Number(p.distance)) ? within(p.distance, CAMERA_LIMITS.near, CAMERA_LIMITS.far) : 90;
      if (KINGDOM_IDS.includes(p.kingdom)) camera = { kingdom: p.kingdom, distance };
      else {
        if (!Number.isFinite(Number(p.x)) || !Number.isFinite(Number(p.z))) throw new Error('Kamera yeri anlaşılmadı');
        camera = { x: within(p.x, CAMERA_LIMITS.xMin, CAMERA_LIMITS.xMax), z: within(p.z, CAMERA_LIMITS.zMin, CAMERA_LIMITS.zMax), distance };
      }
      cameraUntil = Date.now() + CAMERA_IDLE_MS;
    }
    // the screens move at once, not at the next round of pictures
    io.to('viewers').emit('snapshot', view());
  });
  command('admin:money', async (p) => {
    const now = rates();
    const positive = (value: unknown, old: number) => (Number(value) > 0 && Number(value) < 100_000 ? Number(value) : old);
    settings.money = { coinTry: positive(p.coinTry, now.coinTry), coinUsd: positive(p.coinUsd, now.coinUsd), usdTry: positive(p.usdTry, now.usdTry) };
    await settingsStore.save(settings);
  });
  command('admin:words', async (p) => {
    if (!Array.isArray(p.words)) throw new Error('Sözcük listesi okunamadı');
    const words = [...new Set(p.words.map((w: unknown) => String(w).trim().slice(0, 40)).filter(Boolean))].slice(0, 200) as string[];
    settings.words = words;
    engine.setBlockedWords(words);
    await settingsStore.save(settings);
  });
  command('admin:announce', (p) => {
    const text = String(p.text ?? '').replace(/\s+/g, ' ').trim();
    if (!text || text.length > 80) throw new Error('Duyuru 1–80 harf olmalı');
    if (leadsAway(text)) throw new Error('Bağlantı, @adres ya da başka platform adı yazılamaz: TikTok yasaklıyor');
    if (isOffensive(text, settings.words)) throw new Error('Duyuruda yasaklı bir sözcük var');
    engine.notice(text, Boolean(p.read));
  });
  command('admin:connect', async (p) => {
    // returns at once; progress arrives through status updates
    void tiktok.connect(String(p.username ?? '')).catch((e) => log('warn', 'tiktok', e.message));
  });
  command('admin:disconnect', () => tiktok.disconnect());
  command('admin:voice', async (p) => {
    settings.aiVoice = Boolean(p.on);
    await settingsStore.save(settings);
    log('info', 'ses', settings.aiVoice ? 'Yapay zekâ sesi açıldı' : 'Yapay zekâ sesi kapatıldı');
  });
  command('admin:prices', async (p) => {
    // without a list the standard prices come back
    if (p.prices !== undefined && !Array.isArray(p.prices)) throw new Error('Asker fiyatları okunamadı');
    const rows = engine.setPrices(p.prices);
    settings.prices = p.prices === undefined ? undefined : rows;
    await settingsStore.save(settings);
    log('info', 'oyun', p.prices === undefined ? 'Asker fiyatları varsayılana döndü' : 'Asker fiyatları değiştirildi');
  });
  command('admin:units', async (p) => {
    // without figures the standard ones come back
    if (p.units !== undefined && typeof p.units !== 'object') throw new Error('Asker güçleri okunamadı');
    const stats = engine.setStats(p.units);
    settings.units = p.units === undefined ? undefined : stats;
    await settingsStore.save(settings);
    log('info', 'oyun', p.units === undefined ? 'Asker güçleri varsayılana döndü' : 'Asker güçleri değiştirildi');
  });
  command('admin:unban', (p) => {
    engine.unban(String(p.id ?? ''));
    log('info', 'oyun', 'Bir izleyicinin engeli kaldırıldı');
  });
  command('admin:sim', (p: SimRequest) => simulator.send(p));
  command('admin:auto', (p) => simulator.setAuto(Boolean(p.on), Number(p.rate) || simulator.rate));
  command('admin:pace', async (p) => {
    settings.pace = engine.setPace(Number(p.pace));
    await settingsStore.save(settings);
    log('info', 'oyun', `Puan çarpanı ×${settings.pace}`);
  });
  command('admin:screen', async (p) => {
    const now = screen();
    const volume = (value: unknown, fallback: number) => (Number.isFinite(Number(value)) && value !== undefined ? Math.min(1, Math.max(0, Number(value))) : fallback);
    settings.screen = {
      safe: typeof p.safe === 'boolean' ? p.safe : now.safe,
      cycle: typeof p.cycle === 'boolean' ? p.cycle : now.cycle,
      camera: ['off', 'left', 'right'].includes(p.camera) ? p.camera : now.camera,
      effects: volume(p.effects, now.effects),
      music: volume(p.music, now.music),
      calls: CALLS.includes(p.calls) ? p.calls : now.calls,
      board: typeof p.board === 'boolean' ? p.board : now.board,
    };
    engine.asking = settings.screen.calls !== 'off';
    await settingsStore.save(settings);
  });
  command('admin:warHour', async (p) => {
    settings.warHour = engine.setWarHour(p.every);
    await settingsStore.save(settings);
    log('info', 'oyun', settings.warHour ? `Savaş saati ${settings.warHour} dakikada bir` : 'Savaş saati kapalı');
  });
  command('admin:warHourNow', () => engine.startWarHour());
  // the closing screen goes up: tonight's heroes, and when the next stream is
  command('admin:streamEnd', async (p) => {
    if (leadsAway(String(p.next ?? ''))) throw new Error('Bağlantı ya da başka platform adı yazılamaz: TikTok yasaklıyor');
    const snapshot = engine.snapshot();
    const champion = [...snapshot.kingdoms].sort((a, b) => b.power - a.power)[0]!.id;
    const top = session.top();
    finale = { stats: { ...session.stats(), endedAt: Date.now() }, top, champion, next: String(p.next ?? '').trim().slice(0, 60) || undefined };
    const fx = { kind: 'finale' as const, id: --speechId, ts: Date.now(), names: top.gifts.map((s) => s.nickname) };
    io.to('viewers').emit('fx', fx);
    spectators?.send(fx);
    aiHost?.hear(fx);
    log('info', 'oyun', 'Yayın sonu ekranı açıldı');
  });
  // the closing screen comes down and the counting starts again
  command('admin:streamNew', async () => {
    session.restart();
    insights.reset();
    earnings.restart();
    await earningsStore.save(earnings.data());
    finale = undefined;
    await sessionStore.save(session.data());
    log('info', 'oyun', 'Yeni yayın sayacı başladı');
  });
  command('admin:speed', (p) => {
    speed = Math.min(20, Math.max(1, Number(p.speed) || 1));
  });
  command('admin:weather', (p) => {
    if (!WEATHERS.includes(p.weather as Weather)) throw new Error('Bilinmeyen hava durumu');
    engine.setWeather(p.weather);
  });
  command('admin:endTournament', () => engine.endTournament());
  command('admin:levelUp', (p) => engine.testLevelUp(p.kingdom));
  command('admin:reset', async () => {
    await store.save(engine.serialize());
    await backups.save(engine.serialize());
    const records = engine.records();
    const banned = engine.banned();
    engine = createEngine();
    engine.keepRecords(records);
    engine.keepBans(banned);
    session.restart();
    finale = undefined;
    log('info', 'oyun', 'Oyun sıfırlandı (yedek data/ klasöründe)');
  });
});

// ---- the host -------------------------------------------------------------------

if (process.env.AI_HOST !== '0') {
  aiHost = startHost({
    snapshot: () => engine.snapshot(),
    publish: (text, audio, comment) => {
      const speech = { kind: 'speech' as const, id: --speechId, ts: Date.now(), text, audio, comment };
      io.to('viewers').emit('fx', speech);
      spectators?.send(speech);
    },
    voice,
    muted: () => !settings.aiVoice,
    calls: () => screen().calls,
    log: (level, message) => log(level, 'sunucu-yz', message),
    writer: openAiKey
      ? openAiWriter(openAiKey, process.env.OPENAI_TEXT_MODEL || 'gpt-6-luna')
      : process.env.OLLAMA_MODEL
        ? ollamaWriter(process.env.OLLAMA_URL || 'http://127.0.0.1:11434', process.env.OLLAMA_MODEL)
        : undefined,
    audience: () => (io.sockets.adapter.rooms.get('viewers')?.size ?? 0) > (io.sockets.adapter.rooms.get('admins')?.size ?? 0),
  });
}

// ---- lifecycle -----------------------------------------------------------------

httpServer.on('error', (error: NodeJS.ErrnoException) => {
  log('error', 'sunucu', error.code === 'EADDRINUSE' ? `${port} portu kullanımda` : error.message);
  process.exit(1);
});
httpServer.listen(port, host, () => log('info', 'sunucu', `http://localhost:${port} dinleniyor`));

// ---- watching on the web: off unless a port is named ---------------------------

const publicPort = Number(process.env.PUBLIC_PORT) || 0;
if (publicPort && publicPort !== port) {
  spectators = startSpectator({
    port: publicPort,
    host: process.env.PUBLIC_HOST || '127.0.0.1',
    gameDir: join(root, 'apps', 'game', 'dist'),
    maxViewers: Number(process.env.PUBLIC_MAX_VIEWERS) || 200,
    snapshot: view,
    page,
    log: (level, message) => log(level, 'izleme', message),
  });
}

if (process.env.TIKTOK_MODE === 'live' && process.env.TIKTOK_USERNAME) {
  void tiktok.connect(process.env.TIKTOK_USERNAME).catch((e) => log('warn', 'tiktok', e.message));
}
if (process.env.SIM_AUTO === '1') simulator.setAuto(true, Number(process.env.SIM_RATE) || 2);

process.on('uncaughtException', (error) => log('error', 'sunucu', error.stack ?? error.message));
process.on('unhandledRejection', (reason) => log('error', 'sunucu', String(reason)));
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await save();
    process.exit(0);
  });
}

async function readEnv(path: string): Promise<void> {
  try {
    for (const line of (await readFile(path, 'utf8')).split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2];
    }
  } catch {
    /* no .env: defaults apply */
  }
}
