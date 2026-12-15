/** Who rules each state: decided by standing, which gifts, likes, comments and shares all add to. */
import type { KingdomId, Rank } from '@empire/shared';
import * as R from './rules';
import type { CourtSeat, Player } from './state';

/** Seats in order of coins: the ruler, two viziers, the commander in chief, five garrison commanders. */
export const COURT: Rank[] = ['king', 'vizier', 'vizier', 'serasker', 'commander', 'commander', 'commander', 'commander', 'commander'];

export const standing = (p: Player): number => p.coins * R.STANDING.coin + (p.effort ?? 0);

/**
 * Ranks a kingdom's backers. On equal standing whoever reached it first stays ahead, and the throne is only taken
 * by passing its holder by a margin: two viewers tapping side by side do not trade it back and forth.
 */
export function seatCourt(players: Iterable<Player>, id: KingdomId, previous: CourtSeat[], now: number): CourtSeat[] {
  const backers: Player[] = [];
  for (const p of players) if (p.kingdom === id && standing(p) >= R.STANDING_SEAT) backers.push(p);
  backers.sort((a, b) => standing(b) - standing(a) || a.coinsAt - b.coinsAt || a.firstSeen - b.firstSeen);
  const holder = previous.find((s) => s.rank === 'king')?.id;
  const at = backers.findIndex((p) => p.id === holder);
  if (at > 0 && standing(backers[0]!) < standing(backers[at]!) + R.STANDING_MARGIN) backers.unshift(...backers.splice(at, 1));
  return backers.slice(0, COURT.length).map((p, i) => {
    const rank = COURT[i];
    const held = previous.find((s) => s.id === p.id && s.rank === rank);
    return { id: p.id, rank, since: held?.since ?? now };
  });
}
