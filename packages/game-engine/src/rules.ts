/** Tunable numbers. The admin panel will edit these in a later stage. */
import { STANDARD_STATS, UNIT_GIFTS, UNIT_KINDS, armyOf, type Army, type BuildingType, type Counters, type GiftEffect, type GiftRow, type Resources, type UnitStats } from '@empire/shared';

export const START: Resources = { gold: 300, wood: 320, stone: 260, iron: 120, food: 320 };

export const COSTS: Record<BuildingType, Partial<Resources>> = {
  house: { wood: 60, stone: 25 },
  farm: { wood: 50, gold: 20 },
  lumber: { wood: 30, stone: 35 },
  quarry: { wood: 55, iron: 10 },
  mine: { wood: 60, stone: 45 },
  market: { wood: 80, stone: 60, gold: 90 },
  tower: { stone: 120, iron: 45 },
  academy: { gold: 160, stone: 100, wood: 80 },
};

/** Seconds of construction per building. */
export const BUILD_SECONDS: Record<BuildingType, number> = {
  house: 12,
  farm: 10,
  lumber: 12,
  quarry: 14,
  mine: 16,
  market: 20,
  tower: 18,
  academy: 24,
};

/** Order in which a settlement wants things; repeats once exhausted. */
export const BUILD_PLAN: BuildingType[] = [
  'farm', 'house', 'lumber', 'quarry', 'house', 'market', 'mine', 'tower', 'house', 'academy', 'farm', 'house',
];

/** Points from viewers: a rose (1 coin) is 10 points; likes count once per LIKES_PER_SOLDIER of them. */
export const POINTS = { perCoin: 10, perLikes: 1, share: 10 };
/** Buildings the admin's test level-up raises for each level. */
export const TEST_LEVEL_BUILDINGS = [0, 4, 9, 15, 22, 30, 38];
export const MAX_BUILDINGS = 56;
export const MAX_PARALLEL_BUILDS = 3;

export const AUTO_BUILD_SECONDS = 45;
export const COMMAND_COOLDOWN_MS = 20_000;
export const LIKES_PER_MINUTE_CAP = 120;
export const ACTIVE_WINDOW_MS = 10 * 60_000;

export const TOURNAMENT_MS = 15 * 60_000;
export const DAY_MS = 24 * 60 * 60_000;
export const SEASON_DAYS = 7;
export const DAY_CYCLE_MS = 8 * 60_000;

export const ALLIANCE_VOTES = 2;
export const ALLIANCE_VOTE_MS = 3 * 60_000;
export const ALLIANCE_MS = 10 * 60_000;

export const QUEST_CHECK_MS = 3 * 60_000;
export const QUEST_MS = 4 * 60_000;
export const QUEST_GOAL = 5;
export const QUEST_TRIGGER_RATIO = 0.65;
export const BOOST_MS = 10 * 60_000;

/** Animation shown for a gift. */
export const GIFT_EFFECT_BY_NAME: Record<string, GiftEffect> = {
  rose: 'flowers',
  'finger heart': 'hearts',
  heart: 'hearts',
  galaxy: 'galaxy',
  lion: 'lion',
  universe: 'universe',
  'tiktok universe': 'universe',
};

export function giftEffect(name: string, coins: number): GiftEffect {
  const known = GIFT_EFFECT_BY_NAME[name.trim().toLowerCase()];
  if (known) return known;
  if (coins < 10) return 'flowers';
  if (coins < 500) return 'hearts';
  if (coins < 5000) return 'galaxy';
  if (coins < 30000) return 'lion';
  return 'universe';
}

// ---- war -----------------------------------------------------------------------
// Gifts bring soldiers, which count towards the power ranking and decide wars. They add nothing
// to resources, civilisation level or tournaments.

export const LIKES_PER_SOLDIER = 3;
export const SHARE_SOLDIERS = 10;
export const SHARE_CANNONS = 1;

