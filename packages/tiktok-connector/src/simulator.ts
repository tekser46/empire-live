/** Fake audience so the whole game can be developed and tested without a stream. */
import { GIFTS, KINGDOM_IDS, type LiveEvent, type LiveEventType, type LiveUser } from '@empire/shared';

const NAMES = [
  'Ayşe', 'Mehmet', 'Zelal', 'Baran', 'Zeynep', 'Ali', 'Dilan', 'Rojda', 'Ömer', 'Fatma', 'Kerem', 'Leyla',
  'Hasan', 'Sara', 'Yusuf', 'Meryem', 'Arda', 'Nour', 'Cem', 'Parisa', 'Karim', 'Elif', 'Deniz', 'Rami',
  'Selin', 'Amir', 'Havin', 'Tarık', 'Laila', 'Emre',
];

/** the gifts the panel can try without a stream */
export const SIM_GIFTS = GIFTS.map((g) => ({ name: g.gift, coins: g.coins }));
/** what a ruler orders when the treasury has gold; from anyone else the order is turned down */
const ORDERS = ['!asker hepsi', '!okçu hepsi', '!süvari hepsi', '!tüfekli hepsi', '!mızraklı hepsi', '!topçu hepsi'];

export interface SimRequest {
  type: LiveEventType;
  user?: string;
  text?: string;
  count?: number;
  giftName?: string;
  /** someone really in the game: the event is theirs, not a made-up viewer's with the same name */
  as?: LiveUser;
}

export class Simulator {
  private timer: ReturnType<typeof setInterval> | undefined;
  private counter = 0;
  private readonly joined = new Set<string>();
  rate = 2;

  constructor(private readonly emit: (event: LiveEvent) => void, private readonly random: () => number = Math.random) {}

  get auto(): boolean {
    return this.timer !== undefined;
  }

  setAuto(on: boolean, rate = this.rate): void {
    this.rate = Math.min(30, Math.max(0.2, rate));
    clearInterval(this.timer);
    this.timer = undefined;
    if (on) this.timer = setInterval(() => this.randomEvent(), 1000 / this.rate);
  }

  private pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length) % list.length];
  }

  private userFor(name: string): LiveUser {
    return { userId: `sim:${name}`, uniqueId: name.toLowerCase(), nickname: name };
  }

  send(request: SimRequest): void {
    const user = request.as ?? this.userFor((request.user || this.pick(NAMES)).slice(0, 32));
    const base = { id: `sim-${Date.now()}-${this.counter++}`, ts: Date.now(), user };
    switch (request.type) {
      case 'comment':
        this.emit({ ...base, type: 'comment', text: (request.text ?? '!yardim').slice(0, 300) });
        break;
      case 'like':
        this.emit({ ...base, type: 'like', count: Math.min(500, request.count ?? 15) });
        break;
      case 'gift': {
        const gift = SIM_GIFTS.find((g) => g.name === request.giftName) ?? SIM_GIFTS[0];
        this.emit({ ...base, type: 'gift', giftName: gift.name, coins: gift.coins, count: Math.min(99, request.count ?? 1) });
        break;
      }
      case 'follow':
      case 'share':
      case 'join':
        this.emit({ ...base, type: request.type });
    }
  }

  /** One plausible audience action. */
  randomEvent(): void {
    const user = this.pick(NAMES);
    if (!this.joined.has(user)) {
      this.joined.add(user);
      this.send({ type: 'comment', user, text: `!${KINGDOM_IDS[NAMES.indexOf(user) % KINGDOM_IDS.length]}` });
      return;
    }
    const roll = this.random();
    // rulers spend their gold now and then
    if (roll < 0.06) return this.send({ type: 'comment', user, text: this.pick(ORDERS) });
    if (roll < 0.44) this.send({ type: 'comment', user, text: this.pick(['!insaat', '!insaat', '!ticaret', '!savunma']) });
    else if (roll < 0.83) this.send({ type: 'like', user, count: 5 + Math.floor(this.random() * 30) });
    else if (roll < 0.87) this.send({ type: 'follow', user });
    else if (roll < 0.9) this.send({ type: 'share', user });
    else if (roll < 0.93) this.send({ type: 'join', user });
    else if (roll < 0.95) this.send({ type: 'comment', user, text: this.pick(['!profil', '!siralamam', '!yardim']) });
    else if (roll < 0.975) {
      const target = this.pick(KINGDOM_IDS);
      this.send({ type: 'comment', user, text: `!ittifak ${target}` });
    } else {
      const r = this.random();
      const gift = r < 0.6 ? 'Rose' : r < 0.85 ? 'Finger Heart' : r < 0.95 ? 'Galaxy' : r < 0.99 ? 'Lion' : 'Universe';
      this.send({ type: 'gift', user, giftName: gift });
    }
  }
}
