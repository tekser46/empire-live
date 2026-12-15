import {
  BUILDING_NAMES,
  KINGDOMS,
  KINGDOM_IDS,
  KINGDOM_WORDS,
  BEYLIK_COINS,
  CASTLE_GARRISONS,
  GOLD_PER_COIN,
  LEVEL_POINTS,
  beylikName,
  fortName,
  isCastle,
  MAX_LEVEL,
  PACES,
  WAR_HOUR_EVERY,
  WAR_HOUR_MINUTES,
  WAR_HOUR_PURCHASE,
  WAR_HOUR_RECRUITS,
  PALACE_LEVEL,
  levelFor,
  stageName,
  kingdomTitle,
  rulerTitle,
  RANK_NAMES,
  RESOURCE_KEYS,
  UNIT_KINDS,
  UNITS,
  type PriceRow,
  type UnitStats,
  armyOf,
  armyStrength,
  borderSpread,
  countFor,
  goldFor,
  landShares,
  type SeasonRecord,
  type BannedViewer,
  type RosterRow,
  type PlayerProfile,
  type Army,
  type Building,
  type BuildingType,
  type Commander,
  type FeedItem,
  type Fx,
  type KingdomId,
  type KingdomSnapshot,
  type LiveEvent,
  type LiveUser,
  type PlayerSummary,
  type Rank,
  type Resources,
  type Snapshot,
  type TournamentType,
  type Weather,
} from '@empire/shared';
import { TOURNAMENT_TITLES, lines, type Language } from './announcer';
import { COURT, seatCourt, standing } from './court';
import { HIDDEN_NAME, RateLimiter, fold, isCode, safeName } from './moderation';
import * as R from './rules';
import type { EngineState, Kingdom, Player } from './state';
import { Warfare, castleCode, plainName, emptyArmy, wholeArmy, type CastleState, type DistributiveOmit, type Target, type WarHost } from './war';

export type { EngineState, Player } from './state';

export interface EngineOptions {
  now?: () => number;
  random?: () => number;
  language?: Language;
  state?: EngineState;
  /** what soldiers cost, when the panel has changed it */
  prices?: unknown;
  /** attack and defence of each kind of soldier, when the panel has changed them */
  units?: unknown;
  /** what viewers' points are multiplied by (PACES) */
  pace?: number;
  /** minutes between war hours, 0 or absent for none */
  warHourEvery?: number;
  blockedWords?: string[];
  /** the game as a month left it, just before every state starts again */
  onMonthEnd?: (state: EngineState, record: SeasonRecord) => void;
}