/** A state's people: what each act of support adds to them, */
export const FOLK_START = 200;
export const FOLK_PER_LIKE = 1;
export const FOLK_JOIN = 20;
export const FOLK_SHARE = 20;
export const FOLK_GIFT = 10;
/** Nothing takes a state below this many people. */
export const FOLK_MIN = 50;
/** Past this many, every FOLK_PER_SOLDIER newcomers send one of their own to the army. */
export const FOLK_CIVILIANS = 5_000;
export const FOLK_PER_SOLDIER = 3;
/** A castle lost in a war holds this many, and loses some of them as time passes. With none left it falls. */
export const CASTLE_FOLK = 100;
export const CASTLE_FOLK_LOSS = 5;
export const CASTLE_FOLK_LOSS_MS = 5 * 60_000;

/** No single gift sends more of one kind than this, whatever the panel is told. */
export const GIFT_TROOP_CAP = 10_000_000;

/** A gift table as the panel or the settings file gives it, made safe: the known gifts, whole unit counts. */
export function giftTable(input?: unknown): GiftRow[] {
  const rows: Partial<GiftRow>[] = Array.isArray(input) ? input : [];
  return UNIT_GIFTS.map((standard) => {
    const given = rows.find((r) => r?.gift === standard.gift)?.troops;
    if (!given || typeof given !== 'object') return { ...standard, troops: { ...standard.troops } };
    const troops: Partial<Army> = {};
    for (const kind of UNIT_KINDS) {
      const count = Math.round(Number(given[kind]));
      if (count > 0) troops[kind] = Math.min(count, GIFT_TROOP_CAP);
    }
    return { gift: standard.gift, coins: standard.coins, troops };
  });
}

/** Attack, defence and the counters stay within these, so that no entry can stop a battle from ending. */
export const STAT_MIN = 0.1;
export const STAT_MAX = 100_000;
export const COUNTER_MAX = 100;

/** The combat figures as the panel or the settings file gives them; what is missing keeps the standard one. */
export function unitStats(input?: unknown): UnitStats {
  const given = (typeof input === 'object' && input ? input : {}) as Partial<UnitStats>;
  const within = (value: unknown, fallback: number, max = STAT_MAX) => (Number(value) > 0 ? Math.min(max, Math.max(STAT_MIN, Number(value))) : fallback);
  const counters = (list: Counters): Counters =>
    Object.fromEntries(
      UNIT_KINDS.flatMap((other) => {
        const times = within(list[other], 1, COUNTER_MAX);
        return times === 1 ? [] : [[other, times]];
      }),
    );
  return Object.fromEntries(
    UNIT_KINDS.map((kind) => {
      const standard = STANDARD_STATS[kind];
      const row = given[kind];
      const versus = row?.versus && typeof row.versus === 'object' ? row.versus : standard.versus;
      return [kind, { attack: within(row?.attack, standard.attack), defence: within(row?.defence, standard.defence), versus: counters(versus) }];
    }),
  ) as UnitStats;
}

/** The troops one gift brings. Unknown gifts follow the closest price below them. */
export function giftTroops(name: string, coins: number, table: GiftRow[] = UNIT_GIFTS): Army {
  const wanted = name.trim().toLowerCase().replace(/^tiktok /, '').replace(/^hand heart$/, 'hand hearts').replace(/^donut$/, 'doughnut');
  const known = table.find((g) => g.gift.toLowerCase() === wanted);
  if (known) return armyOf(known.troops);
  const tier = [...table].reverse().find((g) => g.coins <= coins) ?? table[0];
  const troops = armyOf(tier.troops);
  // guns are never multiplied: what a gift paid beyond the cannon gift's price comes as guards
  if (troops.cannon > 0) {
    troops.guard += Math.max(0, coins - tier.coins) * SOLDIER_SCALE;
    return troops;
  }
  for (const kind of UNIT_KINDS) if (troops[kind]) troops[kind] = Math.max(1, Math.round((troops[kind] * Math.max(1, coins)) / tier.coins));
  return troops;
}

