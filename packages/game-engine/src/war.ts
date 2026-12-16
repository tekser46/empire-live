/** Armies, castles, marches, sieges, tribute, conquest and allied help. */
import {
  CASTLE_GARRISONS,
  GARRISON_POINTS,
  KINGDOMS,
  KINGDOM_IDS,
  UNITS,
  UNIT_KINDS,
  WORLD,
  armyCount,
  armyOf,
  armyStrength,
  attackPower,
  CANNONS_PER_BREACH,
  WALL_BREACHES,
  SIEGE_DEPLOY_SECONDS,
  defencePower,
  siegePower,
  capitalClaim,
  capitalPoint,
  castleClaim,
  claimant,
  emptyArmy,
  fortName,
  genitive,
  isCastle,
  landRoute,
  routeLength,
  type Army,
  type Castle,
  type Convoy,
  type Claim,
  type Fx,
  type KingdomId,
  type LiveUser,
  type MapPoint,
  type UnitStats,
  type WarKind,
  type WarSnapshot,
} from '@empire/shared';
import { lines, type Language } from './announcer';
import { fold } from './moderation';
import * as R from './rules';
import type { CourtSeat, Kingdom, Player } from './state';

export { emptyArmy };

/** the calendar day the stream is on, and the moment it ends */
const dayOf = (t: number) => new Date(t).toDateString();
const midnightAfter = (t: number) => new Date(t).setHours(24, 0, 0, 0);

export interface CastleState {
  id: number;
  kingdom: KingdomId;
  /** order among its state's castles */
  n: number;
  /** the historical town it stands in */
  name?: string;
  x: number;
  z: number;
  garrisons: number;
  army: Army;
  wallDamage: number;
  /** taken from another state: enough of these make an empire */
  won?: boolean;
  /** the viewer the castle is named after: whoever raised the most garrisons for it */
  bey?: string;
  /** garrisons each viewer's gifts raised here */
  givers?: Record<string, number>;
  /** a second palace, raised by a conqueror where the fallen one stood */
  palace?: boolean;
  /** lost in a war: it stays its state's castle but pays the winner until the state has grown again */
  tribute?: { to: KingdomId; freeAt: number; folk: number; next: number };
}

export interface War {
  id: number;
  kind: WarKind;
  attacker: KingdomId;
  target: KingdomId;
  /** set on an ally's army: the kingdom whose campaign it joined */
  support?: KingdomId;
  /** a war between principalities */
  tent?: boolean;
  /** the castle being marched on; without it the army is bound for the capital */
  castle?: number;
  /** the war camp of a big offensive */
  camp?: MapPoint;
  /** its army has all arrived at the camp */
  assembled?: boolean;
  phase: 'muster' | 'march' | 'battle';
  startedAt: number;
  arrivesAt: number;
  army: Army;
  initial: number;
  from: MapPoint[];
  to: MapPoint;
  /** reinforcements on their way to this army or to those it attacks */
  convoys?: Convoy[];
  /** the most each side has had at the walls: it sets how fast that side can be worn down */
  peak?: { attack: number; defence: number };
  /** the walls have been reported down */
  breached?: boolean;
  /** when the host speaks of the siege next, and which of its lines is next */
  nextCall?: number;
  calls?: number;
}

export interface Target {
  kingdom: KingdomId;
  conquest?: boolean;
}

/** A homeland nobody came forward to save: held whole by `kingdom`, once `from`'s. */
export interface Land extends Claim {
  from: KingdomId;
}

/** An ally's army standing guard where it came to help; it goes home when the danger has passed. */
export interface Guest {
  from: KingdomId;
  at: KingdomId;
  /** the castle it guards; without it the capital */
  castle?: number;
  army: Army;
}

export interface WarState {
  castles: CastleState[];
  wars: War[];
  lands?: Land[];
  guests?: Guest[];
}

/** What the war rules need from the engine. */
export interface WarHost {
  now(): number;
  lang: Language;
  /** attack and defence of each kind of soldier, as the panel set them */
  stats(): UnitStats;
  warState(): WarState;
  kingdom(id: KingdomId): Kingdom;
  court(id: KingdomId): CourtSeat[];
  player(id: string): Player | undefined;
  nextId(): number;
  allyOf(id: KingdomId): KingdomId | undefined;
  publicUser(p: Player): LiveUser;
  title(id: KingdomId): string;
  emit(fx: DistributiveOmit<Fx, 'id' | 'ts'>): void;
  announce(text: string, kingdom?: KingdomId, minor?: boolean): void;
  log(text: string, kingdom?: KingdomId): void;
  focus(kingdom: KingdomId, priority: number): void;
  card(player: Player, title: string, body: string[]): void;
  celebrate(kingdom: KingdomId, title: string, seasonPoints: number): void;
  ready(key: string, ms: number): boolean;
  /** a viewer's principality is about to fall to another state */
  beyLost(bey: string, castle: CastleState, winner: KingdomId): void;
  /** a state has taken enough land to call itself an empire */
  crown(id: KingdomId): void;
}

export type DistributiveOmit<T, K extends keyof any> = T extends unknown ? Omit<T, K> : never;

/** What a castle is called: the town it stands in. */
export const castleCode = (c: CastleState): string => c.name ?? `K${c.n}`;
/** A town's name as a viewer might type it: no capitals, accents or punctuation. */
export const plainName = (text: string): string =>
  fold(text).normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** The town at (or nearest to) a place on the map. */
