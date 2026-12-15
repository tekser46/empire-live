/** Shapes of the persisted game state. */
import type { Army, Building, KingdomId, Rank, Resources, TournamentType, SeasonRecord, BannedViewer } from '@empire/shared';
import type { Target, WarState } from './war';

export interface Player {
  id: string;
  uniqueId: string;
  nickname: string;
  avatarUrl?: string;
  kingdom?: KingdomId;
  /** named their state themselves: the choice is made once and for good */
  chosen: boolean;
  xp: number;
  builds: number;
  trades: number;
  defenses: number;
  likes: number;
  gifts: number;
  /** joined the people of the chosen kingdom (a like, share or gift does it) */
  citizen: boolean;
  /** coins ever gifted for the current kingdom: the heaviest part of the standing that decides the court */
  coins: number;
  /** likes, comments and shares for the current kingdom: the rest of that standing */
  effort?: number;
  /** when the current standing was reached; breaks ties in favour of whoever got there first */
  coinsAt: number;
  /** coins gifted towards a principality of their own, while they have none */
  beylikCoins: number;
  /** chosen castle code */
  castle?: string;
  followed: boolean;
  /** likes bring more soldiers until then: the reward for sharing the stream */
  sharedUntil?: number;
  achievements: string[];
  firstSeen: number;
  lastSeen: number;
}

export interface Kingdom {
  id: KingdomId;
  resources: Resources;
  population: number;
  technology: number;
  trade: number;
  defense: number;
  level: number;
  /** viewers' support in points: levels, castles and the ranking follow from it */
  points: number;
  /** garrisons the points have already raised */
  granted: { garrisons: number };
  /** points that came from likes: they lift the level, but the likes raise garrisons of their own */
  likePoints?: number;
  /** likes its own viewers gave this month, and how many garrisons they have already raised */
  likes?: number;
  likeMarks?: number;
  /** garrisons its soldier count has raised: the army's size at first reaching each multiple of SOLDIERS_PER_GARRISON */
  soldierMarks?: number;
  /** gold from its viewers' gifts, which the ruler spends on soldiers */
  treasury: number;
  /** when its own viewers last liked, shared or gifted */
  supportedAt: number;
  /** its loss of protection has been announced */
  forsaken?: boolean;
  buildings: Building[];
  seasonPoints: number;
  dayPoints: number;
  quests: number;
  gathered: number;
  built: number;
  boostUntil: number;
  nextAutoBuild: number;
  army: Army;
  wallDamage: number;
  target?: Target;
  /** who this state pays tribute to */
  overlord?: KingdomId;
  /** made an empire by conquest: the rank outlasts a restart of the server */
  empire?: boolean;
  /** points at which a beaten state declares its independence */
  freeAt?: number;
  /** fallen: it pays its conqueror until it grows back or breaks free */
  annexed: boolean;
  tributeUntil: number;
  shieldUntil: number;
  /** sieges this state has been through on `day`; `at` is when the last one counted ended */
  sieges?: { day: string; count: number; at: number };
  /** the conqueror this beaten state has taken up arms against: no more peace between them */
  defiant?: KingdomId;
  /** an open call for allies */
  helpUntil: number;
  /** where the palace stands, once the old capital has been overrun */
  seat?: [number, number];
  /** the palace has fallen and no new beylik has been founded */
  landless?: boolean;
  /** the people behind the state; unset until anyone has stood by it */
  folk?: number;
  /** soldiers already raised from the people, so that none is raised twice */
  conscripts?: number;
  /** the burning palace: who burnt it, when its land passes to them, and how wide it was */
  ruin?: { x: number; z: number; by: KingdomId; until: number; radius: number; city?: string };
}

export interface CourtSeat {
  id: string;
  rank: Rank;
  since: number;
}

export interface EngineState extends WarState {
  courts: Partial<Record<KingdomId, CourtSeat[]>>;
  version: number;
  kingdoms: Kingdom[];
  players: Player[];
  /** a season is a calendar month; `date` is the day last seen, "2026-12-14" */
  season: { number: number; startedAt: number; month?: string; date?: string };
  /** the war hour now running (`until`) and when the next one is due */
  warHour?: { until: number; next: number; warned?: boolean };
  /** the shared like goal: `since` when it began, `checked` when it was last brought closer */
  likeGoal?: { target: number; count: number; since: number; checked: number; /** likes each state's viewers have given towards it */ by?: Partial<Record<KingdomId, number>> };
  /** viewers kept out of the game for typing code, newest first */
  banned?: BannedViewer[];
  /** how each past month ended, newest first */
  records?: SeasonRecord[];
  tournament: { type: TournamentType; endsAt: number; base: Record<KingdomId, number> };
  alliances: { a: KingdomId; b: KingdomId; endsAt: number }[];
  totalLikes: number;
  nextId: number;
  /** when this was last saved: clocks do not run while the server is off */
  savedAt?: number;
}
