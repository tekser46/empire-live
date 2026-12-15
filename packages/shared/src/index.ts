/** Types and constants shared by the server, the engine, the connector and both frontends. */
import world from './world.json';

export const WORLD = world;

/** The order matters: it is the owner index of the land map and matches KINGDOM_ORDER in terrain.py. */
export const KINGDOM_IDS = ['turk', 'kurdistan', 'irak', 'iran', 'rus', 'lehistan', 'alman', 'fransa', 'ingiliz', 'arap'] as const;
export type KingdomId = (typeof KINGDOM_IDS)[number];

export interface KingdomInfo {
  short: string;
  /** what a viewer types to join */
  word: string;
  capital: string;
  command: string;
  color: string;
  accent: string;
  /** name of the state at each of its five ranks, after regional history */
  titles: [string, string, string, string, string];
  /** what its ruler is called at each rank */
  rulers: [string, string, string, string, string];
  /** what a viewer's own principality is called here */
  beylik: string;
  /** the settlement's historical name at each of the seven levels */
  stages: [string, string, string, string, string, string, string];
}

/** The states' colours on the map and in the panel. Their flags are drawn in `apps/game/src/scene/flags.ts`. */
export const KINGDOMS: Record<KingdomId, KingdomInfo> = {
  // Anatolian beyliks, then the sultanates and empire that grew out of them
  turk: { short: 'Türk', word: 'türk', beylik: 'Beyliği', capital: 'İstanbul', command: '!turk', color: '#d4404b', accent: '#ffd166',
    titles: ['Türk Beyliği', 'Türk Devleti', 'Türk Sultanlığı', 'Türk İmparatorluğu', 'Büyük Türk Medeniyeti'],
    rulers: ['Bey', 'Han', 'Sultan', 'İmparator', 'Cihan Hakanı'],
    stages: ['Oba', 'Köy', 'Kasaba', 'Şehir', 'Ulu Şehir', 'Payitaht', 'Dersaadet'] },
  // the mirliks of Botan, Soran and Baban; the Ayyubid sultanate
  kurdistan: { short: 'Kürdistan', word: 'kürdistan', beylik: 'Mîrliği', capital: 'Erbil', command: '!kurdistan', color: '#35b36b', accent: '#ffe27a',
    titles: ['Kürt Mirliği', 'Kürdistan Devleti', 'Kürdistan Sultanlığı', 'Kürdistan İmparatorluğu', 'Büyük Kürt Medeniyeti'],
    rulers: ['Mîr', 'Melik', 'Sultan', 'İmparator', 'Mîrê Mîran'],
    stages: ['Zozan', 'Gund', 'Bajarok', 'Bajar', 'Bajarê Mezin', 'Paytext', 'Şaristan'] },
  // the Zengid atabegate of Mosul
  irak: { short: 'Irak', word: 'ırak', beylik: 'Emirliği', capital: 'Bağdat', command: '!irak', color: '#e39433', accent: '#3d7bd9',
    titles: ['Irak Atabegliği', 'Irak Devleti', 'Irak Sultanlığı', 'Irak İmparatorluğu', 'Büyük Irak Medeniyeti'],
    rulers: ['Atabeg', 'Melik', 'Sultan', 'İmparator', 'Sultanü’l-Âlem'],
    stages: ['Hayme', 'Karye', 'Belde', 'Medîne', 'Kûre', 'Dârülhilâfe', 'Medînetü’s-Selâm'] },
  // the atabeys of Azerbaijan and Fars; the shahs
  iran: { short: 'İran', word: 'iran', beylik: 'Hanlığı', capital: 'İsfahan', command: '!iran', color: '#9157cc', accent: '#fff1c4',
    titles: ['İran Atabeyliği', 'İran Devleti', 'İran Şahlığı', 'İran İmparatorluğu', 'Büyük İran Medeniyeti'],
    rulers: ['Atabey', 'Melik', 'Şah', 'Şahanşah', 'Şah-ı Cihan'],
    stages: ['Urdugâh', 'Deh', 'Şehrek', 'Şehr', 'Şehristan', 'Dârüssaltana', 'Îrânşehr'] },
  // the principalities of the Rus and the tsardom of Muscovy
  rus: { short: 'Rus', word: 'rus', beylik: 'Knezliği', capital: 'Moskova', command: '!rus', color: '#2f9fd6', accent: '#fff1c4',
    titles: ['Rus Knezliği', 'Rus Devleti', 'Rus Çarlığı', 'Rus İmparatorluğu', 'Büyük Rus Medeniyeti'],
    rulers: ['Knez', 'Büyük Knez', 'Çar', 'İmparator', 'Çarlar Çarı'],
    stages: ['Stan', 'Derevnya', 'Selo', 'Posad', 'Gorod', 'Stolitsa', 'Belokamennaya'] },
  // the Piast duchies, the Polish crown and the union with Lithuania
  lehistan: { short: 'Lehistan', word: 'lehistan', beylik: 'Dükalığı', capital: 'Krakov', command: '!lehistan', color: '#e2557f', accent: '#fff1c4',
    titles: ['Leh Dükalığı', 'Lehistan Krallığı', 'Lehistan-Litvanya Birliği', 'Lehistan İmparatorluğu', 'Büyük Leh Medeniyeti'],
    rulers: ['Dük', 'Kral', 'Büyük Kral', 'İmparator', 'Krallar Kralı'],
    stages: ['Oboz', 'Wies', 'Osada', 'Miasteczko', 'Miasto', 'Stolica', 'Grod Kraka'] },
  // the German counties and duchies, the kingdom and the empire
  alman: { short: 'Alman', word: 'alman', beylik: 'Kontluğu', capital: 'Berlin', command: '!alman', color: '#6d7480', accent: '#ffd166',
    titles: ['Alman Kontluğu', 'Alman Dükalığı', 'Alman Krallığı', 'Alman İmparatorluğu', 'Büyük Alman Medeniyeti'],
    rulers: ['Kont', 'Dük', 'Kral', 'Kayzer', 'Cihan Kayzeri'],
    stages: ['Lager', 'Weiler', 'Dorf', 'Markt', 'Stadt', 'Residenz', 'Kaiserstadt'] },
  // the Frankish counties and the French crown
  fransa: { short: 'Fransız', word: 'fransa', beylik: 'Senyörlüğü', capital: 'Paris', command: '!fransa', color: '#3b4fd1', accent: '#ffe27a',
    titles: ['Frank Kontluğu', 'Fransa Dükalığı', 'Fransa Krallığı', 'Fransa İmparatorluğu', 'Büyük Fransız Medeniyeti'],
    rulers: ['Kont', 'Dük', 'Kral', 'İmparator', 'Güneş Kral'],
    stages: ['Camp', 'Hameau', 'Village', 'Bourg', 'Ville', 'Ville Royale', 'Ville Lumiere'] },
  // the Anglo-Saxon earldoms and the English and British crowns
  ingiliz: { short: 'İngiliz', word: 'ingiliz', beylik: 'Lordluğu', capital: 'Londra', command: '!ingiliz', color: '#14a39a', accent: '#ffd166',
    titles: ['İngiliz Kontluğu', 'İngiltere Krallığı', 'Britanya Krallığı', 'Britanya İmparatorluğu', 'Büyük İngiliz Medeniyeti'],
    rulers: ['Lord', 'Kral', 'Yüce Kral', 'İmparator', 'Denizlerin Hâkimi'],
    stages: ['Steading', 'Hamlet', 'Thorpe', 'Burh', 'Borough', 'City', 'Royal City'] },
  // the Umayyad emirate and state, ruled from Damascus
  arap: { short: 'Emevî', word: 'arap', beylik: 'Şeyhliği', capital: 'Şam', command: '!arap', color: '#c9b13a', accent: '#1f5f43',
    titles: ['Emevî Emirliği', 'Emevî Devleti', 'Emevî Sultanlığı', 'Emevî İmparatorluğu', 'Büyük Arap Medeniyeti'],
    rulers: ['Emir', 'Melik', 'Sultan', 'İmparator', 'Sultanlar Sultanı'],
    stages: ['Menzil', 'Vâha', 'Sûk', 'Rabad', 'Kasr', 'Hâdıra', 'Şâm-ı Şerif'] },
};

