/**
 * The watching door: a second server, kept apart from the game's own, for people who watch on the web.
 * It shows the game, the rules and the champions and takes nothing in: there is no panel behind it, no
 * command is read, no voice is sent, and a watcher never counts as a screen the paid host talks to.
 * It is the only port meant ever to be opened to the internet.
 */
import { createHash, randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Fx, Snapshot } from '@empire/shared';
import { Server } from 'socket.io';
import { serveFile } from './static';

export interface Page {
  body: string;
  headers: Record<string, string>;
}

export interface SpectatorOptions {
  port: number;
  host: string;
  /** the built game screen */
  gameDir: string;
  maxViewers: number;
  snapshot(): Snapshot;
  /** the rules and champions pages, if the path asks for one of them */
  page(pathname: string): Page | undefined;
  log(level: 'info' | 'warn' | 'error', message: string): void;
  /** how often watchers get the state of the game */
  everyMs?: number;
}

/** pages are written afresh at most this often, however many ask */
const PAGE_CACHE_MS = 5_000;

/**
 * A copy fit for strangers: viewers keep their names and pictures, which the stream shows anyway, but
 * their TikTok ids and handles are swapped for tags that mean nothing outside this run of the server.
 */
export function publicCopy<T>(value: T, salt: Buffer): T {
  const tag = (id: string) => createHash('sha256').update(salt).update(id).digest('base64url').slice(0, 12);
  return JSON.parse(
    JSON.stringify(value, (_key, v) => {
      if (!v || typeof v !== 'object' || typeof v.nickname !== 'string') return v;
      const copy = { ...v };
      if (typeof copy.id === 'string') copy.id = tag(copy.id);
      if (typeof copy.userId === 'string') copy.userId = tag(copy.userId);
      if (typeof copy.uniqueId === 'string') copy.uniqueId = '';
      return copy;
    }),
  );
}

export function startSpectator(options: SpectatorOptions) {
  const salt = randomBytes(16);
  const every = options.everyMs ?? 1000;
  const pages = new Map<string, { page: Page; at: number }>();

  function handle(req: IncomingMessage, res: ServerResponse): void {
    if (req.method !== 'GET' && req.method !== 'HEAD') return void res.writeHead(405).end();
    let pathname: string;
    try {
      pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    } catch {
      return void res.writeHead(400).end();
    }
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'no-referrer');
    let kept = pages.get(pathname);
    if (!kept || Date.now() - kept.at > PAGE_CACHE_MS) {
      const page = options.page(pathname);
      kept = page && { page, at: Date.now() };
      if (kept) pages.set(pathname, kept);
    }
    if (kept) return void res.writeHead(200, kept.page.headers).end(kept.page.body);
    serveFile(options.gameDir, pathname, res, { 'cache-control': pathname.startsWith('/assets/') ? 'public, max-age=3600' : 'no-cache' });
  }

  const server = createServer(handle);
  const io = new Server(server, {
    serveClient: false,
    maxHttpBufferSize: 2_000, // a watcher has nothing to say
    perMessageDeflate: { threshold: 1024 },
    allowRequest: (_req, done) => done(null, io.engine.clientsCount < options.maxViewers),
  });

  let last: { snapshot: Snapshot; at: number } | undefined;
  const view = (): Snapshot => {
    const now = Date.now();
    if (!last || now - last.at >= every) last = { snapshot: { ...publicCopy(options.snapshot(), salt), spectator: true }, at: now };
    return { ...last.snapshot, serverTime: now };
  };

  io.on('connection', (socket) => {
    socket.onAny(() => socket.disconnect(true));
    socket.emit('snapshot', view());
  });
  const timer = setInterval(() => {
    if (io.engine.clientsCount) io.emit('snapshot', view());
  }, every);

  server.on('error', (error: NodeJS.ErrnoException) =>
    options.log('error', error.code === 'EADDRINUSE' ? `${options.port} portu kullanımda: canlı izleme açılamadı` : error.message),
  );
  server.listen(options.port, options.host, () =>
    options.log('info', `Canlı izleme: http://localhost:${(server.address() as { port: number }).port} (yalnız izlenir)`),
  );

  return {
    server,
    count: () => io.engine.clientsCount,
    /** Passes on what happens in the game; the host's words go out as text, without its voice. */
    send(fx: Fx): void {
      if (!io.engine.clientsCount) return;
      io.emit('fx', publicCopy(fx.kind === 'speech' ? { ...fx, audio: undefined } : fx, salt));
    },
    close(): Promise<void> {
      clearInterval(timer);
      return new Promise((done) => void io.close(() => done()));
    },
  };
}
