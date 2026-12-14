/**
 * Adapter for `tiktok-live-connector` (unofficial, AGPL-3.0, not endorsed by TikTok).
 * See docs/TIKTOK.md before relying on it.
 */
import type { ConnectionStatus, LiveEvent, LiveUser } from '@empire/shared';
import { TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';
import { Deduplicator, type AdapterHooks, type LiveAdapter } from './adapter';

/** The slice of the library the adapter uses; tests provide a fake. */
export interface ConnectionLike {
  connect(): Promise<unknown>;
  disconnect(): unknown;
  on(event: string, handler: (data: any) => void): unknown;
  removeAllListeners(): unknown;
}

export interface TikTokOptions {
  apiKey?: string;
  createConnection?: (username: string) => ConnectionLike;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: any) => void;
}

const BACKOFF_MS = [2000, 4000, 8000, 16_000, 30_000, 60_000];

export class TikTokLiveAdapter implements LiveAdapter {
  private connection: ConnectionLike | null = null;
  private current: ConnectionStatus = { state: 'idle' };
  private username = '';
  private wanted = false;
  private attempts = 0;
  private timer: unknown;
  /** Bumped on every (re)open so late callbacks from an old socket are dropped. */
  private generation = 0;
  private readonly dedup = new Deduplicator();

  constructor(private readonly hooks: AdapterHooks, private readonly options: TikTokOptions = {}) {}

  status(): ConnectionStatus {
    return this.current;
  }

  async connect(username: string): Promise<void> {
    const clean = username.trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9._]{2,32}$/.test(clean)) throw new Error('Geçersiz TikTok kullanıcı adı');
    await this.disconnect();
    this.username = clean;
    this.wanted = true;
    this.attempts = 0;
    await this.open();
  }

  async disconnect(): Promise<void> {
    this.wanted = false;
    this.teardown();
    this.setStatus({ state: 'idle' });
  }

  private teardown(): void {
    this.generation++;
    if (this.timer !== undefined) (this.options.clearTimer ?? clearTimeout)(this.timer as never);
    this.timer = undefined;
    const old = this.connection;
    this.connection = null;
    if (!old) return;
    old.removeAllListeners();
    old.on('error', () => {}); // a closing socket may still report errors
    Promise.resolve()
      .then(() => old.disconnect())
      .catch(() => {});
  }

  private create(): ConnectionLike {
    if (this.options.createConnection) return this.options.createConnection(this.username);
    return new TikTokLiveConnection(this.username, {
      processInitialData: false, // do not replay history as fresh actions
      enableExtendedGiftInfo: false,
      ...(this.options.apiKey ? { apiKey: this.options.apiKey } : {}),
    }) as unknown as ConnectionLike;
  }

  private async open(): Promise<void> {
    this.teardown();
    const generation = this.generation;
    const live = () => generation === this.generation && this.wanted;
    this.setStatus({ state: this.attempts ? 'reconnecting' : 'connecting' });
    try {
      const connection = this.create();
      this.connection = connection;
      this.listen(connection, live);
      await connection.connect();
      if (!live()) return;
      this.attempts = 0;
      this.setStatus({ state: 'connected' });
    } catch (error) {
      if (!live()) return;
      this.retry(describe(error));
    }
  }

  private listen(connection: ConnectionLike, live: () => boolean): void {
    const on = (name: string, handler: (data: any) => void) =>
      connection.on(name, (data) => {
        if (!live()) return;
        try {
          handler(data);
        } catch (error) {
          this.hooks.onError(`${name} olayı işlenemedi: ${describe(error)}`);
        }
      });

    on(WebcastEvent.CHAT, (d) => this.forward(d, { type: 'comment', text: String(d.content ?? '').slice(0, 300) }));
    on(WebcastEvent.LIKE, (d) => this.forward(d, { type: 'like', count: Math.max(1, Number(d.count) || 1) }));
    on(WebcastEvent.FOLLOW, (d) => this.forward(d, { type: 'follow' }));
    on(WebcastEvent.SHARE, (d) => this.forward(d, { type: 'share' }));
    on(WebcastEvent.MEMBER, (d) => this.forward(d, { type: 'join' }));
    on(WebcastEvent.ROOM_USER, (d) => this.hooks.onViewers?.(Number(d.viewerCount) || 0));
    on(WebcastEvent.GIFT, (d) => {
      const gift = d.gift ?? {};
      // Streakable gifts report every tap; count them once, when the streak ends.
      if (gift.type === 1 && !d.repeatEnd) return;
      this.forward(d, {
        type: 'gift',
        giftName: String(gift.name ?? `gift-${d.giftId}`),
        count: Math.max(1, Number(d.repeatCount) || 1),
        coins: Math.max(0, Number(gift.diamondCount) || 0),
      });
    });
    on(WebcastEvent.STREAM_END, () => this.retry('Yayın sona erdi'));
    on('disconnected', () => this.retry('Bağlantı koptu'));
    on('error', (e) => this.hooks.onError(describe(e?.exception ?? e)));
  }

  private forward(data: any, rest: Record<string, unknown>): void {
    const raw = data.user;
    const id = String(raw?.id ?? '');
    if (!id || id === '0') return;
    const user: LiveUser = {
      userId: id,
      uniqueId: String(raw.displayId || id),
      nickname: String(raw.nickname || raw.displayId || id),
      avatarUrl: safeUrl(raw.avatarThumb?.urlList?.[0]),
    };
    const msgId = data.common?.msgId ? String(data.common.msgId) : '';
    if (msgId && !this.dedup.isNew(msgId)) return;
    this.hooks.onEvent({ id: msgId || `${id}-${Date.now()}`, ts: Date.now(), user, ...rest } as LiveEvent);
  }

  private retry(reason: string): void {
    if (!this.wanted || this.timer !== undefined) return;
    this.teardown();
    const delay = BACKOFF_MS[Math.min(this.attempts, BACKOFF_MS.length - 1)];
    this.attempts++;
    this.hooks.onError(`${reason} — ${Math.round(delay / 1000)} sn sonra yeniden denenecek`);
    this.setStatus({ state: 'reconnecting', message: reason });
    this.timer = (this.options.setTimer ?? setTimeout)(() => {
      this.timer = undefined;
      if (this.wanted) void this.open();
    }, delay);
  }

  private setStatus(status: ConnectionStatus): void {
    this.current = { ...status, username: this.username || undefined, attempts: this.attempts };
    this.hooks.onStatus(this.current);
  }
}

function describe(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`.slice(0, 300);
  return String((error as { info?: string })?.info ?? error).slice(0, 300);
}

function safeUrl(url: unknown): string | undefined {
  return typeof url === 'string' && url.startsWith('https://') ? url : undefined;
}