/** "türk · kürdistan · ırak · …": every word a viewer may type to join. */
export const KINGDOM_WORDS: string = KINGDOM_IDS.map((id) => KINGDOMS[id].word).join(' · ');

/** Settlement stages of the capital, earned with power and buildings. */
/** Every state climbs the same seven levels at the same thresholds; only the names differ. */
export const MAX_LEVEL = 7;

/** The points ("güç") at which each of the seven levels begins. Only viewers' support earns points. */
/** A Universe is 449,990 points: the palace (level 6) asks for ten of them, the last level for ten more. */
export const LEVEL_POINTS = [0, 25_000, 100_000, 300_000, 1_000_000, 4_400_000, 8_800_000] as const;
export function levelFor(points: number): number {
  let level = 1;
  while (level < MAX_LEVEL && points >= LEVEL_POINTS[level]) level++;
  return level;
}
/** From this level (the empire) the castle at the capital becomes a walled palace. */
export const PALACE_LEVEL = 6;

/** A garrison rises every this many points. Ten on one spot make it a castle. */
export const GARRISON_POINTS = 5_000;
export const CASTLE_GARRISONS = 10;
export const CASTLE_POINTS = GARRISON_POINTS * CASTLE_GARRISONS;
/** Support beyond this many points also pushes a state's borders out. */
export const SPREAD_POINTS = 1_500_000;

/** A post is a garrison camp until ten garrisons stand there, then a castle. */
export const isCastle = (garrisons: number): boolean => garrisons >= CASTLE_GARRISONS;
const FORT_WORDS = {
  nom: ['garnizonu', 'kalesi'],
  acc: ['garnizonunu', 'kalesini'],
  dat: ['garnizonuna', 'kalesine'],
  gen: ['garnizonunun', 'kalesinin'],
} as const;
/** "Ankara kalesi" once it is one, "Ankara garnizonu" until then. */
export const fortName = (code: string, garrisons: number, form: keyof typeof FORT_WORDS = 'nom'): string =>
  `${code} ${FORT_WORDS[form][isCastle(garrisons) ? 1 : 0]}`;

/** How far land is claimed around a capital and around a castle, in map units. */
export const capitalClaim = (level: number): number => 6.5 + level * 0.7;
export const castleClaim = (garrisons: number): number => 5 + garrisons * 0.15;
/**
 * Support beyond `SPREAD_POINTS` keeps pushing the borders out, around smaller states. How much wider
 * every claim of the state is drawn, in half-unit steps.
 */
export const borderSpread = (points: number): number =>
  Math.floor(Math.min(9, Math.sqrt(Math.max(0, points - SPREAD_POINTS)) / 250) * 2) / 2;

export interface Claim {
  kingdom: KingdomId;
  x: number;
  z: number;
  radius: number;
}

/** Whose land a point is: the claim that reaches deepest over it, if any reaches it at all. */
export function claimant(x: number, z: number, claims: Claim[]): KingdomId | undefined {
  let best = 1;
  let owner: KingdomId | undefined;
  for (const claim of claims) {
    const depth = Math.hypot(x - claim.x, z - claim.z) / claim.radius;
    if (depth < best) [best, owner] = [depth, claim.kingdom];
  }
  return owner;
}
// ---- the month's record ---------------------------------------------------------------

/** A viewer named in a month's record. */
export interface Honoree {
  nickname: string;
  /** coins gifted to their state that month */
  coins: number;
}

/** One state as a month left it. */
export interface StateRecord {
  id: KingdomId;
  title: string;
  level: number;
  points: number;
  /** share of the map's dry land within its borders, 0..1 */
  land: number;
  castles: number;
  palaces: number;
  people: number;
  ruler?: Honoree & { title: string };
  viziers: Honoree[];
}