function townAt(at: MapPoint): string {
  const sites = WORLD.castleSites as MapPoint[];
  let best = 0;
  for (let i = 1; i < sites.length; i++) if (distance(sites[i], at) < distance(sites[best], at)) best = i;
  return WORLD.castleNames[best];
}
const pointOfCastle = (c: CastleState): MapPoint => [c.x, c.z];
const distance = (a: MapPoint, b: MapPoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function addArmy(into: Army, more: Army): void {
  for (const unit of UNIT_KINDS) into[unit] += more[unit];
}

/** Moves a share of one army into another; says whether anybody went. */
function transfer(from: Army, into: Army, share: number): boolean {
  let moved = false;
  for (const unit of UNIT_KINDS) {
    const count = share >= 1 ? from[unit] : Math.floor(from[unit] * share);
    if (count <= 0) continue;
    from[unit] -= count;
    into[unit] += count;
    moved = true;
  }
  return moved;
}

/** Several armies seen as one, for who faces whom. */
function together(armies: Army[]): Army {
  const all = armyOf({});
  for (const army of armies) addArmy(all, army);
  return all;
}

/** Removes `loss` strength points, spread evenly over every kind of troop. */
function bleed(army: Army, loss: number): void {
  const total = armyStrength(army);
  if (total <= 0) return;
  const keep = total - loss < 0.5 ? 0 : 1 - loss / total;
  for (const unit of UNIT_KINDS) army[unit] *= keep;
}

/** An army on its way back from helping an ally: it no longer counts as out on campaign. */
const homeward = (w: War): boolean => w.kind === 'relief' && w.attacker === w.target;

export const wholeArmy = (a: Army): Army => armyOf(Object.fromEntries(UNIT_KINDS.map((unit) => [unit, Math.max(0, Math.ceil(a[unit] - 1e-6))])));

export class Warfare {
  constructor(private readonly host: WarHost) {}

  /** when the bound states next pay their soldiers (not saved: after a restart the first payment is at once) */
  private nextLevy = 0;

  // ---- queries ---------------------------------------------------------------

  castlesOf(id: KingdomId): CastleState[] {
    return this.host
      .warState()
      .castles.filter((c) => c.kingdom === id)
      .sort((a, b) => a.n - b.n);
  }

  /** A state's castle by the name of its town ("Ankara"); the old "K3" still works. */
  castle(id: KingdomId, code: string): CastleState | undefined {
    const wanted = plainName(code);
    return this.castlesOf(id).find((c) => plainName(castleCode(c)) === wanted || `k${c.n}` === wanted);
  }

  /** The town where a state's palace stands now. */
  cityOf(id: KingdomId): string {
    const seat = this.host.kingdom(id).seat;
    return seat ? townAt(seat) : KINGDOMS[id].capital;
  }

  private byId(id: number | undefined): CastleState | undefined {
    return id === undefined ? undefined : this.host.warState().castles.find((c) => c.id === id);
  }

  /** The army a kingdom has in the field, if any. */
  offensive(id: KingdomId): War | undefined {
    return this.host.warState().wars.find((w) => w.attacker === id && !homeward(w));
  }

  private guests(): Guest[] {
    return (this.host.warState().guests ??= []);
  }

  /** The soldiers of a state standing guard in an ally's land. */
  abroad(id: KingdomId): Army {
    return together(this.guests().filter((g) => g.from === id).map((g) => g.army));
  }

  /** Attacks currently aimed at a kingdom, besiegers first. */
  private threats(id: KingdomId): War[] {
    return this.host
      .warState()
      .wars.filter((w) => w.target === id && w.kind !== 'relief')
      .sort((a, b) => Number(b.phase === 'battle') - Number(a.phase === 'battle') || a.arrivesAt - b.arrivesAt);
  }

  capitalWallMax(k: Kingdom): number {
    return 120 + k.level * 60 + k.defense * 2;
  }

  castleWallMax(c: CastleState): number {
    return c.palace ? this.capitalWallMax(this.host.kingdom(c.kingdom)) : 120 + c.garrisons * 20;
  }

  /** Every soldier of a kingdom: at the palace, in its castles and on campaign. */
  totalStrength(id: KingdomId): number {
    let sum = armyStrength(this.host.kingdom(id).army);
    for (const c of this.host.warState().castles) if (c.kingdom === id) sum += armyStrength(c.army);
    for (const w of this.host.warState().wars) if (w.attacker === id) sum += armyStrength(w.army);
    return sum + armyStrength(this.abroad(id));
  }

  /** Soldiers free to march: nobody leaves walls that have an enemy before them or on the way. */
  private spare(id: KingdomId): number {
    const threatened = this.threatened(id);
    let sum = threatened.has(undefined) ? 0 : armyStrength(this.host.kingdom(id).army);
    for (const c of this.castlesOf(id)) if (!threatened.has(c.id)) sum += armyStrength(c.army);
    const field = this.offensive(id);
    return sum + (field ? armyStrength(field.army) : 0);
  }

  /** The places of a state an army is marching on or besieging (`undefined` stands for the capital). */
  private threatened(id: KingdomId): Set<number | undefined> {
    return new Set(this.threats(id).map((w) => w.castle));
  }

  /** The land claimed by the capitals and castles of the states that pass the test. */
  claims(which: (id: KingdomId) => boolean = () => true): Claim[] {
    const claims: Claim[] = KINGDOM_IDS.filter((id) => which(id) && !this.host.kingdom(id).landless).map((id) => {
      const [x, z] = this.seatOf(id);
      return { kingdom: id, x, z, radius: capitalClaim(this.host.kingdom(id).level) };
    });
    claims.push(...this.lands().filter((land) => which(land.kingdom)));
    for (const c of this.host.warState().castles)
      if (which(c.kingdom)) claims.push({ kingdom: c.kingdom, x: c.x, z: c.z, radius: castleClaim(c.garrisons) });
    return claims;
  }

  // ---- homelands lost and won back -------------------------------------------------

  lands(): Land[] {
    return (this.host.warState().lands ??= []);
  }

  /** The day runs out on a burning palace, and a people back with a castle holds its homeland again. */
  private settleLands(t: number): void {
    const say = lines(this.host.lang);
    for (const id of KINGDOM_IDS) {
      const k = this.host.kingdom(id);
      const ruin = k.ruin;
      if (!ruin || t < ruin.until) continue;
      k.ruin = undefined;
      this.lands().push({ kingdom: ruin.by, from: id, x: ruin.x, z: ruin.z, radius: ruin.radius });
      this.host.announce(say.landsLost(this.host.title(id), this.host.title(ruin.by)), ruin.by);
      this.host.focus(ruin.by, 4);
      this.secondPalace(ruin.by, [ruin.x, ruin.z], ruin.city);
    }
    const castles = this.host.warState().castles;
    this.host.warState().lands = this.lands().filter(
      (land) => !castles.some((c) => c.kingdom === land.from && distance(pointOfCastle(c), [land.x, land.z]) < land.radius),
    );
  }

  /** The conqueror's second palace, where the fallen one stood (or in its own castle already there). */
  private secondPalace(id: KingdomId, at: MapPoint, city?: string): void {
    if (this.host.kingdom(id).landless) return;
    const castles = this.host.warState().castles;
    const near = castles.find((c) => distance(pointOfCastle(c), at) < 3);
    if (near && near.kingdom !== id) return;
    const palace: CastleState =
      near ?? { id: this.host.nextId(), kingdom: id, n: this.freeNumber(id), name: city ?? townAt(at), x: at[0], z: at[1], garrisons: 0, army: emptyArmy(), wallDamage: 0 };
    if (!near) castles.push(palace);
    palace.palace = true;
    palace.garrisons = CASTLE_GARRISONS;
    this.settle(id);
    this.host.announce(lines(this.host.lang).secondPalace(this.host.title(id), castleCode(palace)), id);
    this.host.emit({ kind: 'castle', kingdom: id, code: castleCode(palace), x: palace.x, z: palace.z, garrisons: palace.garrisons });
  }

  /** Open ground on the frontier for a people who lost theirs: unclaimed, as near to home as there is. */
  private frontierSite(id: KingdomId): MapPoint | undefined {
    const home = capitalPoint(id);
    const castles = this.host.warState().castles;
    const claims = this.claims();
    const open = (WORLD.castleSites as MapPoint[]).filter(
      (site) => !this.foreignHome(id, site) && !castles.some((c) => distance(site, pointOfCastle(c)) < 4),
    );
    const free = open.filter(([x, z]) => !claimant(x, z, claims));
    return (free.length ? free : open).sort((a, b) => distance(a, home) - distance(b, home))[0];
  }

  /**
   * A new bey for a fallen state. While the palace still burns it is rebuilt where it stood; after that
   * the homeland is gone and the beylik starts on the frontier. Either way it is left alone for a while.
   */
  private restore(id: KingdomId): boolean {
    const k = this.host.kingdom(id);
    const say = lines(this.host.lang);
    const ruin = k.ruin;
    const site: MapPoint | undefined = ruin ? [ruin.x, ruin.z] : this.frontierSite(id);
    if (!site) return false;
    k.seat = distance(site, capitalPoint(id)) < 0.1 ? undefined : site;
    k.landless = undefined;
    k.ruin = undefined;
    k.shieldUntil = this.host.now() + R.REFOUND_SHIELD_MS;
    this.host.announce((ruin ? say.restored : say.refounded)(this.host.title(id)), id);
    this.host.focus(id, 6);
    return true;
  }

  // ---- where the palace stands ----------------------------------------------------

  /** Another people's homeland: near their old capital, and nearer to it than to ours. */
  private foreignHome(id: KingdomId, site: MapPoint): boolean {
    const own = distance(site, capitalPoint(id));
    return KINGDOM_IDS.some((other) => {
      const theirs = other === id ? Infinity : distance(site, capitalPoint(other));
      return theirs < R.OVERRUN_RADIUS && theirs < own;
    });
  }

  /** The old capital, or wherever the palace went when that was overrun. */
  seatOf(id: KingdomId): MapPoint {
    return this.host.kingdom(id).seat ?? capitalPoint(id);
  }

  /**
   * A capital with only foreign castles around it cannot stay: the palace moves into the state's own
   * castle nearest to it or, with none left, starts again as a beylik on the nearest free ground. It
   * goes home once the state holds the old capital again.
   */
  private movePalaces(): void {
    const say = lines(this.host.lang);
    for (const id of KINGDOM_IDS) {
      const k = this.host.kingdom(id);
      if (k.landless) continue;
      const home = capitalPoint(id);
      const near = this.host.warState().castles.filter((c) => distance(home, pointOfCastle(c)) < R.OVERRUN_RADIUS);
      const mine = near.filter((c) => c.kingdom === id).length;
      // a neighbour's castle on its own side of the line is no invasion; after a conquest every one counts
      const foreign = near.filter(
        (c) =>
          c.kingdom !== id && (k.annexed || distance(home, pointOfCastle(c)) < distance(capitalPoint(c.kingdom), pointOfCastle(c))),
      ).length;
      let seat: MapPoint | undefined;
      if (!k.seat) {
        if (mine || foreign < (k.annexed ? 1 : R.OVERRUN_CASTLES)) continue;
        seat = this.newSeat(id);
      } else if (mine && mine >= foreign && !this.lands().some((land) => land.from === id)) {
        seat = undefined;
      } else {
        if (this.holdsSeat(id, k.seat)) continue;
        seat = this.newSeat(id);
      }
      if (seat === k.seat || (seat && k.seat && distance(seat, k.seat) < 0.1)) continue;
      const line = !seat ? say.seatReturned : this.castlesOf(id).length ? say.seatMoved : say.reborn;
      k.seat = seat;
      this.host.announce(line(this.host.title(id)), id);
      this.host.focus(id, 4);
    }
  }

  /** A seat in a castle holds while the castle does; one on bare ground until there is better. */
  private holdsSeat(id: KingdomId, seat: MapPoint): boolean {
    const castles = this.host.warState().castles;
    const there = castles.find((c) => distance(seat, pointOfCastle(c)) < 1);
    if (there) return there.kingdom === id;
    return !this.castlesOf(id).length && !castles.some((c) => distance(seat, pointOfCastle(c)) < 3);
  }

  private newSeat(id: KingdomId): MapPoint | undefined {
    const home = capitalPoint(id);
    const byHome = (a: MapPoint, b: MapPoint) => distance(a, home) - distance(b, home);
    const castles = this.host.warState().castles;
    const own = this.castlesOf(id);
    if (own.length) {
      // a castle among its own people, and not somebody's principality if it can be helped
      const around = (c: CastleState, ours: boolean) =>
        castles.filter((o) => (o.kingdom === id) === ours && distance(pointOfCastle(c), pointOfCastle(o)) < R.OVERRUN_RADIUS / 2).length;
      const safe = own.filter((c) => around(c, true) >= around(c, false));
      const pool = safe.length ? safe : own;
      const unclaimed = pool.filter((c) => !c.bey);
      return (unclaimed.length ? unclaimed : pool).map(pointOfCastle).sort(byHome)[0];
    }
    const open = (WORLD.castleSites as MapPoint[]).filter((site) => !castles.some((c) => distance(site, pointOfCastle(c)) < 3));
    const others = this.claims((other) => other !== id);
    return (
      open.filter((site) => !claimant(site[0], site[1], others) && !this.foreignHome(id, site)).sort(byHome)[0] ??
      open.sort(byHome)[0]
    );
  }

  // ---- castles -------------------------------------------------------------------

  /**
   * Raises the garrisons the points have paid for. They man the post closest to becoming a castle,
   * and a new post opens when all are castles. Returns the castles that were finished.
   */
  build(id: KingdomId): CastleState[] {
    const k = this.host.kingdom(id);
    const done: CastleState[] = [];
    if (!this.mayRaise(id)) return done;
    // what the likes earned pays no garrisons: they raise their own (see `raiseGarrisons`)
    const due = Math.floor((k.points - (k.likePoints ?? 0)) / GARRISON_POINTS);
    let raised = false;
    while (k.granted.garrisons < due) {
      const post = this.stand(id);
      if (!post) break;
      k.granted.garrisons++;
      raised = true;
      if (isCastle(post.garrisons)) done.push(post);
    }
    if (raised) this.settle(id);
    return done;
  }

  /** Everyone under a state's banner, counted as the screen counts them: at the palace, in its camps and on the road. */
  soldiers(id: KingdomId): number {
    let count = armyCount(this.host.kingdom(id).army) + armyCount(this.abroad(id));
    for (const c of this.castlesOf(id)) count += armyCount(c.army);
    for (const war of this.host.warState().wars) {
      if (war.attacker === id) count += armyCount(war.army);
      for (const convoy of war.convoys ?? []) if (id === (convoy.defending ? war.target : war.attacker)) count += armyCount(convoy.army);
    }
    return Math.round(count);
  }

  /** A fallen state raises nothing until a bey has come forward, or enough of its people have. */
  private mayRaise(id: KingdomId): boolean {
    const k = this.host.kingdom(id);
    return !k.landless || (k.points >= R.REFOUND_POINTS && this.restore(id));
  }

  /** One more garrison, at the post closest to becoming a castle; a new post opens when all are castles. */
  private stand(id: KingdomId): CastleState | undefined {
    const mine = this.castlesOf(id);
    let post: CastleState | undefined = mine.filter((c) => !isCastle(c.garrisons)).sort((a, b) => b.garrisons - a.garrisons)[0];
    // a state holds as many castles as it has ground for
    post ??= this.raise(id);
    if (post) post.garrisons++;
    return post;
  }

  /**
   * Garrisons that the state's likes paid for, not its points. Returns how many stood up (fewer than asked when
   * the state has no ground or is fallen: the rest wait) and the castles that were finished.
   */
  raiseGarrisons(id: KingdomId, count: number): { raised: number; built: CastleState[] } {
    const built: CastleState[] = [];
    if (!this.mayRaise(id)) return { raised: 0, built };
    let raised = 0;
    while (raised < count) {
      const post = this.stand(id);
      if (!post) break;
      raised++;
      if (isCastle(post.garrisons)) built.push(post);
    }
    if (raised) this.settle(id);
    return { raised, built };
  }

  private raise(id: KingdomId): CastleState | undefined {
    const at = this.freeSite(id);
    if (!at) return;
    const castle: CastleState = { id: this.host.nextId(), kingdom: id, n: this.freeNumber(id), name: townAt(at), x: at[0], z: at[1], garrisons: 0, army: emptyArmy(), wallDamage: 0 };
    this.host.warState().castles.push(castle);
    return castle;
  }

  /**
   * Garrisons in a viewer's name, on top of those the points pay for. They go to the post the viewer is
   * manning, then to new ground, then to any post being manned; with no room left, to a finished castle.
   * A castle carries the name of whoever raised the most garrisons for it.
   */
  found(id: KingdomId, giver: string, count: number): { post: CastleState; finished: boolean; renamed: boolean } | undefined {
    if (this.host.kingdom(id).landless && !this.restore(id)) return;
    let post: CastleState | undefined;
    let finished = false;
    let renamed = false;
    let full = false;
    const given = (c: CastleState, who: string | undefined) => (who === undefined ? 0 : (c.givers?.[who] ?? 0));
    while (count > 0) {
      const mine = this.castlesOf(id);
      const open = mine.filter((c) => !isCastle(c.garrisons)).sort((a, b) => given(b, giver) - given(a, giver) || b.garrisons - a.garrisons);
      let next: CastleState | undefined = open[0] && given(open[0], giver) ? open[0] : undefined;
      if (!next && !full) {
        next = this.raise(id);
        full = !next;
      }
      // no ground left: their own castle first, else the one whose name is easiest to win
      next ??= open[0] ?? mine.sort((a, b) => given(b, giver) - given(a, giver) || given(a, a.bey) - given(b, b.bey))[0];
      if (!next) break;
      // a finished castle grows no further: whatever is left only counts towards its name
      const room = CASTLE_GARRISONS - next.garrisons;
      const put = room > 0 ? Math.min(room, count) : count;
      if (room > 0) next.garrisons += put;
      count -= put;
      finished ||= room > 0 && isCastle(next.garrisons);
      const givers = (next.givers ??= {});
      givers[giver] = (givers[giver] ?? 0) + put;
      if (next.bey !== giver && givers[giver] > given(next, next.bey)) {
        next.bey = giver;
        renamed = true;
      }
      post = next;
    }
    if (!post) return;
    this.settle(id);
    return { post, finished, renamed };
  }

  /** The post a viewer is manning, or else a castle named after them. */
  principality(viewer: string): CastleState | undefined {
    const castles = this.host.warState().castles;
    return castles.find((c) => !isCastle(c.garrisons) && c.givers?.[viewer]) ?? castles.find((c) => c.bey === viewer);
  }

  /** After the map is redrawn, a castle left off the sites moves to the nearest free one. */
  resite(arrived: readonly KingdomId[] = []): void {
    const sites = WORLD.castleSites as MapPoint[];
    for (const id of KINGDOM_IDS) {
      const k = this.host.kingdom(id);
      if (k.seat && !sites.some((site) => distance(site, k.seat!) < 0.1)) k.seat = undefined;
    }
    const castles = this.host.warState().castles;
    for (const castle of castles) {
      // a second palace stands where the fallen one did, on no castle site
      if (castle.palace) continue;
      const from = pointOfCastle(castle);
      // a castle stands on a site of today's map, and not on the doorstep of a people new to it
      const intrudes = arrived.some((other) => other !== castle.kingdom && distance(from, capitalPoint(other)) < R.OVERRUN_RADIUS);
      if (!intrudes && sites.some((site) => distance(site, from) < 0.1)) continue;
      const free = sites
        .filter((site) => !this.foreignHome(castle.kingdom, site) && !castles.some((c) => c !== castle && distance(site, pointOfCastle(c)) < 3))
        .sort((a, b) => distance(a, from) - distance(b, from))[0];
      if (free) [castle.x, castle.z] = free;
    }
    for (const castle of castles) if (!castle.palace) castle.name = townAt(pointOfCastle(castle));
  }

  private freeNumber(id: KingdomId): number {
    const used = new Set(this.castlesOf(id).map((c) => c.n));
    let n = 1;
    while (used.has(n)) n++;
    return n;
  }

  /** The unclaimed spot nearest to what the state holds; failing that, a spot inside its own land. */
  private freeSite(id: KingdomId): MapPoint | undefined {
    const taken = this.host.warState().castles;
    const open = (WORLD.castleSites as MapPoint[]).filter(
      (site) => !this.foreignHome(id, site) && !taken.some((c) => distance(site, pointOfCastle(c)) < 3),
    );
    const mine = this.claims((other) => other === id);
    const others = this.claims((other) => other !== id);
    const home = this.seatOf(id);
    const score = (site: MapPoint) => mine.reduce((near, m) => Math.min(near, distance(site, [m.x, m.z])), Infinity) + 0.35 * distance(site, home);
    const best = (sites: MapPoint[]): MapPoint | undefined => {
      let found: MapPoint | undefined;
      let least = Infinity;
      for (const site of sites) {
        const value = score(site);
        if (value < least) [found, least] = [site, value];
      }
      return found;
    };
    return (
      best(open.filter(([x, z]) => !claimant(x, z, others))) ??
      best(open.filter(([x, z]) => claimant(x, z, [...mine, ...others]) === id)) ??
      // a fallen state may always rebuild on the ground it once held
      (this.host.kingdom(id).annexed ? best(open) : undefined)
    );
  }

  /** The reserve at the palace moves out to the garrison camps, evenly. */
  private settle(id: KingdomId): void {
    const k = this.host.kingdom(id);
    const camps = this.castlesOf(id).filter((c) => c.garrisons > 0 && !this.siegeOf(id, c.id));
    if (!camps.length || armyStrength(k.army) <= 0) return;
    const total = camps.reduce((sum, c) => sum + c.garrisons, 0);
    const filled = (c: CastleState) => armyStrength(c.army) / c.garrisons;
    for (const unit of UNIT_KINDS) {
      if (!k.army[unit]) continue;
      let left = k.army[unit];
      for (const c of camps) {
        const share = Math.floor((k.army[unit] * c.garrisons) / total);
        c.army[unit] += share;
        left -= share;
      }
      // what does not divide goes to the emptiest camps
      camps.reduce((a, b) => (filled(b) < filled(a) ? b : a)).army[unit] += left;
    }
    k.army = emptyArmy();
  }

  // ---- recruiting --------------------------------------------------------------

  /**
   * Puts new soldiers where they belong: walls under siege come first; then, if `march` is set, the state's
   * own raid; then the chosen castle; otherwise they are shared out among the garrisons (or stay at the
   * palace while there are none). They never join an army fighting for an ally.
   */
  recruit(id: KingdomId, troops: Army, code: string | undefined, march: boolean): void {
    const siege = this.host.warState().wars.find((w) => w.phase === 'battle' && w.target === id && w.kind !== 'relief');
    const out = march && !siege ? this.offensive(id) : undefined;
    // what the ruler buys follows the state's own campaign, raid or conquest
    const war = out && out.kind !== 'relief' && !out.support ? out : undefined;
    const home = war || siege || !code ? undefined : this.castle(id, code);
    if (war?.phase === 'battle') this.convoy(war, false, troops, [this.seatOf(id)]);
    else if (war) {
      addArmy(war.army, troops);
      war.initial += armyStrength(troops);
    } else if (siege) {
      this.convoy(siege, true, troops, [this.seatOf(id)]);
    } else if (home) {
      addArmy(home.army, troops);
    } else {
      addArmy(this.host.kingdom(id).army, troops);
      this.settle(id);
    }
    for (const unit of UNIT_KINDS)
      if (troops[unit] > 0) this.host.emit({ kind: 'recruit', kingdom: id, code: home && castleCode(home), unit, count: troops[unit] });
  }

  selectCastle(player: Player, code: string): void {
    const castle = player.kingdom ? this.castle(player.kingdom, code) : undefined;
    if (!castle) {
      if (this.host.ready(`castle-miss:${player.id}`, 20_000))
        this.host.card(player, 'Kale', [player.kingdom ? `Devletinin “${code}” adlı kalesi yok.` : 'Önce ülkeni seç.']);
      return;
    }
    player.castle = castleCode(castle);
    if (this.host.ready(`castle-pick:${player.id}`, 15_000))
      this.host.card(player, `${fortName(player.castle, castle.garrisons)} sende`, ['Beğeni ve paylaşımların buraya asker basar.']);
  }

  // ---- commands ----------------------------------------------------------------

  private rankOf(player: Player): CourtSeat['rank'] | undefined {
    return player.kingdom && this.host.court(player.kingdom).find((s) => s.id === player.id)?.rank;
  }

  private tell(player: Player, title: string, line: string, key = 'war-card'): void {
    if (this.host.ready(`${key}:${player.id}`, 8_000)) this.host.card(player, title, [line]);
  }

  /** War is declared and called off by the ruler alone. */
  /** A member of the court whose state has an army coming at it. */
  answersSiege(player: Player): boolean {
    return Boolean(player.kingdom && this.rankOf(player) && this.threats(player.kingdom).length);
  }

  private commands(player: Player): player is Player & { kingdom: KingdomId } {
    if (this.rankOf(player) === 'king') return true;
    if (this.host.ready(`command:${player.id}`, 30_000))
      this.host.card(player, 'Savaşı yalnızca hükümdar açar', ['Vezirler, serasker ve komutanlar ülkeyi savunur: !savun']);
    return false;
  }

  /**
   * !savun: viziers and the serasker protect the whole state, commanders their own castle.
   * A besieged castle is reinforced; a besieged capital is patched up. Nobody is taken from walls that
   * are under attack themselves, and only the ruler calls the army home.
   */
  defend(player: Player, title: string, argument?: string): void {
    const rank = this.rankOf(player);
    const id = player.kingdom;
    if (!id || !rank) {
      if (this.host.ready(`command:${player.id}`, 30_000))
        this.host.card(player, 'Savunma divanın işidir', ['Hükümdar, vezir, serasker ve komutanlar !savun yazar.']);
      return;
    }
    const say = (heading: string, line: string) => this.tell(player, heading, line, 'defend-card');
    const own = this.castlesOf(id);
    const threats = this.threats(id).filter((w) => w.castle === undefined || own.some((c) => c.id === w.castle));
    const attacked = new Set(threats.map((w) => w.castle));

    let wanted = argument ? this.castle(id, argument) : undefined;
    if (argument && !wanted) return say('Savunma', `“${argument}” adlı bir kalen yok.`);
    if (rank === 'commander') {
      const index = this.host.court(id).filter((s) => s.rank === 'commander').findIndex((s) => s.id === player.id);
      const assigned = own[index];
      if (!assigned) return say('Savunma', 'Henüz sana verilecek bir kale yok.');
      if (wanted && wanted !== assigned) return say('Savunma', `Sen ${fortName(castleCode(assigned), assigned.garrisons, 'gen')} komutanısın.`);
      if (!wanted && !attacked.has(assigned.id)) return say('Saldırı yok', `Kalen ${castleCode(assigned)} saldırı altında değil.`);
      wanted = assigned;
    }

    const castle = wanted ?? this.byId(threats[0]?.castle);
    const coming = castle && (this.siegeOf(id, castle.id) ?? threats.find((w) => w.castle === castle.id));
    if (castle) {
      // help comes from the palace and the other castles; a commander may call less of it
      const moved = emptyArmy();
      const from: MapPoint[] = [];
      if (!attacked.has(undefined) && transfer(this.host.kingdom(id).army, moved, rank === 'commander' ? 0.5 : 1)) from.push(this.seatOf(id));
      for (const other of own)
        if (other !== castle && !attacked.has(other.id) && transfer(other.army, moved, rank === 'commander' ? 0.25 : 0.5)) from.push(pointOfCastle(other));
      const count = armyCount(wholeArmy(moved));
      if (count <= 0) return say('Takviye yok', 'Gönderilecek yedek asker kalmadı.');
      if (coming) this.convoy(coming, true, moved, from, pointOfCastle(castle));
      else addArmy(castle.army, moved);
      this.host.announce(lines(this.host.lang).reinforced(title, player.nickname, castleCode(castle), count, castle.garrisons), id, true);
      this.host.emit({ kind: 'recruit', kingdom: id, code: castleCode(castle), unit: 'soldier', count });
      this.host.focus(id, 3);
      return;
    }

    if (!threats.length) return say('Saldırı yok', 'Bir kaleye takviye için: !savun <kale adı>');
    // the palace under siege: its castles send help
    const home = this.siegeOf(id, undefined);
    if (home) {
      const moved = emptyArmy();
      const from: MapPoint[] = [];
      for (const other of own) if (!attacked.has(other.id) && transfer(other.army, moved, 0.5)) from.push(pointOfCastle(other));
      if (armyStrength(moved) > 0) this.convoy(home, true, moved, from);
    }
    const away = rank === 'king' ? this.offensive(id) : undefined;
    const patched = this.host.ready(`walls:${id}`, R.WALL_ORDER_COOLDOWN_MS);
    if (!patched && !away) return say('Surlar onarılıyor', 'Biraz sonra tekrar emir ver.');
    if (away) this.recall(away);
    const k = this.host.kingdom(id);
    if (patched) k.wallDamage = Math.max(0, k.wallDamage - this.capitalWallMax(k) * R.WALL_ORDER_REPAIR);
    this.host.announce(lines(this.host.lang).rallied(title, player.nickname, Boolean(away)), id, true);
    this.host.focus(id, 4);
  }

  /** !savaş raids a kingdom; !fetih opens a conquest campaign. The army sets out at once. */
  setTarget(player: Player, target: Target): void {
    if (!this.commands(player)) return;
    const encamped = this.offensive(player.kingdom);
    // the army already stands before this enemy: the order sends it over the walls
    if (encamped?.phase === 'muster' && encamped.target === target.kingdom)
      return this.orderAssault(player, encamped, target.conquest ?? false);
    const reason = this.refusal(player.kingdom, target);
    if (reason) return this.tell(player, 'Hedef seçilemedi', reason);
    const k = this.host.kingdom(player.kingdom);
    const war = this.offensive(k.id);
    if (war?.phase === 'battle') return this.tell(player, 'Ordu savaşta', 'Önce !geri ile çekil.');
    if (war) this.retreat(war);
    k.target = target;
    if (!this.launch(k.id, player, false)) this.tell(player, 'Hedef belirlendi', `Ordu kurulunca !saldir (en az ${R.MIN_ATTACK_STRENGTH} güç)`);
  }

  attack(player: Player): void {
    const rank = this.rankOf(player);
    const away = player.kingdom && this.offensive(player.kingdom);
    if (away && away.phase === 'muster' && rank === 'king') return this.orderAssault(player, away, false);
    // with the army already out, ruler and viziers send the rest of it after it
    if (away && (rank === 'king' || rank === 'vizier')) return this.reinforce(player, away);
    if (!this.commands(player)) return;
    const k = this.host.kingdom(player.kingdom);
    if (!k.target) return this.tell(player, 'Hedef yok', 'Önce !savaş <devlet> yaz.');
    if (this.offensive(k.id)) return;
    if (!this.launch(k.id, player, false))
      this.tell(player, 'Ordu hazır değil', this.refusal(k.id, k.target) ?? `En az ${R.MIN_ATTACK_STRENGTH} güç gerek.`);
  }

  private reinforce(player: Player, war: War): void {
    const id = war.attacker;
    if (war.kind === 'relief') return this.tell(player, 'Takviye yok', 'Ordun müttefikine yardıma gidiyor: çağırmak için !geri.');
    if (!this.host.ready(`reinforce:${id}`, 15_000)) return;
    const moved = emptyArmy();
    const from = this.gather(id, moved, 0.5);
    const count = armyCount(wholeArmy(moved));
    if (count <= 0) return this.tell(player, 'Takviye yok', 'Gönderilecek yedek asker kalmadı.');
    this.convoy(war, false, moved, from);
    this.host.announce(lines(this.host.lang).following(this.host.title(id), count), id);
  }

  /** Soldiers on the road to an army or to those it threatens; they count only once they arrive. */
  private convoy(war: War, defending: boolean, army: Army, from: MapPoint[], to: MapPoint = war.to): void {
    const now = this.host.now();
    war.convoys ??= [];
    // one column for whatever sets out at about the same time
    const column = war.convoys.find((c) => c.defending === defending && now - c.startedAt < 4000 && distance(c.to, to) < 0.1);
    if (column) return addArmy(column.army, army);
    const home = from.length ? from : [this.seatOf(defending ? war.target : war.attacker)];
    const longest = Math.max(...home.map((p) => routeLength(landRoute(p, to))));
    const seconds = Math.min(R.CONVOY_SECONDS_MAX, Math.max(R.CONVOY_SECONDS_MIN, 8 + longest * 0.4));
    const carried = emptyArmy();
    addArmy(carried, army);
    war.convoys.push({ defending, army: carried, from: home, to, startedAt: now, arrivesAt: now + seconds * 1000 });
  }

  /** The threatened castle does not stand alone: the other garrisons send it some of their men. */
  private marshal(war: War): void {
    const castle = this.byId(war.castle);
    if (!castle || war.kind === 'relief') return;
    const id = war.target;
    const share = war.kind === 'conquest' ? R.DEFENCE_SHARE_BIG : R.DEFENCE_SHARE;
    const moved = emptyArmy();
    const from: MapPoint[] = [];
    if (transfer(this.host.kingdom(id).army, moved, share)) from.push(this.seatOf(id));
    const threatened = this.threatened(id);
    for (const other of this.castlesOf(id))
      if (other !== castle && !threatened.has(other.id) && transfer(other.army, moved, share)) from.push(pointOfCastle(other));
    if (armyStrength(moved) <= 0) return;
    this.convoy(war, true, moved, from, pointOfCastle(castle));
    this.host.announce(lines(this.host.lang).marshal(this.host.title(id), fortName(castleCode(castle), castle.garrisons, 'dat')), id);
  }

  // ---- the war camp --------------------------------------------------------------

  /** Open ground for a war camp: near the walls to be stormed, on the side we come from. */
  private campSite(attacker: KingdomId, goal: MapPoint): MapPoint {
    const home = this.seatOf(attacker);
    const castles = this.host.warState().castles;
    const worth = (site: MapPoint) => distance(site, home) + 2 * distance(site, goal);
    const near = (WORLD.castleSites as MapPoint[])
      .filter((at) => distance(at, goal) >= 4 && distance(at, goal) <= 14)
      .sort((a, b) => worth(a) - worth(b));
    // an army needs room to be seen: the more open ground the better
    const clear = (at: MapPoint, room: number) => !castles.some((c) => distance(at, pointOfCastle(c)) < room);
    const site = near.find((at) => clear(at, 7)) ?? near.find((at) => clear(at, 5)) ?? near.find((at) => clear(at, 3));
    if (site) return site;
    const step = 6 / Math.max(6, distance(home, goal));
    return [goal[0] + (home[0] - goal[0]) * step, goal[1] + (home[1] - goal[1]) * step];
  }

  /** !ordugah: the army gathers at a camp before the enemy; the assault sets out from there. */
  camp(player: Player, target: Target): void {
    if (!this.commands(player)) return;
    const id = player.kingdom;
    const refused = (line: string) => this.tell(player, 'Ordugâh kurulamadı', line);
    const war = this.offensive(id);
    if (war?.phase === 'battle') return refused('Ordu savaşta: önce !geri ile çekil.');
    if (war?.phase === 'muster' && war.target === target.kingdom) return refused('Ordugâh zaten kuruldu: “saldır” yaz.');
    const reason = this.refusal(id, target);
    if (reason) return refused(reason);
    if (this.spare(id) < R.MIN_ATTACK_STRENGTH) return refused(`En az ${R.MIN_ATTACK_STRENGTH} boşta güç gerek.`);
    if (war) this.retreat(war);
    const k = this.host.kingdom(id);
    // a conquest already decided on stays one
    const conquest = target.conquest || (k.target?.kingdom === target.kingdom && k.target.conquest && !this.refusal(id, k.target));
    k.target = { kingdom: target.kingdom, conquest: conquest || undefined };
    const kind: WarKind = conquest ? 'conquest' : 'raid';
    const first = this.objective(id, target.kingdom, kind);
    const goal = first ? pointOfCastle(first) : this.seatOf(target.kingdom);
    const camp = this.campSite(id, goal);
    const army = emptyArmy();
    const from = this.gather(id, army, kind === 'raid' ? R.MUSTER_SHARE : 1);
    if (!from.length) from.push(this.seatOf(id));
    const now = this.host.now();
    const seconds = this.marchSeconds(from, camp);
    const encamped: War = {
      id: this.host.nextId(), kind, attacker: id, target: target.kingdom, castle: first?.id, camp, tent: this.tentWar(id),
      phase: 'muster', startedAt: now, arrivesAt: now + seconds * 1000, army, initial: armyStrength(army), from, to: camp,
    };
    this.host.warState().wars.push(encamped);
    this.host.kingdom(id).shieldUntil = 0;
    this.host.announce(lines(this.host.lang).camp(this.host.title(id), this.host.title(target.kingdom)), id);
    this.host.emit({ kind: 'war', attacker: id, target: target.kingdom, war: kind, code: first && castleCode(first), charge: false, camp: true, tent: encamped.tent, user: this.host.publicUser(player) });
    this.host.focus(id, 5);
    this.marshal(encamped);
  }

  /** "saldır" (or !fetih, to take the castle for good) while the army is encamped. */
  private orderAssault(player: Player, war: War, conquest: boolean): void {
    // alone it would be beaten and leave the enemy shielded from the leader's own assault
    if (war.support) return this.tell(player, 'Ortak sefer', 'Taarruz emrini seferin lideri verir: ordun onunla birlikte hücum eder.');
    if (conquest && war.kind === 'raid') {
      const reason = this.refusal(war.attacker, { kingdom: war.target, conquest: true });
      if (reason) return this.tell(player, 'Fetih harekâtı', reason);
      war.kind = 'conquest';
      this.host.kingdom(war.attacker).target = { kingdom: war.target, conquest: true };
      // a conquest takes the home guard along too
      const rest = emptyArmy();
      const from = this.gather(war.attacker, rest, 1);
      if (armyStrength(rest) > 0) this.convoy(war, false, rest, from);
    }
    const wait = Math.ceil((war.arrivesAt - this.host.now()) / 1000);
    if (wait > 0) return this.tell(player, 'Ordu toplanıyor', `Ordugâhta toplanmasına ${wait} saniye var: sonra “saldır” yaz.`);
    this.assault(war, false);
  }

  /** The army leaves its camp for the walls. */
  private assault(war: War, charge: boolean): void {
    const say = lines(this.host.lang);
    const id = war.attacker;
    if (this.refusal(id, { kingdom: war.target, conquest: war.kind === 'conquest' && !war.support })) {
      this.retreat(war);
      this.host.announce(say.campBroken(this.host.title(id)), id);
      return;
    }
    const castle = this.byId(war.castle);
    war.from = [war.camp!];
    war.to = castle ? pointOfCastle(castle) : this.seatOf(war.target);
    war.phase = 'march';
    war.startedAt = this.host.now();
    war.arrivesAt = war.startedAt + (charge ? R.CHARGE_SECONDS : R.ASSAULT_SECONDS) * 1000;
    // columns still on their way to the camp follow the army to the walls
    for (const c of war.convoys ?? []) if (!c.defending) c.to = war.to;
    const goal = castle ? fortName(castleCode(castle), castle.garrisons) : `payitaht ${this.cityOf(war.target)}`;
    this.host.announce(say.assault(this.host.title(id), goal), id);
    this.offerTerms(war);
    this.host.emit({ kind: 'war', attacker: id, target: war.target, war: war.kind, code: castle && castleCode(castle), charge, assault: true, tent: war.tent });
    this.host.focus(id, 5);
  }

  private arrivals(war: War): void {
    const now = this.host.now();
    for (const c of [...(war.convoys ?? [])]) {
      if (now < c.arrivesAt) continue;
      war.convoys!.splice(war.convoys!.indexOf(c), 1);
      const side = c.defending ? war.target : war.attacker;
      if (c.defending) addArmy(this.byId(war.castle)?.army ?? this.host.kingdom(war.target).army, c.army);
      else {
        addArmy(war.army, c.army);
        war.initial += armyStrength(c.army);
      }
      if (war.phase === 'battle' && this.host.ready(`arrived:${side}`, 25_000))
        this.host.announce(lines(this.host.lang).arrivedAtWalls(this.host.title(side), c.defending), side);
    }
  }

  /** Whoever is still on the road goes home: everybody, or only one side's help. */
  private turnBack(war: War, defending?: boolean): void {
    const keep = [];
    let defendersHome = false;
    for (const c of war.convoys ?? []) {
      if (defending !== undefined && c.defending !== defending) keep.push(c);
      else {
        addArmy(this.host.kingdom(c.defending ? war.target : war.attacker).army, c.army);
        defendersHome ||= c.defending;
      }
    }
    war.convoys = keep;
    if (defendersHome) this.settle(war.target);
  }

  private siegeOf(target: KingdomId, castle: number | undefined): War | undefined {
    return this.host.warState().wars.find((w) => w.phase === 'battle' && w.target === target && w.castle === castle);
  }

  /**
   * A besieged state is left alone for a while, however the siege was fought out: a breather after a war between
   * states (see `spendSiege`), ten minutes after one between principalities, a breather after a feint. A siege the
   * attacker calls off (`recall`) is not fought out and shelters nobody.
   */
  private shelter(id: KingdomId, war?: War, beaten = false): void {
    const k = this.host.kingdom(id);
    // called off while the ring was still closing, there was no fighting yet: count who stood there
    const faced = beaten && war ? (war.peak?.defence ?? this.defenders(war).reduce((sum, a) => sum + armyStrength(a), 0)) : 0;
    const feint = war !== undefined && war.initial < faced * R.FEINT_SHARE;
    const now = this.host.now();
    const until = war?.tent ? now + R.TENT_SHIELD_MS : feint ? now + R.SHIELD_MS : this.spendSiege(k);
    k.shieldUntil = Math.max(k.shieldUntil, until);
  }

  /**
   * Uses up one of the day's sieges and says until when the state is safe: a few minutes between two of
   * them, until midnight after the last.
   */
  private spendSiege(k: Kingdom): number {
    const now = this.host.now();
    const before = k.sieges?.day === dayOf(now) ? k.sieges : undefined;
    // armies that fall on a state together make one war of it
    const joint = before !== undefined && now - before.at < R.SHIELD_MS;
    const count = (before?.count ?? 0) + (joint ? 0 : 1);
    k.sieges = { day: dayOf(now), count, at: joint ? before.at : now };
    return count < R.SIEGES_PER_DAY ? now + R.SHIELD_MS : midnightAfter(now);
  }

  /** Marching out gives up your own protection; rising against your conqueror gives up the peace with it too. */
  private bare(id: KingdomId, order: Pick<War, 'kind' | 'target'>): void {
    const k = this.host.kingdom(id);
    k.shieldUntil = 0;
    if (order.kind !== 'relief' && k.overlord === order.target) k.defiant = order.target;
  }

  /** Only the ruler (king or emperor) calls an army back. */
  orderRetreat(player: Player): void {
    if (!player.kingdom || this.rankOf(player) !== 'king') return this.tell(player, 'Geri çekilme emri', 'Bu emri yalnız hükümdar verebilir.');
    const war = this.offensive(player.kingdom);
    const guarding = this.guests().filter((g) => g.from === player.kingdom);
    if (!war && !guarding.length) return this.tell(player, 'Ordu seferde değil', 'Geri çekilecek ordu yok.');
    if (war) this.recall(war);
    for (const guest of guarding) this.sendHome(guest);
    this.host.announce(lines(this.host.lang).retreated(this.host.title(player.kingdom), player.nickname), player.kingdom);
    this.host.focus(player.kingdom, 3);
  }

  /**
   * The army is called off and is home at once. Calling a siege off is no war fought: the besieged state gets
   * no breather out of it and the ruler may march again straight away (user decision, 16.12.2026).
   */
  private recall(war: War): void {
    this.retreat(war);
  }

  /** The guard of an ally leaves for home, on the road like any army. */
  private sendHome(guest: Guest): void {
    const state = this.host.warState();
    state.guests = this.guests().filter((g) => g !== guest);
    if (armyStrength(guest.army) <= 0) return;
    const castle = this.byId(guest.castle);
    const from: MapPoint[] = [castle ? pointOfCastle(castle) : this.seatOf(guest.at)];
    const war: War = {
      id: this.host.nextId(), kind: 'relief', attacker: guest.from, target: guest.from, phase: 'march',
      startedAt: 0, arrivesAt: 0, army: guest.army, initial: armyStrength(guest.army), from, to: [0, 0],
    };
    this.send(war, from, false);
    state.wars.push(war);
  }

  /** The conquest campaign aimed at a state: the leader's own army before a helper's, at the walls first. */
  private besieger(id: KingdomId): War | undefined {
    return this.host
      .warState()
      .wars.filter((w) => w.target === id && w.kind === 'conquest')
      .sort((a, b) => Number(Boolean(a.support)) - Number(Boolean(b.support)) || Number(b.phase === 'battle') - Number(a.phase === 'battle'))[0];
  }

  /** Terms are only offered to the smaller of the two. */
  private mayYield(war: War): boolean {
    return this.host.kingdom(war.support ?? war.attacker).points > this.host.kingdom(war.target).points;
  }

  /** Tells the ruler of a smaller state that the army need not die for the walls. */
  private offerTerms(war: War): void {
    if (war.kind !== 'conquest' || war.support || !this.mayYield(war)) return;
    const seat = this.host.court(war.target).find((s) => s.rank === 'king');
    const king = seat && this.host.player(seat.id);
    if (!king) return;
    const castle = this.byId(war.castle);
    const last = castle && this.castlesOf(war.target).length === 1;
    this.host.card(king, 'Fetih harekâtı geliyor!', [
      last ? `Haraç verip ordunu kurtar: !teslim ${castleCode(castle)}` : 'Kan dökmeden çekilmek için: !teslim',
      'Direnmek için: savunma',
    ]);
  }

  /**
   * !teslim: before the conquest campaign of a bigger state the ruler may spare the army. The garrison
   * walks to another castle and the walls change flag; the last castle stays and pays tribute instead,
   * named to confirm; a bare palace becomes tributary.
   */
  surrender(player: Player, argument?: string): void {
    const id = player.kingdom;
    const say = (heading: string, line: string) => this.tell(player, heading, line, 'surrender-card');
    if (!id || this.rankOf(player) !== 'king') return say('Teslim', 'Bu emri yalnız hükümdar verebilir.');
    const war = this.besieger(id);
    if (!war) return say('Teslim', 'Üzerine yürüyen bir fetih harekâtı yok.');
    if (!this.mayYield(war)) return say('Teslim', 'Teslim yalnız senden büyük bir devletin fethine karşı olur.');
    const winner = war.support ?? war.attacker;
    const castle = this.byId(war.castle);
    const text = lines(this.host.lang);
    let news: string | undefined;
    if (castle) {
      const named = argument ? this.castle(id, argument) : undefined;
      if (argument && !named) return say('Teslim', 'Bu ad senin devletinin bir kalesi değil.');
      const others = this.castlesOf(id).filter((c) => c !== castle);
      const code = castleCode(castle);
      if (others.length) {
        const safe = others.filter((c) => !this.underSiege(id, c.id));
        const near = (a: CastleState, b: CastleState) => distance(pointOfCastle(a), pointOfCastle(castle)) - distance(pointOfCastle(b), pointOfCastle(castle));
        const refuge = named && named !== castle ? named : (safe.length ? safe : others).sort(near)[0]!;
        addArmy(refuge.army, castle.army);
        castle.army = emptyArmy();
        news = text.withdrew(this.host.title(id), this.host.title(winner), code, castleCode(refuge), castle.garrisons);
      } else {
        if (named !== castle) return say('Tek kalen var', `Haraç vermeyi kabul etmek için yaz: !teslim ${code}`);
        war.kind = 'raid';
        news = text.yielded(this.host.title(id), this.host.title(winner), code, castle.garrisons);
      }
    } else war.kind = 'raid';
    // every army of that campaign stands down, not only the one at the head of it
    for (const other of [...this.host.warState().wars])
      if (other !== war && other.target === id && (other.support === winner || other.attacker === winner)) this.retreat(other);
    this.finish(war, war.attacker, news);
  }

  /** A Universe gift: everything charges at the current target right away. */
  charge(player: Player, id: KingdomId): void {
    const war = this.offensive(id);
    // what a gift brings stays at home while the army is away for an ally
    if (war && (war.support || war.kind === 'relief')) return;
    if (war?.phase === 'muster') {
      this.gather(id, war.army, 1);
      war.initial = Math.max(war.initial, armyStrength(war.army));
      this.assault(war, true);
    } else if (war) {
      // troops that stayed at home join the charge too; to a siege under way they still have to march
      if (war.phase === 'battle') {
        const moved = emptyArmy();
        const from = this.gather(id, moved, 1);
        if (armyStrength(moved) > 0) this.convoy(war, false, moved, from);
      } else this.gather(id, war.army, 1);
      if (war.phase === 'march') war.arrivesAt = Math.min(war.arrivesAt, this.host.now() + R.CHARGE_SECONDS * 1000);
      war.initial = Math.max(war.initial, armyStrength(war.army));
      this.host.announce(lines(this.host.lang).charge(this.host.title(id), this.host.title(war.target)), id);
      const goal = this.byId(war.castle);
      this.host.emit({ kind: 'war', attacker: id, target: war.target, war: war.kind, code: goal && castleCode(goal), charge: true, user: this.host.publicUser(player) });
      this.host.focus(id, 6);
    } else if (!this.launch(id, player, true)) {
      const ready = this.host.kingdom(id).level >= R.WAR_LEVEL;
      this.host.card(player, 'Ordun hazır!', [ready ? 'Hükümdar hedef yazsın: !savaş <devlet>' : 'Hükümdar hedef yazsın: beylikler birbirine savaş açabilir.']);
    }
  }

  /** !destek: the ruler calls the allied ruler to arms. */
  requestHelp(player: Player): void {
    if (!this.commands(player)) return;
    const id = player.kingdom;
    const ally = this.host.allyOf(id);
    if (!ally) return this.tell(player, 'Müttefikin yok', 'Önce ittifak kur: !ittifak <devlet>');
    if (!this.host.ready(`help:${id}`, 30_000)) return;
    this.host.kingdom(id).helpUntil = this.host.now() + R.HELP_MS;
    this.host.announce(lines(this.host.lang).help(this.host.title(id), this.host.title(ally)), id);
    const seat = this.host.court(ally).find((s) => s.rank === 'king');
    const allied = seat && this.host.player(seat.id);
    if (allied) this.host.card(allied, 'Müttefikin yardım istiyor', [`${this.host.title(id)} seni bekliyor: !katıl`]);
  }

  /** !katıl: the allied ruler answers, joining the campaign or marching to the rescue. */
  joinAlly(player: Player): void {
    if (!this.commands(player)) return;
    const id = player.kingdom;
    const friend = this.host.allyOf(id);
    if (!friend || this.host.kingdom(friend).helpUntil <= this.host.now()) return this.tell(player, 'Çağrı yok', 'Müttefikin yardım istemedi (!destek).');
    if (this.offensive(id)) return this.tell(player, 'Ordun seferde', 'Önce !geri ile çağır.');
    if (this.spare(id) < R.MIN_ATTACK_STRENGTH) return this.tell(player, 'Ordu yok', 'Yardıma gidecek asker topla.');

    const offensive = this.offensive(friend);
    const campaign = this.host.kingdom(friend).level >= R.JOINT_CAMPAIGN_LEVEL ? offensive : undefined;
    const threat = this.threats(friend)[0];
    let order: Pick<War, 'kind' | 'target' | 'castle' | 'support'>;
    if (campaign && campaign.kind !== 'relief') {
      const reason = this.refusal(id, { kingdom: campaign.target });
      if (reason) return this.tell(player, 'Katılamazsın', reason);
      order = { kind: campaign.kind, target: campaign.target, castle: campaign.castle, support: friend };
    } else if (threat) {
      order = { kind: 'relief', target: friend, castle: threat.castle };
    } else if (offensive) {
      return this.tell(player, 'Ortak sefer', `Müttefikin sultanlık olmadan sefere katılamazsın (${R.JOINT_CAMPAIGN_LEVEL}. seviye).`);
    } else {
      return this.tell(player, 'Savaş yok', 'Müttefikin şu an saldırmıyor ve saldırı altında değil.');
    }
    this.host.kingdom(friend).helpUntil = 0;
    if (campaign?.phase === 'muster' && order.support) this.join(id, order, campaign.camp!);
    else this.march(id, order, false);
    this.host.announce(lines(this.host.lang).joinedWar(this.host.title(id), this.host.title(friend), order.kind === 'relief'), id);
    const goal = this.byId(order.castle);
    this.host.emit({ kind: 'war', attacker: id, target: order.target, war: order.kind, code: goal && castleCode(goal), charge: false, joins: friend, user: this.host.publicUser(player) });
    this.host.focus(id, 5);
  }

  private refusal(attacker: KingdomId, target: Target): string | undefined {
    const now = this.host.now();
    const mine = this.host.kingdom(attacker);
    const theirs = this.host.kingdom(target.kingdom);
    const name = this.host.title(target.kingdom);
    const rising = mine.overlord === target.kingdom;
    // neither size nor a shield protects a state its own people have left alone
    const forsaken = now - theirs.supportedAt >= R.ABANDON_MS;
    if (target.kingdom === attacker) return 'Kendi devletine saldıramazsın.';
    if (mine.landless) return 'Önce beyliğinizi yeniden kurun: 500 jetonluk hediye.';
    if (theirs.landless) return `${name} toprağını yitirdi: saldırılacak yeri yok.`;
    // principalities fight each other, tents against tents
    const tents = this.tentWar(attacker) && theirs.level < R.WAR_LEVEL;
    if (mine.level < R.WAR_LEVEL && !tents) return `Beylik yalnız beylikle savaşır: devletlere karşı ${R.WAR_LEVEL}. seviye gerekir.`;
    if (theirs.level < R.WAR_LEVEL && !tents && !rising && !forsaken) return `${name} henüz küçük; beylikler korunur.`;
    // a beaten state may only rise against the one that beat it
    if (mine.overlord && !rising) return `Haraç verirken yalnız ${this.host.title(mine.overlord)} üzerine yürüyebilirsin.`;
    if (this.host.allyOf(attacker) === target.kingdom) return `${name} müttefikin.`;
    // a beaten state that has taken up arms again has given up the peace: its conqueror may strike back
    const defiant = theirs.overlord === attacker && theirs.defiant === attacker;
    if (theirs.overlord === attacker && !defiant) return `${name} zaten sana bağlı.`;
    const castles = this.castlesOf(target.kingdom);
    if (!target.conquest && !defiant && castles.length && castles.every((c) => c.tribute?.to === attacker))
      return `${genitive(name)} bütün kaleleri sana haraç veriyor: almak için !fetih.`;
    if (theirs.shieldUntil > now && !rising && !forsaken) {
      const spent = theirs.sieges?.day === dayOf(now) && theirs.sieges.count >= R.SIEGES_PER_DAY;
      return spent ? `${name} bugünlük ${R.SIEGES_PER_DAY} savaşını gördü: gece yarısına kadar koruma altında.` : `${name} koruma altında.`;
    }
    if (target.conquest) {
      if (mine.overlord) return 'Bağımlı bir devlet fetih harekâtı açamaz.';
      if (mine.level < R.CONQUEST_LEVEL) return `Fetih harekâtı ${R.CONQUEST_LEVEL}. seviyede açılır.`;
    }
  }

  // ---- marching ------------------------------------------------------------------

  /** A share of every soldier free to march (palace and castles) joins `into`. */
  private gather(id: KingdomId, into: Army, share: number): MapPoint[] {
    const from: MapPoint[] = [];
    const threatened = this.threatened(id);
    if (!threatened.has(undefined) && transfer(this.host.kingdom(id).army, into, share)) from.push(this.seatOf(id));
    for (const c of this.castlesOf(id)) if (!threatened.has(c.id) && transfer(c.army, into, share)) from.push(pointOfCastle(c));
    return from;
  }

  private tentWar(attacker: KingdomId): true | undefined {
    return this.host.kingdom(attacker).level < R.WAR_LEVEL || undefined;
  }

  /** The enemy castle nearest to any of the given places; `paying` leaves out those already under its tribute. */
  private nearestCastle(target: KingdomId, places: MapPoint[], paying?: KingdomId): CastleState | undefined {
    const reach = (c: CastleState) => Math.min(...places.map((p) => distance(p, pointOfCastle(c))));
    return this.castlesOf(target)
      .filter((c) => !paying || c.tribute?.to !== paying)
      .sort((a, b) => reach(a) - reach(b))[0];
  }

  private marchSeconds(from: MapPoint[], to: MapPoint): number {
    const longest = Math.max(...from.map((p) => routeLength(landRoute(p, to))));
    return Math.min(R.MARCH_SECONDS_MAX, Math.max(R.MARCH_SECONDS_MIN, 6 + longest * 0.55));
  }

  /** The one castle a war is about: the enemy's nearest to our land. */
  private objective(attacker: KingdomId, target: KingdomId, kind: WarKind): CastleState | undefined {
    const ours = [this.seatOf(attacker), ...this.castlesOf(attacker).map(pointOfCastle)];
    return this.nearestCastle(target, ours, kind === 'raid' ? attacker : undefined);
  }

  /** Sets an army on the road to its next objective. */
  private send(war: War, from: MapPoint[], charge: boolean): void {
    const castle = this.byId(war.castle);
    war.to = castle ? pointOfCastle(castle) : this.seatOf(war.target);
    war.from = from;
    const seconds = charge ? R.CHARGE_SECONDS : this.marchSeconds(from, war.to);
    war.phase = 'march';
    war.startedAt = this.host.now();
    war.arrivesAt = war.startedAt + seconds * 1000;
  }

  private march(id: KingdomId, order: Pick<War, 'kind' | 'target' | 'castle' | 'support'>, charge: boolean): War {
    const army = emptyArmy();
    const from = this.gather(id, army, order.kind === 'raid' ? R.RAID_SHARE : 1);
    if (!from.length) from.push(this.seatOf(id));
    const war: War = { id: this.host.nextId(), attacker: id, ...order, tent: this.tentWar(id), phase: 'march', startedAt: 0, arrivesAt: 0, army, initial: armyStrength(army), from, to: [0, 0] };
    this.send(war, from, charge);
    this.host.warState().wars.push(war);
    this.bare(id, order);
    return war;
  }

  /** Puts an ally's army on the road to the leader's camp. */
  private join(id: KingdomId, order: Pick<War, 'kind' | 'target' | 'castle' | 'support'>, camp: MapPoint): void {
    const army = emptyArmy();
    const from = this.gather(id, army, order.kind === 'raid' ? R.RAID_SHARE : 1);
    if (!from.length) from.push(this.seatOf(id));
    const now = this.host.now();
    const arrivesAt = now + this.marchSeconds(from, camp) * 1000;
    this.host.warState().wars.push({
      id: this.host.nextId(), attacker: id, ...order, camp, phase: 'muster', startedAt: now, arrivesAt, army, initial: armyStrength(army), from, to: camp,
    });
    this.bare(id, order);
  }

  private launch(id: KingdomId, player: Player, charge: boolean): boolean {
    const k = this.host.kingdom(id);
    const target = k.target;
    if (!target || this.refusal(id, target) || this.spare(id) < R.MIN_ATTACK_STRENGTH) return false;
    const kind: WarKind = target.conquest ? 'conquest' : 'raid';
    const first = this.objective(id, target.kingdom, kind);
    const war = this.march(id, { kind, target: target.kingdom, castle: first?.id }, charge);
    const say = lines(this.host.lang);
    const who = this.host.title(target.kingdom);
    this.host.announce((kind === 'conquest' ? say.conquest : charge ? say.charge : war.tent ? say.tentWar : say.war)(this.host.title(id), who), id);
    this.host.emit({ kind: 'war', attacker: id, target: target.kingdom, war: kind, code: first && castleCode(first), charge, tent: war.tent, user: this.host.publicUser(player) });
    this.host.focus(id, 5);
    this.marshal(war);
    this.offerTerms(war);
    return true;
  }

  private retreat(war: War): void {
    addArmy(this.host.kingdom(war.attacker).army, war.army);
    this.remove(war);
    this.settle(war.attacker);
  }

  private remove(war: War): void {
    this.turnBack(war);
    const state = this.host.warState();
    state.wars = state.wars.filter((w) => w !== war);
  }

  /**
   * The castle an army was marching on has gone to somebody else. A conquest turns to another one
   * (or to the palace if none is left); every other army goes home.
   */
  private retarget(war: War): void {
    if (war.kind !== 'conquest') {
      if (war.phase === 'muster') this.host.announce(lines(this.host.lang).campBroken(this.host.title(war.attacker)), war.attacker);
      return this.retreat(war);
    }
    this.turnBack(war, true);
    war.peak = undefined;
    war.breached = undefined;
    war.nextCall = undefined;
    war.castle = this.nearestCastle(war.target, [war.to])?.id;
    if (war.phase === 'muster') return this.marshal(war);
    this.send(war, [war.to], false);
    this.marshal(war);
  }

  /** The castle an army was after has changed hands, or a conqueror has a castle left to take. */
  private stale(war: War): boolean {
    if (war.castle !== undefined) return this.byId(war.castle)?.kingdom !== war.target;
    return war.kind === 'conquest' && war.phase !== 'battle' && this.castlesOf(war.target).length > 0;
  }

  // ---- simulation --------------------------------------------------------------

  tick(dt: number): void {
    const t = this.host.now();
    this.settleLands(t);
    this.drain(t);
    this.movePalaces();
    if (t >= this.nextLevy) {
      this.nextLevy = t + R.TRIBUTE_SOLDIER_MS;
      this.collectSoldiers();
    }
    for (const k of KINGDOM_IDS.map((id) => this.host.kingdom(id))) {
      if (k.overlord && !k.annexed && t >= k.tributeUntil) {
        const overlord = k.overlord;
        k.overlord = undefined;
        k.shieldUntil = Math.max(k.shieldUntil, t + R.SHIELD_MS);
        this.host.announce(lines(this.host.lang).tributeEnds(this.host.title(k.id), this.host.title(overlord)), k.id);
      }
      // a beaten state that has grown strong again declares its independence
      if (k.overlord && k.freeAt !== undefined && k.points >= k.freeAt) this.free(k);
      const forsaken = t - k.supportedAt >= R.ABANDON_MS;
      if (forsaken && !k.forsaken) this.host.announce(lines(this.host.lang).forsaken(this.host.title(k.id)), k.id);
      k.forsaken = forsaken;
      // land taken in war makes an empire, whatever the points say
      if (!k.empire && !k.landless && this.castlesOf(k.id).filter((c) => c.won).length >= R.EMPIRE_CASTLES) this.host.crown(k.id);
      if (!this.underSiege(k.id, undefined)) k.wallDamage = Math.max(0, k.wallDamage - R.WALL_REPAIR_PER_SECOND * dt);
    }
    // each castle is free once its own threshold is reached
    const freed = new Set<string>();
    for (const c of this.host.warState().castles) {
      if (!c.tribute || this.host.kingdom(c.kingdom).points < c.tribute.freeAt) continue;
      const key = `${c.kingdom}>${c.tribute.to}`;
      if (!freed.has(key)) this.host.announce(lines(this.host.lang).levyEnds(this.host.title(c.kingdom), this.host.title(c.tribute.to)), c.kingdom);
      freed.add(key);
      c.tribute = undefined;
    }
    for (const c of this.host.warState().castles)
      if (!this.underSiege(c.kingdom, c.id)) c.wallDamage = Math.max(0, c.wallDamage - R.WALL_REPAIR_PER_SECOND * dt);

    for (const war of [...this.host.warState().wars]) {
      if (!this.host.warState().wars.includes(war)) continue; // ended by an earlier battle this tick
      if (this.stale(war)) {
        this.retarget(war);
        continue;
      }
      this.arrivals(war);
      if (war.phase === 'muster') {
        this.encamped(war, t);
        continue;
      }
      if (war.phase === 'march') {
        if (t < war.arrivesAt) continue;
        if (war.kind === 'relief') {
          this.relieve(war);
          continue;
        }
        // the walls were stormed while this army was on the road: they are left alone for now
        if (this.sheltered(war.attacker, war.target)) {
          this.host.announce(lines(this.host.lang).turnedBack(this.host.title(war.attacker), this.host.title(war.target)), war.attacker);
          this.retreat(war);
          continue;
        }
        war.phase = 'battle';
        war.arrivesAt = t;
        war.nextCall = t + R.COMMENTARY_MS / 2;
        const say = lines(this.host.lang);
        const { attack, defence } = this.odds(war);
        this.host.announce(`${say.battle(this.host.title(war.attacker), this.host.title(war.target))} ${say.odds(attack, defence)}`, war.attacker);
        this.host.focus(war.target, 6);
      }
      this.fight(war, dt);
    }
    // whoever stood guard for an ally goes home once the danger is over
    for (const guest of [...this.guests()]) {
      const lost = guest.castle !== undefined && this.byId(guest.castle)?.kingdom !== guest.at;
      if (lost || !this.threatened(guest.at).has(guest.castle)) this.sendHome(guest);
    }
  }

  private sheltered(attacker: KingdomId, target: KingdomId): boolean {
    const theirs = this.host.kingdom(target);
    const rising = this.host.kingdom(attacker).overlord === target;
    return !rising && theirs.shieldUntil > this.host.now() && this.host.now() - theirs.supportedAt < R.ABANDON_MS;
  }

  /** At the camp: everybody arrives, waits for the word, and an ally waits for the leader. */
  private encamped(war: War, t: number): void {
    if (war.support) {
      const leader = this.offensive(war.support);
      if (!leader || leader.target !== war.target) return this.retreat(war);
      if (leader.phase !== 'muster') this.assault(war, false);
      return;
    }
    if (!war.assembled && t >= war.arrivesAt) {
      war.assembled = true;
      const say = lines(this.host.lang);
      const { attack, defence } = this.odds(war);
      this.host.announce(`${say.assembled(this.host.title(war.attacker))} ${say.odds(attack, defence)}`, war.attacker);
      this.host.focus(war.attacker, 4);
    }
    if (t >= war.arrivesAt + R.CAMP_SECONDS * 1000) this.assault(war, false);
  }

  /** An allied army that arrives in time stands with the defenders; one coming home is simply home. */
  private relieve(war: War): void {
    if (homeward(war)) {
      addArmy(this.host.kingdom(war.attacker).army, war.army);
      this.remove(war);
      this.settle(war.attacker);
      return;
    }
    this.guests().push({ from: war.attacker, at: war.target, castle: war.castle, army: war.army });
    this.remove(war);
    this.host.announce(lines(this.host.lang).relieved(this.host.title(war.attacker), this.host.title(war.target), armyCount(wholeArmy(war.army))), war.target);
    this.host.focus(war.target, 5);
  }

  private underSiege(id: KingdomId, castle: number | undefined): boolean {
    return this.host.warState().wars.some((w) => w.phase === 'battle' && w.target === id && w.castle === castle);
  }

  private defenders(war: War): Army[] {
    const castle = this.byId(war.castle);
    const guests = this.guests().filter((g) => g.at === war.target && g.castle === castle?.id).map((g) => g.army);
    if (castle) return [castle.army, ...guests];
    const home = this.host.kingdom(war.target).army;
    if (war.kind === 'relief') return [home];
    // the whole kingdom rallies to its palace, except those busy defending walls of their own
    const free = this.castlesOf(war.target).filter((c) => !this.underSiege(war.target, c.id));
    return [home, ...free.map((c) => c.army), ...guests];
  }

  /** How many times over each defender counts at the place this war is about. */
  private wallBonus(war: War): number {
    const castle = this.byId(war.castle);
    const target = this.host.kingdom(war.target);
    const max = castle ? this.castleWallMax(castle) : this.capitalWallMax(target);
    return (castle ?? target).wallDamage < max ? R.WALL_DEFENCE_BONUS : R.BREACH_DEFENCE_BONUS;
  }

  /** What each side deals, match-ups and walls counted: the figures the host reads out and the screen shows. */
  private odds(war: War): { attack: number; defence: number } {
    const armies = this.defenders(war);
    const stats = this.host.stats();
    const defence = armies.reduce((sum, a) => sum + defencePower(a, war.army, stats), 0);
    return { attack: Math.round(attackPower(war.army, together(armies), stats)), defence: Math.round(defence * this.wallBonus(war)) };
  }

  private fight(war: War, dt: number): void {
    const target = this.host.kingdom(war.target);
    const castle = this.byId(war.castle);
    const armies = this.defenders(war);
    const health = armyStrength(war.army);
    // an army worn away before its reinforcements arrive has lost the siege
    if (health <= 0) return this.finish(war, war.target);
    // the besiegers are still closing their ring
    if (war.kind !== 'relief' && this.host.now() - war.arrivesAt < SIEGE_DEPLOY_SECONDS * 1000) return;
    const held = armies.reduce((sum, a) => sum + armyStrength(a), 0);
    const site = castle ?? target;
    const wallMax = castle ? this.castleWallMax(castle) : this.capitalWallMax(target);
    const walled = site.wallDamage < wallMax;
    const siege = siegePower(war.army);
    const attack = attackPower(war.army, together(armies), this.host.stats());
    const guard = armies.reduce((sum, a) => sum + defencePower(a, war.army, this.host.stats()), 0);
    war.peak = { attack: Math.max(war.peak?.attack ?? 0, health), defence: Math.max(war.peak?.defence ?? 0, held) };
    // however uneven the fight, a side lasts a while, long enough for help to arrive
    const lasts = walled ? R.SIEGE_MIN_SECONDS : R.SIEGE_FAST_SECONDS;
    // every ten guns still standing open one breach with each volley
    const gaps = Math.floor(Math.ceil(war.army.cannon - 1e-6) / CANNONS_PER_BREACH);
    /** the men hammer at the walls no faster than their pace; the guns add their breaches */
    const breach = (rate: number) => {
      const guns = (wallMax * gaps) / WALL_BREACHES / R.VOLLEY_SECONDS;
      site.wallDamage += (Math.min(rate, wallMax / R.SIEGE_MIN_SECONDS) + guns) * dt;
    };

    if (held > 0) {
      // what the attackers lose for every point of strength the defence loses
      const ratio = (this.wallBonus(war) * (guard / held)) / (attack / health);
      // the weaker side is used up in `lasts` seconds, and the other pays by the ratio
      const losses = Math.max(1, Math.min(war.peak.defence, war.peak.attack / ratio) / lasts) * dt;
      bleed(war.army, losses * ratio);
      for (const army of armies) bleed(army, (losses * armyStrength(army)) / held);
      breach((siege * 0.04) / R.SOLDIER_SCALE);
    } else {
      // walls nobody stands on are down in a siege's shortest time, sooner with guns
      breach(wallMax / R.SIEGE_MIN_SECONDS);
      // the towers keep shooting meanwhile, but never finish an army off by themselves
      const towers = (castle ? 1 + castle.garrisons / 5 : target.level) * 1.2 * R.SOLDIER_SCALE;
      if (walled) bleed(war.army, Math.min(towers, (war.peak.attack * R.TOWER_SHARE) / R.SIEGE_MIN_SECONDS) * dt);
    }

    const left = armies.reduce((sum, a) => sum + armyStrength(a), 0);
    const fought = this.host.now() - war.arrivesAt;
    if (walled && !war.breached && site.wallDamage >= wallMax && left > 0 && armyStrength(war.army) > 0) {
      war.breached = true;
      this.host.announce(lines(this.host.lang).breached(this.host.title(war.attacker)), war.attacker);
      this.host.focus(war.target, 6);
    }
    if (armyStrength(war.army) <= 0) this.finish(war, war.target);
    else if (left <= 0 && site.wallDamage >= wallMax) this.finish(war, war.attacker);
    else if (fought > R.BATTLE_MAX_SECONDS * 1000) this.finish(war, war.target);
    else this.commentate(war, left, site.wallDamage >= wallMax);
  }

  /** The host follows the siege: the din of battle, and who looks like losing. */
  private commentate(war: War, defence: number, breached: boolean): void {
    const t = this.host.now();
    if (war.kind === 'relief' || !war.peak || t < (war.nextCall ?? Infinity)) return;
    war.nextCall = t + R.COMMENTARY_MS;
    const n = (war.calls = (war.calls ?? 0) + 1);
    const say = lines(this.host.lang);
    const castle = this.byId(war.castle);
    const place = castle ? fortName(castleCode(castle), castle.garrisons) : `payitaht ${this.cityOf(war.target)}`;
    const ours = armyStrength(war.army) / Math.max(1, war.peak.attack);
    const theirs = defence / Math.max(1, war.peak.defence);
    const pick = <T,>(list: T[]) => list[n % list.length];
    let line: string;
    if (theirs < ours - 0.2 || (breached && defence < armyStrength(war.army)))
      line = pick(say.crumbling)(this.host.title(war.target), place);
    else if (ours < theirs - 0.2) line = pick(say.faltering)(this.host.title(war.attacker), place);
    else line = pick(say.din)(place);
    this.host.emit({ kind: 'announce', text: line, kingdom: war.target, live: true });
    this.host.log(line, war.target);
  }

  private finish(war: War, winner: KingdomId, news?: string): void {
    const say = lines(this.host.lang);
    const won = winner === war.attacker;
    const castle = this.byId(war.castle);
    const code = castle && castleCode(castle);
    // an ally's breakthrough belongs to the ruler who led the campaign, while that ruler has a state left
    const led = war.support && !this.host.kingdom(war.support).landless ? war.support : undefined;
    const leader = led ?? war.attacker;
    const helpers = new Set<KingdomId>(led ? [war.attacker] : []);
    const levied = won && Boolean(castle) && war.kind === 'raid';
    this.host.emit({ kind: 'battle', attacker: war.attacker, defender: war.target, war: war.kind, code, at: war.to, winner, conquered: won && !castle && war.kind === 'conquest', levied, city: castle ? undefined : this.cityOf(war.target), leader: led });
    war.army = wholeArmy(war.army);

    if (!won) {
      this.shelter(war.target, war, true);
      this.retreat(war); // the survivors go home
      // the men who came to help go back to their own garrisons
      if (castle && !this.underSiege(war.target, castle.id)) {
        addArmy(this.host.kingdom(war.target).army, castle.army);
        castle.army = emptyArmy();
        this.settle(war.target);
      }
      this.host.announce(say.held(this.host.title(war.target), this.host.title(war.attacker)), war.target);
      this.host.celebrate(war.target, 'Surlar dayandı', 1);
      return;
    }
    // a won attack pays the treasury of the ruler who led it, once a campaign (a march to help an ally is no attack)
    if (war.kind !== 'relief') {
      this.host.kingdom(leader).treasury += R.ATTACK_GOLD;
      this.host.log(say.attackPrize(this.host.title(leader), R.ATTACK_GOLD), leader);
    }
    // one prize a campaign: the other armies of it stand down and share in the victory
    for (const other of [...this.host.warState().wars]) {
      if (other === war || other.target !== war.target || homeward(other)) continue;
      if (other.attacker !== leader && other.support !== leader) continue;
      if (other.attacker !== leader) helpers.add(other.attacker);
      this.retreat(other);
    }
    // whoever pays the beaten side tribute is free of it
    this.release(leader, war.target);
    if (castle) {
      // one castle a war: a raid puts it under tribute, a conquest takes it
      this.shelter(war.target, war);
      if (war.kind === 'raid') {
        this.levy(castle, leader);
        this.host.announce(news ?? say.levied(this.host.title(leader), this.host.title(war.target), code!, castle.garrisons), leader);
        this.host.celebrate(leader, `${code} haraca bağlandı`, 1);
      } else {
        this.capture(castle, leader);
        this.host.announce(news ?? say.captured(this.host.title(leader), this.host.title(war.target), code!, castle.garrisons), leader);
        this.host.celebrate(leader, `${fortName(code!, castle.garrisons)} düştü`, 1);
      }
      for (const id of helpers) this.host.celebrate(id, 'Müttefik zaferi', 2);
      return this.retreat(war);
    }
    this.retreat(war);
    this.subjugate(leader, war.target, war, helpers);
  }

  private levy(castle: CastleState, winner: KingdomId): void {
    castle.wallDamage = 0;
    castle.tribute = {
      to: winner,
      freeAt: this.host.kingdom(castle.kingdom).points + R.INDEPENDENCE_POINTS,
      folk: R.CASTLE_FOLK,
      next: this.host.now() + R.CASTLE_FOLK_LOSS_MS,
    };
  }

  /** Newcomers to a state also fill its emptying castles, the emptiest first. */
  feed(id: KingdomId, people: number): void {
    const emptying = this.castlesOf(id).filter((c) => c.tribute);
    for (const c of emptying.sort((a, b) => a.tribute!.folk - b.tribute!.folk)) {
      const more = Math.min(people, R.CASTLE_FOLK - c.tribute!.folk);
      if (more <= 0) continue;
      c.tribute!.folk += more;
      people -= more;
    }
  }

  /** A castle lost in a war empties; with nobody left in it, it goes over to the winner. */
  private drain(t: number): void {
    const say = lines(this.host.lang);
    for (const c of [...this.host.warState().castles]) {
      const tribute = c.tribute;
      if (!tribute || t < tribute.next || this.underSiege(c.kingdom, c.id)) continue;
      tribute.next = t + R.CASTLE_FOLK_LOSS_MS;
      const before = tribute.folk;
      tribute.folk -= R.CASTLE_FOLK_LOSS;
      const loser = c.kingdom;
      const k = this.host.kingdom(loser);
      if (k.folk !== undefined) k.folk = Math.max(R.FOLK_MIN, k.folk - R.CASTLE_FOLK_LOSS);
      const code = castleCode(c);
      if (tribute.folk > 0) {
        const low = R.CASTLE_FOLK / 4;
        if (before > low && tribute.folk <= low) this.host.announce(say.emptying(this.host.title(loser), code, c.garrisons), loser);
        continue;
      }
      const winner = tribute.to;
      // whoever is still inside marches home before the walls change hands
      addArmy(k.army, c.army);
      c.army = emptyArmy();
      this.capture(c, winner);
      this.settle(loser);
      // the attacking ruler's name goes on the walls, unless they already have a castle of their own
      const ruler = this.host.court(winner).find((s) => s.rank === 'king');
      if (ruler && !this.principality(ruler.id)) c.bey = ruler.id;
      this.host.announce(say.emptied(this.host.title(winner), this.host.title(loser), code, c.garrisons), winner);
      this.host.focus(winner, 5);
    }
  }

  /** The castles of a state stop paying another one. */
  private release(payer: KingdomId, collector: KingdomId): void {
    const paying = this.castlesOf(payer).filter((c) => c.tribute?.to === collector);
    if (!paying.length) return;
    for (const c of paying) c.tribute = undefined;
    this.host.announce(lines(this.host.lang).levyEnds(this.host.title(payer), this.host.title(collector)), payer);
  }

  /**
   * What each collector takes of a gift to this state: one castle's worth for every castle under
   * tribute (the gift shared among the castles still free), never more than the cap altogether.
   */
  levies(id: KingdomId): { to: KingdomId; share: number }[] {
    const castles = this.castlesOf(id);
    const paying = castles.filter((c) => c.tribute);
    if (!paying.length) return [];
    const whole = Math.min(R.TRIBUTE_CAP, paying.length / Math.max(1, castles.length - paying.length));
    return KINGDOM_IDS.flatMap((to) => {
      const count = paying.filter((c) => c.tribute!.to === to).length;
      return count ? [{ to, share: (whole * count) / paying.length }] : [];
    });
  }

  /**
   * Every TRIBUTE_SOLDIER_MS each state bound to another pays it TRIBUTE_SOLDIERS soldiers: a state under an overlord
   * pays it, and each collector its castles pay is paid once more. They come from the palace reserve first, then from
   * the camps (never one under siege), and only as many as there are.
   */
  private collectSoldiers(): void {
    const fed = new Set<KingdomId>();
    for (const payer of KINGDOM_IDS) {
      const k = this.host.kingdom(payer);
      const collectors = new Set<KingdomId>();
      if (k.overlord) collectors.add(k.overlord);
      for (const c of this.castlesOf(payer)) if (c.tribute) collectors.add(c.tribute.to);
      collectors.delete(payer);
      for (const collector of collectors) {
        const taken = this.levySoldiers(payer, R.TRIBUTE_SOLDIERS);
        if (!taken) continue;
        this.host.kingdom(collector).army.soldier += taken;
        fed.add(collector);
      }
    }
    for (const id of fed) this.settle(id);
  }

  /** Takes up to `wanted` foot soldiers from a state's reserve, then from its camps; says how many it got. */
  private levySoldiers(id: KingdomId, wanted: number): number {
    const camps = this.castlesOf(id)
      .filter((c) => !this.siegeOf(id, c.id))
      .sort((a, b) => b.army.soldier - a.army.soldier);
    let left = wanted;
    for (const army of [this.host.kingdom(id).army, ...camps.map((c) => c.army)]) {
      const take = Math.min(left, Math.floor(army.soldier));
      if (take <= 0) continue;
      army.soldier -= take;
      left -= take;
      if (left <= 0) break;
    }
    return wanted - left;
  }

  /** A fallen castle flies the winner's flag and its land goes with it. */
  private capture(castle: CastleState, winner: KingdomId): void {
    if (castle.bey) this.host.beyLost(castle.bey, castle, winner);
    castle.bey = undefined;
    castle.givers = undefined;
    castle.tribute = undefined;
    castle.army = emptyArmy();
    castle.wallDamage = 0;
    castle.n = this.freeNumber(winner);
    castle.kingdom = winner;
    castle.won = true;
  }

  /**
   * A war is lost. After a raid the loser pays tribute for a while. A conquest brings the state down:
   * half of the survivors join the conqueror and it starts again as a beylik around its palace.
   */
  private subjugate(winnerId: KingdomId, loserId: KingdomId, war: War, helpers: Set<KingdomId>): void {
    const state = this.host.warState();
    const loser = this.host.kingdom(loserId);
    const winner = this.host.kingdom(winnerId);
    const say = lines(this.host.lang);
    const t = this.host.now();
    const annex = war.kind === 'conquest';
    // named before the palace is gone
    const city = this.cityOf(loserId);
    // rebels who beat their overlord are free again
    if (winner.overlord === loserId) this.free(winner);

    // the allies who marched along share the plunder with the leader
    const takers = [winner, ...[...helpers].map((id) => this.host.kingdom(id))];
    for (const key of Object.keys(loser.resources) as (keyof typeof loser.resources)[]) {
      const loot = loser.resources[key] * R.LOOT_SHARE;
      loser.resources[key] -= loot;
      for (const taker of takers) taker.resources[key] = Math.min(99_999, taker.resources[key] + loot / takers.length);
    }
    for (const stat of ['population', 'technology', 'trade', 'defense'] as const) {
      const moved = loser[stat] * R.LOOT_SHARE;
      loser[stat] -= moved;
      winner[stat] += moved;
    }

    // attacks on the loser are called off; a fallen state loses its army abroad, a raided one brings it home
    for (const other of [...this.host.warState().wars]) {
      if (other.attacker === loserId) annex ? this.remove(other) : this.retreat(other);
      else if (other.target === loserId) this.retreat(other);
    }
    for (const guest of [...this.guests()]) {
      if (guest.from === loserId && annex) state.guests = this.guests().filter((g) => g !== guest);
      else if (guest.at === loserId || guest.from === loserId) this.sendHome(guest);
    }
    // whoever paid the loser now pays the conqueror, or goes free after a mere raid
    for (const id of KINGDOM_IDS) {
      const vassal = this.host.kingdom(id);
      if (vassal.overlord !== loserId || id === winnerId) continue;
      if (annex) vassal.overlord = winnerId;
      else this.free(vassal);
    }

    for (const c of state.castles) {
      if (c.tribute?.to !== loserId) continue;
      c.tribute = c.kingdom === winnerId || !annex ? undefined : { ...c.tribute, to: winnerId };
    }

    if (annex) {
      // with the palace gone every castle left goes with it
      for (const c of this.castlesOf(loserId)) this.capture(c, winnerId);
      const palace = this.seatOf(loserId);
      const radius = capitalClaim(loser.level);
      // the winner takes over what the loser held, and gets back what the loser had taken from it
      state.lands = this.lands().filter((land) => !(land.kingdom === loserId && land.from === winnerId));
      for (const land of state.lands) if (land.kingdom === loserId) land.kingdom = winnerId;
      loser.ruin = { x: palace[0], z: palace[1], by: winnerId, until: t + R.RUIN_MS, radius, city };
      loser.landless = true;
      loser.seat = undefined;
      transfer(loser.army, winner.army, 0.5);
      this.settle(winnerId);
      loser.army = emptyArmy();
      loser.points = 0;
      loser.likePoints = 0;
      loser.level = 1;
      loser.empire = false;
      loser.granted = { garrisons: 0 };
      loser.buildings.length = Math.min(3, loser.buildings.length);
    }
    loser.target = undefined;
    loser.wallDamage = 0;
    loser.overlord = winnerId;
    loser.defiant = undefined;
    loser.annexed = annex;
    loser.freeAt = loser.points + R.INDEPENDENCE_POINTS;
    loser.tributeUntil = annex ? 0 : t + R.TRIBUTE_MS;
    // a fallen state has nothing to attack while its palace burns; a raided one is left alone for a while
    loser.shieldUntil = annex ? t + R.RUIN_MS : war.tent ? t + R.TENT_SHIELD_MS : this.spendSiege(loser);
    winner.target = undefined;

    const a = this.host.title(winnerId);
    const b = this.host.title(loserId);
    const news = (annex ? say.annexed : say.tribute)(a, b);
    this.host.announce(annex ? `${say.fallen(city)} ${news} ${say.burning(b, a)}` : news, winnerId);
    this.host.celebrate(winnerId, annex ? `${b} fethedildi` : `${b} haraca bağlandı`, annex ? 8 : 4);
    for (const id of helpers) this.host.celebrate(id, 'Müttefik zaferi', 2);
    this.host.focus(loserId, 7);

    if (KINGDOM_IDS.every((id) => id === winnerId || (this.host.kingdom(id).overlord === winnerId && this.host.kingdom(id).annexed))) {
      this.host.announce(say.worldConqueror(a), winnerId);
      this.host.celebrate(winnerId, 'Diyar Fatihi', 20);
    }
  }

  private free(k: Kingdom): void {
    const overlord = k.overlord;
    k.overlord = undefined;
    k.annexed = false;
    k.freeAt = undefined;
    k.tributeUntil = 0;
    k.shieldUntil = Math.max(k.shieldUntil, this.host.now() + R.SHIELD_MS);
    if (!overlord) return;
    this.host.announce(lines(this.host.lang).independence(this.host.title(k.id)), k.id);
    this.host.celebrate(k.id, 'Bağımsızlık', 3);
    this.host.focus(k.id, 5);
  }

  // ---- output ------------------------------------------------------------------

  /** A banned viewer leaves no name on any castle. */
  forget(viewer: string): void {
    for (const c of this.host.warState().castles) {
      if (c.givers) delete c.givers[viewer];
      if (c.bey !== viewer) continue;
      c.bey = Object.entries(c.givers ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0];
    }
  }

  /** Whose name a castle carries: its own lord's, else (once finished) the state's ruler's. */
  private lord(c: CastleState): Castle['bey'] {
    const id = c.bey ?? (isCastle(c.garrisons) ? this.host.court(c.kingdom).find((s) => s.rank === 'king')?.id : undefined);
    const player = id === undefined ? undefined : this.host.player(id);
    return player && { nickname: player.nickname, avatarUrl: player.avatarUrl };
  }

  castles(id: KingdomId): Castle[] {
    return this.castlesOf(id).map((c) => ({
      code: castleCode(c),
      x: c.x,
      z: c.z,
      garrisons: c.garrisons,
      palace: c.palace,
      army: wholeArmy(c.army),
      walls: Math.max(0, 1 - c.wallDamage / this.castleWallMax(c)),
      bey: this.lord(c),
      tributeTo: c.tribute?.to,
      folk: c.tribute?.folk,
    }));
  }

  snapshot(): WarSnapshot[] {
    return this.host.warState().wars.map((w) => {
      const castle = this.byId(w.castle);
      const target = this.host.kingdom(w.target);
      const max = castle ? this.castleWallMax(castle) : this.capitalWallMax(target);
      return {
        id: w.id,
        kind: w.kind,
        support: w.support,
        tent: w.tent,
        attacker: w.attacker,
        target: w.target,
        castle: castle && castleCode(castle),
        phase: w.phase,
        startedAt: w.startedAt,
        arrivesAt: w.arrivesAt,
        army: wholeArmy(w.army),
        initial: Math.round(w.initial),
        defenderStrength: Math.ceil(this.defenders(w).reduce((sum, a) => sum + armyStrength(a), 0)),
        ...this.odds(w),
        bonus: this.wallBonus(w),
        walls: Math.max(0, 1 - (castle ?? target).wallDamage / max),
        from: w.from,
        to: w.to,
        camp: w.camp,
        endsAt:
          w.phase === 'battle' ? w.arrivesAt + R.BATTLE_MAX_SECONDS * 1000 : w.phase === 'muster' ? w.arrivesAt + R.CAMP_SECONDS * 1000 : undefined,
        convoys: (w.convoys ?? []).map((c) => ({ ...c, army: wholeArmy(c.army) })),
      };
    });
  }
}