/** A rose brings this many soldiers; walls and towers are tuned to armies of that size. */
export const SOLDIER_SCALE = 25;
export const MIN_ATTACK_STRENGTH = 25;
/** Declaring war, and being attacked, starts at this level: a state, no longer a principality. */
export const WAR_LEVEL = 3;
/** Calling allies into a campaign needs a sultanate. */
export const JOINT_CAMPAIGN_LEVEL = 5;
export const MARCH_SECONDS_MIN = 18;
export const MARCH_SECONDS_MAX = 36;
export const CHARGE_SECONDS = 5;
/** share of every garrison that goes to the war camp of a big offensive; the rest guards home */
export const MUSTER_SHARE = 0.8;
/** how long an assembled army waits for the ruler's "saldır" before it attacks by itself */
export const CAMP_SECONDS = 60;
/** from the camp to the walls */
export const ASSAULT_SECONDS = 12;
/** share of the other garrisons that marches to a threatened castle by itself; more against a conquest */
export const DEFENCE_SHARE = 0.25;
export const DEFENCE_SHARE_BIG = 0.5;
/** a siege is timed: a castle still standing after this long is saved */
export const BATTLE_MAX_SECONDS = 180;
/** behind standing walls nobody is wiped out faster than this, so there is time to send help */
export const SIEGE_MIN_SECONDS = 60;
/** once the walls are down there is room for everyone to fight, and it is over this soon */
export const SIEGE_FAST_SECONDS = 20;
/** the guns fire one volley in this many seconds */
export const VOLLEY_SECONDS = 5;
/** reinforcements march for this long, by distance */
export const CONVOY_SECONDS_MIN = 12;
export const CONVOY_SECONDS_MAX = 25;
/** the host tells how a siege is going this often */
export const COMMENTARY_MS = 18_000;
/** share of every garrison that marches on a raid; a conquest takes them all */
export const RAID_SHARE = 0.5;
/** castles under tribute send their share of every gift, never more than this altogether */
export const TRIBUTE_CAP = 0.5;
/** a beaten state hands this share of every gift to its conqueror */
export const GIFT_TRIBUTE = 0.2;
/** behind standing walls every defender counts this many times over; once they are down it is man for man */
export const WALL_DEFENCE_BONUS = 2;
export const BREACH_DEFENCE_BONUS = 1;
/** A court member seen again after this long is announced to the stream. */
export const ARRIVAL_AFTER_MS = 30 * 60_000;
/** !savun on a besieged capital: share of the walls rebuilt, and how often it may be ordered. */
export const WALL_ORDER_REPAIR = 0.35;
export const WALL_ORDER_COOLDOWN_MS = 45_000;
export const WALL_REPAIR_PER_SECOND = 3;
/** A raided state pays this share of what it produces for this long. */
export const TRIBUTE_MS = 10 * 60_000;
export const TRIBUTE_SHARE = 0.3;
/** Only an empire (title rank 3) may open a conquest campaign. */
export const CONQUEST_LEVEL = 6;
/** A beaten state declares independence once it has earned this many points since its defeat. */
export const INDEPENDENCE_POINTS = 50_000;
/** How long a call for allies stays open. */
export const HELP_MS = 90_000;
export const SHIELD_MS = 3 * 60_000;
/** After a siege, won or lost, the besieged state may not be attacked again for this long. */
export const SIEGE_SHIELD_MS = DAY_MS;
export const LOOT_SHARE = 0.5;

/** A state its viewers have not supported for this long loses every protection and may be conquered. */
export const ABANDON_MS = 3 * DAY_MS;

/** a fallen palace burns this long, waiting for a new bey; then the land is the winner's */
export const RUIN_MS = DAY_MS;
/** a beylik founded again after a fall is untouchable */
export const REFOUND_SHIELD_MS = 3 * DAY_MS;

/** What a state earns by itself, per minute and per level: a bigger state grows faster. */
export const PROSPERITY = { population: 2, trade: 0.5, gold: 3, goldPerTrade: 0.05 };

/**
 * A capital is overrun when its state has no castle this near to it and others have this many
 * (one is enough after a conquest); the palace then moves to the state's own border.
 */
export const OVERRUN_RADIUS = 14;
export const OVERRUN_CASTLES = 4;