export interface SeasonRecord {
  season: number;
  /** "2026-12" */
  month: string;
  /** strongest first: the first is the month's champion, its ruler the month's emperor */
  states: StateRecord[];
}

type Ring = number[][];

const within = (x: number, z: number, ring: Ring): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i]!;
    const [bx, bz] = ring[j]!;
    if (az! > z !== bz! > z && x < ((bx! - ax!) * (z - az!)) / (bz! - az!) + ax!) inside = !inside;
  }
  return inside;
};

let dry: [number, number][] | undefined;
/** The dry spots of the map on a grid fine enough to weigh one state's land against another's. */
function drySpots(step = 1.5): [number, number][] {
  if (dry) return dry;
  const { xMin, xMax, zMin, zMax } = WORLD.bounds;
  const seas = WORLD.seas as Ring[];
  const lakes = WORLD.lakes as Ring[];
  const islands = WORLD.islands as Ring[];
  dry = [];
  for (let x = xMin + step / 2; x < xMax; x += step)
    for (let z = zMin + step / 2; z < zMax; z += step) {
      const wet = lakes.some((r) => within(x, z, r)) || (seas.some((r) => within(x, z, r)) && !islands.some((r) => within(x, z, r)));
      if (!wet) dry.push([x, z]);
    }
  return dry;
}

/** What share of the map's dry land each state's claims hold. */
export function landShares(claims: Claim[]): Record<KingdomId, number> {
  const held = Object.fromEntries(KINGDOM_IDS.map((id) => [id, 0])) as Record<KingdomId, number>;
  const spots = drySpots();
  for (const [x, z] of spots) {
    const owner = claimant(x, z, claims);
    if (owner) held[owner]++;
  }
  for (const id of KINGDOM_IDS) held[id] /= spots.length;
  return held;
}

/** From this level (the sultanate) a state's land is painted on the map; before that only its border is drawn. */
export const COLOR_LEVEL = 5;

/** Political rank for each of the seven levels: two levels per rank, one for the sultanate. */
export const rankOf = (level: number): number => [0, 0, 1, 1, 2, 3, 4][Math.min(Math.max(level, 1), 7) - 1];
/** Every this many coins of a viewer's gifts raise a garrison in their name; ten make it their castle. */
export const BEYLIK_COINS = 500;
/** "Ayşe Mîrliği" */
export const beylikName = (nickname: string, id: KingdomId): string => `${nickname} ${KINGDOMS[id].beylik}`;

export const kingdomTitle = (id: KingdomId, level: number): string => KINGDOMS[id].titles[rankOf(level)];
export const rulerTitle = (id: KingdomId, level: number): string => KINGDOMS[id].rulers[rankOf(level)];
/** "Türk Devleti" → "Türk Devleti’nin", "Irak Sultanlığı" → "Irak Sultanlığı’nın". For names ending in a vowel. */
export function genitive(name: string): string {
  const vowel = [...name.toLocaleLowerCase('tr-TR')].reverse().find((c) => 'aeıioöuü'.includes(c)) ?? 'i';
  const suffix = 'aı'.includes(vowel) ? 'nın' : 'ei'.includes(vowel) ? 'nin' : 'ou'.includes(vowel) ? 'nun' : 'nün';
  return `${name}’${suffix}`;
}

/** "…ne" / "…na": every title ends in a possessive ("Devleti", "Sultanlığı"). */
export function dative(name: string): string {
  const vowel = [...name.toLocaleLowerCase('tr-TR')].reverse().find((c) => 'aeıioöuüâîû'.includes(c)) ?? 'i';
  return `${name}’${'eiöüî'.includes(vowel) ? 'ne' : 'na'}`;
}

/** The historical name of a state's settlement at this level ("Oba", "Gund", "Deh"…). */
export const stageName = (id: KingdomId, level: number): string => KINGDOMS[id].stages[Math.min(Math.max(level, 1), MAX_LEVEL) - 1];

export const RESOURCE_KEYS = ['gold', 'wood', 'stone', 'iron', 'food'] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];
export type Resources = Record<ResourceKey, number>;

export const BUILDING_TYPES = ['house', 'farm', 'lumber', 'quarry', 'mine', 'market', 'tower', 'academy'] as const;
export type BuildingType = (typeof BUILDING_TYPES)[number];

export const BUILDING_NAMES: Record<BuildingType, string> = {
  house: 'ev',
  farm: 'çiftlik',
  lumber: 'kereste atölyesi',
  quarry: 'taş ocağı',
  mine: 'demir madeni',
  market: 'ticaret merkezi',
  tower: 'gözetleme kulesi',
  academy: 'ilim evi',
};

export interface Building {
  id: number;
  type: BuildingType;
  slot: number;
  /** 0..1, 1 = finished */
  progress: number;
}

export interface LiveUser {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl?: string;
}

export type LiveEvent = { id: string; ts: number; user: LiveUser } & (
  | { type: 'comment'; text: string }
  | { type: 'like'; count: number }
  | { type: 'gift'; giftName: string; count: number; coins: number }
  | { type: 'follow' }
  | { type: 'share' }
  | { type: 'join' }
);
export type LiveEventType = LiveEvent['type'];

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error';
export interface ConnectionStatus {
  state: ConnectionState;
  username?: string;
  message?: string;
  attempts?: number;
}

export const GIFT_EFFECTS = ['flowers', 'hearts', 'galaxy', 'lion', 'universe'] as const;
export type GiftEffect = (typeof GIFT_EFFECTS)[number];

export type Weather = 'clear' | 'cloudy' | 'rain' | 'fog' | 'sandstorm';
export const WEATHERS: Weather[] = ['clear', 'cloudy', 'rain', 'fog', 'sandstorm'];

