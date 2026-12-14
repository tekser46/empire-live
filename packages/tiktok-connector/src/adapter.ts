/** The only surface the server knows about. Swap implementations without touching the game. */
import type { ConnectionStatus, LiveEvent } from '@empire/shared';

export interface LiveAdapter {
  connect(username: string): Promise<void>;
  disconnect(): Promise<void>;
  status(): ConnectionStatus;
}

export interface AdapterHooks {
  onEvent(event: LiveEvent): void;
  /** how many are watching right now, whenever the platform says */
  onViewers?(count: number): void;
  onStatus(status: ConnectionStatus): void;
  onError(message: string): void;
}

/** Remembers the last `size` message ids so replays after a reconnect are ignored. */
export class Deduplicator {
  private seen = new Set<string>();

  constructor(private readonly size = 5000) {}

  isNew(id: string): boolean {
    if (this.seen.has(id)) return false;
    this.seen.add(id);
    if (this.seen.size > this.size) this.seen.delete(this.seen.values().next().value!);
    return true;
  }
}