/** The calendar day by the clock of the machine the game runs on: "2026-12-14". */
const dateKey = (t: number): string => {
  const d = new Date(t);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

const validPace = (pace: unknown): number => PACES.find((p) => p === pace) ?? 1;

/** The next like goal: about three minutes' worth at the rate the last one filled, in steps of 500. */
export function nextLikeGoal(perMinute: number, previous: number): number {
  const wanted = Math.min(previous * 3, perMinute * R.LIKE_GOAL_MINUTES);
  return Math.max(R.LIKE_GOAL_MIN, Math.round(wanted / 500) * 500);
}

const TOURNAMENT_ORDER: TournamentType[] = ['trade', 'construction', 'gathering', 'technology'];

export const playerLevel = (xp: number): number => Math.floor(Math.sqrt(xp / 40)) + 1;

/** Saves from before a state left the game: its members choose again, the rest forgets it. */
function dropRetiredStates(state: EngineState): void {
  const exists = (id: KingdomId | undefined): id is KingdomId => Boolean(id && KINGDOM_IDS.includes(id));
  state.kingdoms = state.kingdoms.filter((k) => exists(k.id));
  state.castles = state.castles.filter((c) => exists(c.kingdom));
  state.wars = state.wars.filter((w) => exists(w.attacker) && exists(w.target) && (!w.support || exists(w.support)));
  state.guests = (state.guests ?? []).filter((g) => exists(g.from) && exists(g.at));
  state.alliances = state.alliances.filter((a) => exists(a.a) && exists(a.b));
  for (const k of state.kingdoms) {
    if (k.target && !exists(k.target.kingdom)) k.target = undefined;
    if (k.overlord && !exists(k.overlord)) {
      k.overlord = undefined;
      k.annexed = false;
    }
  }
  for (const p of state.players) {
    if (!p.kingdom || exists(p.kingdom)) continue;
    p.kingdom = undefined;
    p.citizen = false;
    p.castle = undefined;
    p.chosen = false;
  }
  for (const id of Object.keys(state.courts ?? {}) as KingdomId[]) if (!exists(id)) delete state.courts[id];
}

/** A count from outside is a whole number within reason: anything else would stay in the save for good. */
function sane(event: LiveEvent): LiveEvent {
  const bounded = (value: number, max: number) => (Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0);
  if (event.type === 'like') return { ...event, count: bounded(event.count, 1_000_000) };
  if (event.type === 'gift') return { ...event, count: bounded(event.count, 1_000_000), coins: bounded(event.coins, 1_000_000) };
  return event;
}

/** "Nasıl oynanıyor?" and its cousins, after diacritics are folded away. */
const ASKS_HOW = /nasil (oyna|katil|oluyor bu)|oyun(u)? nasil|ne yapacag|ne yapmaliy|nasil (asker|kral|hukumdar)|kurallar(i)? (ne|nedir)|how (do|can|to) (i |we )?(play|join)/;

export class GameEngine {
  private readonly now: () => number;
  private readonly random: () => number;
  private readonly lang: Language;
  private state: EngineState;
  private readonly players = new Map<string, Player>();
  /** the operator's own words kept off the screen */
  private words: string[] = [];
  private readonly listeners = new Set<(fx: Fx) => void>();
  private feed: FeedItem[] = [];
  private cooldowns = new Map<string, number>();
  /** false when the panel has turned the calls for likes, follows and gifts off */
  asking = true;
  private readonly likeLimiter = new RateLimiter(R.LIKES_PER_MINUTE_CAP, 60_000);
  private readonly chatLimiter = new RateLimiter(5, 10_000);
  private likeRemainder = new Map<string, number>();
  /** likes still short of a soldier */
  private likeLeft = new Map<string, number>();
  /** when anybody last liked: the sign that the broadcast is alive */
  private allianceVotes = new Map<string, Map<string, number>>();
  private quest: { kingdom: KingdomId; contributors: Set<string>; endsAt: number } | null = null;
  private nextQuestCheck: number;
  private weather: { current: Weather; until: number; forced: boolean };
  private readonly startedAt: number;
  private leader?: KingdomId;
  private readonly war: Warfare;
  private nextTip = 0;
  private tips = 0;
  /** viewers who arrived since the last welcome */
  private newcomers: string[] = [];
  private nextGreeting = 0;

  /** states a loaded save did not have yet */
  private arrived: KingdomId[] = [];

  private prices: PriceRow[];
  private stats: UnitStats;

  private readonly onMonthEnd: EngineOptions['onMonthEnd'];
  private pace: number;
  private followers: string[] = [];
  private nextThanks = 0;
  private warEvery = 0;

  setPace(pace: unknown): number {
    return (this.pace = validPace(pace));
  }

  /** Minutes from one war hour to the next; 0 switches them off (one already running still ends). */
  setWarHour(minutes: unknown): number {
    const every = WAR_HOUR_EVERY.find((m) => m === Number(minutes)) ?? 0;
    if (every !== this.warEvery) {
      this.warEvery = every;
      const hour = this.state.warHour;
      const next = every ? this.now() + every * 60_000 : 0;
      this.state.warHour = hour?.until && hour.until > this.now() ? { ...hour, next, warned: false } : every ? { until: 0, next } : undefined;
    }
    return every;
  }

  /** The panel rings the war hour now, whatever the clock says. */
  startWarHour(): void {
    const t = this.now();
    if (this.fighting(t)) return;
    this.state.warHour = { until: t + WAR_HOUR_MINUTES * 60_000, next: this.warEvery ? t + this.warEvery * 60_000 : 0 };
    this.announce(lines(this.lang).warHourStart(WAR_HOUR_MINUTES, WAR_HOUR_RECRUITS, WAR_HOUR_PURCHASE));
    this.emit({ kind: 'warhour', phase: 'start' });
  }

  private fighting(t = this.now()): boolean {
    return (this.state.warHour?.until ?? 0) > t;
  }

  private tickWarHour(t: number): void {
    const hour = this.state.warHour;
    if (!hour) return;
    if (hour.until && t >= hour.until) {
      hour.until = 0;
      this.announce(lines(this.lang).warHourEnd());
      this.emit({ kind: 'warhour', phase: 'end' });
    }
    if (!this.warEvery || this.fighting(t) || !hour.next) return;
    if (!hour.warned && t >= hour.next - R.WAR_HOUR_WARNING_MS) {
      hour.warned = true;
      this.announce(lines(this.lang).warHourSoon());
      this.emit({ kind: 'warhour', phase: 'soon' });
    }
    if (t >= hour.next) this.startWarHour();
  }

  constructor(options: EngineOptions = {}) {
    this.onMonthEnd = options.onMonthEnd;
    this.pace = validPace(options.pace);
    const every = WAR_HOUR_EVERY.find((m) => m === options.warHourEvery) ?? 0;
    this.prices = R.priceTable(options.prices);
    this.stats = R.unitStats(options.units);
    this.words = options.blockedWords ?? [];
    this.now = options.now ?? Date.now;
    this.random = options.random ?? Math.random;
    this.lang = options.language ?? 'tr';
    this.state = options.state ? structuredClone(options.state) : this.freshState();
    this.migrate(this.state);
    for (const p of this.state.players) this.players.set(p.id, p);
    this.war = new Warfare(this.warHost());
    this.war.resite(this.arrived);
    // a copy taken before a word was added still holds the name
    if (this.words.length) this.setBlockedWords(this.words);
    // a save keeps the hour it was counting down to
    this.warEvery = every;
    if (every && !this.state.warHour?.next) this.state.warHour = { until: this.state.warHour?.until ?? 0, next: this.now() + every * 60_000 };
    if (!every && this.state.warHour) this.state.warHour.next = 0;
    const t = this.now();
    this.startedAt = t;
    this.nextQuestCheck = t + R.QUEST_CHECK_MS;
    this.nextTip = t + 8_000;
    this.weather = { current: 'clear', until: t + 120_000, forced: false };
    if (this.state.tournament.endsAt <= t) this.startTournament(this.state.tournament.type);
  }

  onFx(listener: (fx: Fx) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // ---- input --------------------------------------------------------------

  handle(raw: LiveEvent): void {
    const event = sane(raw);
    const t = this.now();
    const { user } = event;
    if (this.state.banned?.some((b) => b.id === user.userId)) return;
    // code typed as a name or a comment puts its writer out of the game
    const written = [user.nickname, user.uniqueId, event.type === 'comment' ? event.text : ''].find((text) => isCode(text ?? ''));
    if (written !== undefined) return this.ban(user, written, t);
    const seenBefore = this.players.get(event.user.userId)?.lastSeen;
    const player = this.touch(event.user, t);
    if (seenBefore === undefined) this.newcomers.push(player.nickname);
    if (event.type === 'join' || (seenBefore !== undefined && t - seenBefore > R.ARRIVAL_AFTER_MS)) this.greetCourt(player, t);
    if (seenBefore === undefined && !player.kingdom && event.type !== 'gift') {
      const choosing = event.type === 'comment' && parseKingdom(fold(event.text.trim()).replace(/^!/, ''));
      if (!choosing && this.ready('welcome', 15_000, t))
        this.card(player, `Hoş geldin ${player.nickname}!`, [`Ülkeni yaz (ayda bir seçilir): ${KINGDOM_WORDS}`, 'Sonra ❤️ beğen, 🌹 gül at']);
    }
    switch (event.type) {
      case 'comment':
        this.onComment(player, event.text, t);
        // talking raises the talker's own standing, not the state's points: nothing for flooding the chat
        if (player.kingdom && this.ready(`say:${player.id}`, R.STANDING_COMMENT_MS, t)) this.strive(player, R.STANDING.comment, t);
        break;
      case 'like':
        this.onLike(player, event.count, t);
        break;
      case 'gift':
        this.onGift(player, event.giftName, event.coins, event.count, t);
        break;
      case 'follow':
        if (!player.followed) {
          player.followed = true;
          this.grant(player, 25);
          this.achieve(player, 'Destekçi');
          if (player.citizen) this.kingdom(player.kingdom!).population += 3;
          this.followers.push(player.nickname);
          this.log(`${player.nickname} yayını takip etti`, player.kingdom);
        }
        break;
      case 'share':
        if (this.ready(`share:${player.id}`, 10 * 60_000, t)) {
          this.grant(player, 15);
          player.sharedUntil = t + R.SHARE_BOOST_MS;
          if (player.kingdom) {
            this.card(player, 'Paylaşımın orduya güç kattı', [`${R.SHARE_BOOST_MS / 60_000} dakika beğenilerin ${R.SHARE_BOOST} kat asker getirir`]);
            this.enlist(player, t);
            this.kingdom(player.kingdom).trade += 1;
            this.support(player.kingdom);
            this.earn(player.kingdom, R.POINTS.share);
            this.attract(player.kingdom, R.FOLK_SHARE);
            const times = this.fighting(t) ? WAR_HOUR_RECRUITS : 1;
            this.war.recruit(player.kingdom, armyOf({ soldier: R.SHARE_SOLDIERS * times, cannon: R.SHARE_CANNONS * times }), player.castle, false);
            this.strive(player, R.STANDING.share, t);
          }
          this.log(`${player.nickname} yayını paylaştı`, player.kingdom);
        }
        break;
      case 'join':
        break;
    }
  }

  private onGift(player: Player, giftName: string, coins: number, count: number, t: number): void {
    // a gift without a kingdom is not wasted: the sender joins the smallest one
    player.kingdom ??= this.smallestKingdom();
    this.enlist(player, t);
    const id = player.kingdom;
    player.gifts += count;
    player.coins += coins * count;
    player.coinsAt = t;
    player.beylikCoins += coins * count || 0;
    this.grant(player, Math.min(50, Math.max(5, coins * count)));
    const effect = R.giftEffect(giftName, coins);
    // a gift reported without a price must not poison the score or the treasury
    const paid = coins * count || 0;
    let gold = paid * GOLD_PER_COIN;
    let points = paid * R.POINTS.perCoin;
    this.emit({ kind: 'gift', effect, giftName: giftName.slice(0, 40), count, gold, user: this.publicUser(player), kingdom: id });

    this.reseat(id, t);

    const overlord = this.kingdom(id).overlord;
    // a conquered state hands over a fifth of every gift; otherwise each castle under tribute sends
    // its own share. Gold and points go alike.
    const dues = overlord ? [{ to: overlord, share: R.GIFT_TRIBUTE }] : this.war.levies(id);
    const whole = { gold, points };
    for (const due of dues) {
      const coin = Math.floor(whole.gold * due.share);
      const cut = Math.floor(whole.points * due.share);
      gold -= coin;
      points -= cut;
      this.log(lines(this.lang).giftTribute(player.nickname, this.title(id), this.title(due.to), Math.round(due.share * 100)), due.to);
      this.kingdom(due.to).treasury += coin;
      this.earn(due.to, cut);
    }
    this.support(id);
    this.attract(id, R.FOLK_GIFT);
    this.earn(id, points);
    this.foundBeylik(player, id, t);
    this.kingdom(id).treasury += gold;
    this.remindRuler(id, t);
    if (effect === 'universe') this.war.charge(player, id);
    else this.focus(id, 3);
  }

  /** The gold waits for the ruler's order: now and then they are told what it would buy. */
  private remindRuler(id: KingdomId, t: number): void {
    const seat = this.state.courts[id]?.find((s) => s.rank === 'king');
    const king = seat && this.players.get(seat.id);
    const k = this.kingdom(id);
    if (!king || !k.treasury || k.landless || !this.ready(`treasury:${id}`, 60_000, t)) return;
    const horse = this.prices.find((row) => row.kind === 'cavalry')!;
    this.card(king, `Hazinede ${k.treasury.toLocaleString('tr-TR')} altın`, [
      `Asker al: !${horse.command} 100 (${goldFor(100, horse)} altın) · !asker hepsi`,
      'Fiyatlar için: !fiyat',
    ]);
  }

  private priceLines(): string[] {
    return this.prices.map((row) => `!${row.command} ${row.per} → ${row.gold} altın`);
  }

  /** "!süvari 100", "!asker hepsi": the treasury is in the ruler's hands alone. */
  private buy(player: Player, row: PriceRow, wanted: number | 'all' | undefined, t: number): void {
    const id = player.kingdom;
    const tell = (title: string, body: string[]) => {
      if (this.ready(`shop:${player.id}`, 8_000, t)) this.card(player, title, body);
    };
    if (!id || this.rank(player) !== 'king') return tell('Hazine hükümdarın elinde', ['Askeri yalnız hükümdar alır.']);
    const k = this.kingdom(id);
    if (k.landless) return tell('Önce beyliğinizi yeniden kurun', ['500 jetonluk hediye yeni bir bey çıkarır.']);
    if (wanted === undefined) return tell(`Hazinede ${k.treasury.toLocaleString('tr-TR')} altın`, this.priceLines());
    const affordable = countFor(k.treasury, row);
    const count = wanted === 'all' ? affordable : wanted;
    const name = UNITS[row.kind].name.toLocaleLowerCase('tr-TR');
    const cost = goldFor(count, row);
    if (count < 1 || cost > k.treasury)
      return tell('Altın yetmiyor', [
        `${Math.max(1, count).toLocaleString('tr-TR')} ${name}: ${goldFor(Math.max(1, count), row).toLocaleString('tr-TR')} altın gerek.`,
        `Hazinede ${k.treasury.toLocaleString('tr-TR')} altın: en çok ${affordable.toLocaleString('tr-TR')} ${name}.`,
      ]);
    k.treasury -= cost;
    const arrive = count * (this.fighting(t) ? WAR_HOUR_PURCHASE : 1);
    this.war.recruit(id, armyOf({ [row.kind]: arrive }), player.castle, true);
    this.announce(lines(this.lang).bought(this.rankTitle(player), player.nickname, arrive, name, cost), id, true);
    this.focus(id, 3);
  }

  /** Every BEYLIK_COINS of a viewer's gifts raise a garrison in their name; ten make a castle of theirs. */
  private foundBeylik(player: Player, id: KingdomId, t: number): void {
    const count = Math.floor(player.beylikCoins / BEYLIK_COINS);
    if (!count) {
      if (this.ready(`beylik-near:${player.id}`, 5 * 60_000, t) && this.ready('beylik-near', 30_000, t)) this.beylikProgress(player);
      return;
    }
    const first = !this.war.principality(player.id);
    const done = this.war.found(id, player.id, count);
    // nowhere to put them yet: the coins wait
    if (!done) return;
    player.beylikCoins -= count * BEYLIK_COINS;
    const { post, finished, renamed } = done;
    this.achieve(player, 'Bey');
    // the stream hears of a first post, a finished castle and a castle that changes its name
    const castle = finished || (renamed && isCastle(post.garrisons));
    if (!castle && !first) return this.beylikProgress(player);
    const say = lines(this.lang);
    this.announce((castle ? say.beylik : say.garrison)(player.nickname, this.title(id)), id);
    this.emit({ kind: 'castle', kingdom: id, code: castleCode(post), x: post.x, z: post.z, garrisons: post.garrisons, bey: this.publicUser(player) });
  }

  private beylikProgress(player: Player): void {
    const own = this.war.principality(player.id);
    const more = `${BEYLIK_COINS - player.beylikCoins} jetonluk hediye daha`;
    this.card(
      player,
      own ? beylikName(player.nickname, own.kingdom) : 'Beylik yolunda',
      own
        ? [
            isCastle(own.garrisons)
              ? `${fortName(castleCode(own), own.garrisons)} senin adınla. ${more}: yeni bir garnizon.`
              : `${fortName(castleCode(own), own.garrisons)}: ${own.garrisons}/10 garnizon. ${more}: bir garnizon daha.`,
            `Askerlerin oraya gitsin istersen “${castleCode(own)}” yaz.`,
          ]
        : [`${more}: adına bir garnizon kurulur.`],
    );
  }

  /** "savunma", "takviye", "!savun Ankara": help for walls under attack. Says whether the line was one. */
  private onDefence(player: Player, text: string, t: number): boolean {
    const match = text.match(/^(!?)(savunma|savun|takviye)(?![a-z0-9])!*(.*)$/);
    if (!match) return false;
    const [, bang, word] = match;
    const castle = plainName(match[3]!).replace(/^kale /, '').replace(/ (kale(si)?|garnizonu?)$/, '');
    // without the "!" only the word alone, or with the name of a castle of theirs, is an order: the rest is chat
    if (!bang && castle && !(player.kingdom && this.war.castle(player.kingdom, castle))) return true;
    if (!this.chatLimiter.allow(player.id, t)) return true;
    // "!savunma" in peace time is a citizen's share of work on the defences
    if (bang && word === 'savunma' && !castle && !this.war.answersSiege(player)) this.contribute(player, 'savunma', t);
    else this.war.defend(player, player.kingdom ? this.rankTitle(player) : '', castle || undefined);
    return true;
  }

  /** "saldır", or "saldır irak" which names the enemy too. */
  private onAttack(player: Player, text: string, t: number): boolean {
    const match = text.match(/^(!?)saldir(?![a-z0-9])!*(.*)$/);
    if (!match) return false;
    const rest = match[2]!.replace(/[!.]+/g, ' ').trim().replace(/^!/, '');
    const target = this.parseTarget(rest);
    if (!match[1] && rest && !target) return true; // "saldır hadi" is chat
    if (!this.chatLimiter.allow(player.id, t)) return true;
    const army = player.kingdom && this.war.offensive(player.kingdom);
    if (target && !(army && army.target === target.kingdom)) this.war.setTarget(player, target);
    else this.war.attack(player);
    return true;
  }

  /** "!süvari 100", "!asker hepsi", "!fiyat": what the treasury buys. */
  private onPurchase(player: Player, text: string, t: number): boolean {
    if (/^!(fiyat|fiyatlar|hazine)$/.test(text)) {
      if (this.chatLimiter.allow(player.id, t) && this.ready(`prices:${player.id}`, 20_000, t)) {
        const gold = player.kingdom ? this.kingdom(player.kingdom).treasury : 0;
        this.card(player, `Hazinede ${gold.toLocaleString('tr-TR')} altın`, this.priceLines());
      }
      return true;
    }
    const match = text.match(/^(!?)([a-z]+)(?: +([\d.]{1,12}|hepsi|max))?!*$/);
    if (!match) return false;
    const word = match[2] === 'top' ? 'topcu' : match[2];
    const row = this.prices.find((r) => fold(r.command) === word);
    // the unit's name alone is chat; an order says how many, or starts with "!"
    if (!row || (!match[1] && match[3] === undefined)) return false;
    if (!this.chatLimiter.allow(player.id, t)) return true;
    const amount = match[3];
    const wanted = amount === undefined ? undefined : amount === 'hepsi' || amount === 'max' ? 'all' : Number(amount.replace(/\./g, ''));
    this.buy(player, row, wanted, t);
    return true;
  }

  private onComment(player: Player, raw: string, t: number): void {
    let text = fold(raw.trim());
    // "savaş irak" and "fetih irak" count without the "!" as well
    const bare = text.match(/^(savas|fetih) +!?([a-z]+)!*$/);
    if (bare && parseKingdom(bare[2]!)) text = `!${bare[1]} ${bare[2]}`;
    if (ASKS_HOW.test(text)) {
      if (this.chatLimiter.allow(player.id, t) && this.ready('how', 40_000, t))
        this.emit({ kind: 'help', user: this.publicUser(player) });
      return;
    }
    // a castle is picked by naming its town: "ankara", "Ankara kalesi" or "!kale ankara"
    const town = plainName(text).replace(/^kale /, '').replace(/ (kale(si)?|garnizonu?)$/, '');
    if (/^!kale\s/.test(text) || (player.kingdom && this.war.castle(player.kingdom, town))) {
      if (this.chatLimiter.allow(player.id, t)) this.war.selectCastle(player, town);
      return;
    }
    // in the heat of a siege the orders are written without the "!" too
    if (this.onDefence(player, text, t) || this.onAttack(player, text, t) || this.onPurchase(player, text, t)) return;
    if (/^(geri ?cekil|geri cekilin)!*$/.test(text)) {
      if (this.chatLimiter.allow(player.id, t)) this.war.orderRetreat(player);
      return;
    }
    // "teslim", "!teslim ankara": the ruler spares the army before a bigger state's conquest
    const yielding = text.match(/^!?teslim\b(.*)$/);
    if (yielding) {
      const town = plainName(yielding[1]!).replace(/^(ol|oluyorum|ediyorum)\b ?/, '').replace(/ ?(kale(si)?|garnizonu?)$/, '');
      if (this.chatLimiter.allow(player.id, t)) this.war.surrender(player, town || undefined);
      return;
    }
    // "!ordugah irak", "ordugah kur irak": a war camp before a big offensive
    const camp = text.match(/^!?ordugah(?:i)?(?: +kur)?(?: +!?(\S+))?$/);
    if (camp) {
      if (!this.chatLimiter.allow(player.id, t)) return;
      const aimed = player.kingdom && this.kingdom(player.kingdom).target;
      const target = this.parseTarget(camp[1] ?? '') ?? (aimed ? { kingdom: aimed.kingdom } : undefined);
      if (target) return this.war.camp(player, target);
      if (this.ready(`target-help:${player.id}`, 30_000, t)) this.card(player, 'Ordugâh', ['!ordugah <devlet>']);
      return;
    }
    // a state can be picked by just naming it
    const named = parseKingdom(text);
    if (!text.startsWith('!') && !named) return;
    if (!this.chatLimiter.allow(player.id, t)) return;
    if (named) return this.chooseKingdom(player, named, t);
    const [command, argument = ''] = text.split(/\s+/);
    const word = command.slice(1);

    const joinable = parseKingdom(word);
    if (joinable) return this.chooseKingdom(player, joinable, t);

    switch (word) {
      case 'insaat':
      case 'ticaret':
        return this.contribute(player, word, t);
      // "!savaş irak" and "!hedef irak" are the same order
      case 'savas':
      case 'hedef': {
        const target = this.parseTarget(argument);
        if (target) return this.war.setTarget(player, target);
        if (this.ready(`target-help:${player.id}`, 30_000, t)) this.card(player, 'Hedef', ['!savaş <devlet>']);
        return;
      }
      case 'fetih': {
        const target = this.parseTarget(argument) ?? (player.kingdom && this.kingdom(player.kingdom).target);
        if (target) return this.war.setTarget(player, { ...target, conquest: true });
        if (this.ready(`target-help:${player.id}`, 30_000, t)) this.card(player, 'Fetih harekâtı', ['!fetih <devlet>']);
        return;
      }
      case 'destek':
        return this.war.requestHelp(player);
      case 'katil':
        return this.war.joinAlly(player);
      case 'geri':
      case 'gericekil':
        return this.war.orderRetreat(player);
      case 'ittifak':
        return this.voteAlliance(player, argument.replace(/^!/, ''), t);
      case 'profil':
        return this.showProfile(player, t);
      case 'beylik':
        if (this.ready(`beylik:${player.id}`, 20_000, t)) this.beylikProgress(player);
        return;
      case 'siralamam':
        return this.showRank(player, t);
      case 'yardim':
        if (this.ready('help', 15_000, t))
          this.emit({
            kind: 'card',
            title: 'Nasıl oynanır?',
            lines: [
              'Ülkeni yaz (türk, iran…), beğen: halk ol, 3 beğeni 1 asker',
              'Hediye: hazineye altın · hükümdar: !asker 100, !süvari 100, !fiyat',
              'Katkı ver: !insaat !ticaret !savunma',
              'Kale: kodunu yaz (K1), beğen ve paylaş: asker',
              `${BEYLIK_COINS} jetonluk hediye: kendi beyliğin · !beylik`,
              'Hükümdar: !savaş <devlet> · !fetih <devlet> · !geri',
              'Büyük taarruz: !ordugah <devlet>, ordu toplanınca “saldır”',
              'Kuşatmada: divan "savunma" (takviye), hükümdar ve vezir "saldır"',
              'Hükümdar orduyu "geri çekil" ile döndürür',
              'Büyük devlet fethe gelirse hükümdar: !teslim',
              'Müttefik: !destek, !katıl',
              '!ittifak <devlet> · !profil · !siralamam',
            ],
          });
    }
  }

  /** Step one: naming a state. Step two, joining its people, happens with a like (see enlist). */
  private chooseKingdom(player: Player, kingdom: KingdomId, t: number): void {
    const old = player.kingdom;
    if (old === kingdom) {
      player.chosen = true;
      if (!player.citizen && this.ready(`join-hint:${player.id}`, 30_000, t))
        this.card(player, 'Halka katıl', [`${this.title(kingdom)} halkı olmak için beğen ❤️`]);
      return;
    }
    // Everyone has one choice until the reset. Being put somewhere by a gift sent before naming any state
    // is not that choice: the first name they write is.
    if (old && player.chosen) {
      if (this.ready(`switch:${player.id}`, 60_000, t))
        this.card(player, 'Ülke ayda bir seçilir', [`Sen ${this.title(old)} halkındansın; ay sonuna kadar devlet değiştirilemez.`]);
      return;
    }
    if (old) {
      // whatever the gift had won there, a throne or a name on a castle, stays behind
      this.war.forget(player.id);
      player.citizen = false;
      player.coins = 0; // rank does not travel
      player.effort = 0;
      player.castle = undefined;
      player.beylikCoins = 0;
    }
    player.chosen = true;
    player.kingdom = kingdom;
    if (old) this.reseat(old, t);
    this.card(player, `${player.nickname}: ${this.title(kingdom)}`, ['Beğen ❤️, yaz, paylaş: nüfuzun artar', 'En nüfuzlu olan tahta oturur 👑']);
  }

  private enlist(player: Player, t: number): void {
    const kingdom = player.kingdom;
    if (player.citizen || !kingdom) return;
    const first = !player.achievements.includes('İlk Adım');
    const weakest = this.smallestKingdom() === kingdom;
    player.citizen = true;
    this.attract(kingdom, R.FOLK_JOIN);
    if (first) {
      this.grant(player, weakest ? 30 : 20); // small balancing bonus
      this.achieve(player, 'İlk Adım');
      this.kingdom(kingdom).population += 4;
    }
    this.log(lines(this.lang).joined(player.nickname, this.title(kingdom)), kingdom);
    this.card(player, `${player.nickname} halka katıldı!`, [this.title(kingdom), first && weakest ? 'Denge bonusu +10 XP' : 'Hoş geldin']);
  }

  // ---- the court ------------------------------------------------------------

  /** What a viewer does without paying raises their standing, and can seat them or put them on the throne. */
  private strive(player: Player, amount: number, t: number): void {
    const id = player.kingdom;
    if (!id || amount <= 0) return;
    player.effort = (player.effort ?? 0) + amount;
    player.coinsAt = t;
    const court = this.state.courts[id] ?? [];
    const last = court.length < COURT.length ? undefined : this.players.get(court[court.length - 1]!.id);
    // the court is only counted again for someone who may sit in it
    if (standing(player) < (last ? standing(last) : R.STANDING_SEAT)) return;
    this.reseat(id, t);
    if (this.state.courts[id]?.some((s) => s.id === player.id)) this.enlist(player, t);
  }

  private rank(player: Player): Rank {
    const seat = player.kingdom && this.state.courts[player.kingdom]?.find((s) => s.id === player.id);
    if (seat) return seat.rank;
    if (!player.citizen) return 'guest';
    return standing(player) >= R.STANDING_SEAT ? 'soldier' : 'people';
  }

  /** "Sultan", "Vezir", "Asker"… for a player in their state. */
  private rankTitle(player: Player, rank: Rank = this.rank(player)): string {
    if (rank === 'king' && player.kingdom) return rulerTitle(player.kingdom, this.kingdom(player.kingdom).level);
    return RANK_NAMES[rank];
  }

  private seated(id: KingdomId, rank: Rank): Commander[] {
    return (this.state.courts[id] ?? [])
      .filter((s) => s.rank === rank)
      .flatMap((s) => {
        const p = this.players.get(s.id);
        return p ? [{ id: p.id, nickname: p.nickname, avatarUrl: p.avatarUrl, coins: p.coins, standing: standing(p) }] : [];
      });
  }

  /** Re-seats a court after coins moved, and tells the realm who rose and who fell. */
  private reseat(id: KingdomId, t: number): void {
    const before = this.state.courts[id] ?? [];
    const after = seatCourt(this.players.values(), id, before, t);
    this.state.courts[id] = after;

    const king = after[0] && this.players.get(after[0].id);
    if (king && king.id !== before[0]?.id) {
      const old = before[0] ? this.players.get(before[0].id) : undefined;
      // a throne left empty by a defector is not a coup
      const deposed = old && old.kingdom === id && standing(old) > 0 ? old : undefined;
      const title = this.rankTitle(king, 'king');
      const k = this.kingdom(id);
      if (!this.war.offensive(id)) k.target = undefined; // a new ruler picks their own enemies
      this.announce(
        deposed
          ? lines(this.lang).coup(king.nickname, this.title(id), title, deposed.nickname)
          : lines(this.lang).king(king.nickname, this.title(id), title),
        id,
      );
      this.emit({ kind: 'throne', kingdom: id, user: this.publicUser(king), deposed: deposed && this.publicUser(deposed), title });
      this.focus(id, 4);
    }

    for (const seat of after) {
      if (seat.rank === 'king' || before.some((s) => s.id === seat.id && s.rank === seat.rank)) continue;
      const player = this.players.get(seat.id);
      if (!player || !this.ready(`rank-card:${seat.id}`, 60_000, t)) continue;
      this.card(player, `${player.nickname}: ${RANK_NAMES[seat.rank]}`, [this.title(id), 'Ülkeyi savunmak için: !savun']);
    }
  }

  /** Court members are announced when they return to the broadcast. */
  private greetCourt(player: Player, t: number): void {
    const rank = this.rank(player);
    if (!player.kingdom || (rank !== 'king' && rank !== 'vizier' && rank !== 'serasker')) return;
    if (!this.ready(`arrive:${player.id}`, R.ARRIVAL_AFTER_MS, t)) return;
    this.announce(lines(this.lang).arrived(this.rankTitle(player, rank), player.nickname, this.title(player.kingdom)), player.kingdom, true);
    this.focus(player.kingdom, 2);
  }

  private contribute(player: Player, what: 'insaat' | 'ticaret' | 'savunma', t: number): void {
    if (!player.citizen) {
      if (this.ready(`join-hint:${player.id}`, 30_000, t))
        this.card(player, player.kingdom ? 'Önce halka katıl' : 'Önce ülkeni seç', [
          player.kingdom ? `${this.title(player.kingdom)} halkı olmak için beğen ❤️` : `Yaz: ${KINGDOM_WORDS}`,
        ]);
      return;
    }
    if (!this.ready(`cmd:${player.id}`, R.COMMAND_COOLDOWN_MS, t)) return;
    const k = this.kingdom(player.kingdom!);
    if (what === 'insaat') {
      const building = this.startBuilding(k);
      if (building) this.log(`${player.nickname} ${BUILDING_NAMES[building.type]} inşaatı başlattı`, k.id);
      else {
        this.produce(k, { wood: 40, stone: 30 });
        this.log(`${player.nickname} inşaat için malzeme taşıdı`, k.id);
      }
      player.builds += 1;
      this.grant(player, 15);
      if (player.builds >= 10) this.achieve(player, 'Usta Mimar');
    } else if (what === 'ticaret') {
      if (k.resources.food < 20) return;
      k.resources.food -= 20;
      this.produce(k, { gold: 40 });
      k.trade += 1;
      player.trades += 1;
      this.grant(player, 10);
      if (player.trades >= 10) this.achieve(player, 'Tüccar');
      const ally = this.allyOf(k.id, t);
      const others = KINGDOM_IDS.filter((id) => id !== k.id);
      this.emit({ kind: 'caravan', from: k.id, to: ally ?? others[Math.floor(this.random() * others.length)] });
      this.log(`${player.nickname} ticaret kervanı yola çıkardı`, k.id);
    } else {
      if (k.resources.stone < 30 || k.resources.iron < 10) return;
      k.resources.stone -= 30;
      k.resources.iron -= 10;
      k.defense += 2;
      player.defenses += 1;
      this.grant(player, 10);
      if (player.defenses >= 10) this.achieve(player, 'Muhafız');
      this.log(`${player.nickname} surları güçlendirdi`, k.id);
    }
    this.questContribution(player, k.id);
  }

  private onLike(player: Player, count: number, t: number): void {
    let accepted = 0;
    for (let i = 0; i < Math.min(count, R.LIKES_PER_MINUTE_CAP); i++) if (this.likeLimiter.allow(player.id, t)) accepted++;
    this.state.totalLikes += count;
    player.likes += count;
    // every like fills the shared goal, with or without a country
    if (accepted) this.cheer(accepted, t, player.kingdom);
    if (!player.kingdom) {
      if (this.ready('choose-hint', 45_000, t))
        this.emit({ kind: 'card', title: 'Beğenin boşa gitmesin', lines: [`Ülkeni yaz: ${KINGDOM_WORDS}`], user: this.publicUser(player) });
      return;
    }
    this.enlist(player, t);
    if (!accepted) return;
    this.support(player.kingdom);
    this.attract(player.kingdom, accepted * R.FOLK_PER_LIKE);
    this.strive(player, accepted * R.STANDING.like, t);
    this.likeMilestones(player.kingdom, accepted);
    const pending = (this.likeLeft.get(player.id) ?? 0) + accepted;
    const recruits = Math.floor(pending / R.LIKES_PER_SOLDIER);
    this.likeLeft.set(player.id, pending % R.LIKES_PER_SOLDIER);
    if (recruits) {
      this.earn(player.kingdom, recruits * R.POINTS.perLikes, true);
      const shared = (player.sharedUntil ?? 0) > t ? R.SHARE_BOOST : 1;
      this.war.recruit(player.kingdom, armyOf({ soldier: recruits * shared * (this.fighting(t) ? WAR_HOUR_RECRUITS : 1) }), player.castle, false);
    }
    const total = (this.likeRemainder.get(player.id) ?? 0) + accepted;
    const packs = Math.floor(total / 10);
    this.likeRemainder.set(player.id, total % 10);
    if (!packs) return;
    this.grant(player, packs);
    this.produce(this.kingdom(player.kingdom), { food: 5 * packs, gold: 3 * packs });
  }

  /**
   * A state's own viewers' likes: every LIKES_PER_GARRISON of them raise a garrison and bring soldiers, so ten
   * garrisons (a castle) are 50,000 likes. A garrison that cannot stand yet (no ground, state fallen) waits.
   */
  private likeMilestones(id: KingdomId, likes: number): void {
    const k = this.kingdom(id);
    k.likes = (k.likes ?? 0) + likes;
    const due = Math.floor(k.likes / R.LIKES_PER_GARRISON) - (k.likeMarks ?? 0);
    if (due <= 0) return;
    const { raised, built } = this.war.raiseGarrisons(id, due);
    if (!raised) return;
    const before = k.likeMarks ?? 0;
    k.likeMarks = before + raised;
    const soldiers = raised * R.LIKE_GARRISON_SOLDIERS;
    this.war.recruit(id, armyOf({ soldier: soldiers }), undefined, false);
    const say = lines(this.lang);
    this.announce(say.likeGarrison(this.title(id), raised, soldiers), id);
    if (built.length) this.announceCastles(id, built);
    // every ten garrisons the likes raise (50,000 likes, a castle's worth) bring guns and men, wherever they stand
    const gifts = Math.floor(k.likeMarks / CASTLE_GARRISONS) - Math.floor(before / CASTLE_GARRISONS);
    if (gifts <= 0) return;
    const gift = R.CASTLE_GIFT;
    this.war.recruit(id, armyOf({ cannon: gift.cannon * gifts, cavalry: gift.cavalry * gifts, musketeer: gift.musketeer * gifts }), undefined, false);
    this.announce(say.castleGift(this.title(id), gift.cannon * gifts, gift.cavalry * gifts, gift.musketeer * gifts), id);
  }

  private likeGoal(t: number) {
    return (this.state.likeGoal ??= { target: R.LIKE_GOAL_MIN, count: 0, since: t, checked: t });
  }

  /**
   * Fills the goal. Everyone's likes fill it, but when it is full the soldiers go only to the states whose viewers
   * gave the likes, by each one's share (a viewer with no country fills the bar and earns no state anything).
   * The pool is LIKE_GOAL_SOLDIERS for every state that gave; then a new goal begins.
   */
  private cheer(likes: number, t: number, id?: KingdomId): void {
    const goal = this.likeGoal(t);
    goal.count += likes;
    if (id) goal.by = { ...goal.by, [id]: (goal.by?.[id] ?? 0) + likes };
    if (goal.count < goal.target) return;
    const by = (Object.entries(goal.by ?? {}) as [KingdomId, number][]).sort((a, b) => b[1] - a[1]);
    const total = by.reduce((sum, [, n]) => sum + n, 0);
    const pool = R.LIKE_GOAL_SOLDIERS * by.length;
    const given: { k: string; soldiers: number }[] = [];
    for (const [state, n] of by) {
      const soldiers = Math.round((pool * n) / total);
      if (!soldiers) continue;
      this.war.recruit(state, armyOf({ soldier: soldiers }), undefined, false);
      given.push({ k: this.title(state), soldiers });
    }
    this.announce(lines(this.lang).likeGoal(goal.target, given));
    this.emit({ kind: 'likegoal', target: goal.target });
    const minutes = Math.max(0.25, (t - goal.since) / 60_000);
    this.state.likeGoal = { target: nextLikeGoal(goal.target / minutes, goal.target), count: 0, since: t, checked: t };
  }

  /** A goal the viewers now here cannot reach is brought closer. */
  private tickLikeGoal(t: number): void {
    const goal = this.likeGoal(t);
    if (t - goal.checked < R.LIKE_GOAL_STALE_MS) return;
    const perMinute = goal.count / Math.max(1, (t - goal.since) / 60_000);
    goal.target = Math.min(goal.target, Math.ceil((goal.count + nextLikeGoal(perMinute, goal.target)) / 500) * 500);
    goal.checked = t;
  }

  /** Followers are thanked together, so that a rush of them is one line. */
  private tickThanks(t: number): void {
    if (!this.followers.length || t < this.nextThanks) return;
    this.nextThanks = t + 8_000;
    const names = this.followers.filter((name) => name !== 'Gizli Yurttaş').slice(-3);
    this.emit({ kind: 'thanks', names, count: this.followers.length });
    this.followers = [];
  }

  private voteAlliance(player: Player, target: string, t: number): void {
    const mine = player.citizen ? player.kingdom : undefined;
    const other = KINGDOM_IDS.find((k) => k === target);
    if (!mine || !other || other === mine) {
      if (this.ready(`ally-help:${player.id}`, 30_000, t))
        this.card(player, 'İttifak', ['Önce devletini seç, sonra: !ittifak <devlet>']);
      return;
    }
    if (this.allyOf(mine, t) || this.allyOf(other, t)) return;
    // no hand is offered across a battlefield
    if (this.state.wars.some((w) => (w.attacker === mine && w.target === other) || (w.attacker === other && w.target === mine))) {
      if (this.ready(`ally-war:${player.id}`, 30_000, t)) this.card(player, 'İttifak olmaz', ['Savaşan iki devlet ittifak kuramaz.']);
      return;
    }
    const key = `${mine}>${other}`;
    const votes = this.allianceVotes.get(key) ?? new Map<string, number>();
    // a ruler's word counts for the whole state
    const weight = this.rank(player) === 'king' ? R.ALLIANCE_VOTES : 1;
    for (let i = 0; i < weight; i++) votes.set(i ? `${player.id}#${i}` : player.id, t);
    this.allianceVotes.set(key, votes);
    const count = (k: string) => [...(this.allianceVotes.get(k)?.values() ?? [])].filter((at) => t - at < R.ALLIANCE_VOTE_MS).length;
    const forward = count(key);
    const backward = count(`${other}>${mine}`);
    if (forward >= R.ALLIANCE_VOTES && backward >= R.ALLIANCE_VOTES) {
      this.state.alliances.push({ a: mine, b: other, endsAt: t + R.ALLIANCE_MS });
      this.allianceVotes.delete(key);
      this.allianceVotes.delete(`${other}>${mine}`);
      this.announce(lines(this.lang).alliance(this.title(mine), this.title(other)), mine);
      this.emit({ kind: 'caravan', from: mine, to: other });
      this.emit({ kind: 'caravan', from: other, to: mine });
    } else {
      this.log(`İttifak oyu: ${KINGDOMS[mine].short} → ${KINGDOMS[other].short} (${forward}/${R.ALLIANCE_VOTES}, karşı taraf ${backward}/${R.ALLIANCE_VOTES})`, mine);
    }
  }

  private showProfile(player: Player, t: number): void {
    if (!this.ready(`profile:${player.id}`, 30_000, t)) return;
    this.card(player, player.nickname, [
      player.kingdom ? this.title(player.kingdom) : 'Henüz devlet seçmedi',
      `Rütbe: ${this.rankTitle(player)} · Seviye ${playerLevel(player.xp)} · ${Math.floor(player.xp)} XP`,
      `Nüfuz ${standing(player).toLocaleString('tr-TR')} · İnşaat ${player.builds} · Ticaret ${player.trades}`,
      player.achievements.slice(-3).join(' · ') || 'Henüz başarı yok',
    ]);
  }

  private showRank(player: Player, t: number): void {
    if (!this.ready(`rank:${player.id}`, 30_000, t)) return;
    const all = [...this.players.values()].sort((a, b) => b.xp - a.xp);
    const overall = all.indexOf(player) + 1;
    const out = [`Genel sıra: ${overall} / ${all.length}`];
    if (player.kingdom) {
      const own = all.filter((p) => p.kingdom === player.kingdom);
      out.push(`${KINGDOMS[player.kingdom].short} içinde: ${own.indexOf(player) + 1} / ${own.length}`);
    }
    this.card(player, `${player.nickname} · sıralama`, out);
  }

  // ---- simulation --------------------------------------------------------

  /** Advance the world by `dt` seconds of game time. */
  tick(dt = 1): void {
    const t = this.now();
    for (const k of this.state.kingdoms) {
      this.tickKingdom(k, dt, t);
      this.prosper(k, dt);
      this.grow(k);
    }
    this.state.alliances = this.state.alliances.filter((a) => a.endsAt > t);
    this.war.tick(dt);
    for (const k of this.state.kingdoms) this.soldierGarrisons(k);
    this.tickQuest(t);
    if (t >= this.state.tournament.endsAt) this.finishTournament();
    this.tickCalendar(t);
    if (t >= this.weather.until) this.rollWeather(t);
    this.checkLeader();
    this.tickTips(t);
    this.tickGreetings(t);
    this.tickThanks(t);
    this.tickLikeGoal(t);
    this.tickWarHour(t);
  }

  /** Newcomers are welcomed together, not one by one. */
  private tickGreetings(t: number): void {
    if (!this.newcomers.length || t < this.nextGreeting) return;
    this.nextGreeting = t + 40_000;
    const names = this.newcomers.filter((name) => name !== 'Gizli Yurttaş').slice(-3);
    this.emit({ kind: 'greet', names, count: this.newcomers.length });
    this.newcomers = [];
  }

  /** Viewers' support: levels, castles and garrison camps follow at once. */
  /** A state's own viewers have stood by it: it keeps its protection. */
  private support(id: KingdomId): void {
    const k = this.kingdom(id);
    k.supportedAt = this.now();
    k.forsaken = false;
  }

  /**
   * A state whose army reaches another SOLDIERS_PER_GARRISON soldiers raises one more garrison (the like rule's
   * garrisons come on top). The garrisons make castles and so the land grows. A garrison that cannot stand yet waits.
   */
  private soldierGarrisons(k: Kingdom): void {
    const due = Math.floor(this.war.soldiers(k.id) / R.SOLDIERS_PER_GARRISON) - (k.soldierMarks ?? 0);
    if (due <= 0) return;
    const { raised, built } = this.war.raiseGarrisons(k.id, due);
    if (!raised) return;
    k.soldierMarks = (k.soldierMarks ?? 0) + raised;
    this.log(lines(this.lang).soldierGarrison(this.title(k.id), raised, k.soldierMarks * R.SOLDIERS_PER_GARRISON), k.id);
    if (built.length) this.announceCastles(k.id, built);
  }

  /** People gather to a state. Past a certain size some of the newcomers take up arms. */
  private attract(id: KingdomId, people: number): void {
    const k = this.kingdom(id);
    k.folk = (k.folk ?? R.FOLK_START) + people;
    this.war.feed(id, people);
    const due = Math.floor((k.folk - R.FOLK_CIVILIANS) / R.FOLK_PER_SOLDIER) - (k.conscripts ?? 0);
    if (due <= 0) return;
    if (!k.conscripts) this.announce(lines(this.lang).conscripted(this.title(id)), id);
    k.conscripts = (k.conscripts ?? 0) + due;
    this.war.recruit(id, armyOf({ soldier: due }), undefined, false);
  }

  /** Points earned by viewers' support, at the pace the panel set. */
  private earn(id: KingdomId, points: number, fromLikes = false): void {
    const k = this.kingdom(id);
    const added = points * this.pace;
    k.points += added;
    // likes lift the level like any support, but raise their own garrisons (`likeMilestones`)
    if (fromLikes) k.likePoints = (k.likePoints ?? 0) + added;
    this.grow(k);
  }

  private grow(k: Kingdom): void {
    const level = levelFor(k.points);
    if (level > k.level) this.advance(k, level);
    const built = this.war.build(k.id);
    if (built.length) this.announceCastles(k.id, built);
  }

  private announceCastles(id: KingdomId, built: CastleState[]): void {
    const say = lines(this.lang);
    const total = this.war.castlesOf(id).filter((c) => isCastle(c.garrisons)).length;
    const last = built[built.length - 1];
    this.announce(built.length === 1 ? say.castle(this.title(id), total) : say.castles(this.title(id), built.length, total), id);
    this.emit({ kind: 'castle', kingdom: id, code: castleCode(last), x: last.x, z: last.z });
  }

  /** Now and then the narrator says what a newcomer could do right now. */
  private tickTips(t: number): void {
    if (t < this.nextTip) return;
    this.nextTip = t + 150_000;
    const say = lines(this.lang);
    const { kingdoms } = this.state;
    if (kingdoms.every((k) => k.level === 1) && this.tips === 0) {
      this.tips++;
      return this.announce(say.opening());
    }
    const vacant = kingdoms.find((k) => !this.state.courts[k.id]?.length);
    const rising = kingdoms.find((k) => k.level < MAX_LEVEL && k.points >= LEVEL_POINTS[k.level] * 0.8);
    // the three tips that ask for likes, shares or gifts stay unsaid when the panel says so
    const options = [
      this.asking && say.howTo(),
      this.asking && vacant && say.vacant(this.title(vacant.id)),
      this.asking && rising && say.rising(this.title(rising.id)),
      kingdoms.some((k) => k.level < R.WAR_LEVEL) ? say.sheltered() : undefined,
    ].filter((text): text is string => Boolean(text));
    if (options.length) this.announce(options[this.tips++ % options.length]);
  }

  /** Trade, people and income grow on their own, faster the more developed the state is. */
  private prosper(k: Kingdom, dt: number): void {
    const step = (k.level * dt) / 60;
    const trade = R.PROSPERITY.trade * step;
    k.population += R.PROSPERITY.population * step;
    k.trade += trade;
    // automatic growth does not count towards the trade tournament
    if (this.state.tournament.type === 'trade') this.state.tournament.base[k.id] += trade;

    const income = R.PROSPERITY.gold * step + R.PROSPERITY.goldPerTrade * k.trade * (dt / 60);
    const overlord = k.overlord && this.kingdom(k.overlord);
    const tax = overlord ? income * R.TRIBUTE_SHARE : 0;
    k.resources.gold = Math.min(99_999, k.resources.gold + income - tax);
    if (overlord) overlord.resources.gold = Math.min(99_999, overlord.resources.gold + tax);
  }

  private tickKingdom(k: Kingdom, dt: number, t: number): void {
    const count = (type: BuildingType) => k.buildings.filter((b) => b.type === type && b.progress >= 1).length;
    const boost = t < k.boostUntil ? 1.5 : 1;
    const crowd = 1 + Math.sqrt(Math.min(50, this.members(k.id, t).active)) * 0.07;
    const m = (1 + k.technology * 0.02) * crowd * boost * dt;
    const allied = this.allyOf(k.id, t) ? 1.1 : 1;

    this.produce(k, {
      gold: (0.5 + k.trade * 0.02 + count('market') * 0.8) * m * allied,
      wood: (0.8 + count('lumber') * 1.1) * m,
      stone: (0.6 + count('quarry') * 0.9) * m,
      iron: (0.25 + count('mine') * 0.55) * m,
      food: (1.0 + count('farm') * 1.4) * m,
    });
    k.resources.food = Math.max(0, k.resources.food - k.population * 0.004 * dt);

    const capacity = 80 + count('house') * 28 + k.level * 30;
    if (k.resources.food > 0 && k.population < capacity) k.population = Math.min(capacity, k.population + 0.25 * m);
    k.technology += count('academy') * 0.006 * m;

    for (const b of k.buildings) {
      if (b.progress >= 1) continue;
      b.progress = Math.min(1, b.progress + dt / R.BUILD_SECONDS[b.type]);
      if (b.progress >= 1) this.completeBuilding(k, b);
    }

    if (t >= k.nextAutoBuild) {
      k.nextAutoBuild = t + (R.AUTO_BUILD_SECONDS * 1000 * (0.75 + this.random() * 0.5));
      this.startBuilding(k);
    }
  }

  private advance(k: Kingdom, level: number): void {
    const before = this.title(k.id);
    k.level = level;
    this.emit({ kind: 'levelup', kingdom: k.id, level });
    this.focus(k.id, 4);
    this.announce(lines(this.lang).levelUp(this.title(k.id), stageName(k.id, level)), k.id);
    const after = this.title(k.id);
    if (after !== before) {
      this.announce(lines(this.lang).rank(before, after), k.id);
      this.emit({ kind: 'celebrate', kingdom: k.id, title: 'Yeni unvan' });
    }
  }

  /** Test tool for the admin panel: gives a state exactly the points of its next level. */
  testLevelUp(id: KingdomId): void {
    const k = this.kingdom(id);
    if (!k) throw new Error('Bilinmeyen devlet');
    if (k.level >= MAX_LEVEL) return;
    // the missing buildings start as construction sites, so the build animation can be watched
    while (k.buildings.length < Math.min(R.MAX_BUILDINGS, R.TEST_LEVEL_BUILDINGS[k.level])) {
      const slot = k.buildings.length;
      k.buildings.push({ id: this.state.nextId++, type: R.BUILD_PLAN[slot % R.BUILD_PLAN.length], slot, progress: 0.05 });
    }
    k.points = Math.max(k.points, LEVEL_POINTS[k.level]);
    this.grow(k);
  }

  private startBuilding(k: Kingdom): Building | undefined {
    if (k.buildings.length >= R.MAX_BUILDINGS) return;
    if (k.buildings.filter((b) => b.progress < 1).length >= R.MAX_PARALLEL_BUILDS) return;
    // follow the plan, but fall through to the first thing we can afford
    const offset = k.buildings.length;
    for (let i = 0; i < R.BUILD_PLAN.length; i++) {
      const type = R.BUILD_PLAN[(offset + i) % R.BUILD_PLAN.length];
      const scale = 1 + k.buildings.filter((b) => b.type === type).length * 0.12;
      const cost = Object.entries(R.COSTS[type]) as [keyof Resources, number][];
      if (cost.every(([key, value]) => k.resources[key] >= value * scale)) {
        for (const [key, value] of cost) k.resources[key] -= value * scale;
        const building: Building = { id: this.state.nextId++, type, slot: k.buildings.length, progress: 0 };
        k.buildings.push(building);
        return building;
      }
    }
  }

  private completeBuilding(k: Kingdom, b: Building): void {
    k.built += 1;
    if (b.type === 'market') k.trade += 4;
    if (b.type === 'tower') k.defense += 5;
    if (b.type === 'academy') k.technology += 1;
    if (b.type === 'market' || b.type === 'academy') {
      this.announce(lines(this.lang).built(this.title(k.id), BUILDING_NAMES[b.type]), k.id, true);
      this.focus(k.id, 1);
    } else {
      this.log(lines(this.lang).built(this.title(k.id), BUILDING_NAMES[b.type]), k.id);
    }
  }

  private produce(k: Kingdom, amounts: Partial<Resources>): void {
    const overlord = k.overlord && this.kingdom(k.overlord);
    for (const key of RESOURCE_KEYS) {
      const value = amounts[key];
      if (!value) continue;
      const tax = overlord ? value * R.TRIBUTE_SHARE : 0;
      k.resources[key] = Math.min(99_999, k.resources[key] + value - tax);
      if (overlord) overlord.resources[key] = Math.min(99_999, overlord.resources[key] + tax);
      k.gathered += value;
    }
  }

  /** The ranking score ("güç"): what the viewers have given. */
  private power(k: Kingdom): number {
    return Math.round(k.points);
  }

  private checkLeader(): void {
    const ranked = [...this.state.kingdoms].sort((a, b) => this.power(b) - this.power(a));
    const [first, second] = ranked;
    this.leader ??= first.id;
    if (this.power(first) - this.power(second) < 25) return; // avoid flapping
    if (this.leader && this.leader !== first.id) {
      this.announce(lines(this.lang).leader(this.title(first.id)), first.id);
      this.focus(first.id, 2);
    }
    this.leader = first.id;
  }

  // ---- competition ---------------------------------------------------------

  private metric(k: Kingdom, type: TournamentType): number {
    switch (type) {
      case 'trade': return k.trade;
      case 'construction': return k.built;
      case 'gathering': return k.gathered;
      case 'technology': return k.technology;
    }
  }

  private startTournament(type: TournamentType): void {
    const base = {} as Record<KingdomId, number>;
    for (const k of this.state.kingdoms) base[k.id] = this.metric(k, type);
    this.state.tournament = { type, endsAt: this.now() + R.TOURNAMENT_MS, base };
  }

  private tournamentScores(): Record<KingdomId, number> {
    const { type, base } = this.state.tournament;
    const out = {} as Record<KingdomId, number>;
    for (const k of this.state.kingdoms) {
      const delta = this.metric(k, type) - base[k.id];
      out[k.id] = Math.round((type === 'technology' ? delta * 100 : delta) * 1);
    }
    return out;
  }

  private finishTournament(): void {
    const scores = this.tournamentScores();
    const { type } = this.state.tournament;
    const ranked = [...KINGDOM_IDS].sort((a, b) => scores[b] - scores[a]);
    const winner = ranked[0];
    if (scores[winner] > 0) {
      const k = this.kingdom(winner);
      k.quests += 1;
      k.dayPoints += 3;
      k.seasonPoints += 3;
      this.kingdom(ranked[1]).dayPoints += 1;
      this.kingdom(ranked[1]).seasonPoints += 1;
      this.emit({ kind: 'celebrate', kingdom: winner, title: `${TOURNAMENT_TITLES[type]} şampiyonu` });
      this.focus(winner, 5);
      this.announce(lines(this.lang).tournamentWin(this.title(winner), TOURNAMENT_TITLES[type]), winner);
    }
    const next = TOURNAMENT_ORDER[(TOURNAMENT_ORDER.indexOf(type) + 1) % TOURNAMENT_ORDER.length];
    this.startTournament(next);
    this.log(lines(this.lang).tournamentStart(TOURNAMENT_TITLES[next]));
  }

  /** Admin / testing: end the current tournament now. */
  endTournament(): void {
    this.finishTournament();
  }

  /** How the running month stands: what is written into the record when it ends. */
  monthRecord(): SeasonRecord {
    const land = landShares(this.war.claims().map((c) => ({ ...c, radius: c.radius + borderSpread(this.kingdom(c.kingdom).points) })));
    const honour = (c: Commander) => ({ nickname: c.nickname, coins: c.coins });
    const states = [...this.state.kingdoms]
      .sort((a, b) => this.power(b) - this.power(a) || land[b.id] - land[a.id])
      .map((k) => {
        const castles = this.war.castles(k.id);
        const king = this.seated(k.id, 'king')[0];
        return {
          id: k.id,
          title: this.title(k.id),
          level: k.level,
          points: this.power(k),
          land: land[k.id],
          castles: castles.filter((c) => isCastle(c.garrisons) && !c.palace).length,
          palaces: castles.filter((c) => c.palace).length + (k.level >= PALACE_LEVEL && !k.landless ? 1 : 0),
          people: Math.ceil(k.folk ?? 0),
          ruler: king && { ...honour(king), title: rulerTitle(k.id, k.level) },
          viziers: this.seated(k.id, 'vizier').map(honour),
        };
      });
    return { season: this.state.season.number, month: this.state.season.month!, states };
  }

  /** The past months, newest first. */
  records(): SeasonRecord[] {
    return this.state.records ?? [];
  }

  /** A game started afresh keeps the months already played. */
  keepRecords(records: SeasonRecord[]): void {
    this.state.records = records;
  }

  private tickCalendar(t: number): void {
    const season = this.state.season;
    const today = dateKey(t);
    if (today === season.date) return;
    const champion = [...this.state.kingdoms].sort((a, b) => b.dayPoints - a.dayPoints || this.power(b) - this.power(a))[0];
    champion.seasonPoints += 5;
    this.announce(lines(this.lang).daily(this.title(champion.id)), champion.id);
    this.emit({ kind: 'celebrate', kingdom: champion.id, title: 'Günün şampiyonu' });
    for (const k of this.state.kingdoms) k.dayPoints = 0;
    season.date = today;
    this.forgetLurkers(t);
    // only forwards: a computer clock set back must not wipe the running month
    if (today.slice(0, 7) > season.month!) this.endMonth(t);
  }

  /**
   * A viewer who only looked in (no state, no gift, nothing earned) need not be kept: the save would
   * otherwise grow with every passer-by of every stream.
   */
  private forgetLurkers(t: number): void {
    const idle = (p: Player) =>
      !p.kingdom && !p.gifts && !p.followed && !p.xp && !p.achievements.length && t - p.lastSeen > R.LURKER_KEPT_MS;
    const gone = this.state.players.filter(idle);
    if (!gone.length) return;
    for (const p of gone) this.players.delete(p.id);
    this.state.players = this.state.players.filter((p) => this.players.has(p.id));
  }

  /**
   * The month is over: its emperor, rulers, viziers and lands go into the record and every state
   * starts again. Players keep their experience and achievements; thrones, gifts and the choice of
   * a country belong to the month.
   */
  private endMonth(t: number): void {
    const record = this.monthRecord();
    this.onMonthEnd?.(this.serialize(), record);
    (this.state.records ??= []).unshift(record);
    const champion = record.states[0]!.id;
    this.announce(lines(this.lang).season(this.title(champion)), champion);
    this.emit({ kind: 'celebrate', kingdom: champion, title: 'Ayın şampiyonu' });
    this.state.kingdoms = this.freshState().kingdoms;
    this.state.castles = [];
    this.state.wars = [];
    this.state.guests = [];
    this.state.lands = [];
    this.state.courts = {};
    this.state.alliances = [];
    for (const p of this.players.values()) {
      Object.assign(p, { kingdom: undefined, chosen: false, citizen: false, castle: undefined, coins: 0, effort: 0, coinsAt: 0, beylikCoins: 0 });
    }
    this.quest = null;
    this.state.season = { number: record.season + 1, startedAt: t, month: dateKey(t).slice(0, 7), date: dateKey(t) };
    this.startTournament('trade');
  }

  private tickQuest(t: number): void {
    if (this.quest && t >= this.quest.endsAt) this.quest = null;
    if (this.quest || t < this.nextQuestCheck) return;
    this.nextQuestCheck = t + R.QUEST_CHECK_MS;
    const ranked = [...this.state.kingdoms].sort((a, b) => this.power(a) - this.power(b));
    const [weakest, strongest] = [ranked[0], ranked[ranked.length - 1]];
    if (this.power(weakest) < this.power(strongest) * R.QUEST_TRIGGER_RATIO) {
      this.quest = { kingdom: weakest.id, contributors: new Set(), endsAt: t + R.QUEST_MS };
      this.announce(lines(this.lang).quest(this.title(weakest.id)), weakest.id);
    }
  }

  private questContribution(player: Player, kingdom: KingdomId): void {
    const quest = this.quest;
    if (!quest || quest.kingdom !== kingdom) return;
    quest.contributors.add(player.id);
    if (quest.contributors.size < R.QUEST_GOAL) return;
    const k = this.kingdom(kingdom);
    this.produce(k, { gold: 300, wood: 300, stone: 200, iron: 100, food: 300 });
    k.boostUntil = this.now() + R.BOOST_MS;
    k.quests += 1;
    this.quest = null;
    this.announce(lines(this.lang).questDone(this.title(kingdom)), kingdom, true);
    this.emit({ kind: 'celebrate', kingdom, title: 'Toparlanma görevi tamamlandı' });
  }

  // ---- environment ---------------------------------------------------------

  private rollWeather(t: number): void {
    const roll = this.random();
    const current: Weather = roll < 0.56 ? 'clear' : roll < 0.72 ? 'cloudy' : roll < 0.83 ? 'rain' : roll < 0.92 ? 'fog' : 'sandstorm';
    const seconds = current === 'clear' || current === 'cloudy' ? 120 + this.random() * 90 : 40 + this.random() * 35;
    this.weather = { current, until: t + seconds * 1000, forced: false };
  }

  setWeather(weather: Weather): void {
    this.weather = { current: weather, until: this.now() + 90_000, forced: true };
  }

  // ---- players -------------------------------------------------------------

  private touch(user: LiveUser, t: number): Player {
    let player = this.players.get(user.userId);
    if (!player) {
      player = {
        id: user.userId,
        uniqueId: user.uniqueId,
        nickname: safeName(user.nickname || user.uniqueId, this.words),
        avatarUrl: user.avatarUrl,
        xp: 0,
        builds: 0,
        trades: 0,
        defenses: 0,
        likes: 0,
        gifts: 0,
        citizen: false,
        coins: 0,
        coinsAt: 0,
        beylikCoins: 0,
        followed: false,
        achievements: [],
        firstSeen: t,
        lastSeen: t,
        chosen: false,
      };
      this.players.set(player.id, player);
      this.state.players.push(player);
    } else {
      if (new Date(t).toDateString() !== new Date(player.lastSeen).toDateString()) {
        this.achieve(player, 'Sadık Yurttaş');
        this.card(player, `Tekrar hoş geldin ${player.nickname}!`, [
          player.kingdom ? this.title(player.kingdom) : 'Devletini seç',
          `Seviye ${playerLevel(player.xp)}`,
        ]);
      }
      player.nickname = safeName(user.nickname || user.uniqueId, this.words);
      player.avatarUrl = user.avatarUrl ?? player.avatarUrl;
      player.lastSeen = t;
    }
    return player;
  }

  private grant(player: Player, xp: number): void {
    const before = playerLevel(player.xp);
    player.xp += xp;
    const after = playerLevel(player.xp);
    if (after > before && after % 5 === 0) this.log(`${player.nickname} ${after}. seviyeye ulaştı`, player.kingdom);
  }

  private achieve(player: Player, title: string): void {
    if (player.achievements.includes(title)) return;
    player.achievements.push(title);
    this.log(`${player.nickname} "${title}" başarısını kazandı`, player.kingdom);
  }

  private members(kingdom: KingdomId, t: number): { total: number; active: number } {
    let total = 0;
    let active = 0;
    for (const p of this.players.values()) {
      if (p.kingdom !== kingdom || !p.citizen) continue;
      total++;
      if (t - p.lastSeen < R.ACTIVE_WINDOW_MS) active++;
    }
    return { total, active };
  }

  private smallestKingdom(): KingdomId {
    const t = this.now();
    const sizes = KINGDOM_IDS.map((id) => ({ id, ...this.members(id, t), power: this.power(this.kingdom(id)) }));
    sizes.sort((a, b) => a.active - b.active || a.total - b.total || a.power - b.power);
    return sizes[0].id;
  }

  // ---- helpers -------------------------------------------------------------

  /** The state's name at its current rank. */
  private title(id: KingdomId): string {
    return kingdomTitle(id, this.kingdom(id).level);
  }

  private kingdom(id: KingdomId): Kingdom {
    return this.state.kingdoms.find((k) => k.id === id)!;
  }

  private allyOf(id: KingdomId, t: number): KingdomId | undefined {
    const found = this.state.alliances.find((a) => a.endsAt > t && (a.a === id || a.b === id));
    return found && (found.a === id ? found.b : found.a);
  }

  private ready(key: string, ms: number, t: number): boolean {
    if (t < (this.cooldowns.get(key) ?? 0)) return false;
    this.cooldowns.set(key, t + ms);
    if (this.cooldowns.size > 20_000) this.cooldowns.clear();
    return true;
  }

  private publicUser(p: Player): LiveUser {
    return { userId: p.id, uniqueId: p.uniqueId, nickname: p.nickname, avatarUrl: p.avatarUrl };
  }

  /** Saves from older versions of the game: empty armies, no castles, no points yet. */
  /** No clock ran while the server was off: everything under way moves on by as long. */
  private resume(state: EngineState): void {
    const gap = this.now() - (state.savedAt ?? this.now());
    if (gap < R.RESUME_AFTER_MS) return;
    for (const k of state.kingdoms) {
      for (const key of ['supportedAt', 'boostUntil', 'nextAutoBuild', 'tributeUntil', 'shieldUntil', 'helpUntil'] as const) k[key] += gap;
      if (k.ruin) k.ruin.until += gap;
    }
    for (const c of state.castles) if (c.tribute) c.tribute.next += gap;
    for (const war of state.wars) {
      war.startedAt += gap;
      war.arrivesAt += gap;
      if (war.nextCall !== undefined) war.nextCall += gap;
      for (const convoy of war.convoys ?? []) {
        convoy.startedAt += gap;
        convoy.arrivesAt += gap;
      }
    }
    state.tournament.endsAt += gap;
    if (state.warHour) {
      if (state.warHour.until) state.warHour.until += gap;
      if (state.warHour.next) state.warHour.next += gap;
    }
    if (state.likeGoal) {
      state.likeGoal.since += gap;
      state.likeGoal.checked += gap;
    }
    for (const alliance of state.alliances) alliance.endsAt += gap;
    state.savedAt = this.now();
  }

  private migrate(state: EngineState): void {
    // saves from when a season lasted a week: the running one becomes the month it was last saved in
    state.season.month ??= dateKey(state.savedAt ?? this.now()).slice(0, 7);
    state.season.date ??= dateKey(this.now());
    state.castles ??= [];
    state.wars ??= [];
    state.guests ??= [];
    const old = state as EngineState & { garrisons?: { kingdom: KingdomId; army?: Army }[] };
    dropRetiredStates(state);
    // states that did not exist when the game was saved start as new principalities
    KINGDOM_IDS.forEach((id, i) => {
      if (state.kingdoms.some((k) => k.id === id)) return;
      this.arrived.push(id);
      state.kingdoms.push(this.freshKingdom(id, i));
      state.tournament.base[id] = 10;
      if (state.courts) state.courts[id] = seatCourt(state.players, id, [], this.now());
    });
    state.kingdoms.sort((a, b) => KINGDOM_IDS.indexOf(a.id) - KINGDOM_IDS.indexOf(b.id));
    for (const k of state.kingdoms) {
      k.army = upgradeArmy(k.army);
      k.wallDamage ??= 0;
      k.shieldUntil ??= 0;
      k.annexed ??= false;
      k.tributeUntil ??= 0;
      k.helpUntil ??= 0;
      if (k.folk === undefined && k.points > 0) k.folk = 1000;
      if (k.target && 'garrison' in k.target) k.target = undefined;
    }
    for (const c of state.castles) {
      // a principality saved before castles were named after their givers: its bey raised it
      if (c.bey) c.givers ??= { [c.bey]: 1 };
      c.army = upgradeArmy(c.army);
      // a post has at least the garrison that founded it
      c.garrisons = Math.max(1, c.garrisons);
      if (c.tribute) {
        c.tribute.folk ??= R.CASTLE_FOLK;
        c.tribute.next ??= this.now() + R.CASTLE_FOLK_LOSS_MS;
      }
    }
    // the old forts are gone: their soldiers come home, as do armies that marched by the old rules
    for (const fort of old.garrisons ?? []) {
      const k = state.kingdoms.find((other) => other.id === fort.kingdom);
      if (!k) continue;
      const army = upgradeArmy(fort.army);
      for (const unit of UNIT_KINDS) k.army[unit] += army[unit];
    }
    delete old.garrisons;
    state.wars = state.wars.filter((w) => {
      w.army = upgradeArmy(w.army);
      if (w.to) return true;
      const k = state.kingdoms.find((other) => other.id === w.attacker);
      if (k) for (const unit of UNIT_KINDS) k.army[unit] += w.army[unit];
      return false;
    });
    for (const w of state.wars) for (const c of w.convoys ?? []) c.to ??= w.to;
    // cannons became few and heavy: what was 75,000 to a gift is 500 now
    if ((state.version ?? 1) < 2) {
      const armies = [
        ...state.kingdoms.map((k) => k.army),
        ...state.castles.map((c) => c.army),
        ...state.wars.flatMap((w) => [w.army, ...(w.convoys ?? []).map((c) => c.army)]),
      ];
      for (const army of armies) army.cannon = Math.ceil((army.cannon ?? 0) / 150);
      for (const w of state.wars) {
        w.initial = armyStrength(w.army);
        w.peak = undefined;
      }
      state.version = 2;
    }
    for (const k of state.kingdoms) {
      // a state that fought before points existed is credited with the army it has
      const held = state.castles.filter((c) => c.kingdom === k.id).reduce((sum, c) => sum + armyStrength(c.army), 0);
      k.points ??= Math.round(armyStrength(k.army) + held);
      k.granted ??= { garrisons: 0 };
      k.likePoints ??= 0;
      k.likes ??= 0;
      k.likeMarks ??= 0;
      k.soldierMarks ??= 0;
      k.supportedAt ??= this.now();
      k.treasury ??= 0;
      k.level = Math.max(levelFor(k.points), k.empire ? PALACE_LEVEL : 1);
      const legacy = k as Kingdom & { growth?: number; levelClock?: number; lostReach?: number };
      delete legacy.growth;
      delete legacy.levelClock;
      delete legacy.lostReach;
    }
    for (const p of state.players) {
      p.coins ??= 0;
      p.beylikCoins ??= 0;
      // saves from before the choice became final: whoever has a state keeps it
      p.chosen ??= Boolean(p.kingdom);
      p.coinsAt ??= p.firstSeen;
      p.citizen ??= Boolean(p.kingdom);
      delete (p as Player & { garrison?: string }).garrison;
    }
    if (!state.courts) {
      state.courts = {};
      for (const id of KINGDOM_IDS) state.courts[id] = seatCourt(state.players, id, [], this.now());
    }
    this.resume(state);
  }

  private warHost(): WarHost {
    return {
      lang: this.lang,
      stats: () => this.stats,
      now: () => this.now(),
      warState: () => this.state,
      kingdom: (id) => this.kingdom(id),
      court: (id) => this.state.courts[id] ?? [],
      player: (id) => this.players.get(id),
      nextId: () => this.state.nextId++,
      allyOf: (id) => this.allyOf(id, this.now()),
      publicUser: (p) => this.publicUser(p),
      title: (id) => this.title(id),
      emit: (fx) => this.emit(fx),
      announce: (text, kingdom, minor) => this.announce(text, kingdom, minor),
      log: (text, kingdom) => this.log(text, kingdom),
      focus: (kingdom, priority) => this.focus(kingdom, priority),
      card: (player, title, body) => this.card(player, title, body),
      celebrate: (kingdom, title, points) => {
        const k = this.kingdom(kingdom);
        k.dayPoints += points;
        k.seasonPoints += points;
        this.emit({ kind: 'celebrate', kingdom, title });
      },
      ready: (key, ms) => this.ready(key, ms, this.now()),
      crown: (id) => {
        const k = this.kingdom(id);
        k.empire = true;
        if (k.level < PALACE_LEVEL) this.advance(k, PALACE_LEVEL);
      },
      beyLost: (bey, castle, winner) => {
        const player = this.players.get(bey);
        if (!player) return;
        if (player.castle === castleCode(castle)) player.castle = undefined;
        this.announce(lines(this.lang).beylikLost(beylikName(player.nickname, castle.kingdom), this.title(winner)), winner);
      },
    };
  }

  /** "kurdistan" or "!kurdistan". */
  private parseTarget(argument: string): Target | undefined {
    const kingdom = parseKingdom(argument.replace(/^!/, ''));
    return kingdom && { kingdom };
  }

  private emit(fx: DistributiveOmit<Fx, 'id' | 'ts'>): void {
    const full = { ...fx, id: this.state.nextId++, ts: this.now() } as Fx;
    for (const listener of this.listeners) listener(full);
  }

  private card(player: Player, title: string, body: string[]): void {
    this.emit({ kind: 'card', title, lines: body, user: this.publicUser(player), kingdom: player.kingdom });
  }

  private focus(kingdom: KingdomId, priority: number): void {
    this.emit({ kind: 'focus', kingdom, priority });
  }

  private log(text: string, kingdom?: KingdomId): void {
    this.feed.unshift({ id: this.state.nextId++, ts: this.now(), text, kingdom });
    this.feed.length = Math.min(this.feed.length, 12);
  }

  private announce(text: string, kingdom?: KingdomId, minor?: boolean): void {
    this.log(text, kingdom);
    this.emit({ kind: 'announce', text, kingdom, minor });
  }

  private freshKingdom(id: KingdomId, i: number): Kingdom {
    return {
      id,
      resources: { ...R.START },
      population: 60,
      technology: 1,
      trade: 10,
      defense: 10,
      level: 1,
      points: 0,
      likePoints: 0,
      likes: 0,
      likeMarks: 0,
      soldierMarks: 0,
      treasury: 0,
      granted: { garrisons: 0 },
      supportedAt: this.now(),
      buildings: [],
      seasonPoints: 0,
      dayPoints: 0,
      quests: 0,
      gathered: 0,
      built: 0,
      boostUntil: 0,
      nextAutoBuild: this.now() + 4000 + i * 3500,
      army: emptyArmy(),
      wallDamage: 0,
      annexed: false,
      tributeUntil: 0,
      shieldUntil: 0,
      helpUntil: 0,
    };
  }

  private freshState(): EngineState {
    const t = this.now();
    const kingdoms: Kingdom[] = KINGDOM_IDS.map((id, i) => this.freshKingdom(id, i));
    const base = Object.fromEntries(KINGDOM_IDS.map((id) => [id, 10])) as Record<KingdomId, number>;
    return {
      version: 2,
      kingdoms,
      players: [],
      season: { number: 1, startedAt: t, month: dateKey(t).slice(0, 7), date: dateKey(t) },
      tournament: { type: 'trade', endsAt: t + R.TOURNAMENT_MS, base },
      alliances: [],
      courts: {},
      castles: [],
      wars: [],
      lands: [],
      totalLikes: 0,
      nextId: 1,
    };
  }

  // ---- output --------------------------------------------------------------

  private calendar(number: number, t: number): Snapshot['season'] {
    const d = new Date(t);
    return {
      number,
      month: this.state.season.month!,
      day: d.getDate(),
      days: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
      dayEndsAt: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(),
    };
  }

  serialize(): EngineState {
    this.state.savedAt = this.now();
    return this.state;
  }

  // ---- banned viewers ------------------------------------------------------

  banned(): BannedViewer[] {
    return this.state.banned ?? [];
  }

  /** Lets a viewer back in; they start as a newcomer. */
  unban(id: string): void {
    this.state.banned = this.banned().filter((b) => b.id !== id);
  }

  /** A game started afresh, or brought back from a copy, keeps them out. */
  keepBans(banned: BannedViewer[]): void {
    this.state.banned = banned;
    for (const b of banned) this.remove(b.id, this.now());
  }

  /** The operator puts a viewer out by hand. */
  block(id: string, nickname?: string): void {
    if (!id || this.banned().some((b) => b.id === id)) return;
    const player = this.players.get(id);
    const name = player?.nickname ?? nickname ?? id;
    this.shutOut({ userId: id, uniqueId: player?.uniqueId ?? id, nickname: name }, 'panelden engellendi', this.now());
  }

  /** Words the operator keeps off the screen: names holding them are hidden, those already kept too. */
  setBlockedWords(words: string[]): void {
    this.words = words;
    for (const p of this.players.values()) if (p.nickname !== HIDDEN_NAME) p.nickname = safeName(p.nickname, words);
  }

  /** The players, the biggest givers first, or those whose name holds what was searched for. */
  roster(query = '', limit = 50): RosterRow[] {
    const wanted = fold(query.trim()).replace(/^@/, '');
    return [...this.players.values()]
      .filter((p) => !wanted || fold(p.nickname).includes(wanted) || fold(p.uniqueId).includes(wanted))
      .sort((a, b) => b.coins - a.coins || b.xp - a.xp || b.lastSeen - a.lastSeen)
      .slice(0, limit)
      .map((p) => this.row(p));
  }

  private row(p: Player): RosterRow {
    return {
      id: p.id,
      nickname: p.nickname,
      uniqueId: p.uniqueId,
      kingdom: p.kingdom,
      rank: this.rank(p),
      level: playerLevel(p.xp),
      coins: p.coins,
      likes: p.likes,
      lastSeen: p.lastSeen,
    };
  }

  /** One player in full, for the panel. */
  profile(id: string): PlayerProfile | undefined {
    const p = this.players.get(id);
    if (!p) return undefined;
    return {
      ...this.row(p),
      xp: p.xp,
      gifts: p.gifts,
      firstSeen: p.firstSeen,
      achievements: [...p.achievements],
      followed: p.followed,
      castles: this.state.castles.filter((c) => c.bey === id).map(castleCode),
    };
  }

  /** The operator's own line on the screen; `read`: the host says it too. */
  notice(text: string, read: boolean): void {
    this.announce(`📣 ${text}`, undefined, !read);
  }

  /** Out of the game: their seat at court and their name on castles pass to others. */
  private ban(user: LiveUser, written: string, t: number): void {
    this.shutOut(user, written, t);
    // said without a name, so that nothing they wrote gets onto the screen
    if (this.ready('ban-news', 60_000, t)) this.announce(lines(this.lang).banned(), undefined, true);
  }

  private shutOut(user: LiveUser, written: string, t: number): void {
    (this.state.banned ??= []).unshift({ id: user.userId, nickname: safeName(user.nickname || user.uniqueId, this.words), text: written.slice(0, 80), at: t });
    this.remove(user.userId, t);
  }

  private remove(id: string, t: number): void {
    const player = this.players.get(id);
    if (player) {
      this.players.delete(player.id);
      this.state.players.splice(this.state.players.findIndex((p) => p.id === player.id), 1);
      this.newcomers = this.newcomers.filter((name) => name !== player.nickname);
      this.followers = this.followers.filter((name) => name !== player.nickname);
      this.war.forget(player.id);
      for (const id of KINGDOM_IDS) if (this.state.courts[id]?.some((s) => s.id === player.id)) this.reseat(id, t);
    }
  }

  getPlayer(id: string): Readonly<Player> | undefined {
    return this.players.get(id);
  }

  /** The panel changes what soldiers cost; without a list the standard prices come back. */
  setPrices(rows?: unknown): PriceRow[] {
    this.prices = R.priceTable(rows);
    return this.prices;
  }

  priceRows(): PriceRow[] {
    return this.prices;
  }

  /** The panel changes how hard soldiers strike, at once, in the sieges under way too. */
  setStats(input?: unknown): UnitStats {
    this.stats = R.unitStats(input);
    return this.stats;
  }

  unitStats(): UnitStats {
    return this.stats;
  }

  snapshot(): Snapshot {
    const t = this.now();
    const kingdoms: KingdomSnapshot[] = this.state.kingdoms.map((k) => {
      const m = this.members(k.id, t);
      return {
        id: k.id,
        level: k.level,
        power: this.power(k),
        treasury: k.treasury,
        guests: this.war.abroad(k.id),
        nextAt: LEVEL_POINTS[k.level],
        soldiers: Math.round(this.war.totalStrength(k.id)),
        members: m.total,
        activeMembers: m.active,
        resources: Object.fromEntries(RESOURCE_KEYS.map((key) => [key, Math.floor(k.resources[key])])) as Resources,
        population: Math.floor(k.population),
        technology: Math.floor(k.technology),
        trade: Math.floor(k.trade),
        defense: Math.floor(k.defense),
        seasonPoints: k.seasonPoints,
        boosted: t < k.boostUntil,
        buildings: k.buildings.map((b) => ({ ...b })),
        army: wholeArmy(k.army),
        castles: this.war.castles(k.id),
        king: this.seated(k.id, 'king')[0],
        viziers: this.seated(k.id, 'vizier'),
        serasker: this.seated(k.id, 'serasker')[0],
        commanders: this.seated(k.id, 'commander'),
        walls: Math.max(0, 1 - k.wallDamage / this.war.capitalWallMax(k)),
        overlord: k.overlord,
        annexed: k.annexed,
        seat: k.seat,
        landless: k.landless,
        folk: Math.ceil(k.folk ?? 0),
        ruin: k.ruin && { x: k.ruin.x, z: k.ruin.z, until: k.ruin.until },
        city: this.war.cityOf(k.id),
        abandoned: this.now() - k.supportedAt >= R.ABANDON_MS,
        freeAt: k.freeAt,
        tributeUntil: k.tributeUntil,
        helpUntil: k.helpUntil,
        shieldUntil: k.shieldUntil,
        target: k.target,
      };
    });
    const topPlayers: PlayerSummary[] = [...this.players.values()]
      .filter((p) => p.xp > 0)
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 5)
      .map((p) => ({ id: p.id, nickname: p.nickname, avatarUrl: p.avatarUrl, kingdom: p.kingdom, level: playerLevel(p.xp), xp: Math.floor(p.xp) }));
    const { season, tournament } = this.state;
    return {
      serverTime: t,
      season: this.calendar(season.number, t),
      tournament: { type: tournament.type, title: TOURNAMENT_TITLES[tournament.type], endsAt: tournament.endsAt, scores: this.tournamentScores() },
      quest: this.quest && { kingdom: this.quest.kingdom, progress: this.quest.contributors.size, goal: R.QUEST_GOAL, endsAt: this.quest.endsAt },
      alliances: this.state.alliances,
      env: { timeOfDay: (0.36 + (t - this.startedAt) / R.DAY_CYCLE_MS) % 1, weather: this.weather.current },
      kingdoms,
      wars: this.war.snapshot(),
      lands: this.war.lands().map(({ kingdom, x, z, radius }) => ({ kingdom, x, z, radius })),
      prices: this.prices,
      units: this.stats,
      leader: this.leader ?? KINGDOM_IDS[0],
      topPlayers,
      feed: this.feed.slice(0, 6),
      totals: { players: this.players.size, likes: this.state.totalLikes },
      warHour: this.fighting(t) ? { until: this.state.warHour!.until } : this.state.warHour?.next ? { next: this.state.warHour.next } : undefined,
      likeGoal: { count: this.state.likeGoal?.count ?? 0, target: this.state.likeGoal?.target ?? R.LIKE_GOAL_MIN, soldiers: R.LIKE_GOAL_SOLDIERS },
    };
  }
}

/** Saves from before unit types held only foot and horse. */
function upgradeArmy(army: (Partial<Army> & { infantry?: number; cavalry?: number }) | undefined): Army {
  const { infantry, ...rest } = army ?? {};
  if (infantry === undefined) return armyOf(rest);
  return armyOf({ soldier: infantry, heavy: rest.cavalry ?? 0 });
}

/** Words (already folded to plain letters) that name a state besides its own id. */
const KINGDOM_ALIASES: Record<string, KingdomId> = {
  turkiye: 'turk', turkler: 'turk', iraq: 'irak', kurd: 'kurdistan', kurtler: 'kurdistan',
  ruslar: 'rus', rusya: 'rus', polonya: 'lehistan', lehler: 'lehistan', almanlar: 'alman', almanya: 'alman',
  fransiz: 'fransa', fransizlar: 'fransa', ingilizler: 'ingiliz', ingiltere: 'ingiliz', araplar: 'arap', emevi: 'arap',
};

export function parseKingdom(word: string): KingdomId | undefined {
  // only the list's own words: "constructor" is a word a viewer may type, not a state
  return KINGDOM_IDS.find((k) => k === word) ?? (Object.hasOwn(KINGDOM_ALIASES, word) ? KINGDOM_ALIASES[word] : undefined);
}