/**
 * Soldiers. `strength` is how much killing one takes, and what power is counted in. `attack` is what
 * one deals storming a place, `defence` what one deals holding it, and `siege` how much of its
 * strength tells when the men hammer at walls. Who is strong against whom: STANDARD_COUNTERS.
 * A horseman is worth two foot soldiers, a spearman two horsemen, a musketeer three of either.
 * Cannons are few and very heavy, and open breaches of their own (see CANNONS_PER_BREACH).
 */
export const UNITS = {
  soldier: { name: 'Asker', strength: 1, attack: 1, defence: 1, siege: 1 },
  archer: { name: 'Okçu', strength: 1.5, attack: 1.2, defence: 2.4, siege: 0.5 },
  spearman: { name: 'Mızraklı', strength: 1.5, attack: 1.5, defence: 1.5, siege: 0.8 },
  mace: { name: 'Gürzlü', strength: 2, attack: 2, defence: 1.5, siege: 1.5 },
  cavalry: { name: 'Süvari', strength: 2, attack: 2, defence: 2, siege: 0.3 },
  musketeer: { name: 'Tüfekli', strength: 3, attack: 3, defence: 3, siege: 0.6 },
  guard: { name: 'Muhafız', strength: 4, attack: 4, defence: 4, siege: 1 },
  chariot: { name: 'Savaş arabası', strength: 3.5, attack: 3.5, defence: 3.5, siege: 0.3 },
  heavy: { name: 'Ağır süvari', strength: 5, attack: 5, defence: 5, siege: 0.3 },
  cannon: { name: 'Top', strength: 300, attack: 300, defence: 200, siege: 0 },
  elite: { name: 'Hassa askeri', strength: 6, attack: 6, defence: 6, siege: 1 },
} as const;
/** this many cannons open one breach with each volley */
export const CANNONS_PER_BREACH = 10;
/** and this many breaches are the wall gone */
export const WALL_BREACHES = 100;
/** an army that reaches the walls first lands and closes its ring: no blows for this long */
export const SIEGE_DEPLOY_SECONDS = 6;
export type UnitKind = keyof typeof UNITS;
export const UNIT_KINDS = Object.keys(UNITS) as UnitKind[];
export type Army = Record<UnitKind, number>;

export const emptyArmy = (): Army => Object.fromEntries(UNIT_KINDS.map((k) => [k, 0])) as Army;
export const armyOf = (part: Partial<Army>): Army => ({ ...emptyArmy(), ...part });
export const armyStrength = (a: Army): number => UNIT_KINDS.reduce((sum, k) => sum + a[k] * UNITS[k].strength, 0);
export const armyCount = (a: Army): number => UNIT_KINDS.reduce((sum, k) => sum + a[k], 0);
/** Horsemen and chariots. */
export const MOUNTED: UnitKind[] = ['cavalry', 'chariot', 'heavy'];
/** how many times over a kind deals its blows against another; a kind not listed gets the plain blow */
export type Counters = Partial<Record<UnitKind, number>>;
/**
 * Who is strong against whom. Every kind beats someone and is beaten by someone: spears and muskets
 * stop horsemen, horsemen ride down bowmen and guns, maces crack armour, swords get inside spears.
 */
export const STANDARD_COUNTERS: Record<UnitKind, Counters> = {
  soldier: { spearman: 1.5 },
  archer: { spearman: 1.5, mace: 1.5 },
  spearman: { cavalry: 8 / 3, chariot: 8 / 3, heavy: 8 / 3 },
  mace: { guard: 1.5, heavy: 1.5, elite: 1.5 },
  cavalry: { archer: 2, cannon: 2 },
  musketeer: { cavalry: 2, chariot: 2, heavy: 2 },
  guard: { spearman: 1.5, musketeer: 1.5 },
  chariot: { soldier: 1.5, archer: 2, cannon: 1.5 },
  heavy: { soldier: 1.5, archer: 1.5, cavalry: 1.5, cannon: 1.5 },
  cannon: { spearman: 1.5, musketeer: 1.5 },
  elite: { guard: 1.25 },
};
/** The blows one soldier of a kind deals, and whom it deals them harder, as the panel may set them. */
export interface UnitStat {
  attack: number;
  defence: number;
  versus: Counters;
}
export type UnitStats = Record<UnitKind, UnitStat>;
/** the figures a fresh installation starts with */
export const STANDARD_STATS = Object.fromEntries(
  UNIT_KINDS.map((k) => [k, { attack: UNITS[k].attack, defence: UNITS[k].defence, versus: STANDARD_COUNTERS[k] }]),
) as UnitStats;
/**
 * What an army deals, given who stands against it: every kind's blow is weighed by how much of the
 * enemy, counted in strength, is of each sort it is strong against.
 */
function dealt(a: Army, stat: 'attack' | 'defence', foe: Army | undefined, stats: UnitStats): number {
  const total = foe ? armyStrength(foe) : 0;
  const shares = total > 0 ? UNIT_KINDS.filter((k) => foe![k] > 0).map((k) => [k, (foe![k] * UNITS[k].strength) / total] as const) : [];
  return UNIT_KINDS.reduce((sum, k) => {
    if (!a[k]) return sum;
    const unit = stats[k];
    const edge = shares.length ? shares.reduce((e, [other, share]) => e + share * (unit.versus[other] ?? 1), 0) : 1;
    return sum + a[k] * unit[stat] * edge;
  }, 0);
}
export const attackPower = (a: Army, foe?: Army, stats = STANDARD_STATS): number => dealt(a, 'attack', foe, stats);
export const defencePower = (a: Army, foe?: Army, stats = STANDARD_STATS): number => dealt(a, 'defence', foe, stats);
export const siegePower = (a: Army): number => UNIT_KINDS.reduce((sum, k) => sum + a[k] * UNITS[k].strength * UNITS[k].siege, 0);

/** TikTok gifts the panel and the simulator offer to try; names and prices are TikTok's. */
export const GIFTS: { gift: string; coins: number }[] = [
  { gift: 'Rose', coins: 1 },
  { gift: 'Finger Heart', coins: 5 },
  { gift: 'Perfume', coins: 20 },
  { gift: 'Doughnut', coins: 30 },
  { gift: 'Hand Hearts', coins: 100 },
  { gift: 'Corgi', coins: 299 },
  { gift: 'Money Gun', coins: 500 },
  { gift: 'Swan', coins: 699 },
  { gift: 'Galaxy', coins: 1000 },
  { gift: 'Motorcycle', coins: 2988 },
  { gift: 'Lion', coins: 29999 },
  { gift: 'Universe', coins: 44999 },
];
/** A coin given puts this much gold in the state's treasury. */
export const GOLD_PER_COIN = 1;

/** What the ruler buys with the treasury: `gold` pays for `per` of them. Viewers write "!<command> <how many>". */
export interface PriceRow {
  kind: UnitKind;
  command: string;
  per: number;
  gold: number;
}
export const UNIT_PRICES: PriceRow[] = [
  { kind: 'soldier', command: 'asker', per: 10, gold: 1 },
  { kind: 'archer', command: 'okçu', per: 10, gold: 1 },
  { kind: 'spearman', command: 'mızraklı', per: 10, gold: 2 },
  { kind: 'cavalry', command: 'süvari', per: 10, gold: 3 },
  { kind: 'musketeer', command: 'tüfekli', per: 10, gold: 5 },
  { kind: 'cannon', command: 'topçu', per: 1, gold: 10 },
];
export const goldFor = (count: number, row: PriceRow): number => Math.ceil((count * row.gold) / row.per);
export const countFor = (gold: number, row: PriceRow): number => Math.floor((gold * row.per) / row.gold);

/** The kinds of soldier a viewer can tell apart on the field: the guide, the panel and the site group by them. */
export const TROOP_GROUPS: { icon: string; name: string; units: UnitKind[] }[] = [
  { icon: '⚔️', name: 'Asker', units: ['soldier', 'mace', 'guard', 'elite'] },
  { icon: '🏹', name: 'Okçu', units: ['archer'] },
  { icon: '🔱', name: 'Mızraklı', units: ['spearman'] },
  { icon: '🐎', name: 'Süvari', units: ['cavalry', 'chariot', 'heavy'] },
  { icon: '🔫', name: 'Tüfekli', units: ['musketeer'] },
  { icon: '💣', name: 'Top', units: ['cannon'] },
];
export const inGroup = (troops: Partial<Army>, units: UnitKind[]): number => units.reduce((sum, k) => sum + (troops[k] ?? 0), 0);
/** "1.000 süvari + 500 top" */
export const troopsText = (troops: Partial<Army>): string =>
  UNIT_KINDS.filter((k) => troops[k])
    .map((k) => `${troops[k]!.toLocaleString('tr-TR')} ${UNITS[k].name.toLocaleLowerCase('tr-TR')}`)
    .join(' + ') || 'asker yok';

/** A castle on the land, earned with points and addressed by its code (K1, K2…). */
export interface Castle {
  code: string;
  x: number;
  z: number;
  /** garrisons standing there, 1..10: a camp until ten, then a castle */
  garrisons: number;
  /** a second palace, taken from a conquered state */
  palace?: boolean;
  army: Army;
  /** 0..1 */
  walls: number;
  /** the viewer the castle is named after: whoever raised the most garrisons for it */
  bey?: Pick<LiveUser, 'nickname' | 'avatarUrl'>;
  /** the state this castle pays tribute to, after losing a war against it */
  tributeTo?: KingdomId;
  /** the people left in a castle under tribute; with none it falls to that state */
  folk?: number;
}

/** A viewer's standing in their state. Guests picked a state but have not joined its people yet. */
export type Rank = 'king' | 'vizier' | 'serasker' | 'commander' | 'soldier' | 'people' | 'guest';
export const RANK_NAMES: Record<Rank, string> = {
  king: 'Hükümdar',
  vizier: 'Vezir',
  serasker: 'Serasker',
  commander: 'Komutan',
  soldier: 'Asker',
  people: 'Halk',
  guest: 'Misafir',
};

/** A seat at court, held by those with the most standing: ruler, two viziers, serasker, five commanders. */
export interface Commander {
  id: string;
  nickname: string;
  avatarUrl?: string;
  coins: number;
  /** gifts, likes, comments and shares together */
  standing: number;
}

/** A raid makes the loser pay tribute; a conquest annexes its land; relief marches to help an ally. */
export type WarKind = 'raid' | 'conquest' | 'relief';

export interface WarSnapshot {
  id: number;
  kind: WarKind;
  /** set on an ally's army: the kingdom whose campaign it joined */
  support?: KingdomId;
  /** a war between two principalities: tents against tents */
  tent?: boolean;
  attacker: KingdomId;
  target: KingdomId;
  /** code of the castle being marched on; without it the army is bound for the capital */
  castle?: string;
  /** where the current march ends */
  to: MapPoint;
  /** the war camp of a big offensive; it stands until the war is over */
  camp?: MapPoint;
  /** "muster": gathering at the camp, `arrivesAt` is when everybody is there */
  phase: 'muster' | 'march' | 'battle';
  startedAt: number;
  arrivesAt: number;
  army: Army;
  /** strength when the army set out, for the progress bar */
  initial: number;
  defenderStrength: number;
  /** what the attackers deal, and what the defence deals back with the walls counted: the bigger wins */
  attack: number;
  defence: number;
  /** how many times over the walls make each defender count */
  bonus: number;
  /** 0..1 */
  walls: number;
  /** map points the columns set out from */
  from: [number, number][];
  /** muster: when the assault starts by itself; battle: when the siege ends for the defender */
  endsAt?: number;
  /** reinforcements still on the road */
  convoys: Convoy[];
}

export interface Convoy {
  defending: boolean;
  army: Army;
  from: MapPoint[];
  to: MapPoint;
  startedAt: number;
  arrivesAt: number;
}

export type MapPoint = [number, number];

export function capitalPoint(id: KingdomId): MapPoint {
  return [world.capitals[id].x, world.capitals[id].z];
}

/** March route between two map points. Traffic to and from Africa goes round by land. */
export function landRoute(from: MapPoint, to: MapPoint): MapPoint[] {
  const sinai = world.sinai as number[][];
  // Africa is south-west of the Sinai; Anatolia lies just as far west, but far to the north
  const west = (p: MapPoint) => p[0] < sinai[0][0] && p[1] > sinai[1][1] - 10;
  if (west(from) === west(to)) return [from, to];
  const bridge = sinai.map((p) => [p[0], p[1]] as MapPoint);
  const [inside, outside] = west(from) ? [from, to] : [to, from];
  // armies bound for the far north keep to the coast road instead of cutting across the sea
  if (outside[1] < bridge[bridge.length - 1][1] - 8) bridge.push([world.cilicia[0], world.cilicia[1]]);
  const path = [inside, ...bridge, outside];
  return west(from) ? path : path.reverse();
}

export function routeLength(path: MapPoint[]): number {
  return path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
}

export interface KingdomSnapshot {
  id: KingdomId;
  level: number;
  /** points earned from viewers; they set the level and raise castles */
  power: number;
  /** gold from gifts, for the ruler to spend on soldiers */
  treasury: number;
  /** soldiers standing guard in an ally's land */
  guests: Army;
  /** points at which the next level begins (absent at the top) */
  nextAt?: number;
  /** strength of every soldier it has */
  soldiers: number;
  members: number;
  activeMembers: number;
  resources: Resources;
  population: number;
  technology: number;
  trade: number;
  defense: number;
  seasonPoints: number;
  boosted: boolean;
  buildings: Building[];
  /** soldiers quartered at the capital */
  army: Army;
  castles: Castle[];
  king?: Commander;
  viziers: Commander[];
  serasker?: Commander;
  /** commander i holds the i-th castle */
  commanders: Commander[];
  /** 0..1 */
  walls: number;
  /** who this state pays tribute to, after losing a war */
  overlord?: KingdomId;
  /** nobody has supported it for days: it has lost all protection */
  abandoned: boolean;
  /** points at which it declares independence, while it pays tribute */
  freeAt?: number;
  /** conquered: it starts over as a small principality under its conqueror */
  annexed: boolean;
  tributeUntil: number;
  /** the ruler has asked allies for help until then */
  helpUntil: number;
  /** where the palace stands, once the old capital has been overrun */
  seat?: MapPoint;
  /** the palace has fallen and no new one stands yet: no town, no land of its own */
  landless?: boolean;
  /** the people behind the state: every act of support brings more */
  folk: number;
  /** the burning palace, until a new bey comes forward or the day runs out */
  ruin?: { x: number; z: number; until: number };
  /** the town the palace stands in now */
  city: string;
  /** cannot be attacked before this */
  shieldUntil: number;
  target?: { kingdom: KingdomId };
}

export interface PlayerSummary {
  id: string;
  nickname: string;
  avatarUrl?: string;
  kingdom?: KingdomId;
  level: number;
  xp: number;
}

export interface FeedItem {
  id: number;
  ts: number;
  text: string;
  kingdom?: KingdomId;
}

export type TournamentType = 'trade' | 'construction' | 'gathering' | 'technology';

/** The streamer holding the camera from the panel: a state to look at, or a point of the map. */
export interface CameraHold {
  kingdom?: KingdomId;
  x?: number;
  z?: number;
  /** how far back the camera stands */
  distance: number;
}
/** where it may be taken: the map, and from a castle's walls to the whole world */
export const CAMERA_LIMITS = { xMin: -108, xMax: 84, zMin: -126, zMax: 96, near: 32, far: 440 };
/** a camera nobody touches goes back to following the game */
export const CAMERA_IDLE_MS = 180_000;
/** higher up the further back it stands */
export const cameraElevation = (distance: number): number => 0.78 + 0.4 * Math.min(1, Math.max(0, (distance - 60) / 340));

export interface Snapshot {
  serverTime: number;
  camera?: CameraHold | null;
  /** one season is one calendar month: `day` of `days`, `month` as "2026-12" */
  season: { number: number; month: string; day: number; days: number; dayEndsAt: number };
  tournament: { type: TournamentType; title: string; endsAt: number; scores: Record<KingdomId, number> };
  quest: { kingdom: KingdomId; progress: number; goal: number; endsAt: number } | null;
  alliances: { a: KingdomId; b: KingdomId; endsAt: number }[];
  env: { timeOfDay: number; weather: Weather };
  kingdoms: KingdomSnapshot[];
  wars: WarSnapshot[];
  /** homelands taken over whole, drawn in their holder's colour */
  lands: Claim[];
  /** what each gift sends right now, as the panel set it */
  /** what the ruler pays for each kind of soldier */
  prices: PriceRow[];
  /** how hard each kind of soldier strikes right now, as the panel set it */
  units: UnitStats;
  /** strongest kingdom; its music plays */
  leader: KingdomId;
  topPlayers: PlayerSummary[];
  feed: FeedItem[];
  totals: { players: number; likes: number };
  /** the like goal everybody on the stream fills together */
  likeGoal: { count: number; target: number; soldiers: number };
  /** set on the copy sent to people watching on the web */
  spectator?: boolean;
  /** the war hour: running until `until`, else the next one due at `next` */
  warHour?: { until?: number; next?: number };
  /** how the screen is laid out and heard, as the panel sets it (added by the server) */
  screen?: ScreenSettings;
  /** who has given this stream the most (added by the server) */
  supporters?: Supporters;
  /** the closing screen, while the stream is being ended (added by the server) */
  finale?: Finale;
  /** a synthetic voice is narrating: the screen says so (added by the server) */
  aiVoice?: boolean;
}

export interface ScreenSettings {
  /** keep clear of what TikTok draws over an upright stream */
  safe: boolean;
  /** the ranking and the commands come and go, so that the map is seen */
  cycle: boolean;
  /** a frame left free for the streamer's camera */
  camera: 'off' | 'left' | 'right';
  /** 0 is silent, 1 full */
  effects: number;
  music: number;
  /** how often the host and the screen ask for likes, follows and gifts: TikTok penalises repeated asking */
  calls: Calls;
  /** the guide board comes and goes; false: shut until the streamer opens it again */
  board: boolean;
}
export const CALLS = ['rare', 'normal', 'off'] as const;
export type Calls = (typeof CALLS)[number];
export const SCREEN_DEFAULTS: ScreenSettings = { safe: true, cycle: true, camera: 'off', effects: 0.6, music: 0.3, calls: 'rare', board: true };
/** how long the ranking is up, and how long it is away, when it comes and goes */
export const CYCLE_SECONDS = 5;

export interface Supporter {
  id: string;
  nickname: string;
  avatarUrl?: string;
  value: number;
}
export interface Supporters {
  /** by coins given */
  gifts: Supporter[];
  likes: Supporter[];
}

/** One broadcast, counted. */
export interface StreamStats {
  startedAt: number;
  endedAt?: number;
  likes: number;
  follows: number;
  shares: number;
  comments: number;
  gifts: number;
  coins: number;
  /** different viewers who did anything */
  viewers: number;
  /** most watching at once, as TikTok reports it (0 when it never did) */
  peak: number;
}

export interface Finale {
  stats: StreamStats;
  top: Supporters;
  champion: KingdomId;
  /** when the next stream is, in the owner's words */
  next?: string;
}

/** Soldiers of a state who are on the road: marching, besieging, or coming to help a siege. */
export function armyAway(snapshot: Pick<Snapshot, 'wars'> & Partial<Pick<Snapshot, 'kingdoms'>>, id: KingdomId): number {
  const guests = snapshot.kingdoms?.find((k) => k.id === id)?.guests;
  let count = guests ? armyCount(guests) : 0;
  for (const war of snapshot.wars) {
    if (war.attacker === id) count += armyCount(war.army);
    for (const convoy of war.convoys) if (id === (convoy.defending ? war.target : war.attacker)) count += armyCount(convoy.army);
  }
  return Math.round(count);
}

/** Everyone under a state's banner: at the palace, in its castles and on the road. */
export const armyTotal = (snapshot: Pick<Snapshot, 'wars'>, k: KingdomSnapshot): number =>
  Math.round([k.army, ...k.castles.map((c) => c.army)].reduce((sum, a) => sum + armyCount(a), 0)) + armyAway({ wars: snapshot.wars, kingdoms: [k] }, k.id);

/** Every unit a state has, kind by kind: at home, in its castles and out on campaign. */
export function armyByKind(snapshot: Pick<Snapshot, 'wars'>, k: KingdomSnapshot): Army {
  const armies = [k.army, ...k.castles.map((c) => c.army), ...(k.guests ? [k.guests] : [])];
  for (const war of snapshot.wars) {
    if (war.attacker === k.id) armies.push(war.army);
    for (const convoy of war.convoys) if (k.id === (convoy.defending ? war.target : war.attacker)) armies.push(convoy.army);
  }
  return armyOf(Object.fromEntries(UNIT_KINDS.map((unit) => [unit, Math.round(armies.reduce((sum, a) => sum + a[unit], 0))])));
}

/** How much the panel may multiply the points viewers earn, so that a small stream sees its map change. */
export const PACES = [1, 2, 5, 10] as const;

/** One-off visual events. Ongoing state travels in the Snapshot. */
export type Fx = { id: number; ts: number } & (
  /** `minor`: everyday news, shown but not read aloud */
  /** `live` marks commentary on a siege as it happens: stale in a few seconds */
  | { kind: 'announce'; text: string; kingdom?: KingdomId; minor?: boolean; live?: boolean }
  /** viewers who have just arrived, to be welcomed */
  | { kind: 'greet'; names: string[]; count: number }
  /** viewers who have just followed, to be thanked */
  | { kind: 'thanks'; names: string[]; count: number }
  /** the stream's shared like goal has been filled */
  | { kind: 'likegoal'; target: number }
  /** the war hour is near, begins or ends */
  | { kind: 'warhour'; phase: 'soon' | 'start' | 'end' }
  /** the stream is being ended: the host takes leave of its supporters */
  | { kind: 'finale'; names: string[] }
  /** a viewer asked how the game is played */
  | { kind: 'help'; user: LiveUser }
  /** the streamer began or stopped talking into the panel's microphone */
  | { kind: 'talking'; id: number; ts: number; on: boolean }
  /** a big gift celebrated: the name across the screen, shouted if there is `audio`, for `ms` */
  | { kind: 'shout'; id: number; ts: number; name: string; avatarUrl?: string; kingdom?: KingdomId; coins: number; gift: string; audio?: string; ms: number }
  /** the host saying something aloud; `comment` marks its own remarks, not the game's news */
  | { kind: 'speech'; text: string; audio?: string; comment: boolean }
  | { kind: 'focus'; kingdom: KingdomId; priority: number }
  /** `gold`: what the gift put in the treasury */
  | { kind: 'gift'; effect: GiftEffect; giftName: string; count: number; gold?: number; user: LiveUser; kingdom?: KingdomId }
  | { kind: 'levelup'; kingdom: KingdomId; level: number }
  | { kind: 'caravan'; from: KingdomId; to: KingdomId }
  | { kind: 'card'; title: string; lines: string[]; user?: LiveUser; kingdom?: KingdomId }
  | { kind: 'celebrate'; kingdom: KingdomId; title: string }
  | { kind: 'throne'; kingdom: KingdomId; user: LiveUser; deposed?: LiveUser; title: string }
  | { kind: 'recruit'; kingdom: KingdomId; code?: string; unit: UnitKind; count: number }
  /** a new castle; with `bey`, a viewer has founded their principality there */
  | { kind: 'castle'; kingdom: KingdomId; code: string; x: number; z: number; bey?: LiveUser; garrisons?: number }
  | {
      kind: 'war';
      attacker: KingdomId;
      target: KingdomId;
      war: WarKind;
      code?: string;
      charge: boolean;
      /** a war camp goes up, or (assault) the army storms out of it */
      camp?: boolean;
      assault?: boolean;
      /** set on an ally's army: whose campaign or defence it joins */
      joins?: KingdomId;
      /** between two principalities */
      tent?: boolean;
      user?: LiveUser;
    }
  | { kind: 'battle'; attacker: KingdomId; defender: KingdomId; war: WarKind; code?: string; at: MapPoint; winner: KingdomId; conquered: boolean; levied?: boolean; city?: string; leader?: KingdomId }
);

export interface LogEntry {
  ts: number;
  level: 'info' | 'warn' | 'error';
  source: string;
  message: string;
}

export interface AdminState {
  connection: ConnectionStatus;
  simulator: { auto: boolean; rate: number };
  speed: number;
  logs: LogEntry[];
  uptimeSec: number;
  memoryMb: number;
  clients: number;
  /** the AI host reads aloud; off, its news is only written and the owner can speak */
  aiVoice: boolean;
  /** people watching on the web, when that door is open */
  spectators?: number;
  /** viewers kept out of the game, newest first */
  banned: BannedViewer[];
  /** what viewers' points are multiplied by */
  pace: number;
  screen: ScreenSettings;
  /** minutes from one war hour to the next, 0 when there are none */
  warHour: number;
  stream: StreamStats;
  /** earlier broadcasts, newest first */
  streams: StreamStats[];
  /** the closing screen is up */
  ending: boolean;
  /** what viewers have just done, newest first */
  feed: FeedEntry[];
  /** words the operator keeps off the screen, on top of the built-in list */
  words: string[];
  /** viewers who have written what they should not, latest first */
  flagged: FlaggedViewer[];
  /** the last half hour, minute by minute, the running one last */
  activity: ActivityMinute[];
  /** gifts the streamer has not yet thanked for, latest first */
  thanks: PendingThanks[];
  /** how many TikTok says are watching right now */
  watching?: number;
  /** when a viewer last did anything */
  lastEventAt?: number;
  shout: ShoutSettings;
  money: { rates: MoneySettings; coins: CoinTally };
  camera: CameraHold | null;
}

/** The celebration of a big gift. */
export interface ShoutSettings {
  on: boolean;
  /** gifts of this many coins and more are celebrated */
  coins: number;
  /** the name is shouted by the synthetic voice (paid, when that voice is OpenAI's) */
  voice: boolean;
}
export const SHOUT_DEFAULTS: ShoutSettings = { on: true, coins: 200, voice: true };

/** The rates money is estimated with; none of them is published by TikTok, so they are editable. */
export interface MoneySettings {
  /** what a viewer pays for one coin, in lira */
  coinTry: number;
  /** what one coin given brings the broadcaster, in US dollars */
  coinUsd: number;
  usdTry: number;
}
/** as looked up on 14 December 2026 */
export const MONEY_DEFAULTS: MoneySettings = { coinTry: 0.88, coinUsd: 0.005, usdTry: 51.2 };
/** real TikTok coins, not the panel's trial gifts */
export interface CoinTally {
  broadcast: number;
  month: number;
  total: number;
}

export interface ActivityMinute {
  /** the start of the minute */
  t: number;
  coins: number;
  likes: number;
  comments: number;
  follows: number;
  shares: number;
}

export interface PendingThanks {
  userId: string;
  nickname: string;
  /** e.g. "3× Rose, 1× Galaxy" */
  gifts: string;
  coins: number;
  at: number;
}

/** Everything the panel shows about one player. */
export interface PlayerProfile extends RosterRow {
  xp: number;
  gifts: number;
  firstSeen: number;
  achievements: string[];
  followed: boolean;
  /** castles and camps that carry their name */
  castles: string[];
}

/** Why the panel is told about what somebody wrote. */
export type FlagKind = 'insult' | 'politics' | 'link' | 'own';
export const FLAG_NAMES: Record<FlagKind, string> = {
  insult: 'Küfür / hakaret',
  politics: 'Siyaset / nefret',
  link: 'Bağlantı / reklam',
  own: 'Sizin listeniz',
};

/** A viewer who wrote something that should not be on the broadcast. */
export interface FlaggedViewer {
  userId: string;
  nickname: string;
  kind: FlagKind;
  /** what they wrote last, or the name itself */
  text: string;
  /** how many times */
  count: number;
  at: number;
}

/** One thing a viewer did, as the panel lists it. */
export interface FeedEntry {
  id: number;
  ts: number;
  userId: string;
  nickname: string;
  type: LiveEventType;
  /** the comment, the gift, the number of likes */
  text: string;
  flag?: FlagKind;
}

/** A player as the panel's search finds them. */
export interface RosterRow {
  id: string;
  nickname: string;
  uniqueId: string;
  kingdom?: KingdomId;
  rank: Rank;
  level: number;
  coins: number;
  likes: number;
  lastSeen: number;
}

/** A saved copy of the game. */
export interface BackupInfo {
  name: string;
  savedAt: number;
  /** the month the game in it was in, e.g. 2026-12 */
  month: string;
  players: number;
  castles: number;
}

/** How long a war hour lasts, and how often the panel may set one. */
export const WAR_HOUR_MINUTES = 5;
export const WAR_HOUR_EVERY = [0, 15, 30, 60] as const;
/** during it likes and shares bring this many times the soldiers, and bought ones this many times */
export const WAR_HOUR_RECRUITS = 3;
export const WAR_HOUR_PURCHASE = 2;

/** A viewer kept out of the game for typing code. */
export interface BannedViewer {
  id: string;
  nickname: string;
  /** what they typed, cut short */
  text: string;
  at: number;
}

/** Why the panel was not let in: no password given, a wrong one, or too many wrong ones. */
export type AdminDenial = 'ask' | 'wrong' | 'locked';

export const SERVER_PORT = 3001;
